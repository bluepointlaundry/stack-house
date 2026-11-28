"""Warehouse API: family stores (private to each family), the shared main warehouse,
and transfer requests from the main warehouse into a family's store.

Mounted under the API blueprint, so URLs start with /api/warehouse.
"""
import base64
import binascii
from datetime import date

from flask import Blueprint, jsonify, request

from . import api, barcode, clock, notify, settings
from .auth import ApiError, current_user, require_login
from .db import get_db, transaction

bp = Blueprint("warehouse", __name__, url_prefix="/warehouse")

UNITS = ["pcs", "pack", "box", "carton", "bottle", "can", "jar", "bag", "kg", "g", "L", "ml", "dozen", "roll", "tray"]
STATUS_TEXT = {"pending": "waiting", "approved": "approved", "rejected": "declined", "cancelled": "cancelled"}


# --- helpers ---------------------------------------------------------------------------------

def is_manager(user):
    return bool(user["is_admin"] or user["warehouse_manager"])


def bump(conn):
    settings.set_value(conn, "warehouse_version", str(int(settings.get_value(conn, "warehouse_version") or 0) + 1))


def manager_ids(conn):
    return [r["id"] for r in conn.execute(
        "SELECT id FROM users WHERE active = 1 AND (is_admin = 1 OR warehouse_manager = 1)")]


def number(value, field, minimum=0.0, maximum=1_000_000.0, allow_none=False):
    if value in (None, "") and allow_none:
        return None
    try:
        n = round(float(value), 3)
    except (TypeError, ValueError):
        raise ApiError(400, f"{field} must be a number.")
    if n != n or not minimum <= n <= maximum:  # NaN or out of range
        raise ApiError(400, f"{field} must be between {minimum:g} and {maximum:g}.")
    return n


def fmt(q):
    return f"{q:g}"


def get_store(conn, store_id, user, write=False):
    s = conn.execute("SELECT * FROM stores WHERE id = ?", (store_id,)).fetchone()
    # another family's store is treated as if it didn't exist
    if not s or (s["kind"] == "house" and s["house_id"] != user["house_id"]):
        raise ApiError(404, "Store not found.")
    if s["kind"] == "main" and write and not is_manager(user):
        raise ApiError(403, "Only warehouse managers can change the main warehouse.")
    return s


def get_item(conn, item_id, user, write=False):
    it = conn.execute("SELECT * FROM stock_items WHERE id = ?", (item_id,)).fetchone()
    if not it:
        raise ApiError(404, "Item not found.")
    store = get_store(conn, it["store_id"], user, write)
    return it, store


def store_json(s, stats=None):
    st = (stats or {}).get(s["id"], {})
    return {"id": s["id"], "name": s["name"], "icon": s["icon"], "kind": s["kind"], "houseId": s["house_id"],
            "itemCount": st.get("items", 0), "lowCount": st.get("low", 0), "expiringCount": st.get("expiring", 0)}


def item_json(r):
    return {"id": r["id"], "storeId": r["store_id"], "name": r["name"], "barcode": r["barcode"], "unit": r["unit"],
            "quantity": r["quantity"], "minQuantity": r["min_quantity"], "expiry": r["expiry"], "notes": r["notes"],
            "image": r["image"], "low": bool(r["min_quantity"]) and r["quantity"] <= r["min_quantity"],
            "updatedAt": r["updated_at"]}


def store_stats(conn, store_ids, today):
    if not store_ids:
        return {}
    soon = date.fromordinal(today.toordinal() + 7).isoformat()
    marks = ",".join("?" * len(store_ids))
    stats = {}
    for r in conn.execute(
            f"SELECT store_id, COUNT(*) AS items, "
            f"SUM(CASE WHEN min_quantity > 0 AND quantity <= min_quantity THEN 1 ELSE 0 END) AS low, "
            f"SUM(CASE WHEN expiry IS NOT NULL AND expiry <= ? AND quantity > 0 THEN 1 ELSE 0 END) AS expiring "
            f"FROM stock_items WHERE store_id IN ({marks}) GROUP BY store_id", (soon, *store_ids)):
        stats[r["store_id"]] = {"items": r["items"], "low": r["low"] or 0, "expiring": r["expiring"] or 0}
    return stats


UNDOABLE = ("dispensed", "used", "restocked", "added")


