"""Madar • local single-school prototype"""

import os, sqlite3, json, io, random, secrets, webbrowser, threading, hashlib
from pathlib import Path
from PIL import Image, ImageOps
from datetime import datetime, timedelta, date
from flask import Flask, request, session, abort, send_file, jsonify, g
from werkzeug.security import generate_password_hash, check_password_hash
import qrcode, qrcode.image.svg, openpyxl

ROOT = Path(__file__).parent
import sys, getpass, time

DEMO = "--demo" in sys.argv
DB = os.getenv("MADAR_DB", str(ROOT / ("school.sqlite" if DEMO else "private.sqlite")))
app = Flask(__name__)
app.config.update(
    SECRET_KEY=secrets.token_hex(32),
    MAX_CONTENT_LENGTH=6000000,
    SESSION_COOKIE_NAME="madar_demo" if DEMO else "madar_private",
    SESSION_COOKIE_SAMESITE="Strict",
)


def now():
    return datetime.now().isoformat(timespec="seconds")


def day(n=0):
    return str(date.today() + timedelta(days=n))


def db():
    if "conn" not in g:
        g.conn = sqlite3.connect(DB, timeout=12)
        g.conn.row_factory = sqlite3.Row
    return g.conn


@app.teardown_appcontext
def close(error):
    if "conn" in g:
        g.conn.close()


def sql(q, *args):
    return db().execute(q, args)


def records():
    return {
        r["id"]: dict(json.loads(r["body"]), id=r["id"], kind=r["kind"])
        for r in sql("select * from records")
    }


def add(kind, **data):
    data.setdefault("at", now())
    return sql(
        "insert into records(kind,body) values(?,?)",
        kind,
        json.dumps(data, ensure_ascii=False),
    ).lastrowid


def save(r):
    sql(
        "update records set body=? where id=?",
        json.dumps(
            {k: v for k, v in r.items() if k not in ("kind", "id")}, ensure_ascii=False
        ),
        r["id"],
    )


def account(login, password, role, name, **kw):
    i = add(
        "user", role=role, name=name, login=login, token=secrets.token_urlsafe(20), **kw
    )
    sql(
        "insert into auth values(?,?,?)",
        login.lower(),
        generate_password_hash(password),
        i,
    )
    return i


def seed(demo=False):
    sql(
        "create table if not exists records(id integer primary key autoincrement,kind text,body text)"
    )
    sql(
        "create table if not exists auth(login text primary key,pw text,uid integer unique)"
    )
    sql(
        "create table if not exists files(id integer primary key,filename text,content blob)"
    )
    sql(
        "create table if not exists portraits(uid integer primary key, image blob not null)"
    )
    db().commit()
    if sql("select 1 from auth").fetchone():
        # Older versions recorded successful self-service changes in the audit log.
        users = records()
        changed = {
            r["owner"]
            for r in users.values()
            if r["kind"] == "audit" and r.get("title") == "password"
        }
        for u in users.values():
            if (
                u["kind"] == "user"
                and u["id"] in changed
                and "password_version" not in u
            ):
                u["password_version"] = 1
                save(u)
        db().commit()
        return
    if not demo:
        print(
            "Create a private password for admin (at least 12 characters). Input is hidden."
        )
        while True:
            password = getpass.getpass("New admin password: ")
            if len(password.strip()) >= 12 and password == getpass.getpass(
                "Repeat password: "
            ):
                break
            print("Too short or passwords do not match. Try again.")
        account("admin", password, "admin", "مدير المدرسة", scope="all")
        add(
            "settings",
            title="مدرستي",
            term="الفصل الدراسي الأول",
            year=str(date.today().year),
            target=10,
            deadline=day(30),
            passmark=50,
            week=3,
            daily=1,
            hw=2,
            final=50,
        )
        db().commit()
        return
    pw = "Madar123!"
    admin = account("admin", pw, "admin", "مريم عادل", scope="all")
    t = account(
        "teacher",
        pw,
        "teacher",
        "أحمد منصور",
        subject="الرياضيات",
        groups=["1/أ", "1/ب"],
    )
    p = account("parent", pw, "parent", "ماهر علي")
    s = account("student", pw, "student", "محمد ماهر", group="1/أ", parent=p)
    t2 = account(
        "english",
        pw,
        "teacher",
        "سلمى هشام",
        subject="الإنجليزية",
        groups=["1/أ", "1/ب"],
    )
    for group in ["1/أ", "1/ب", "2/أ"]:
        add("class", group=group, title="الصف " + group, capacity=30, room=group)
    add(
        "settings",
        title="مدارس الأفق",
        term="الفصل الدراسي الأول",
        year="2026 / 2027",
        target=10,
        deadline=day(30),
        passmark=50,
        week=3,
        daily=1,
        hw=2,
        final=50,
    )
    for teacher, subject in [(t, "الرياضيات"), (t2, "الإنجليزية")]:
        add("subject", title=subject, grade="1", total=100, passmark=50)
    for j, name in enumerate(
        [
            "محمد ماهر",
            "ليلى ماهر",
            "نور حسن",
            "عمر سامح",
            "ملك كريم",
            "علي خالد",
            "ياسمين عادل",
        ]
    ):
        group = "1/أ" if j % 2 == 0 else "1/ب"
        u = (
            s
            if not j
            else account(
                "s" + str(j),
                pw,
                "student",
                name,
                group=group,
                parent=p if j == 1 else 0,
            )
        )
        for k in range(10):
            d = day(-k - 1)
            if (
                date.fromisoformat(d).weekday() < 4
                or date.fromisoformat(d).weekday() == 6
            ):
                add(
                    "attendance",
                    student=u,
                    date=d,
                    status="حاضر" if k != j + 2 else "غائب",
                    at=d + "T10:00",
                )
        for k, lesson in enumerate(
            ["الجبر", "الهندسة", "الإحصاء", "المعادلات", "القراءة"]
        ):
            a = t if k < 4 else t2
            score = [
                [90, 65, 95, 85, 90],
                [80, 90, 85, 75, 85],
                [40, 50, 30, 60, 65],
                [100, 90, 95, 95, 85],
                [75, 60, 70, 65, 55],
                [45, 30, 50, 35, 90],
                [95, 100, 95, 100, 90],
            ][j][k]
            add(
                "grade",
                student=u,
                owner=a,
                subject="الرياضيات" if a == t else "الإنجليزية",
                lesson=lesson,
                title="تقييم " + lesson,
                type="كويز",
                score=score,
                published=True,
                at=day(-15 + k * 3) + "T11:00",
            )
    for d in range(5):
        for j, a in enumerate([t, t2]):
            add(
                "slot",
                owner=a,
                group="1/أ",
                weekday=d,
                start=f"0{8+j}:00",
                end=f"0{8+j}:45",
                room="١٠٢",
                title="الرياضيات" if a == t else "الإنجليزية",
            )
    for n in range(2, 8):
        add(
            "question",
            title=f"إذا كان س + {n} = {2*n}، فما قيمة س؟",
            choices="|".join(str(n + i) for i in [-1, 0, 1]),
            answer=str(n),
            lesson="المعادلات",
            unit="الجبر",
            subject="الرياضيات",
            owner=t,
            grade="1",
            level="متوسط",
            explain=f"اطرح {n} من الطرفين.",
        )
    for title, choices, answer, lesson in [
        ("إذا كان ٢س = ١٤، فما قيمة س؟", "٥|٦|٧|٨", "٧", "الجبر"),
        ("ما مجموع زوايا المثلث؟", "٩٠|١٨٠|٣٦٠", "١٨٠", "الهندسة"),
        ("ما ناتج ٣²؟", "٦|٩|١٢", "٩", "الجبر"),
    ]:
        add(
            "question",
            title=title,
            choices=choices,
            answer=answer,
            lesson=lesson,
            subject="الرياضيات",
            owner=t,
            grade="1",
            level="متوسط",
            explain="الإجابة الصحيحة هي " + answer,
        )
    for kind, title in [
        ("quiz", "اختبار قصير في الرياضيات"),
        ("homework", "تدريبات على المعادلات"),
    ]:
        add(
            kind,
            group="1/أ",
            owner=t,
            subject="الرياضيات",
            title=title,
            lesson="الجبر",
            text="اكتب خطوات الحل بالتفصيل." if kind == "homework" else "",
            questions=(
                [r["id"] for r in records().values() if r["kind"] == "question"][-3:]
                if kind == "quiz"
                else []
            ),
            due=day(5) + "T21:00",
            minutes=15,
            tries=1,
            variants=1,
            release="فوري",
        )
    add(
        "notice",
        title="أسبوع العلوم والابتكار",
        text="التسجيل في معرض المشروعات متاح حتى نهاية الأسبوع.",
        owner=admin,
    )
    add("fee", student=s, title="القسط الأول", amount=4500, date=day(12))
    add("payment", student=s, title="دفعة أولى", amount=3000, date=day())
    add(
        "material",
        owner=t,
        title="ملخص قوانين الجبر",
        text="مربع مجموع عددين = مربع الأول + ضعف حاصل ضربهما + مربع الثاني.",
        group="1/أ",
        subject="الرياضيات",
    )
    # Example history for a newly created demonstration school only.
    demo = records().values()
    learner = next(u["id"] for u in demo if u.get("login") == "s2")
    bank = [q for q in demo if q["kind"] == "question"][-3:]
    for j, (index, response) in enumerate(
        [(0, "٥"), (1, "٩٠"), (2, "٦"), (1, "١٨٠"), (0, "٦")]
    ):
        q = bank[index]
        add(
            "practice",
            student=learner,
            owner=t,
            question=q["id"],
            subject=q["subject"],
            lesson=q["lesson"],
            correct=response == q["answer"],
            response=response,
            at=day(j - 5) + "T09:30",
        )
    db().commit()


