import tempfile, unittest
import app as m
from datetime import timedelta


class TestSchool(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.tmp = tempfile.TemporaryDirectory()
        m.DB = cls.tmp.name + "/data.sqlite"
        m.app.testing = True
        with m.app.app_context():
            m.seed(demo=True)
        for login in ("admin", "student", "teacher", "parent", "english", "s2"):
            c = m.app.test_client()
            c.environ_base["HTTP_X_MADAR"] = "1"
            assert (
                c.post(
                    "/login", json=dict(login=login, password="Madar123!")
                ).status_code
                == 200
            )
            if login != "admin":
                assert c.get("/data").status_code == 403
                assert (
                    c.post(
                        "/first-password",
                        json=dict(password="WelcomeNew123", confirm="WelcomeNew123"),
                    ).status_code
                    == 200
                )
            setattr(cls, login, c)

    def act(self, c, k, ok=200, **kw):
        r = c.post("/act", json=dict(kind=k, **kw))
        self.assertEqual(r.status_code, ok, r.data[:200])
        return r.json

    def rows(self, c, k):
        return [r for r in c.post("/refresh", json={}).json["rows"] if r["kind"] == k]

    def test_login_limit(self):
        from unittest.mock import patch
        c = m.app.test_client()
        c.environ_base.update(HTTP_X_MADAR="1", REMOTE_ADDR="192.0.2.9")
        def attempt(name=" ADMIN ", password="wrong"):
            return c.post("/login", json=dict(login=name, password=password))
        with patch.object(m.time, "monotonic", return_value=m.time.monotonic()) as clock:
            for _ in range(5):
                self.assertEqual(attempt().status_code, 400)
            denied = attempt("admin", "Madar123!")
            self.assertEqual(denied.status_code, 429)
            self.assertIn("Retry-After", denied.headers)
            self.assertEqual(attempt("other").status_code, 400)
            clock.return_value += 301
            self.assertEqual(attempt("admin", "Madar123!").status_code, 200)

    def test_diagnostics(self):
        q = next(
            x for x in self.rows(self.student, "question") if not x.get("reserved")
        )
        expected = next(
            x["answer"]
            for x in self.rows(self.teacher, "question")
            if x["id"] == q["id"]
        )
        self.act(self.student, "practice", id=q["id"], answer="٥")
        events = self.teacher.get("/data").json["evidence"]
        self.assertTrue(
            any(
                e["student"] == 4
                and e["response"] == "٥"
                and e["expected"] == expected
                and e["result"] == "wrong"
                for e in events
            )
        )
        for c in (self.english, self.student, self.parent, self.admin):
            self.assertEqual(c.get("/data").json["evidence"], [])
        self.assertNotIn("snapshot", self.rows(self.student, "practice")[0])

    def test_guardian_permissions(self):
        other = self.s2.get("/data").json["me"]
        args = dict(
            id=other["id"],
            name=other["name"],
            group=other["group"],
            parent=3,
            verified=True,
        )
        for c in (self.parent, self.student, self.teacher):
            self.act(c, "edit", 400, **args)
            self.act(
                c,
                "user",
                400,
                role="student",
                login="alien",
                password="Random123",
                **args
            )
            self.act(c, "import", 400, verified=True)
        self.act(
            self.parent, "excuse", 400, student=other["id"], date=m.day(), text="عذر"
        )
        self.act(self.admin, "edit", 400, **dict(args, verified=False))
        self.act(self.admin, "edit", 400, **dict(args, parent=2))

        def family():
            return [
                u["id"]
                for u in self.parent.get("/data").json["users"]
                if u["role"] == "student"
            ]

        self.assertNotIn(other["id"], family())
        self.act(self.admin, "edit", **args)
        self.assertIn(other["id"], family())
        self.act(self.admin, "edit", **dict(args, parent=0))
        self.assertNotIn(other["id"], family())
        self.assertFalse(
            any(r["student"] == other["id"] for r in self.rows(self.parent, "grade"))
        )
        self.assertEqual(
            len(
                [
                    r
                    for r in self.rows(self.admin, "audit")
                    if r["title"] == "تغيير ربط ولي الأمر"
                ]
            ),
            2,
        )

    def test_account_controls(self):
        teacher = dict(
            name="مدرس",
            login="newteacher",
            password="Example987",
            role="teacher",
            subject="الرياضيات",
            groups=["1/أ"],
        )
        for c in (self.teacher, self.parent, self.student):
            self.act(c, "user", 400, **teacher)
            self.act(c, "edit", 400, id=2, **teacher)
        self.assertEqual(
            m.app.test_client()
            .post("/act", json=dict(kind="user", **teacher), headers={"X-Madar": "1"})
            .status_code,
            401,
        )
        self.act(self.admin, "user", 400, **dict(teacher, subject="مادة غير مسجلة"))
        self.act(self.admin, "user", 400, **dict(teacher, groups=["2/أ"]))
        self.act(self.admin, "user", 400, **dict(teacher, groups=[]))
        self.act(self.admin, "user", 400, **dict(teacher, role="student", group="9/ب"))
        self.act(self.admin, "user", **teacher)
        c = m.app.test_client()
        c.environ_base["HTTP_X_MADAR"] = "1"
        self.assertEqual(c.post("/login", json=teacher).status_code, 200)
        self.assertTrue(
            c.post(
                "/first-password",
                json=dict(password="ActiveNew123", confirm="ActiveNew123"),
            ).json["ok"]
        )
        self.assertEqual(
            {
                s["group"]
                for s in c.get("/data").json["users"]
                if s["role"] == "student"
            },
            {"1/أ"},
        )
        self.act(c, "material", 400, group="1/ب", title="تجربة", text="درس")
        self.act(
            c, "material", group="1/أ", subject="الإنجليزية", title="تجربة", text="درس"
        )
        self.assertEqual(self.rows(c, "material")[0]["subject"], "الرياضيات")
        uid = c.get("/data").json["me"]["id"]
        self.act(self.admin, "edit", id=uid, **dict(teacher, groups=["1/ب"]))
        self.assertEqual(self.rows(c, "material"), [])
        self.assertNotIn(4, [u["id"] for u in c.get("/data").json["users"]])
        self.act(c, "bonus", 400, student=4, amount=1, title="نشاط")

    def test_application_is_not_an_account(self):
        c = m.app.test_client()
        c.environ_base["HTTP_X_MADAR"] = "1"
        fake = dict(
            login="applicant",
            password="Example987",
            role="teacher",
            title="طالب جديد",
            group="1/أ",
            text="طلب",
        )
        self.assertEqual(c.post("/apply", json=fake).status_code, 200)
        self.assertEqual(c.post("/login", json=fake).status_code, 400)

    def test_first_login(self):
        c = m.app.test_client()
        stale = m.app.test_client()
        credentials = dict(login="s1", password="Madar123!")
        for client in (c, stale):
            client.environ_base["HTTP_X_MADAR"] = "1"
            self.assertTrue(client.post("/login", json=credentials).json["firstLogin"])
        for url in ("/data", "/qr/4", "/backup", "/file/1", "/excel/grade"):
            self.assertEqual(c.get(url).status_code, 403)
        self.assertEqual(c.post("/refresh", json={}).status_code, 403)
        self.assertEqual(
            c.post("/act", json=dict(kind="message", to=1, text="test")).status_code,
            403,
        )
        c.post("/logout", json={})
        self.assertTrue(c.post("/login", json=credentials).json["firstLogin"])
        for pw, confirm in [
            ("Madar123!", "Madar123!"),
            ("short", "short"),
            ("LongerPass", "Different"),
        ]:
            self.assertEqual(
                c.post(
                    "/first-password", json=dict(password=pw, confirm=confirm)
                ).status_code,
                400,
            )
            self.assertEqual(c.get("/data").status_code, 403)
        valid = dict(password="NewExample734", confirm="NewExample734")
        self.assertEqual(c.post("/first-password", json=valid).status_code, 200)
        self.assertEqual(stale.get("/data").status_code, 401)
        self.assertEqual(c.get("/data").status_code, 200)
        self.assertEqual(c.post("/first-password", json=valid).status_code, 400)
        c.post("/logout", json={})
        self.assertEqual(c.post("/login", json=credentials).status_code, 400)
        self.assertFalse(
            c.post("/login", json=dict(login="s1", password=valid["password"])).json[
                "firstLogin"
            ]
        )
        self.assertEqual(c.get("/data").status_code, 200)

    def test_portrait(self):
        import io, json, base64

        def upload(c, b):
            return c.post(
                "/act",
                data={
                    "data": json.dumps({"kind": "portrait"}),
                    "file": (io.BytesIO(b), "photo.png"),
                },
            )

        raw = base64.b64decode(
            "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII="
        )
        self.assertEqual(upload(self.student, b"invalid").status_code, 400)
        self.assertEqual(upload(self.parent, raw).status_code, 400)
        self.assertEqual(upload(self.student, raw).status_code, 200)
        for c in (self.parent, self.admin, self.teacher, self.student):
            self.assertEqual(c.get("/portrait/4").mimetype, "image/jpeg")
        self.assertEqual(self.s2.get("/portrait/4").status_code, 404)
        self.act(self.s2, "deletePortrait", 400, id=4)
        self.act(self.student, "deletePortrait")
        self.assertEqual(self.student.get("/portrait/4").status_code, 404)

    def test_reset_permissions(self):
        payload = dict(id=4, verified=True, adminPassword="Madar123!")
        for c in (self.parent, self.student, self.teacher):
            self.assertEqual(c.post("/reset-password", json=payload).status_code, 400)
        for wrong in (dict(id=1), dict(verified=False), dict(adminPassword="wrong")):
            self.assertEqual(
                self.admin.post("/reset-password", json=payload | wrong).status_code,
                400,
            )

    def test_temporary_password(self):
        from unittest.mock import patch

        c = m.app.test_client()
        c.environ_base["HTTP_X_MADAR"] = "1"

        def signin(pw):
            return c.post("/login", json=dict(login="s3", password=pw))

        self.assertTrue(signin("Madar123!").json["firstLogin"])

        def activate(pw):
            return c.post("/first-password", json=dict(password=pw, confirm=pw))

        self.assertEqual(activate("PassBeforeReset").status_code, 200)
        uid = c.get("/data").json["me"]["id"]

        def issue():
            return self.admin.post(
                "/reset-password",
                json=dict(id=uid, verified=True, adminPassword="Madar123!"),
            ).json["temporary"]

        temp = issue()
        self.assertEqual(c.get("/data").status_code, 401)
        self.assertEqual(signin("PassBeforeReset").status_code, 400)
        self.assertTrue(signin(temp).json["firstLogin"])
        self.assertEqual(c.get("/data").status_code, 403)
        self.assertEqual(activate(temp).status_code, 400)
        with patch.object(m.time, "time", return_value=m.time.time() + 86402):
            self.assertEqual(c.get("/data").status_code, 401)
            self.assertEqual(signin(temp).status_code, 400)
        second = issue()
        self.assertEqual(signin(temp).status_code, 400)
        self.assertTrue(signin(second).json["firstLogin"])
        self.assertEqual(activate("PassAfterReset").status_code, 200)
        self.assertEqual(c.get("/data").status_code, 200)
        self.assertEqual(signin(second).status_code, 400)
        self.assertFalse(signin("PassAfterReset").json["firstLogin"])
        self.assertNotIn(second, self.admin.get("/data").text)

    def test_access(self):
        for c in (self.student, self.parent, self.teacher, self.admin):
            self.assertEqual(c.get("/data").status_code, 200)
        self.assertFalse(self.rows(self.s2, "payment"))
        self.assertFalse(self.rows(self.teacher, "fee"))
        self.assertTrue(
            all(r["subject"] == "الرياضيات" for r in self.rows(self.teacher, "grade"))
        )
        self.act(self.parent, "grade", 400, student=4, score=10)
        self.act(
            self.student,
            "message",
            400,
            to=self.s2.get("/data").json["me"]["id"],
            text="hello",
        )
        self.assertEqual(self.student.get("/backup").status_code, 400)
        self.assertEqual(self.admin.get("/backup").data[:6], b"SQLite")
        self.assertIn(b"<svg", self.student.get("/qr/4").data)
        self.assertEqual(self.admin.get("/excel/grade").data[:2], b"PK")

    def test_bonus(self):
        for c in (self.teacher, self.english):
            self.act(c, "bonus", student=4, title="نشاط", amount=5)
        self.act(self.teacher, "bonus", 400, student=4, title="تجاوز", amount=1)

    def test_grade(self):
        self.act(
            self.teacher,
            "grade",
            student=4,
            score=80,
            lesson="جبر",
            type="فاينل",
            title="امتحان",
        )
        i = self.rows(self.teacher, "grade")[-1]["id"]
        self.assertNotIn(i, [x["id"] for x in self.rows(self.student, "grade")])
        self.act(self.admin, "publish", id=i)
        self.assertIn(i, [x["id"] for x in self.rows(self.parent, "grade")])

    def test_hw(self):
        i = self.rows(self.student, "homework")[0]["id"]
        self.act(self.student, "submission", 400, task=i, text=" ")
        for t in ("حل أول", "حل ثان"):
            self.act(self.student, "submission", task=i, text=t)
        self.assertEqual(len(self.rows(self.student, "submission")), 1)
        self.assertEqual(self.rows(self.teacher, "submission")[0]["text"], "حل ثان")

    def test_quiz(self):
        self.assertNotIn("answer", self.rows(self.student, "question")[0])
        q = self.rows(self.student, "quiz")[0]
        self.act(self.student, "start", id=q["id"])
        a = self.rows(self.student, "attempt")[0]
        answers = dict(zip(map(str, a["order"]), ["٧", "١٨٠", "٩"]))
        for k in ("draft", "finish"):
            self.act(self.student, k, id=a["id"], answers=answers)
        self.assertEqual(self.rows(self.student, "attempt")[0]["score"], 100)
        self.act(self.student, "start", 400, id=q["id"])

    def test_schedule(self):
        self.act(
            self.admin,
            "slot",
            400,
            owner=2,
            group="1/أ",
            weekday=0,
            start="08:15",
            end="09:30",
            room="3",
            title="درس",
        )
        self.act(self.admin, "generate", count=2)

    def test_message(self):
        self.act(self.parent, "message", to=2, text="خاص")
        self.assertEqual(self.rows(self.teacher, "message")[-1]["text"], "خاص")
        self.assertFalse(self.rows(self.student, "message"))
        self.assertFalse(self.rows(self.admin, "message"))

    def test_attendance(self):
        for status in ("غائب", "حاضر"):
            self.act(self.admin, "attendance", student=4, date=m.day(), status=status)
        logs = [
            r
            for r in self.rows(self.parent, "attendance")
            if r["student"] == 4 and r["date"] == m.day()
        ]
        self.assertEqual(len(logs), 1)
        self.assertEqual(logs[0]["status"], "حاضر")

    def test_restrictions(self):
        self.act(
            self.admin,
            "user",
            name="محاسب",
            login="finance",
            password="Sample123",
            role="admin",
            scope="finance",
        )
        c = m.app.test_client()
        c.environ_base["HTTP_X_MADAR"] = "1"
        self.assertEqual(
            c.post(
                "/login", json=dict(login="finance", password="Sample123")
            ).status_code,
            200,
        )
        self.assertFalse(self.rows(c, "grade"))
        self.assertTrue(self.rows(c, "fee"))
        self.act(c, "settings", 400, title="تغيير")
        self.assertEqual(c.get("/backup").status_code, 400)

    def test_parent_requests(self):
        self.act(self.parent, "excuse", student=4, date=m.day(), text="اختبار")
        r = self.rows(self.admin, "excuse")[-1]
        self.act(self.admin, "resolve", id=r["id"], status="مقبول", reply="تم")
        self.assertEqual(self.rows(self.parent, "excuse")[-1]["status"], "مقبول")
        self.assertFalse(self.rows(self.teacher, "excuse"))

    def test_zzz_timed_quiz(self):
        q = self.rows(self.student, "quiz")[0]
        self.act(self.s2, "start", id=q["id"])
        a = self.rows(self.s2, "attempt")[0]
        self.act(self.s2, "draft", id=a["id"], answers={str(a["order"][0]): "٧"})
        with m.app.app_context():
            a = m.records()[a["id"]]
            a["until"] = "2020-01-01T00:00"
            m.save(a)
            m.db().commit()
        self.assertEqual(self.rows(self.s2, "attempt")[0]["score"], 33)

    def test_zzzz_bank_ownership(self):
        quiz = self.rows(self.student, "quiz")[0]
        self.assertNotIn("questions", quiz)
        q = self.rows(self.teacher, "quiz")[0]["questions"][0]
        self.act(self.student, "practice", 400, id=q, answer="7")
        self.act(self.student, "drill", 400, responses=[dict(id=q, answer="7")])
        free = [x for x in self.rows(self.student, "question") if not x.get("reserved")]
        out = self.act(
            self.student,
            "drill",
            responses=[dict(id=x["id"], answer="٢") for x in free[:2]],
        )
        self.assertTrue(out["results"][0]["correct"])
        self.assertFalse(out["results"][1]["correct"])
        self.act(
            self.admin,
            "quota",
            owner=2,
            lesson="أساسيات",
            grade="1",
            deadline=m.day(3),
            target=4,
        )
        self.assertEqual(len(self.rows(self.teacher, "quota")), 1)
        self.assertFalse(self.rows(self.english, "quota"))

    def test_zzzz_forms(self):
        free = [
            x["id"]
            for x in self.rows(self.student, "question")
            if not x.get("reserved")
        ]
        params = dict(
            group="1/أ",
            title="نماذج",
            lesson="المعادلات",
            minutes=10,
            tries=1,
            variants=2,
            balanced=True,
            due=m.day(1) + "T23:00",
            release="بعد الإغلاق",
        )
        self.act(self.teacher, "quiz", 400, questions=free[:3], **params)
        self.act(self.teacher, "quiz", questions=free[:4], **params)
        q = self.rows(self.teacher, "quiz")[-1]
        self.assertEqual(list(map(len, q["forms"])), [2, 2])
        self.assertFalse(set(q["forms"][0]) & set(q["forms"][1]))
        self.act(self.student, "start", id=q["id"])
        a = self.rows(self.student, "attempt")[-1]
        self.assertEqual(len(a["order"]), 2)
        self.act(self.student, "finish", id=a["id"], answers={})
        self.assertNotIn("score", self.rows(self.student, "attempt")[-1])

    def test_zzzz_homework(self):
        uid = self.s2.get("/data").json["me"]["id"]
        self.act(
            self.teacher,
            "homework",
            group="1/أ",
            targets=[4, uid],
            student=0,
            title="تقوية",
            text="جرّب",
            lesson="أ",
            due=m.day(2) + "T10:00",
        )
        assigned = [
            x for x in self.rows(self.teacher, "homework") if x["title"] == "تقوية"
        ]
        self.assertEqual({x["student"] for x in assigned}, {4, uid})
        self.assertEqual(
            len(
                [
                    x
                    for x in self.rows(self.student, "homework")
                    if x["title"] == "تقوية"
                ]
            ),
            1,
        )
        self.act(self.student, "submission", 400, task=assigned[1]["id"], text="حل")
        before = self.student.get("/data").json["ranks"][0]["totals"][0]
        for _ in range(2):
            self.act(self.student, "submission", task=assigned[0]["id"], text="محاولة")
        self.assertEqual(
            self.student.get("/data").json["ranks"][0]["totals"][0], before + 2
        )

    def test_zzzz_meetings(self):
        self.act(self.teacher, "availability", date=m.day(14), start="17:00")
        slot = self.rows(self.parent, "availability")[0]
        params = dict(available=slot["id"], to=2, student=4, text="استشارة")
        self.act(self.parent, "meeting", **params)
        self.act(self.parent, "meeting", 400, **params)
        self.assertTrue(self.rows(self.parent, "availability")[0]["booked"])
        self.act(
            self.teacher,
            "resolve",
            id=self.rows(self.teacher, "meeting")[-1]["id"],
            status="مرفوض",
            reply="اعتذار",
        )
        self.assertFalse(self.rows(self.parent, "availability")[0]["booked"])

    def test_zzzz_services(self):
        self.act(
            self.admin,
            "salary",
            owner=2,
            title="ديسمبر",
            date=m.day(),
            amount=5000,
            extra=300,
            deduction=50,
        )
        self.assertEqual(self.rows(self.admin, "salary")[-1]["amount"], 5250)
        self.assertFalse(self.rows(self.teacher, "salary"))
        self.act(self.admin, "inventory", title="كتب", amount=10, text="مخزن")
        i = self.rows(self.admin, "inventory")[-1]["id"]
        self.act(self.admin, "stock", id=i, delta=-9, reason="توزيع")
        self.act(self.admin, "stock", 400, id=i, delta=-2, reason="توزيع")
        self.assertEqual(self.rows(self.admin, "inventory")[-1]["amount"], 1)
        self.act(
            self.admin,
            "weights",
            400,
            **{"كويز": 20, "ميدتيرم": 15, "فاينل": 60, "تقييم": 0}
        )
        self.act(
            self.admin,
            "weights",
            **{"كويز": 20, "ميدتيرم": 20, "فاينل": 60, "تقييم": 0}
        )

    def test_zzzz_week(self):
        with m.app.app_context():
            m.report_digest()
            m.db().commit()
            m.report_digest()
            m.db().commit()
            m.daily_copy()
            import sqlite3

            path = m.Path(m.DB).parent / "backups-data" / (m.day() + ".sqlite")
            with sqlite3.connect(path) as backup:
                self.assertEqual(
                    backup.execute("pragma integrity_check").fetchone()[0], "ok"
                )
            backup.close()
        ds = self.rows(self.parent, "digest")
        self.assertTrue(ds)
        self.assertEqual(len({x["student"] for x in ds}), len(ds))
        self.assertFalse(self.rows(self.teacher, "digest"))

    def test_year_export(self):
        import sqlite3

        request = dict(
            year="2028 / 2029",
            password="Madar123!",
            start=m.day(30),
            destinations={"1/أ": "2/أ", "1/ب": "1/ب", "2/أ": "2/أ"},
        )
        self.assertEqual(self.student.post("/year-copy", json=request).status_code, 400)
        response = self.admin.post("/year-copy", json=request)
        self.assertEqual(response.status_code, 200)
        con = sqlite3.connect(":memory:")
        con.deserialize(response.data)
        self.assertEqual(con.execute("pragma integrity_check").fetchone()[0], "ok")
        self.assertEqual(
            con.execute("select count(*) from records where kind='grade'").fetchone()[
                0
            ],
            0,
        )
        self.assertEqual(
            con.execute(
                "select json_extract(body,'$.group') from records where id=4"
            ).fetchone()[0],
            "2/أ",
        )
        self.assertEqual(self.student.get("/data").json["me"]["group"], "1/أ")
        con.close()

    def test_revoke(self):
        c = m.app.test_client()
        c.environ_base["HTTP_X_MADAR"] = "1"
        c.post("/login", json=dict(login="s4", password="Madar123!"))
        c.post(
            "/first-password", json=dict(password="Testing123", confirm="Testing123")
        )
        i = c.get("/data").json["me"]["id"]
        self.act(self.admin, "disable", id=i)
        self.act(self.admin, "disable", id=i)
        self.assertEqual(c.get("/data").status_code, 401)


if __name__ == "__main__":
    unittest.main()