def log_move(conn, item_id, delta, after, reason, user, note="", transfer_id=None):
    """Record a stock change; returns its id (used by Undo)."""
    return conn.execute(
        "INSERT INTO stock_moves (item_id, delta, quantity_after, reason, note, transfer_id, user_id, created_at) "
        "VALUES (?, ?, ?, ?, ?, ?, ?, ?) RETURNING id",
        (item_id, delta, after, reason, note[:200], transfer_id, user["id"], clock.iso_now())).fetchone()["id"]


def move_json(r):
    undoable = (not r["undone"] and r["reason"] in UNDOABLE and not r["transfer_id"]
                and not (r["reason"] == "added" and r["note"] == "new item"))
    return {"id": r["id"], "itemId": r["item_id"], "delta": r["delta"], "after": r["quantity_after"],
            "reason": r["reason"], "note": r["note"], "by": r["user_name"], "at": r["created_at"],
            "undone": bool(r["undone"]), "undoable": undoable}


def recent_moves(conn, store_id, limit=8):
    """Latest everyday changes in a store (what Undo is for)."""
    return [{**move_json(r), "name": r["item_name"], "unit": r["unit"]} for r in conn.execute(
        "SELECT m.*, u.name AS user_name, i.name AS item_name, i.unit FROM stock_moves m "
        "JOIN stock_items i ON i.id = m.item_id LEFT JOIN users u ON u.id = m.user_id "
        "WHERE i.store_id = ? AND m.reason IN ('dispensed', 'used', 'restocked', 'added', 'undone') "
        "ORDER BY m.id DESC LIMIT ?", (store_id, limit))]


def delete_image_if_unused(conn, path):
    if not path or not path.startswith("/uploads/"):
        return
    for table in ("dishes", "stock_items", "products"):
        if conn.execute(f"SELECT 1 FROM {table} WHERE image = ? LIMIT 1", (path,)).fetchone():
            return
    conn.execute("DELETE FROM images WHERE name = ?", (path.rsplit("/", 1)[-1],))


def read_data_url(data_url, limit=8 * 1024 * 1024):
    try:
        _, b64 = str(data_url).split(",", 1)
        raw = base64.b64decode(b64, validate=True)
    except (ValueError, binascii.Error):
        raise ApiError(400, "Could not read the photo.")
    if len(raw) > limit:
        raise ApiError(400, "Photo is too large.")
    return raw


def today():
    from . import rules
    return rules.today(settings.load(get_db()))


# --- overview & stores -------------------------------------------------------------------------

@bp.get("/overview")
@require_login()
def overview():
    user, conn = current_user(), get_db()
    main = conn.execute("SELECT * FROM stores WHERE kind = 'main' ORDER BY id LIMIT 1").fetchone()
    mine = list(conn.execute("SELECT * FROM stores WHERE kind = 'house' AND house_id = ? ORDER BY sort_order, id",
                             (user["house_id"] or 0,)))
    stats = store_stats(conn, [main["id"]] + [s["id"] for s in mine], today())
    if is_manager(user):
        pending = conn.execute("SELECT COUNT(*) FROM transfer_requests WHERE status = 'pending'").fetchone()[0]
    else:
        pending = conn.execute("SELECT COUNT(*) FROM transfer_requests WHERE status = 'pending' AND house_id = ?",
                               (user["house_id"] or 0,)).fetchone()[0]
    return jsonify(main=store_json(main, stats), stores=[store_json(s, stats) for s in mine], pending=pending,
                   isManager=is_manager(user), hasHouse=bool(user["house_id"]), units=UNITS)


@bp.post("/stores")
@require_login()
def create_store():
    user, conn = current_user(), get_db()
    if not user["house_id"]:
        raise ApiError(400, "Only family members can create family stores.")
    data = api.body()
    name = api.text(data.get("name"), 40, "Store name", required=True)
    icon = api.text(data.get("icon"), 8, "Icon") or "📦"
    if conn.execute("SELECT 1 FROM stores WHERE house_id = ? AND lower(name) = lower(?)",
                    (user["house_id"], name)).fetchone():
        raise ApiError(409, "Your family already has a store with that name.")
    pos = conn.execute("SELECT COALESCE(MAX(sort_order), -1) + 1 FROM stores WHERE house_id = ?",
                       (user["house_id"],)).fetchone()[0]
    sid = conn.execute("INSERT INTO stores (name, icon, kind, house_id, sort_order, created_at) "
                       "VALUES (?, ?, 'house', ?, ?, ?) RETURNING id",
                       (name, icon, user["house_id"], pos, clock.iso_now())).fetchone()["id"]
    bump(conn)
    return jsonify(store_json(conn.execute("SELECT * FROM stores WHERE id = ?", (sid,)).fetchone()))