def require(ok, msg="غير مسموح بهذا الإجراء"):
    if not ok:
        abort(400, description=msg)


@app.errorhandler(400)
def bad(e):
    return jsonify(error=e.description), 400


@app.errorhandler(ValueError)
@app.errorhandler(TypeError)
@app.errorhandler(KeyError)
@app.errorhandler(sqlite3.IntegrityError)
def invalid(e):
    return jsonify(error="راجع البيانات واسم الدخول والقيم المطلوبة"), 400


@app.before_request
def protect():
    require(request.host.split(":")[0] in ("127.0.0.1", "localhost"))
    if request.method == "POST":
        require(request.headers.get("X-Madar") == "1")


@app.after_request
def headers(resp):
    resp.headers.update(
        {
            "Cache-Control": "no-store",
            "X-Content-Type-Options": "nosniff",
            "X-Frame-Options": "DENY",
            "Content-Security-Policy": "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; object-src 'none'; base-uri 'none'",
        }
    )
    return resp


@app.route("/")
def home():
    return app.send_static_file("index.html")


@app.post("/apply")
def apply():
    d = request.json
    require(
        all(
            isinstance(d.get(k), str) and 0 < len(d[k].strip()) <= 300
            for k in ("title", "group", "text")
        )
    )
    add(
        "application",
        title=d["title"],
        group=d["group"],
        text=d["text"],
        status="قيد المراجعة",
    )
    db().commit()
    return jsonify(ok=True)


def reset_expired(u):
    return "reset_until" in u and time.time() >= u["reset_until"]


@app.post("/reset-password")
def reset_password():
    sql("begin immediate")
    load()
    require(access("user"), "إصدار كلمة مؤقتة متاح لمدير النظام فقط")
    d = request.json
    target_id = d.get("id")
    require(type(target_id) is int and target_id != g.uid)
    u = g.rows.get(target_id, {})
    require(u.get("kind") == "user" and not u.get("disabled"), "اختر حسابًا نشطًا")
    require(d.get("verified") is True, "أكد مراجعة هوية صاحب الحساب")
    require(
        isinstance(d.get("adminPassword"), str)
        and check_password_hash(
            sql("select pw from auth where uid=?", g.uid).fetchone()[0],
            d["adminPassword"],
        ),
        "راجع كلمة مرور حساب الإدارة",
    )
    temporary = "".join(
        secrets.choice("ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789")
        for _ in range(16)
    )
    sql(
        "update auth set pw=? where uid=?", generate_password_hash(temporary), target_id
    )
    u["password_version"] = u.get("password_version", 0) + 1
    u["reset_until"] = int(time.time()) + 86400
    save(u)
    add(
        "audit",
        owner=g.uid,
        title="resetPassword",
        text=f"حساب رقم {target_id} • {u['login']}",
    )
    db().commit()
    notify_changes()
    return jsonify(temporary=temporary, expires=u["reset_until"])


def first_login(u):
    if "reset_until" in u:
        return True
    return u["role"] in ("student", "teacher", "parent") and not u.get(
        "password_version"
    )


def set_password(u, new):
    require(
        isinstance(new, str) and len(new.strip()) >= 8,
        "اكتب كلمة مرور من ٨ أحرف على الأقل",
    )
    old_hash = sql("select pw from auth where uid=?", u["id"]).fetchone()[0]
    require(
        not check_password_hash(old_hash, new),
        "اختار كلمة مرور مختلفة عن الكلمة الحالية",
    )
    sql("update auth set pw=? where uid=?", generate_password_hash(new), u["id"])
    u["password_version"] = u.get("password_version", 0) + 1
    u.pop("reset_until", None)
    save(u)
    session.clear()
    session.update(
        id=u["id"], epoch=u.get("session_epoch", 0), version=u["password_version"]
    )


def session_user(users):
    u = users.get(session.get("id"))
    if (
        not u
        or u.get("disabled")
        or reset_expired(u)
        or session.get("version") != u.get("password_version", 0)
        or session.get("epoch", 0) != u.get("session_epoch", 0)
    ):
        session.clear()
        abort(401)
    return u


@app.post("/first-password")
def first_password():
    sql("begin immediate")
    u = session_user(records())
    require(first_login(u))
    d = request.json
    require(d.get("password") == d.get("confirm"), "تأكيد كلمة المرور غير مطابق")
    set_password(u, d.get("password"))
    add("audit", owner=u["id"], title="password", text="تغيير كلمة المرور المؤقتة")
    db().commit()
    return jsonify(ok=True)


# Local single-process limit. Reserve a slot before checking the hash.
_login_lock = threading.Lock()
_login_trials = {}


@app.post("/login")
def login():
    payload = request.get_json()
    require(isinstance(payload, dict))
    name, password = payload.get("login"), payload.get("password")
    require(isinstance(name, str) and isinstance(password, str))
    name = name.strip().lower()
    key = (request.remote_addr, hashlib.sha256(name.encode()).digest())
    marker = object()
    with _login_lock:
        now = time.monotonic()
        for k, attempts in list(_login_trials.items()):
            while attempts and attempts[0][0] <= now - 300:
                attempts.pop(0)
            if not attempts:
                del _login_trials[k]
        attempts = _login_trials.get(key, [])
        if len(attempts) >= 5 or (not attempts and len(_login_trials) >= 2048):
            wait = int(300 - (now - attempts[0][0])) + 1 if attempts else 300
            return jsonify(error=f"محاولات كثيرة. حاول بعد {wait} ثانية."), 429, {"Retry-After": str(wait)}
        _login_trials.setdefault(key, []).append((now, marker))
    sql("begin")
    r = sql("select * from auth where login=?", name).fetchone()
    require(
        r
        and check_password_hash(r["pw"], password)
        and not records()[r["uid"]].get("disabled"),
        "تحقق من بيانات الدخول أو حالة الحساب",
    )
    with _login_lock:
        attempts = _login_trials.get(key, [])
        for i, (_, token) in enumerate(attempts):
            if token is marker:
                del attempts[:i + 1]
                if not attempts:
                    del _login_trials[key]
                break
    session.clear()
    u = records()[r["uid"]]
    require(
        not reset_expired(u),
        "انتهت صلاحية كلمة المرور المؤقتة. تواصل مع الإدارة لإصدار كلمة جديدة.",
    )
    session.update(
        id=u["id"],
        epoch=u.get("session_epoch", 0),
        version=u.get("password_version", 0),
    )
    return jsonify(ok=True, firstLogin=first_login(u))


@app.post("/logout")
def logout():
    session.clear()
    return jsonify(ok=True)


def allof(kind):
    return [r for r in g.rows.values() if r["kind"] == kind]


def group(u):
    return u.get("group", "")


def year(u):
    return group(u).split("/")[0]


def assigned_classes(subject):
    grades = {item["grade"] for item in allof("subject") if item["title"] == subject}
    return {group(room) for room in allof("class") if year(room) in grades}


def teaches(t, s):
    return (
        t.get("role") == "teacher"
        and s.get("role") == "student"
        and group(s) in t.get("groups", [])
    )


def load():
    g.rows = records()
    g.me = session_user(g.rows)
    if first_login(g.me):
        abort(
            app.response_class(
                json.dumps({"firstLogin": True}),
                status=403,
                mimetype="application/json",
            )
        )
    g.uid = g.me["id"]
    g.role = g.me["role"]
    g.cfg = allof("settings")[0]
    g.restricted = set()
    if g.role == "student":
        for quiz in allof("quiz"):
            if year(quiz) == year(g.me) and quiz["due"] > now():
                g.restricted.update(quiz["questions"])

    g.students = [
        s for s in allof("user") if s["role"] == "student" and not s.get("disabled")
    ]
    g.mine = [
        s
        for s in g.students
        if (g.role == "admin" and g.me.get("scope") not in ("staff",))
        or (g.role == "teacher" and teaches(g.me, s))
        or (g.role == "parent" and s.get("parent") == g.uid)
        or s["id"] == g.uid
    ]
    g.ids = {s["id"] for s in g.mine}
    g.groups = (
        {group(s) for s in g.mine} if g.role != "teacher" else set(g.me["groups"])
    )


