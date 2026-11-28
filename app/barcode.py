"""Read barcodes from photos, and find out what a product is.

Lookup order: products we already know (looked up before, or named by a family)
→ Open Food Facts → Open Products Facts → Open Beauty Facts → UPCitemdb (free trial).
"""
import io
import json
import logging
import re
import urllib.error
import urllib.parse
import urllib.request
import uuid

from . import clock

log = logging.getLogger("stackhouse.barcode")
USER_AGENT = "StackHouse/1.0 (family kitchen inventory app)"
TIMEOUT = 5
OPEN_FACTS = [
    ("Open Food Facts", "https://world.openfoodfacts.org"),
    ("Open Products Facts", "https://world.openproductsfacts.org"),
    ("Open Beauty Facts", "https://world.openbeautyfacts.org"),
]
# product pictures are only downloaded from these hosts (never from arbitrary addresses)
IMAGE_HOSTS = {"images.openfoodfacts.org", "static.openfoodfacts.org", "images.openproductsfacts.org",
               "static.openproductsfacts.org", "images.openbeautyfacts.org", "static.openbeautyfacts.org"}
RETAIL_FIRST = ("EAN-13", "EAN-8", "UPC-A", "UPC-E", "ITF")
CODE_RE = re.compile(r"^[0-9A-Za-z\-\.\/ ]{3,64}$")


def clean_code(code):
    code = str(code or "").strip()
    return code if CODE_RE.match(code) else None


def decode(raw):
    """Barcodes found in a photo, best first: [{"text", "format"}]."""
    import zxingcpp
    from PIL import Image, ImageOps

    try:
        img = Image.open(io.BytesIO(raw))
        img = ImageOps.exif_transpose(img)
        img.load()
    except Exception:
        raise ValueError("That file is not a photo we can read.")
    img = img.convert("L")
    if max(img.size) > 2400:
        img.thumbnail((2400, 2400))

    def attempts():
        yield img
        yield ImageOps.autocontrast(img, cutoff=2)  # dim or low-contrast photos
        # a small barcode in a big photo: look closer at the middle, enlarged
        w, h = img.size
        for frac in (0.6, 0.4):
            box = (int(w * (1 - frac) / 2), int(h * (1 - frac) / 2), int(w * (1 + frac) / 2), int(h * (1 + frac) / 2))
            crop = img.crop(box)
            if max(crop.size) < 1600:
                crop = crop.resize((crop.width * 2, crop.height * 2), Image.LANCZOS)
            yield crop

    results = []
    for candidate in attempts():
        results = (zxingcpp.read_barcodes(candidate, try_denoise=True)
                   or zxingcpp.read_barcodes(candidate, binarizer=zxingcpp.Binarizer.GlobalHistogram))
        if results:
            break
    found = []
    for r in results:
        text = (r.text or "").strip()
        if text and text not in [f["text"] for f in found]:
            found.append({"text": text, "format": str(r.format)})
    found.sort(key=lambda f: 0 if f["format"] in RETAIL_FIRST else 1)
    return found


def _get_json(url):
    req = urllib.request.Request(url, headers={"User-Agent": USER_AGENT, "Accept": "application/json"})
    try:
        with urllib.request.urlopen(req, timeout=TIMEOUT) as resp:
            return json.loads(resp.read(2_000_000))
    except urllib.error.HTTPError as e:
        if e.code == 404:
            return None
        log.warning("lookup %s failed: %s", urllib.parse.urlsplit(url).netloc, e)
    except Exception as e:  # timeouts, DNS, bad JSON: try the next source
        log.warning("lookup %s failed: %s", urllib.parse.urlsplit(url).netloc, e)
    return None


def _from_open_facts(code):
    for source, base in OPEN_FACTS:
        data = _get_json(f"{base}/api/v2/product/{urllib.parse.quote(code)}.json"
                         "?fields=product_name,product_name_en,generic_name,brands,quantity,image_front_small_url")
        p = (data or {}).get("product") or {}
        name = (p.get("product_name_en") or p.get("product_name") or p.get("generic_name") or "").strip()
        if data and data.get("status") in (1, "success_with_warnings", "success") and name:
            # "400 g e" / "400 g ℮": drop the EU estimated-quantity mark
            size = re.sub(r"\s*[e℮]$", "", (p.get("quantity") or "").strip())
            return {"name": name, "brand": (p.get("brands") or "").split(",")[0].strip(),
                    "size": size, "imageUrl": p.get("image_front_small_url"),
                    "source": source}
    return None


def _from_upcitemdb(code):
    if not code.isdigit():
        return None
    data = _get_json(f"https://api.upcitemdb.com/prod/trial/lookup?upc={code}")
    items = (data or {}).get("items") or []
    if items and (items[0].get("title") or "").strip():
        it = items[0]
        return {"name": it["title"].strip(), "brand": (it.get("brand") or "").strip(),
                "size": (it.get("size") or "").strip(), "imageUrl": None, "source": "UPCitemdb"}
    return None


def _download_image(conn, url):
    """Save a product picture from a trusted product database into our images table."""
    try:
        parts = urllib.parse.urlsplit(url or "")
        if parts.scheme != "https" or parts.hostname not in IMAGE_HOSTS:
            return None
        req = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
        with urllib.request.urlopen(req, timeout=TIMEOUT) as resp:
            raw = resp.read(1_500_001)
        if len(raw) > 1_500_000:
            return None
        from PIL import Image
        img = Image.open(io.BytesIO(raw))
        img.load()
        img = img.convert("RGB")
        img.thumbnail((600, 600))
        out = io.BytesIO()
        img.save(out, "JPEG", quality=85)
        name = f"{uuid.uuid4().hex}.jpg"
        conn.execute("INSERT INTO images (name, mime, data, created_at) VALUES (?, ?, ?, ?)",
                     (name, "image/jpeg", out.getvalue(), clock.iso_now()))
        return f"/uploads/{name}"
    except Exception as e:
        log.warning("product image download failed: %s", e)
        return None


def product_json(row):
    if not row:
        return None
    return {"barcode": row["barcode"], "name": row["name"], "brand": row["brand"], "size": row["size"],
            "image": row["image"], "source": row["source"]}


def lookup(conn, code, online=True):
    """What is this barcode? Uses what we know first, then free product databases."""
    code = clean_code(code)
    if not code:
        return None
    row = conn.execute("SELECT * FROM products WHERE barcode = ?", (code,)).fetchone()
    if row or not online:
        return product_json(row)
    found = _from_open_facts(code) or _from_upcitemdb(code)
    if not found:
        return None
    image = _download_image(conn, found.get("imageUrl"))
    conn.execute(
        "INSERT INTO products (barcode, name, brand, size, image, source, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?) "
        "ON CONFLICT (barcode) DO NOTHING",
        (code, found["name"][:120], found["brand"][:80], found["size"][:40], image, found["source"], clock.iso_now()))
    return product_json(conn.execute("SELECT * FROM products WHERE barcode = ?", (code,)).fetchone())


def remember(conn, code, name, image=None):
    """A family named a product we didn't know: recognise it next time anyone scans it."""
    code = clean_code(code)
    if not code or not name:
        return
    conn.execute(
        "INSERT INTO products (barcode, name, brand, size, image, source, updated_at) VALUES (?, ?, '', '', ?, ?, ?) "
        "ON CONFLICT (barcode) DO NOTHING",
        (code, name[:120], image, "Stack House", clock.iso_now()))