@bp.put("/stores/<int:store_id>")
@require_login()
def update_store(store_id):
    user, conn = current_user(), get_db()
    s = get_store(conn, store_id, user, write=True)
    data = api.body()
    name = api.text(data.get("name", s["name"]), 40, "Store name", required=True)
    icon = api.text(data.get("icon", s["icon"]), 8, "Icon") or "📦"
    conn.execute("UPDATE stores SET name = ?, icon = ? WHERE id = ?", (name, icon, store_id))
    bump(conn)
    return jsonify(store_json(conn.execute("SELECT * FROM stores WHERE id = ?", (store_id,)).fetchone()))


@bp.delete("/stores/<int:store_id>")
@require_login()
def delete_store(store_id):
    user, conn = current_user(), get_db()
    s = get_store(conn, store_id, user, write=True)
    if s["kind"] == "main":
        raise ApiError(400, "The main warehouse can't be deleted.")
    images = [r["image"] for r in conn.execute("SELECT image FROM stock_items WHERE store_id = ? AND image IS NOT NULL",
                                               (store_id,))]
    with transaction(conn):
        conn.execute("DELETE FROM stores WHERE id = ?", (store_id,))  # its items go with it
        for path in set(images):
            delete_image_if_unused(conn, path)
        bump(conn)
    return jsonify(ok=True)


@bp.get("/stores/<int:store_id>")
@require_login()
def get_store_items(store_id):
    user, conn = current_user(), get_db()
    s = get_store(conn, store_id, user)
    items = [item_json(r) for r in conn.execute(
        "SELECT * FROM stock_items WHERE store_id = ? ORDER BY lower(name)", (store_id,))]
    stats = store_stats(conn, [store_id], today())
    can_edit = s["kind"] == "house" or is_manager(user)
    return jsonify(store=store_json(s, stats), items=items, canEdit=can_edit, isManager=is_manager(user),
                   units=UNITS, recent=recent_moves(conn, store_id) if can_edit else [])


# --- items -----------------------------------------------------------------------------------

def _item_fields(conn, data, existing=None):
    def pick(key, col, default=None):
        return data[key] if key in data else (existing[col] if existing else default)

    name = api.text(pick("name", "name", ""), 80, "Item name", required=True)
    code = pick("barcode", "barcode")
    code = barcode.clean_code(code) if code else None
    if pick("barcode", "barcode") and not code:
        raise ApiError(400, "That barcode doesn't look right.")
    unit = pick("unit", "unit", "pcs")
    if unit not in UNITS:
        raise ApiError(400, "Choose a unit from the list.")
    quantity = number(pick("quantity", "quantity", 0), "Quantity")
    min_q = number(pick("minQuantity", "min_quantity", 0) or 0, "Low-stock level")
    expiry = pick("expiry", "expiry") or None
    if expiry:
        try:
            expiry = date.fromisoformat(str(expiry)).isoformat()
        except ValueError:
            raise ApiError(400, "Expiry must be a date.")
    notes = api.text(pick("notes", "notes", ""), 300, "Notes")
    return name, code, unit, quantity, min_q, expiry, notes


@bp.post("/stores/<int:store_id>/items")
@require_login()
def create_item(store_id):
    user, conn = current_user(), get_db()
    get_store(conn, store_id, user, write=True)
    data = api.body()
    name, code, unit, quantity, min_q, expiry, notes = _item_fields(conn, data)
    image = None
    if data.get("image"):
        image = api._save_image(data["image"])
    elif data.get("useProductImage") and code:
        product = barcode.lookup(conn, code, online=False)
        image = product and product["image"]
    now = clock.iso_now()
    with transaction(conn):
        iid = conn.execute(
            "INSERT INTO stock_items (store_id, name, barcode, unit, quantity, min_quantity, expiry, notes, image, "
            "created_at, updated_at, updated_by) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) RETURNING id",
            (store_id, name, code, unit, quantity, min_q, expiry, notes, image, now, now, user["id"])).fetchone()["id"]
        log_move(conn, iid, quantity, quantity, "added", user, "new item")
        barcode.remember(conn, code, name, image)
        bump(conn)
    return jsonify(item_json(conn.execute("SELECT * FROM stock_items WHERE id = ?", (iid,)).fetchone()))