scopes = {
    "finance": "fee payment discount expense salary",
    "students": "class attendance excuse application bus",
    "exams": "grade exam quiz question attempt subject",
    "staff": "staffday",
    "supervisor": "behavior complaint",
    "clinic": "clinic",
}


def access(k):
    return g.role == "admin" and (
        g.me.get("scope") == "all" or k in scopes.get(g.me.get("scope"), "").split()
    )


def contact(u):
    if u.get("kind") != "user" or u.get("disabled") or u["id"] == g.uid:
        return False
    if "admin" in (g.role, u["role"]):
        return True
    if g.role == "teacher":
        return u["id"] in g.ids or any(s.get("parent") == u["id"] for s in g.mine)
    return any(teaches(u, s) for s in g.mine)


def applicable(r, s):
    return (
        (not group(r) or group(r) == group(s))
        and (not r.get("student") or r["student"] == s["id"])
        and (not r.get("grade") or r["grade"] == year(s))
    )


def points(s):
    i = s["id"]
    ledger = []
    weeks = {}
    for r in g.by.get(i, []):
        k = r["kind"]
        n = 0
        label = r.get("title", "")
        d = r.get("date") or r["at"][:10]
        if k == "bonus":
            n = r["amount"]
        if k == "adjust":
            n = r["amount"]
        if k == "attendance" and r["status"] == "حاضر":
            label = "حضور"
            n = g.cfg["daily"]
            dt = date.fromisoformat(d)
            w = dt - timedelta(days=(dt.weekday() + 1) % 7)
            if dt.weekday() not in (4, 5):
                weeks.setdefault(w, set()).add(d)
        if k == "grade" and r.get("published"):
            m = r["score"]
            if r["type"] == "فاينل":
                n = round(m * g.cfg["final"] / 100)
            if r["type"] == "كويز":
                n = next(
                    v
                    for a, v in [(100, 10), (90, 8), (80, 6), (70, 4), (50, 2), (0, 0)]
                    if m >= a
                )
        if k == "submission" and r.get("valid"):
            n = g.cfg["hw"]
        if k == "practice" and r.get("reward"):
            n = 1
            label = "تدريب بنك الأسئلة"
        if n:
            ledger.append([d, label, n])
    for w, days in weeks.items():
        if len(days) == 5:
            ledger.append([max(days), "أسبوع كامل", g.cfg["week"]])
    return sorted(ledger, reverse=True)


def visible(r):
    k = r["kind"]
    i = r.get("student")
    own = r.get("owner") == g.uid
    if k == "user":
        return False
    if k == "question" and r.get("private") and g.role == "student":
        return False
    if k == "message":
        return own or r["to"] == g.uid
    if k == "settings":
        return True
    if k == "notice":
        return access(k) or (
            r.get("start", "") <= now()
            and (not group(r) or group(r) in g.groups)
            and r.get("audience", "") in ("", g.role)
        )
    if k in ("complaint", "meeting", "excuse"):
        if g.role in ("parent", "teacher") and i and i not in g.ids:
            return False
        return access(k) or own or r.get("to") == g.uid
    if g.role == "admin":
        return access(k) or (k == "class" and access("exam"))
    if k == "clinic":
        return False
    if k == "quota":
        return g.role == "teacher" and own and r.get("subject") == g.me["subject"]
    if k == "availability":
        return own or (g.role == "parent" and contact(g.rows[r["owner"]]))
    if k == "digest":
        return g.role == "parent" and i in g.ids and r.get("to") == g.uid
    if k == "practice" and g.role == "student" and r.get("question") in g.restricted:
        return False
    if k == "behavior" and g.role == "teacher":
        return own and i in g.ids
    if k == "subject":
        if g.role == "teacher":
            return r["title"] == g.me["subject"] and r["grade"] in {
                x.split("/")[0] for x in g.groups
            }
        return any(year(s) == r.get("grade") for s in g.mine)
    if k == "class":
        return group(r) in g.groups
    if k == "exam":
        return group(r) in g.groups
    if g.role == "teacher":
        if k not in {
            "quiz",
            "question",
            "homework",
            "material",
            "grade",
            "bonus",
            "attempt",
            "submission",
            "practice",
            "slot",
        }:
            return False
        if i and i not in g.ids:
            return False
        task = g.rows[r["task"]] if k in ("submission", "attempt") else r
        if task.get("owner") != g.uid:
            return False
        if group(task) and group(task) not in g.groups:
            return False
        if k == "slot":
            return r["title"] == g.me["subject"]
        if task.get("subject", g.me["subject"]) != g.me["subject"]:
            return False
        if k == "question" and r["grade"] not in {x.split("/")[0] for x in g.groups}:
            return False
        return True
    if k in ("slot", "material", "quiz", "homework"):
        return any(applicable(r, s) for s in g.mine)
    if k == "question":
        return (
            g.role == "student"
            and applicable(r, g.me)
            and not r.get("private")
            and r["id"] not in g.restricted
        )
    if i not in g.ids:
        return False
    if k == "grade":
        return r["published"]
    if k in ("fee", "discount", "payment", "behavior", "bus"):
        return g.role == "parent"
    return k in ("attendance", "bonus", "adjust", "submission", "practice") or (
        k == "attempt" and g.role == "student"
    )


def equivalent(value, key):
    def norm(t):
        return str(t).strip().translate(str.maketrans("٠١٢٣٤٥٦٧٨٩٫", "0123456789."))

    return bool(norm(value)) and norm(value) == norm(key)


def ready(task):
    return task.get("release") != "بعد الإغلاق" or now() > task["due"]


def booked(slot, ignore=0):
    return any(
        m["id"] != ignore
        and m.get("available") == slot["id"]
        and m["status"] not in ("مرفوض", "مغلق")
        for m in allof("meeting")
    )


def safe(r):
    a = r.copy()
    if r["kind"] == "availability":
        a["booked"] = booked(r)
    a.pop("snapshot", None)
    if g.role in ("student", "parent") and r["kind"] == "quiz":
        a["count"] = len(r.get("forms", [r["questions"]])[0])
        for field in ("forms", "questions"):
            a.pop(field, None)
    if g.role == "parent" and r["kind"] == "submission":
        for field in ("text", "file"):
            a.pop(field, None)
    if g.role in ("student", "parent"):
        a.pop("targets", None)
    if g.role == "student":
        if r["kind"] == "question":
            a["reserved"] = r["id"] in g.restricted
            for key in ["answer", "explain"]:
                a.pop(key, None)
        if r["kind"] == "attempt":
            a["paper"] = [
                {key: g.rows[q].get(key) for key in ("title", "choices", "id", "essay")}
                for q in r["order"]
            ]
            if not ready(g.rows[r["task"]]):
                a.pop("score", None)
                a.pop("feedback", None)
            if (
                r.get("done")
                and not r.get("pending")
                and ready(g.rows[r["task"]])
                and not g.restricted.intersection(r["order"])
            ):
                a["review"] = [
                    {key: g.rows[q].get(key) for key in ("title", "answer", "explain")}
                    for q in r["order"]
                ]
    return a


def diagnostic_events():
    """Expose completed objective responses only to their subject teacher."""
    if g.role != "teacher":
        return []
    evidence = []
    for r in g.rows.values():
        if (
            r.get("student") not in g.ids
            or r["kind"] not in ("attempt", "submission", "practice")
            or not visible(r)
        ):
            continue
        task = g.rows.get(r.get("task"), {})
        if r["kind"] == "attempt":
            if not r.get("done"):
                continue
            pairs = [(q, r["answers"].get(str(q), "")) for q in r["order"]]
        elif r["kind"] == "submission":
            if not r.get("valid") or not r.get("text", "").strip():
                continue
            lines = r["text"].splitlines()
            pairs = [
                (q, lines[j] if j < len(lines) else "")
                for j, q in enumerate(task.get("questions", []))
            ]
        else:
            pairs = [(r["question"], r.get("response"))]
        for q, value in pairs:
            question = g.rows.get(q, {})
            if (
                question.get("owner") != g.uid
                or question.get("essay")
                or question.get("subject") != g.me["subject"]
            ):
                continue
            snapshot = r.get("snapshot", question)
            answer = value.strip() if value is not None else None
            correct = (
                r["correct"]
                if r["kind"] == "practice"
                else equivalent(answer, snapshot["answer"])
            )
            evidence.append(
                dict(
                    student=r["student"],
                    question=q,
                    source=task.get("title", "تدريب بنك الأسئلة"),
                    kind=r["kind"],
                    at=r.get("finished", r["at"]),
                    lesson=r.get("lesson") or snapshot["lesson"],
                    unit=snapshot.get("unit", ""),
                    title=snapshot["title"],
                    expected=snapshot["answer"],
                    explain=snapshot.get("explain", ""),
                    response=answer,
                    result=(
                        "correct" if correct else "blank" if answer == "" else "wrong"
                    ),
                )
            )
    return sorted(evidence, key=lambda e: e["at"])


def may_view_portrait(uid):
    u = g.rows.get(uid, {})
    return u.get("role") == "student" and (
        access("user") or (g.role in ("parent", "student", "teacher") and uid in g.ids)
    )


@app.get("/portrait/<int:uid>")
def portrait(uid):
    load()
    if uid != 0 and not may_view_portrait(uid):
        abort(404)
    row = sql("select image from portraits where uid=?", uid).fetchone()
    if not row:
        abort(404)
    return app.response_class(
        row["image"],
        mimetype="image/jpeg",
        headers={"Cross-Origin-Resource-Policy": "same-origin"},
    )


def upload_portrait(logo=False):
    file = request.files.get("file")
    require(file is not None, "اختر صورة أولاً")
    limit = 5 * 1024 * 1024
    raw = file.read(limit + 1)
    require(0 < len(raw) <= limit, "الحد الأقصى للصورة ٥ ميجابايت")
    try:
        with Image.open(io.BytesIO(raw), formats=["JPEG", "PNG", "WEBP"]) as image:
            require(
                image.width * image.height <= 24000000 and not image.is_animated,
                "اختر صورة ثابتة حتى ٢٤ ميجابكسل",
            )
            image.thumbnail((512, 512))
            pixels = ImageOps.exif_transpose(image).convert("RGBA")
            clean = Image.new("RGB", pixels.size, "white")
            clean.paste(pixels, mask=pixels.getchannel("A"))
            output = io.BytesIO()
            clean.save(output, format="JPEG", quality=89)
    except (
        Image.DecompressionBombError,
        OSError,
        ValueError,
        SyntaxError,
        OverflowError,
    ):
        abort(400, description="اختر صورة سليمة بصيغة JPG أو PNG أو WebP")
    sql(
        "insert or replace into portraits values(?,?)",
        0 if logo else g.uid,
        output.getvalue(),
    )


def state():
    g.by = {}
    for r in g.rows.values():
        g.by.setdefault(r.get("student"), []).append(r)
    users = []
    for u in allof("user"):
        if u == g.me or access("user") or u["id"] in g.ids or contact(u):
            keys = "id role name subject groups".split()
            if may_view_portrait(u["id"]):
                keys.append("portrait")
            if u == g.me or access("user") or u["id"] in g.ids:
                keys += "group".split()
                if u == g.me or access("user"):
                    keys += "parent login scope disabled".split()
                elif g.role == "teacher":
                    keys.append("parent")
            users.append(dict({k: u[k] for k in keys if k in u}, contact=contact(u)))
    ranks = []
    avg = {}
    if g.role in ("student", "parent") or access("user"):
        for s in g.students:
            if g.role != "admin" and not any(year(s) == year(c) for c in g.mine):
                continue
            i = s["id"]
            ledger = points(s)
            avg.setdefault(group(s), []).extend(
                r["score"]
                for r in g.by.get(i, [])
                if r["kind"] == "grade" and r["published"]
            )
            ranks.append(
                dict(
                    id=i if i in g.ids else 0,
                    name=(
                        s["name"]
                        if i in g.ids
                        else ("طالب " + str(i) if g.role == "student" else "")
                    ),
                    grade=year(s),
                    ledger=ledger if i in g.ids else [],
                    totals=[
                        sum(n for d, l, n in ledger if d >= cut)
                        for cut in [
                            "",
                            day(-6),
                            day(-29),
                            g.cfg.get("termstart", ""),
                            day()[:4],
                        ]
                    ],
                )
            )
    return dict(
        me=next(u for u in users if u["id"] == g.uid),
        users=users,
        rows=[safe(r) for r in g.rows.values() if visible(r)],
        ranks=ranks,
        evidence=diagnostic_events(),
        avg={
            k: round(sum(v) / len(v), 1) for k, v in avg.items() if v and k in g.groups
        },
        today=day(),
    )


@app.get("/data")
def data():
    load()
    return jsonify(state())


@app.get("/qr/<int:i>")
def qr(i):
    load()
    require(access("attendance") or i == g.uid)
    stream = io.BytesIO()
    qrcode.make(g.rows[i]["token"], image_factory=qrcode.image.svg.SvgPathImage).save(
        stream
    )
    return app.response_class(stream.getvalue(), mimetype="image/svg+xml")


@app.get("/file/<int:i>")
def file(i):
    load()
    require(
        visible(g.rows[i])
        and not (g.role == "parent" and g.rows[i]["kind"] == "submission")
    )
    r = sql("select * from files where id=?", i).fetchone()
    require(r)
    return send_file(
        io.BytesIO(r["content"]), download_name=r["filename"], as_attachment=True
    )


# Only a change signal is streamed. The regular authenticated state endpoint
# remains responsible for filtering records on every refresh.
changes = threading.Condition()
revision = 0


def notify_changes():
    global revision
    with changes:
        revision += 1
        changes.notify_all()


@app.get("/events")
def events():
    load()

    def stream():
        seen = revision
        yield "retry: 3000\n\n"
        for _ in range(120):
            with changes:
                changed = changes.wait_for(lambda: revision != seen, timeout=20)
                seen = revision
            yield "data: refresh\n\n" if changed else ": pulse\n\n"

    return app.response_class(
        stream(), mimetype="text/event-stream", headers={"X-Accel-Buffering": "no"}
    )


@app.post("/year-copy")
def year_copy():
    """Build a separate school year. Do not modify the running database."""
    load()
    require(access("settings"))
    d = request.json
    require(
        check_password_hash(
            sql("select pw from auth where uid=?", g.uid).fetchone()[0], d["password"]
        ),
        "راجع كلمة مرور الإدارة",
    )
    year_name = d["year"].strip()
    require(year_name and year_name != g.cfg["year"], "اكتب اسم العام الدراسي الجديد")
    start = date.fromisoformat(d["start"])
    destinations = d["destinations"]
    capacity = {group(c): c["capacity"] for c in allof("class")}
    require(
        all(destinations.get(key) in capacity for key in capacity), "راجع توزيع الفصول"
    )
    target = sqlite3.connect(":memory:")
    try:
        db().backup(target)
        keep = ("user", "settings", "class", "subject", "question", "inventory")
        target.execute("delete from files")
        target.execute("delete from records where kind not in (?,?,?,?,?,?)", keep)
        for i, kind, raw in target.execute(
            "select id,kind,body from records"
        ).fetchall():
            data = json.loads(raw)
            if kind == "user" and data["role"] == "student":
                room = destinations[group(data)]
                capacity[room] -= 1
                require(capacity[room] >= 0, "عدد الطلاب أكبر من سعة الفصل " + room)
                data["group"] = room
            elif kind == "settings":
                data.update(
                    year=year_name,
                    term="الفصل الدراسي الأول",
                    termstart=str(start),
                    deadline=str(start + timedelta(days=30)),
                    locked=False,
                )
            elif kind == "question" and data.get("private"):
                target.execute("delete from records where id=?", (i,))
                continue
            elif kind == "inventory":
                data.pop("changes", None)
            else:
                continue
            target.execute(
                "update records set body=? where id=?",
                (json.dumps(data, ensure_ascii=False), i),
            )
        target.commit()
        target.execute("vacuum")
        output = target.serialize()
    finally:
        target.close()
    add("audit", owner=g.uid, title="تجهيز عام جديد", text=year_name)
    db().commit()
    return send_file(
        io.BytesIO(output), download_name="Madar-New-Year.sqlite", as_attachment=True
    )


@app.get("/backup")
def backup():
    load()
    require(access("settings"))
    target = sqlite3.connect(":memory:")
    db().backup(target)
    return send_file(
        io.BytesIO(target.serialize()),
        download_name="Madar-" + day() + ".sqlite",
        as_attachment=True,
    )


@app.get("/excel/<kind>")
def excel(kind):
    load()
    require(
        access(kind)
        and kind not in ("message", "user")
        or access("user")
        and kind == "user"
    )
    book = openpyxl.Workbook()
    sheet = book.active
    rows = [
        {k: str(v) for k, v in r.items() if k != "token"}
        for r in allof(kind)
        if kind != "message"
    ]
    keys = list(dict.fromkeys(k for r in rows for k in r))
    for index, row in enumerate(
        [keys] + [[r.get(k, "") for k in keys] for r in rows], 1
    ):
        for col, v in enumerate(row, 1):
            c = sheet.cell(index, col, v)
            c.data_type = "s"
    stream = io.BytesIO()
    book.save(stream)
    stream.seek(0)
    return send_file(stream, download_name=kind + ".xlsx", as_attachment=True)