@bp.put("/items/<int:item_id>")
@require_login()
def update_item(item_id):
    user, conn = current_user(), get_db()
    it, _ = get_item(conn, item_id, user, write=True)
    data = api.body()
    name, code, unit, quantity, min_q, expiry, notes = _item_fields(conn, data, it)
    image = it["image"]
    if "image" in data:
        if data["image"] and str(data["image"]).startswith("data:"):
            image = api._save_image(data["image"])
        elif not data["image"]:
            image = None
    with transaction(conn):
        conn.execute(
            "UPDATE stock_items SET name = ?, barcode = ?, unit = ?, quantity = ?, min_quantity = ?, expiry = ?, "
            "notes = ?, image = ?, updated_at = ?, updated_by = ? WHERE id = ?",
            (name, code, unit, quantity, min_q, expiry, notes, image, clock.iso_now(), user["id"], item_id))
        if quantity != it["quantity"]:
            log_move(conn, item_id, round(quantity - it["quantity"], 3), quantity, "counted", user)
        if image != it["image"]:
            delete_image_if_unused(conn, it["image"])
        barcode.remember(conn, code, name, image)
        bump(conn)
    return jsonify(item_json(conn.execute("SELECT * FROM stock_items WHERE id = ?", (item_id,)).fetchone()))


@bp.post("/items/<int:item_id>/adjust")
@require_login()
def adjust_item(item_id):
    user, conn = current_user(), get_db()
    get_item(conn, item_id, user, write=True)
    delta = number(api.body().get("delta"), "Change", -1_000_000, 1_000_000)
    with transaction(conn):
        row = conn.execute("UPDATE stock_items SET quantity = MAX(quantity + ?, 0), updated_at = ?, updated_by = ? "
                           "WHERE id = ? RETURNING quantity" if not conn.postgres else
                           "UPDATE stock_items SET quantity = GREATEST(quantity + ?, 0), updated_at = ?, updated_by = ? "
                           "WHERE id = ? RETURNING quantity",
                           (delta, clock.iso_now(), user["id"], item_id)).fetchone()
        move_id = log_move(conn, item_id, delta, row["quantity"], "added" if delta > 0 else "used", user)
        bump(conn)
    return jsonify({**item_json(conn.execute("SELECT * FROM stock_items WHERE id = ?", (item_id,)).fetchone()),
                    "moveId": move_id})


@bp.post("/items/<int:item_id>/dispense")
@require_login()
def dispense_item(item_id):
    """Take a number of units out of a store (never more than are there)."""
    user, conn = current_user(), get_db()
    it, _ = get_item(conn, item_id, user, write=True)
    data = api.body()
    qty = number(data.get("quantity"), "How many", 0.001)
    note = api.text(data.get("note"), 200, "Note")
    with transaction(conn):
        row = conn.execute("UPDATE stock_items SET quantity = quantity - ?, updated_at = ?, updated_by = ? "
                           "WHERE id = ? AND quantity >= ? RETURNING quantity",
                           (qty, clock.iso_now(), user["id"], item_id, qty - 0.0005)).fetchone()
        if not row:
            left = conn.execute("SELECT quantity FROM stock_items WHERE id = ?", (item_id,)).fetchone()["quantity"]
            raise ApiError(409, f"Only {fmt(left)} {it['unit']} of {it['name']} left.")
        after = max(round(row["quantity"], 3), 0)
        if after != row["quantity"]:  # tidy floating-point leftovers like 0.30000000000000004
            conn.execute("UPDATE stock_items SET quantity = ? WHERE id = ?", (after, item_id))
        move_id = log_move(conn, item_id, -qty, after, "dispensed", user, note)
        bump(conn)
    return jsonify({**item_json(conn.execute("SELECT * FROM stock_items WHERE id = ?", (item_id,)).fetchone()),
                    "moveId": move_id})