fields = {
    "class": "group room capacity title",
    "subject": "title grade total passmark text",
    "slot": "group owner weekday start end room title",
    "exam": "group title date start room",
    "fee": "student title amount date",
    "payment": "student title amount date",
    "expense": "title amount date",
    "salary": "owner title amount date",
    "discount": "student title amount date",
    "bus": "student title text date",
    "clinic": "student title text date",
    "inventory": "title amount text",
    "application": "title text group",
    "behavior": "student title text date",
    "adjust": "student title amount",
    "notice": "title text start audience group",
    "attendance": "student date status",
    "staffday": "owner date status",
    "question": "title lesson grade choices answer level explain unit",
    "homework": "title group student text due lesson late",
    "quiz": "title group questions due start lesson minutes tries variants release",
    "material": "title group text",
    "grade": "student title lesson type score",
    "bonus": "student title amount",
    "submission": "task text",
    "message": "to text",
    "complaint": "title text",
    "meeting": "student to date start text",
    "excuse": "student date text",
}


def putfile(i):
    f = request.files.get("file")
    if f and f.filename:
        b = f.read()
        require(
            b
            and len(b) <= 5242880
            and f.filename.lower().endswith(
                (".png", ".jpg", ".jpeg", ".pdf", ".docx", ".xlsx", ".webp")
            ),
            "صيغة الملف غير مدعومة",
        )
        sql("insert or replace into files values(?,?,?)", i, Path(f.filename).name, b)
        r = records()[i]
        r["file"] = Path(f.filename).name
        save(r)


def check_room(room, n=1):
    target = next((x for x in allof("class") if group(x) == room), None)
    require(
        target
        and sum(
            u.get("role") == "student" and group(u) == room for u in records().values()
        )
        + n
        <= target["capacity"],
        "لا توجد أماكن كافية في الفصل",
    )


def schedule(a):
    require(a["start"] < a["end"])
    t = g.rows[a["owner"]]
    require(
        t.get("role") == "teacher"
        and not t.get("disabled")
        and group(a) in t.get("groups", []),
        "الفصل ليس ضمن تكليف المدرس",
    )
    a["title"] = t["subject"]
    require(
        not any(
            r["weekday"] == a["weekday"]
            and a["start"] < r["end"]
            and a["end"] > r["start"]
            and (
                r["owner"] == a["owner"]
                or r["room"] == a["room"]
                or group(r) == group(a)
            )
            for r in allof("slot")
        ),
        "يوجد تعارض في المدرس أو الفصل أو القاعة",
    )
    add("slot", **a)
    g.rows = records()


def mark(task, student, score):
    prev = next(
        (
            r
            for r in allof("grade")
            if r.get("task") == task["id"] and r["student"] == student
        ),
        None,
    )
    if prev:
        prev["score"] = max(score, prev["score"])
        save(prev)
    else:
        add(
            "grade",
            owner=task["owner"],
            task=task["id"],
            student=student,
            subject=task["subject"],
            lesson=task["lesson"],
            score=score,
            type="كويز",
            title=task["title"],
            published=ready(task),
        )


def act(k, d):
    uid = g.uid
    role = g.role
    r = g.rows.get(d.get("id"), {})
    if k in ("schoolLogo", "clearLogo"):
        require(access("settings"))
        if k == "clearLogo":
            sql("delete from portraits where uid=0")
            g.cfg.pop("logo", None)
        else:
            upload_portrait(logo=True)
            g.cfg["logo"] = secrets.token_hex(6)
        save(g.cfg)
        return
    if k in ("portrait", "deletePortrait"):
        require(role == "student" and d.get("id", uid) == uid)
        if k == "portrait":
            upload_portrait()
            g.me["portrait"] = secrets.token_hex(8)
        else:
            sql("delete from portraits where uid=?", uid)
            g.me.pop("portrait", None)
        save(g.me)
        return
    if k == "password":
        require(
            check_password_hash(
                sql("select pw from auth where uid=?", uid).fetchone()[0], d["old"]
            ),
            "راجع كلمة المرور الحالية",
        )
        set_password(g.me, d["password"])
        return
    if k == "weights":
        require(access("settings"))
        weights = {x: d[x] for x in ("كويز", "تقييم", "ميدتيرم", "فاينل")}
        require(
            all(type(n) == int and 0 <= n <= 100 for n in weights.values())
            and sum(weights.values()) == 100,
            "مجموع الأوزان يجب أن يساوي ١٠٠",
        )
        g.cfg["weights"] = weights
        save(g.cfg)
        return
    if k == "settings":
        require(access(k))
        if "title" in d:
            require(d["title"].strip(), "اسم المدرسة مطلوب")
        if "passmark" in d:
            require(0 <= d["passmark"] <= 100)
        if "locked" in d:
            require(type(d["locked"]) == bool)
        for (
            key
        ) in "title year term target deadline passmark week daily hw final locked termstart".split():
            if key in d:
                if key in ("week", "daily", "target", "passmark", "hw", "final"):
                    require(0 <= d[key] <= 1000)
                g.cfg[key] = d[key]
        save(g.cfg)
        return
    if k in ("user", "edit", "disable", "import"):
        require(
            access("user"), "إنشاء الحسابات وتعديل التكليفات من صلاحيات مدير النظام فقط"
        )
        if k == "import":
            try:
                book = openpyxl.load_workbook(request.files["file"], read_only=True)
                records_in = list(
                    book.active.iter_rows(min_row=2, max_col=5, values_only=True)
                )
                book.close()
            except Exception:
                abort(400, description="اختر ملف Excel صالحًا حسب النموذج")
            require(records_in, "ملف الطلاب فارغ")
            for login, name, room, parent, pw in records_in:
                require(
                    all(
                        x is not None and str(x).strip()
                        for x in (login, name, room, pw)
                    ),
                    "راجع صفوف ملف الطلاب",
                )
                act(
                    "user",
                    dict(
                        login=str(login),
                        name=str(name),
                        group=str(room),
                        parent=int(parent or 0),
                        verified=d.get("verified") is True,
                        password=str(pw),
                        role="student",
                    ),
                )
            return
        if k == "disable":
            require(r.get("kind") == "user" and uid != r["id"])
            r["disabled"] = not r.get("disabled")
            r["session_epoch"] = r.get("session_epoch", 0) + 1
            save(r)
            return
        new = k == "user"
        if not new:
            require(r.get("kind") == "user")
        v = d["role"] if new else r["role"]
        require(isinstance(d.get("name"), str) and d["name"].strip(), "الاسم مطلوب")
        data = {"name": d["name"]}
        if v == "teacher":
            require(
                isinstance(d["groups"], list) and d["groups"],
                "اختر فصلاً واحدًا على الأقل",
            )
            rooms = d["groups"]
            allowed = assigned_classes(d.get("subject"))
            require(
                allowed
                and all(isinstance(room, str) and room in allowed for room in rooms),
                "اختر مادة مسجلة وفصولًا تُدرّس فيها هذه المادة",
            )
            data.update(subject=d["subject"], groups=list(dict.fromkeys(rooms)))
        elif v == "student":
            require(
                any(group(d) == group(c) for c in allof("class")),
                "اختر فصلًا مسجلًا في المدرسة",
            )
            if new or group(r) != group(d):
                check_room(group(d))
            old_parent = 0 if new else r.get("parent", 0)
            parent_id = d.get("parent", old_parent)
            require(type(parent_id) is int)
            if old_parent != parent_id:
                require(
                    g.role == "admin"
                    and g.me.get("scope") == "all"
                    and d.get("verified") is True,
                    "لازم مدير النظام يؤكد مراجعة هوية ولي الأمر وصلة القرابة",
                )
                guardian = g.rows.get(parent_id, {})
                require(
                    not parent_id
                    or (
                        guardian.get("kind") == "user"
                        and guardian.get("role") == "parent"
                        and not guardian.get("disabled")
                    ),
                    "اختر حساب ولي أمر نشط",
                )
            data.update(group=group(d), parent=parent_id)
        elif v == "admin":
            require(d["scope"] in scopes or d["scope"] == "all")
            require(
                new or uid != r["id"] or d["scope"] == "all",
                "لا يمكنك سحب صلاحيات حسابك الحالي",
            )
            data.update(scope=d["scope"])
        else:
            require(v == "parent")

        def assignment(u):
            if v == "teacher":
                return u.get("subject", "") + " • " + ", ".join(u.get("groups", []))
            return group(u)

        previous = "غير مسجل" if new else assignment(r)
        if new:
            require(
                len(d["password"]) >= 8 and d["login"].strip(),
                "أدخل كودًا وكلمة مرور من ٨ أحرف على الأقل",
            )
            account_id = account(d["login"].strip(), d["password"], v, **data)
        else:
            account_id = r["id"]
            r.update(data)
            save(r)
        if v in ("teacher", "student") and previous != assignment(data):
            add(
                "audit",
                owner=uid,
                title="تكليف مدرس" if v == "teacher" else "تسكين طالب",
                text=f"حساب {account_id} • {previous} ← {assignment(data)}",
            )
        if v == "student" and old_parent != parent_id:
            add(
                "audit",
                owner=uid,
                title="تغيير ربط ولي الأمر",
                text=f"طالب {account_id} • السابق {old_parent or 'بدون ربط'} • الجديد {parent_id or 'بدون ربط'}",
            )
        return
    if k == "scan":
        require(access("attendance"))
        s = next((s for s in g.students if s["token"] == d["token"]), None)
        require(s, "الكود غير معروف")
        return act("attendance", dict(date=day(), student=s["id"], status="حاضر"))
    if k == "generate":
        require(access("slot"))
        for t in allof("user"):
            if t["role"] != "teacher" or t.get("disabled"):
                continue
            for room in t["groups"]:
                n = int(d["count"])
                require(1 <= n <= 25)
                for h in range(8, 14):
                    for w in range(5):
                        if not n:
                            break
                        try:
                            schedule(
                                dict(
                                    owner=t["id"],
                                    group=room,
                                    weekday=w,
                                    start=f"{h:02}:00",
                                    end=f"{h:02}:45",
                                    room=room,
                                    title=t["subject"],
                                )
                            )
                        except Exception as e:
                            if getattr(e, "code", 0) == 400:
                                continue
                            raise
                        n -= 1
                require(n == 0, "مفيش أماكن كفاية، قلّل الحصص المطلوبة")
        return
    if k == "remove":
        require(
            r.get("kind") in ("slot", "exam", "notice", "class", "inventory")
            and access(r["kind"])
        )
        if r["kind"] == "class":
            require(
                not any(group(r) in x.get("groups", []) for x in allof("user")),
                "عدّل تكليف المدرسين قبل حذف الفصل",
            )
            require(
                not any(group(x) == group(r) for x in allof("user")),
                "انقل طلاب الفصل أولاً",
            )
        sql("delete from records where id=?", r["id"])
        return
    if k == "essaymark":
        require(
            role == "teacher"
            and r.get("kind") == "attempt"
            and visible(r)
            and r.get("pending")
            and not g.cfg.get("locked")
        )
        task = g.rows[r["task"]]
        require(0 <= d["score"] <= 100)
        r.update(score=d["score"], pending=False, feedback=d.get("feedback", ""))
        save(r)
        mark(task, r["student"], d["score"])
        return
    if k == "drill":
        require(
            role == "student"
            and isinstance(d.get("responses"), list)
            and 1 <= len(d["responses"]) <= 50
        )
        results = []
        for entry in d["responses"]:
            results.append(act("practice", entry))
            g.rows = records()
        return dict(results=results)
    if k == "quota":
        require(access("user"))
        t = g.rows[d["owner"]]
        require(
            t.get("role") == "teacher"
            and d["grade"] in {x.split("/")[0] for x in t["groups"]}
        )
        require(
            type(d["target"]) == int
            and 1 <= d["target"] <= 1000
            and d["lesson"].strip()
        )
        date.fromisoformat(d["deadline"])
        data = dict(
            owner=t["id"],
            subject=t["subject"],
            lesson=d["lesson"].strip(),
            grade=d["grade"],
        )
        prev = next(
            (
                x
                for x in allof(k)
                if all(x[key] == value for key, value in data.items())
            ),
            None,
        )
        if prev:
            prev.update(target=d["target"], deadline=d["deadline"])
            save(prev)
        else:
            add(k, **data, target=d["target"], deadline=d["deadline"])
        return
    if k == "availability":
        require(role == "teacher")
        stamp = datetime.fromisoformat(d["date"] + "T" + d["start"])
        require(
            stamp > datetime.now() and stamp.minute in (0, 30),
            "اختَر موعدًا قادمًا على رأس الساعة أو النصف",
        )
        end = (stamp + timedelta(minutes=30)).strftime("%H:%M")
        require(
            not any(
                x["owner"] == uid
                and x["date"] == d["date"]
                and x["start"] == d["start"]
                for x in allof(k)
            ),
            "الموعد موجود",
        )
        require(
            not any(
                x["owner"] == uid
                and x["weekday"] == (stamp.weekday() + 1) % 7
                and d["start"] < x["end"]
                and end > x["start"]
                for x in allof("slot")
            ),
            "الموعد يتعارض مع حصة",
        )
        add(k, owner=uid, date=d["date"], start=d["start"])
        return
    if k == "practice":
        require(role == "student" and r.get("kind") == "question" and visible(r))
        require(r["id"] not in g.restricted, "السؤال محجوز لاختبار حتى موعد الإغلاق")
        require(isinstance(d.get("answer"), str) and d["answer"].strip(), "اكتب إجابتك")
        correct = equivalent(d["answer"], r["answer"])
        solved = {
            x["question"]
            for x in allof("practice")
            if x["student"] == uid and x["correct"]
        }
        earned = sum(
            x.get("reward", False)
            for x in allof("practice")
            if x["student"] == uid and x["at"][:10] == day()
        )
        reward = bool(
            correct
            and r["id"] not in solved
            and (len(solved) + 1) % 10 == 0
            and earned < 5
        )
        add(
            "practice",
            student=uid,
            owner=r["owner"],
            question=r["id"],
            lesson=r["lesson"],
            subject=r["subject"],
            correct=correct,
            reward=reward,
            response=d["answer"].strip(),
            snapshot={
                k: r.get(k, "")
                for k in ("lesson", "unit", "title", "answer", "explain")
            },
        )
        return dict(answer=r["answer"], explain=r["explain"], correct=correct)
    if k == "start":
        require(
            role == "student"
            and r.get("kind") == "quiz"
            and visible(r)
            and r.get("start", "") <= now() < r["due"],
            "الاختبار غير متاح الآن",
        )
        old = [
            x for x in allof("attempt") if x["student"] == uid and x["task"] == r["id"]
        ]
        require(
            len(old) < r["tries"] and all(x.get("done") for x in old),
            "لا توجد محاولات متاحة",
        )
        forms = r.get("forms") or [r["questions"]]
        variant = uid % len(forms)
        order = forms[variant][:]
        if r["variants"] > 1:
            random.Random(uid % r["variants"]).shuffle(order)
        add(
            "attempt",
            task=r["id"],
            student=uid,
            order=order,
            variant=variant,
            answers={},
            until=min(
                r["due"],
                (datetime.now() + timedelta(minutes=r["minutes"])).isoformat(
                    timespec="seconds"
                ),
            ),
        )
        return
    if k in ("draft", "finish"):
        require(
            role == "student"
            and r.get("kind") == "attempt"
            and r["student"] == uid
            and visible(g.rows[r["task"]])
            and not r.get("done")
        )
        if now() <= r["until"]:
            r["answers"] = {
                str(q): str(d["answers"].get(str(q), "")) for q in r["order"]
            }
        if k == "finish" or now() >= r["until"]:
            finish(r)
        else:
            save(r)
        return
    if k == "review":
        require(
            r.get("kind") == "submission"
            and visible(r)
            and role == "teacher"
            and not g.cfg.get("locked")
        )
        require(0 <= d["score"] <= 100 and type(d["valid"]) == bool)
        r.update(score=d["score"], feedback=d["feedback"], valid=d["valid"])
        save(r)
        return
    if k == "read":
        require(r.get("kind") == "message" and uid == r["to"])
        r["read"] = now()
        save(r)
        return
    if k == "resolve":
        require(d["status"] in ("مقبول", "مرفوض", "قيد المراجعة", "مغلق"))
        require(
            r.get("kind") in ("application", "excuse", "complaint", "meeting")
            and (access(r["kind"]) or (r.get("to") == uid and visible(r)))
        )
        if r.get("available") and d["status"] not in ("مرفوض", "مغلق"):
            require(not booked(g.rows[r["available"]], r["id"]), "الموعد محجوز")
        r.update(status=d["status"], reply=d["reply"])
        save(r)
        return
    if k in ("publish", "rescore"):
        require(
            r.get("kind") == "grade"
            and (
                access("grade")
                or (
                    k == "rescore"
                    and role == "teacher"
                    and visible(r)
                    and not g.cfg.get("locked")
                )
            )
        )
        if k == "publish":
            require(
                r.get("published") or not r.get("task") or ready(g.rows[r["task"]]),
                "الكويز مؤجل النشر حتى الإغلاق",
            )
            r["published"] = not r["published"]
            r["manual"] = True
        else:
            require(0 <= d["score"] <= 100)
            r["score"] = d["score"]
        save(r)
        return
    if k == "promote":
        require(access("user") and d["source"] != d["destination"])
        require(any(group(c) == d["destination"] for c in allof("class")))
        cohort = [s for s in g.students if group(s) == d["source"]]
        require(cohort, "لا يوجد طلاب بهذا الفصل")
        check_room(d["destination"], len(cohort))
        for s in cohort:
            s["group"] = d["destination"]
            save(s)
        return
    if k == "revise":
        require(r.get("kind") == "question" and role == "teacher" and visible(r))
        require(
            not any(
                r["id"] in x.get("questions", [])
                for x in allof("quiz") + allof("homework")
            ),
            "السؤال مرتبط بتكليف، أضف نسخة جديدة",
        )
        require(not d.get("choices") or d["answer"] in d["choices"].split("|"))
        require(d.get("grade", r["grade"]) in {room.split("/")[0] for room in g.groups})
        r.update({key: d[key] for key in fields["question"].split() if key in d})
        save(r)
        return
    if k == "stock":
        require(
            access("inventory")
            and r.get("kind") == "inventory"
            and type(d["delta"]) == int
            and d["delta"]
            and r["amount"] + d["delta"] >= 0
            and d["reason"].strip(),
            "راجع رصيد المخزون والكمية",
        )
        r["amount"] += d["delta"]
        r.setdefault("changes", []).append([now(), d["delta"], d["reason"], uid])
        save(r)
        return
    if k == "substitute":
        require(access("slot") and r.get("kind") == "slot")
        substitute = g.rows[d["owner"]]
        require(
            not substitute.get("disabled")
            and substitute.get("role") == "teacher"
            and group(r) in substitute["groups"]
            and substitute["id"] != r["owner"],
            "اختر مدرسًا آخر مكلّفًا بالفصل",
        )
        require(
            not any(
                x["owner"] == substitute["id"]
                and x["weekday"] == r["weekday"]
                and x["start"] < r["end"]
                and x["end"] > r["start"]
                for x in allof("slot")
            ),
            "المدرس غير متاح",
        )
        r.update(
            owner=substitute["id"], title=substitute["subject"], reserve=True, at=now()
        )
        save(r)
        return
    require(k in fields or k == "broadcast")
    a = {key: d[key] for key in fields.get(k, "").split() if key in d}
    for key in (
        "owner",
        "student",
        "task",
        "to",
        "minutes",
        "variants",
        "tries",
        "weekday",
        "capacity",
    ):
        if key in a:
            require(type(a[key]) == int)
    for key in ("title", "answer", "lesson"):
        if key in a:
            require(str(a[key]).strip(), "البيانات المطلوبة فارغة")
    i = a.get("student")
    if i:
        require(i in g.ids)
    if k == "homework" and d.get("targets"):
        require(
            role == "teacher" and not i and isinstance(d["targets"], list),
            "اختَر طالبًا واحدًا أو مجموعة فقط",
        )
        targets = list(dict.fromkeys(d["targets"]))
        require(
            all(t in g.ids and group(g.rows[t]) == group(a) for t in targets),
            "اختر طلابًا من الفصل المحدد",
        )
        for target in targets:
            if request.files.get("file"):
                request.files["file"].seek(0)
            act("homework", dict(d, student=target, targets=[]))
        return
    if k == "broadcast":
        require(
            access("notice")
            and d.get("audience") in ("student", "parent", "teacher", "all")
        )
        for u in allof("user"):
            if contact(u) and (d["audience"] == "all" or u["role"] == d["audience"]):
                if group(d) and not (
                    group(u) == group(d)
                    or group(d) in u.get("groups", [])
                    or any(
                        s.get("parent") == u["id"] and group(s) == group(d)
                        for s in g.students
                    )
                ):
                    continue
                add("message", owner=uid, to=u["id"], text=d["text"])
        return
    if k == "message":
        require(contact(g.rows[a["to"]]) and a["text"].strip())
    elif k in ("complaint", "meeting", "excuse"):
        require(role == "parent" and (k == "complaint" or i in g.ids))
        if k == "meeting":
            require(teaches(g.rows[a["to"]], g.rows[i]))
            available = g.rows[d["available"]]
            require(
                available["kind"] == "availability"
                and available["owner"] == a["to"]
                and not booked(available)
                and available["date"] + "T" + available["start"] > now(),
                "الموعد غير متاح",
            )
            a.update(
                date=available["date"],
                start=available["start"],
                available=available["id"],
            )
        a["status"] = "قيد المراجعة"
    elif k == "submission":
        task = g.rows[a["task"]]
        require(role == "student" and task["kind"] == "homework" and visible(task))
        if task.get("questions"):
            require(
                not g.restricted.intersection(task["questions"]),
                "محجوز مؤقتًا لكويز، راجع المدرس",
            )
        require(now() <= task["due"] or task.get("late"), "انتهى موعد التسليم")
        require(
            a["text"].strip() or request.files.get("file"),
            "اكتب محاولة حل أو أرفق ملفًا",
        )
        old = next(
            (x for x in allof(k) if x["student"] == uid and x["task"] == task["id"]),
            None,
        )
        if old:
            if not request.files.get("file"):
                sql("delete from files where id=?", old["id"])
                old.pop("file", None)
            old.update(
                text=a["text"],
                feedback="",
                score=None,
                valid=old.get("valid", False),
                updated=now(),
            )
            if task.get("questions"):
                responses = a["text"].splitlines()
                old["score"] = round(
                    100
                    * sum(
                        j < len(responses)
                        and equivalent(responses[j], g.rows[q]["answer"])
                        for j, q in enumerate(task["questions"])
                    )
                    / len(task["questions"])
                )
            save(old)
            putfile(old["id"])
            return
        a.update(student=uid, title=task["title"], valid=True)
        if task.get("questions"):
            responses = a["text"].splitlines()
            correct = sum(
                j < len(responses) and equivalent(responses[j], g.rows[q]["answer"])
                for j, q in enumerate(task["questions"])
            )
            a["score"] = round(100 * correct / len(task["questions"]))
    elif k == "behavior" and role == "teacher":
        require(i in g.ids)
        a["subject"] = g.me["subject"]
    elif k in ("question", "quiz", "homework", "grade", "bonus", "material"):
        require(role == "teacher")
        a["subject"] = g.me["subject"]
        if k in ("quiz", "homework", "material"):
            require(group(a) in g.groups and (not i or group(g.rows[i]) == group(a)))
        if k == "homework":
            require(a["due"] > now(), "اختر موعد تسليم قادمًا")
            qs = d.get("questions", [])
            require(
                not any(
                    set(qs) & set(x["questions"])
                    for x in allof("quiz")
                    if year(x) == year(a) and x["due"] > now()
                ),
                "بعض الأسئلة محجوزة لكويز مفتوح",
            )
            require(
                all(
                    g.rows[q]["kind"] == "question"
                    and g.rows[q]["owner"] == uid
                    and visible(g.rows[q])
                    and not g.rows[q].get("private")
                    and g.rows[q]["grade"] == year(a)
                    for q in qs
                ),
                "راجع صف الأسئلة المختارة",
            )
            a["questions"] = list(dict.fromkeys(qs))
        if k == "question":
            require(a["grade"] in [x.split("/")[0] for x in g.groups])
            require(
                not a.get("choices") or a["answer"] in a["choices"].split("|"),
                "الإجابة لازم تطابق أحد الاختيارات",
            )
        if k == "quiz":
            require(not g.cfg.get("locked"), "الدرجات مغلقة")
            require(
                type(a["questions"]) == list
                and all(type(q) == int for q in a["questions"])
            )
            a["questions"] = list(dict.fromkeys(a["questions"]))
            require(
                not any(
                    set(a["questions"]) & set(x.get("questions", []))
                    for x in allof("homework")
                    if year(x) == year(a) and (x["due"] > now() or x.get("late"))
                ),
                "استبعد أسئلة الواجبات المفتوحة من الكويز",
            )
            if d.get("balanced"):
                require(2 <= a["variants"] <= 4, "اختر عدد النماذج")
                buckets = {}
                for q in a["questions"]:
                    item = g.rows[q]
                    require(
                        item.get("kind") == "question"
                        and visible(item)
                        and not item.get("private")
                    )
                    buckets.setdefault(
                        (item["lesson"], item["level"], bool(item.get("choices"))), []
                    ).append(q)
                forms = [[] for _ in range(a["variants"])]
                require(buckets, "اختر أسئلة من بنك المادة")
                for bucket in buckets.values():
                    require(
                        len(bucket) % len(forms) == 0,
                        "لكل درس وصعوبة ونوع سؤال اختر عددًا يقبل القسمة على عدد النماذج",
                    )
                    random.SystemRandom().shuffle(bucket)
                    for n, q in enumerate(bucket):
                        forms[n % len(forms)].append(q)
                a["forms"] = forms
            if d.get("direct"):
                extra = add(
                    "question",
                    owner=uid,
                    grade=year(a),
                    subject=a["subject"],
                    lesson=a["lesson"],
                    title=d["direct"],
                    choices="",
                    answer=d.get("solution", ""),
                    explain="",
                    private=True,
                    essay=not d.get("solution"),
                )
                a["questions"].append(extra)
                for variant in a.get("forms", []):
                    variant.append(extra)
                g.rows = records()
            require(
                0 < a["minutes"] <= 300
                and 0 < a["tries"] <= 10
                and 1 <= a["variants"] <= 4
                and a["due"] > max(now(), a.get("start", ""))
            )
            require(
                a["questions"]
                and all(
                    g.rows[q]["kind"] == "question"
                    and g.rows[q]["owner"] == uid
                    and visible(g.rows[q])
                    and g.rows[q]["grade"] == year(a)
                    for q in a["questions"]
                ),
                "اختر أسئلة من نفس الصف",
            )
        if k == "grade":
            require(a["type"] in ("كويز", "فاينل", "ميدتيرم", "تقييم"))
            require(
                i and not g.cfg.get("locked") and 0 <= a["score"] <= 100,
                "راجع الدرجة أو حالة قفل الدرجات",
            )
            a["published"] = False
        if k == "bonus":
            require(i and type(a["amount"]) == int and 1 <= a["amount"] <= 5)
            used = sum(
                x["amount"]
                for x in allof("bonus")
                if x["student"] == i and x["at"][:7] == day()[:7]
            )
            require(
                used + a["amount"] <= 10, f"المتبقي للطالب هذا الشهر {10-used} نقاط فقط"
            )
    else:
        require(access(k))
        if k in (
            "fee",
            "discount",
            "payment",
            "adjust",
            "bus",
            "clinic",
            "attendance",
            "behavior",
        ):
            require(i in g.ids)
        if k == "adjust":
            require(type(a["amount"]) == int and 0 < abs(a["amount"]) <= 10000)
        if k == "salary":
            base = d["amount"]
            extra = d.get("extra", 0)
            deduction = d.get("deduction", 0)
            require(
                0 <= extra < 100000000 and 0 <= deduction <= base + extra and base > 0
            )
            a.update(
                base=base,
                extra=extra,
                deduction=deduction,
                amount=round(base + extra - deduction, 2),
            )
        if k == "inventory":
            a.update(location=d.get("location", ""), custodian=d.get("custodian", ""))
        if k == "clinic":
            a.update(follow=d.get("follow", ""), action=d.get("action", ""))
        if k == "bus":
            a.update(
                driver=d.get("driver", ""),
                stop=d.get("stop", ""),
                vehicle=d.get("vehicle", ""),
            )
        if k == "slot":
            a["reserve"] = bool(d.get("reserve"))
            return schedule(a)
        if k in ("staffday", "salary"):
            require(g.rows[a["owner"]].get("role") == "teacher")
        if k in ("staffday", "attendance"):
            require(
                a["date"] <= day()
                and a["status"] in ("حاضر", "غائب", "متأخر", "انصراف مبكر"),
                "راجع تاريخ الحضور والحالة",
            )
            date.fromisoformat(a["date"])
            key = "owner" if k == "staffday" else "student"
            for x in allof(k):
                if x[key] == a[key] and x["date"] == a["date"]:
                    x["status"] = a["status"]
                    save(x)
                    return
        if k == "subject":
            require(
                a["total"] > 0 and 0 <= a["passmark"] <= a["total"],
                "راجع درجة النجاح والمجموع",
            )
            require(
                any(year(c) == a.get("grade") for c in allof("class")),
                "سجّل فصلًا للصف أولًا",
            )
            require(
                not any(
                    x["title"] == a["title"] and x["grade"] == a["grade"]
                    for x in allof(k)
                ),
                "المادة مسجلة لهذا الصف",
            )
        if k == "class":
            require(
                a["capacity"] > 0 and group(a).strip() and year(a).strip(),
                "راجع سعة الفصل ورمزه",
            )
            require(
                not any(group(x) == group(a) for x in allof(k)), "الفصل مسجل مسبقاً"
            )
        if k == "application":
            a["status"] = "قيد المراجعة"
        if "amount" in a and k != "adjust":
            require(0 < a["amount"] < 100000000)
    a.setdefault("owner", uid)
    ident = add(k, **a)
    if k in (
        "message",
        "homework",
        "submission",
        "material",
        "notice",
        "excuse",
        "complaint",
    ):
        putfile(ident)