@bp.post("/items/<int:item_id>/restock")
@require_login()
def restock_item(item_id):
    """Add a number of units to an existing item (e.g. after shopping)."""
    user, conn = current_user(), get_db()
    get_item(conn, item_id, user, write=True)
    data = api.body()
    qty = number(data.get("quantity"), "How many", 0.001)
    note = api.text(data.get("note"), 200, "Note")
    expiry = data.get("expiry") or None
    if expiry:
        try:
            expiry = date.fromisoformat(str(expiry)).isoformat()
        except ValueError:
            raise ApiError(400, "Expiry must be a date.")
    with transaction(conn):
        if expiry:
            conn.execute("UPDATE stock_items SET expiry = ? WHERE id = ?", (expiry, item_id))
        row = conn.execute("UPDATE stock_items SET quantity = quantity + ?, updated_at = ?, updated_by = ? "
                           "WHERE id = ? RETURNING quantity", (qty, clock.iso_now(), user["id"], item_id)).fetchone()
        move_id = log_move(conn, item_id, qty, round(row["quantity"], 3), "restocked", user, note)
        bump(conn)
    return jsonify({**item_json(conn.execute("SELECT * FROM stock_items WHERE id = ?", (item_id,)).fetchone()),
                    "moveId": move_id})


@bp.post("/moves/<int:move_id>/undo")
@require_login()
def undo_move(move_id):
    """Reverse one everyday change (dispense, -/+ button, add items), exactly once."""
    user, conn = current_user(), get_db()
    m = conn.execute("SELECT m.*, NULL AS user_name FROM stock_moves m WHERE m.id = ?", (move_id,)).fetchone()
    if not m or not m["item_id"]:
        raise ApiError(404, "That change can't be found.")
    it, _ = get_item(conn, m["item_id"], user, write=True)
    if not move_json(m)["undoable"]:
        raise ApiError(409, "That change was already undone." if m["undone"] else "That change can't be undone.")
    with transaction(conn):
        claimed = conn.execute("UPDATE stock_moves SET undone = 1 WHERE id = ? AND undone = 0 RETURNING id",
                               (move_id,)).fetchone()
        if not claimed:
            raise ApiError(409, "That change was already undone.")
        row = conn.execute("UPDATE stock_items SET quantity = quantity - ?, updated_at = ?, updated_by = ? "
                           "WHERE id = ? AND quantity - ? >= -0.0005 RETURNING quantity",
                           (m["delta"], clock.iso_now(), user["id"], it["id"], m["delta"])).fetchone()
        if not row:
            raise ApiError(409, f"Can't undo: only {fmt(it['quantity'])} {it['unit']} of {it['name']} left, "
                                "so some of it was already used.")
        after = max(round(row["quantity"], 3), 0)
        conn.execute("UPDATE stock_items SET quantity = ? WHERE id = ?", (after, it["id"]))
        verb = {"dispensed": "dispense", "used": "use", "restocked": "add", "added": "add"}[m["reason"]]
        log_move(conn, it["id"], -m["delta"], after, "undone", user,
                 f"undid {verb} of {fmt(abs(m['delta']))} {it['unit']}")
        bump(conn)
    return jsonify(item_json(conn.execute("SELECT * FROM stock_items WHERE id = ?", (it["id"],)).fetchone()))


@bp.delete("/items/<int:item_id>")
@require_login()
def delete_item(item_id):
    user, conn = current_user(), get_db()
    it, _ = get_item(conn, item_id, user, write=True)
    with transaction(conn):
        conn.execute("DELETE FROM stock_items WHERE id = ?", (item_id,))
        delete_image_if_unused(conn, it["image"])
        bump(conn)
    return jsonify(ok=True)


@bp.get("/items/<int:item_id>/history")
@require_login()
def item_history(item_id):
    user, conn = current_user(), get_db()
    get_item(conn, item_id, user)
    rows = conn.execute(
        "SELECT m.*, u.name AS user_name FROM stock_moves m LEFT JOIN users u ON u.id = m.user_id "
        "WHERE m.item_id = ? ORDER BY m.id DESC LIMIT 60", (item_id,))
    return jsonify(moves=[move_json(r) for r in rows])


# --- transfer requests ---------------------------------------------------------------------------