def finish(r):
    r["finished"] = now()
    task = g.rows[r["task"]]
    if any(g.rows[q].get("essay") for q in r["order"]):
        r.update(done=True, pending=True)
        save(r)
        return
    score = round(
        100
        * sum(
            equivalent(r["answers"].get(str(q), ""), g.rows[q]["answer"])
            for q in r["order"]
        )
        / len(r["order"])
    )
    r.update(done=True, score=score)
    save(r)
    mark(task, r["student"], score)


def expire():
    for r in allof("attempt"):
        if not r.get("done") and r["until"] <= now():
            finish(r)
            g.rows = records()
    for r in allof("grade"):
        if (
            r.get("task")
            and not r.get("manual")
            and not r["published"]
            and g.rows[r["task"]].get("release") == "بعد الإغلاق"
            and ready(g.rows[r["task"]])
        ):
            r["published"] = True
            save(r)


@app.post("/act")
def action():
    sql("begin immediate")
    load()
    d = json.loads(request.form["data"]) if request.files else request.json
    k = d["kind"]
    if k == "rescore":
        oldscore = g.rows[d["id"]]["score"]
    result = act(k, d)
    if k not in ("draft", "read", "practice"):
        reference = str(d.get("id") or d.get("student") or d.get("title") or "")
        if k == "rescore":
            reference += f" • {oldscore} → {d['score']}"
        if "amount" in d:
            reference += " • " + str(d["amount"])
        add("audit", owner=g.uid, title=k, text=reference)
    db().commit()
    if k != "draft":
        notify_changes()
    return jsonify(result or dict(ok=True))


@app.post("/refresh")
def refresh():
    sql("begin immediate")
    load()
    expire()
    db().commit()
    load()
    return jsonify(state())


def report_digest():
    """Cache a private summary of the most recent complete school week."""
    start = date.today() - timedelta(days=(date.today().weekday() + 1) % 7 + 7)
    end = start + timedelta(days=6)
    entries = records().values()
    existing = {
        (x["student"], x["to"], x["date"]) for x in entries if x["kind"] == "digest"
    }
    for u in entries:
        if u.get("role") != "student" or not u.get("parent") or u.get("disabled"):
            continue
        if (u["id"], u["parent"], str(end)) in existing:
            continue
        selected = [
            x
            for x in entries
            if x.get("student") == u["id"]
            and str(start) <= (x.get("date") or x["at"][:10]) <= str(end)
        ]
        scores = [
            x["score"] for x in selected if x["kind"] == "grade" and x.get("published")
        ]
        days = [x["status"] for x in selected if x["kind"] == "attendance"]
        hw = sum(x["kind"] == "submission" and x["valid"] for x in selected)
        if scores or days or hw:
            add(
                "digest",
                student=u["id"],
                to=u["parent"],
                date=str(end),
                title=f"{start} — {end}",
                average=round(sum(scores) / len(scores), 1) if scores else None,
                present=days.count("حاضر"),
                days=len(days),
                hw=hw,
            )


def daily_copy():
    folder = Path(DB).parent / ("backups-" + Path(DB).stem)
    folder.mkdir(exist_ok=True)
    out = folder / (day() + ".sqlite")
    if out.exists():
        return
    tmp = out.with_suffix(".partial")
    target = sqlite3.connect(tmp)
    try:
        db().backup(target)
        require(target.execute("pragma quick_check").fetchone()[0] == "ok")
    finally:
        target.close()
    tmp.replace(out)
    for old in sorted(folder.glob("????-??-??.sqlite"))[:-7]:
        old.unlink()


def jobs():
    last = None
    while True:
        try:
            with app.app_context():
                if last != day():
                    sql("begin immediate")
                    report_digest()
                    db().commit()
                    daily_copy()
                    last = day()
                if sql(
                    "select 1 from records where kind='attempt' and json_extract(body,'$.done') is null and json_extract(body,'$.until')<=? limit 1",
                    now(),
                ).fetchone():
                    sql("begin immediate")
                    g.rows = records()
                    expire()
                    db().commit()
        except Exception:
            app.logger.exception("Local scheduling failure")
        time.sleep(10)


if __name__ == "__main__":
    with app.app_context():
        seed(demo=DEMO)
    threading.Thread(target=jobs, daemon=True).start()
    port = 5056 if DEMO else 5055
    if not os.getenv("NO_BROWSER"):
        threading.Timer(
            1.3, lambda: webbrowser.open(f"http://127.0.0.1:{port}")
        ).start()
    app.run(host="127.0.0.1", port=port, debug=False)