def requests_json(conn, where, params):
    rows = list(conn.execute(
        f"""SELECT t.*, h.name AS house_name, h.color AS house_color, s.name AS store_name, s.icon AS store_icon,
                   ru.name AS requested_by_name, du.name AS decided_by_name
            FROM transfer_requests t JOIN houses h ON h.id = t.house_id
            LEFT JOIN stores s ON s.id = t.to_store_id
            LEFT JOIN users ru ON ru.id = t.requested_by LEFT JOIN users du ON du.id = t.decided_by
            WHERE {where} ORDER BY t.id DESC LIMIT 80""", params))
    if not rows:
        return []
    ids = [r["id"] for r in rows]
    lines = {}
    for ln in conn.execute(
            f"SELECT l.*, i.quantity AS available FROM transfer_lines l LEFT JOIN stock_items i ON i.id = l.item_id "
            f"WHERE l.transfer_id IN ({','.join('?' * len(ids))}) ORDER BY l.id", ids):
        lines.setdefault(ln["transfer_id"], []).append({
            "id": ln["id"], "itemId": ln["item_id"], "name": ln["name"], "unit": ln["unit"], "quantity": ln["quantity"],
            "sent": ln["sent"], "available": ln["available"]})
    return [{"id": r["id"], "houseId": r["house_id"], "houseName": r["house_name"], "houseColor": r["house_color"],
             "toStoreId": r["to_store_id"], "toStoreName": r["store_name"], "toStoreIcon": r["store_icon"],
             "status": r["status"], "notes": r["notes"], "decisionNote": r["decision_note"],
             "requestedBy": r["requested_by_name"], "decidedBy": r["decided_by_name"],
             "createdAt": r["created_at"], "decidedAt": r["decided_at"], "lines": lines.get(r["id"], [])}
            for r in rows]


def lines_text(lines, key="quantity"):
    return ", ".join(f"{ln['name']} {fmt(ln[key])} {ln['unit']}" for ln in lines if ln.get(key))


@bp.post("/requests")
@require_login()
def create_request():
    user, conn = current_user(), get_db()
    if not user["house_id"]:
        raise ApiError(400, "Only family members can request items.")
    data = api.body()
    dest = get_store(conn, data.get("toStoreId"), user)
    if dest["kind"] != "house":
        raise ApiError(400, "Choose one of your family's stores.")
    raw = data.get("lines") if isinstance(data.get("lines"), list) else []
    if not raw:
        raise ApiError(400, "Pick at least one item from the main warehouse.")
    if len(raw) > 60:
        raise ApiError(400, "At most 60 items per request.")
    notes = api.text(data.get("notes"), 300, "Notes")
    lines, seen = [], set()
    for ln in raw:
        try:
            item_id = int(ln.get("itemId"))
        except (TypeError, ValueError, AttributeError):
            raise ApiError(400, "Pick items from the main warehouse.")
        if item_id in seen:
            continue
        seen.add(item_id)
        it = conn.execute("SELECT i.* FROM stock_items i JOIN stores s ON s.id = i.store_id "
                          "WHERE i.id = ? AND s.kind = 'main'", (item_id,)).fetchone()
        if not it:
            raise ApiError(400, "One of the items is no longer in the main warehouse.")
        qty = number(ln.get("quantity"), f"Quantity of {it['name']}", 0.001)
        if qty > it["quantity"]:
            raise ApiError(400, f"Only {fmt(it['quantity'])} {it['unit']} of {it['name']} left in the main warehouse.")
        lines.append({"item_id": item_id, "name": it["name"], "unit": it["unit"], "quantity": qty})
    with transaction(conn):
        tid = conn.execute(
            "INSERT INTO transfer_requests (house_id, to_store_id, status, notes, requested_by, created_at) "
            "VALUES (?, ?, 'pending', ?, ?, ?) RETURNING id",
            (user["house_id"], dest["id"], notes, user["id"], clock.iso_now())).fetchone()["id"]
        for ln in lines:
            conn.execute("INSERT INTO transfer_lines (transfer_id, item_id, name, unit, quantity) VALUES (?, ?, ?, ?, ?)",
                         (tid, ln["item_id"], ln["name"], ln["unit"], ln["quantity"]))
        bump(conn)
    house = conn.execute("SELECT name FROM houses WHERE id = ?", (user["house_id"],)).fetchone()["name"]
    notify.notify(conn, manager_ids(conn), f"📦 {house} family asks for {len(lines)} item{'s' if len(lines) != 1 else ''}",
                  f"{lines_text(lines)} → {dest['name']}" + (f" · “{notes}”" if notes else "") + f" · by {user['name']}",
                  url="/#/warehouse/requests", kind="warehouse")
    return jsonify(requests_json(conn, "t.id = ?", (tid,))[0])


@bp.get("/requests")
@require_login()
def list_requests():
    user, conn = current_user(), get_db()
    mine = requests_json(conn, "t.house_id = ?", (user["house_id"],)) if user["house_id"] else []
    waiting = requests_json(conn, "t.status = 'pending'", ()) if is_manager(user) else []
    handled = requests_json(conn, "t.status != 'pending'", ()) if is_manager(user) else []
    return jsonify(mine=mine, waiting=waiting, handled=handled[:30], isManager=is_manager(user))


def _pending_request(conn, request_id):
    req = conn.execute("SELECT * FROM transfer_requests WHERE id = ?", (request_id,)).fetchone()
    if not req:
        raise ApiError(404, "Request not found.")
    if req["status"] != "pending":
        raise ApiError(409, f"This request was already {STATUS_TEXT[req['status']]}.")
    return req


@bp.post("/requests/<int:request_id>/approve")
@require_login()
def approve_request(request_id):
    user, conn = current_user(), get_db()
    if not is_manager(user):
        raise ApiError(403, "Only warehouse managers can approve requests.")
    data = api.body()
    note = api.text(data.get("note"), 300, "Note")
    chosen = {}
    for ln in data.get("lines") or []:
        try:
            chosen[int(ln.get("id"))] = ln.get("sent")
        except (TypeError, ValueError, AttributeError):
            raise ApiError(400, "Invalid quantities.")
    now = clock.iso_now()
    sent_lines = []
    with transaction(conn):
        req = _pending_request(conn, request_id)
        claimed = conn.execute(
            "UPDATE transfer_requests SET status = 'approved', decided_by = ?, decided_at = ?, decision_note = ? "
            "WHERE id = ? AND status = 'pending' RETURNING id", (user["id"], now, note, request_id)).fetchone()
        if not claimed:
            raise ApiError(409, "Someone else just handled this request.")
        dest = conn.execute("SELECT * FROM stores WHERE id = ?", (req["to_store_id"],)).fetchone() if req["to_store_id"] else None
        if not dest:
            raise ApiError(409, "The family's store for this request was deleted. Decline it instead.")
        for ln in conn.execute("SELECT * FROM transfer_lines WHERE transfer_id = ? ORDER BY id", (request_id,)).fetchall():
            sent = number(chosen.get(ln["id"], ln["quantity"]), f"Quantity of {ln['name']}")
            if sent > 0:
                if not ln["item_id"]:
                    raise ApiError(409, f"{ln['name']} is no longer in the main warehouse. Send 0 of it.")
                src = conn.execute("UPDATE stock_items SET quantity = quantity - ?, updated_at = ?, updated_by = ? "
                                   "WHERE id = ? AND quantity >= ? RETURNING *",
                                   (sent, now, user["id"], ln["item_id"], sent - 0.0005)).fetchone()
                if not src:
                    left = conn.execute("SELECT quantity FROM stock_items WHERE id = ?", (ln["item_id"],)).fetchone()
                    raise ApiError(409, f"Only {fmt(left['quantity'] if left else 0)} {ln['unit']} of {ln['name']} left.")
                log_move(conn, src["id"], -sent, src["quantity"], "sent", user, f"to {dest['name']}", request_id)
                if src["barcode"]:
                    target = conn.execute("SELECT * FROM stock_items WHERE store_id = ? AND barcode = ? LIMIT 1",
                                          (dest["id"], src["barcode"])).fetchone()
                else:
                    target = conn.execute("SELECT * FROM stock_items WHERE store_id = ? AND lower(name) = lower(?) "
                                          "AND unit = ? LIMIT 1", (dest["id"], src["name"], src["unit"])).fetchone()
                if target:
                    after = conn.execute("UPDATE stock_items SET quantity = quantity + ?, updated_at = ?, updated_by = ? "
                                         "WHERE id = ? RETURNING quantity", (sent, now, user["id"], target["id"])).fetchone()
                    log_move(conn, target["id"], sent, after["quantity"], "received", user, "from main warehouse", request_id)
                else:
                    new_id = conn.execute(
                        "INSERT INTO stock_items (store_id, name, barcode, unit, quantity, min_quantity, notes, image, "
                        "created_at, updated_at, updated_by) VALUES (?, ?, ?, ?, ?, 0, '', ?, ?, ?, ?) RETURNING id",
                        (dest["id"], src["name"], src["barcode"], src["unit"], sent, src["image"], now, now, user["id"])
                    ).fetchone()["id"]
                    log_move(conn, new_id, sent, sent, "received", user, "from main warehouse", request_id)
            conn.execute("UPDATE transfer_lines SET sent = ? WHERE id = ?", (sent, ln["id"]))
            sent_lines.append({"name": ln["name"], "unit": ln["unit"], "sent": sent})
        if not any(ln["sent"] for ln in sent_lines):
            raise ApiError(400, "Send at least one item, or decline the request.")
        bump(conn)
    notify.notify(conn, notify.house_user_ids(conn, req["house_id"]), "✅ Your warehouse request was approved",
                  f"{lines_text(sent_lines, 'sent')} → now in {dest['name']}" + (f" · {note}" if note else ""),
                  url="/#/warehouse/requests", kind="warehouse")
    return jsonify(requests_json(conn, "t.id = ?", (request_id,))[0])


@bp.post("/requests/<int:request_id>/reject")
@require_login()
def reject_request(request_id):
    user, conn = current_user(), get_db()
    if not is_manager(user):
        raise ApiError(403, "Only warehouse managers can decline requests.")
    note = api.text(api.body().get("note"), 300, "Reason")
    with transaction(conn):
        req = _pending_request(conn, request_id)
        conn.execute("UPDATE transfer_requests SET status = 'rejected', decided_by = ?, decided_at = ?, decision_note = ? "
                     "WHERE id = ?", (user["id"], clock.iso_now(), note, request_id))
        bump(conn)
    notify.notify(conn, notify.house_user_ids(conn, req["house_id"]), "🙁 Your warehouse request was declined",
                  note or "Ask the warehouse manager for details.", url="/#/warehouse/requests", kind="warehouse")
    return jsonify(requests_json(conn, "t.id = ?", (request_id,))[0])


@bp.post("/requests/<int:request_id>/cancel")
@require_login()
def cancel_request(request_id):
    user, conn = current_user(), get_db()
    with transaction(conn):
        req = _pending_request(conn, request_id)
        if req["house_id"] != user["house_id"]:
            raise ApiError(404, "Request not found.")
        conn.execute("UPDATE transfer_requests SET status = 'cancelled', decided_by = ?, decided_at = ? WHERE id = ?",
                     (user["id"], clock.iso_now(), request_id))
        bump(conn)
    house = conn.execute("SELECT name FROM houses WHERE id = ?", (req["house_id"],)).fetchone()["name"]
    notify.notify(conn, manager_ids(conn), f"↩️ {house} family cancelled a warehouse request", "",
                  url="/#/warehouse/requests", kind="warehouse")
    return jsonify(requests_json(conn, "t.id = ?", (request_id,))[0])


# --- barcodes ----------------------------------------------------------------------------------

def where_is(conn, user, code):
    """Stores this user can see that already hold this barcode."""
    return [{"itemId": r["id"], "storeId": r["store_id"], "storeName": r["store_name"], "storeIcon": r["icon"],
             "kind": r["kind"], "name": r["name"], "quantity": r["quantity"], "unit": r["unit"]}
            for r in conn.execute(
                "SELECT i.*, s.name AS store_name, s.icon, s.kind FROM stock_items i JOIN stores s ON s.id = i.store_id "
                "WHERE i.barcode = ? AND (s.kind = 'main' OR s.house_id = ?) ORDER BY s.kind DESC, s.name",
                (code, user["house_id"] or 0))]


@bp.post("/scan")
@require_login()
def scan():
    raw = read_data_url(api.body().get("image"))
    try:
        found = barcode.decode(raw)
    except ValueError as e:
        raise ApiError(400, str(e))
    if not found:
        raise ApiError(422, "No barcode found in the photo. Hold the phone closer, keep the barcode flat and in good light.")
    code = found[0]["text"]
    conn = get_db()
    product = barcode.lookup(conn, code)
    return jsonify(barcode=code, format=found[0]["format"], product=product, others=[f["text"] for f in found[1:]],
                   inStores=where_is(conn, current_user(), code))


@bp.get("/lookup")
@require_login()
def lookup():
    code = barcode.clean_code(request.args.get("barcode"))
    if not code:
        raise ApiError(400, "Type the numbers under the barcode.")
    conn = get_db()
    return jsonify(barcode=code, product=barcode.lookup(conn, code), inStores=where_is(conn, current_user(), code))

