const $ = (id) => document.getElementById(id),
  app = $("app"),
  dlg = $("dialog"),
  esc = (v) =>
    String(v ?? "").replace(
      /[&<>"']/g,
      (c) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        })[c],
    ),
  E = esc;
const paths = {
  logo: "M2 8l10-5 10 5-10 5z M5 11v6l7 4 7-4v-6 M22 8v8",
  home: "M3 11l9-8 9 8v10h-7v-7h-4v7H3z",
  users:
    "M16 21v-3a5 5 0 00-5-5H7a5 5 0 00-5 5v3M13 7a4 4 0 11-8 0 4 4 0 118 0 M17 4q6 3 0 7M17 14q6 0 5 7",
  book: "M12 6Q8 3 2 5v14q6-2 10 1 4-3 10-1V5q-6-2-10 1v14",
  chart: "M4 20V11m8 9V4m8 16V8",
  award:
    "M6 3h12v6a6 6 0 01-12 0zM6 5H2q0 7 5 7m11-7h4q0 7-5 7M12 15v5m-5 1h10",
  chat: "M3 4h18v13H9l-6 4zM7 9h10m-10 4h6",
  list: "M4 3h16v18H4zM8 8h8m-8 4h8m-8 4h5",
  clock: "M21 12a9 9 0 11-18 0 9 9 0 1118 0M12 7v5l3 2",
  calendar: "M3 5h18v16H3zM3 10h18M8 3v4m8-4v4",
  menu: "M4 6h16M4 12h16M4 18h16",
  money: "M2 5h20v14H2zM15 12a3 3 0 11-6 0 3 3 0 116 0M5 12h.1m14 0h.1",
  bell: "M4 17h16l-2-4V9a6 6 0 00-12 0v4zM10 21h4",
  moon: "M21 13A9 9 0 1111 3q-3 11 10 10",
  logout: "M10 4H3v16h7M9 12h13l-5-5m5 5-5 5",
  plus: "M12 5v14M5 12h14",
};
const icon = (k) =>
  '<svg viewBox="0 0 24 24"><path d="' + (paths[k] || paths.list) + '"/></svg>';
const roles = {
    admin: "الإدارة",
    teacher: "المدرس",
    student: "الطالب",
    parent: "ولي الأمر",
  },
  names = {
    home: "الرئيسية",
    users: "الحسابات",
    classes: "الفصول",
    subject: "المواد",
    slot: "جدول الحصص",
    exam: "جدول الامتحانات",
    attendance: "الحضور والغياب",
    staffday: "حضور العاملين",
    grade: "الدرجات",
    quota: "متطلبات بنك الأسئلة",
    stock: "حركة مخزون",
    availability: "موعد استقبال",
    drill: "اختبار تدريبي",
    substitute: "حصة احتياطية",
    weights: "توزيع الدرجات",
    digest: "تقرير أسبوعي",
    quiz: "الكويزات",
    question: "بنك الأسئلة",
    homework: "الواجبات",
    material: "المكتبة والمحتوى",
    bonus: "البونص",
    adjust: "تصحيح النقاط",
    rank: "الترتيب والنقاط",
    stats: "تحليل المستوى",
    children: "أبنائي",
    roster: "ملفات الطلاب",
    notice: "الإعلانات",
    message: "الرسائل",
    alert: "الإشعارات",
    meeting: "المقابلات",
    excuse: "أعذار الغياب",
    behavior: "السلوك",
    complaint: "الشكاوى والمقترحات",
    fee: "المصروفات",
    payment: "المدفوعات",
    discount: "الخصومات",
    expense: "النفقات",
    salary: "الرواتب",
    bus: "الباصات",
    clinic: "العيادة",
    inventory: "المخازن والعهد",
    application: "التقديم الإلكتروني",
    reports: "التقارير",
    audit: "سجل العمليات",
    settings: "إعدادات المدرسة",
    profile: "حسابي",
    cert: "الشهادات",
    weekly: "التقرير الأسبوعي",
    early: "التنبيهات المبكرة",
    class: "فصل",
    user: "حساب",
    submission: "تسليم واجب",
    practice: "تدريب",
    attempt: "محاولة",
    rescore: "تعديل درجة",
    resolve: "متابعة الطلب",
    publish: "تغيير النشر",
    generate: "إنشاء الجدول",
    edit: "تعديل الحساب",
    disable: "حالة الحساب",
    finish: "تسليم كويز",
    start: "بدء كويز",
    review: "تصحيح",
    portrait: "رفع صورة شخصية",
    deletePortrait: "حذف صورة شخصية",
    schoolLogo: "شعار المدرسة",
    clearLogo: "إزالة الشعار",
    resetPassword: "إصدار كلمة مرور مؤقتة",
    password: "تغيير كلمة المرور",
  };
const home = ["الرئيسية", "home", "home"],
  profile = ["حسابي", "users", "profile"],
  comm = ["التواصل", "chat", "message notice alert"],
  navs = {
    student: [
      home,
      ["الدراسة", "book", "subject material slot exam"],
      ["الاختبارات والتدريبات", "list", "homework quiz question"],
      ["مستواي", "chart", "grade attendance stats"],
      ["المنافسة", "award", "rank"],
      comm,
      profile,
    ],
    teacher: [
      home,
      ["جدولي", "calendar", "slot exam"],
      ["إدارة المادة", "book", "homework quiz question material"],
      ["طلابي", "users", "roster stats behavior"],
      ["الدرجات والمكافآت", "award", "grade bonus"],
      ["التواصل", "chat", "message meeting notice alert"],
      profile,
    ],
    parent: [
      home,
      ["أبنائي", "users", "children slot exam"],
      ["المستوى الدراسي", "chart", "grade homework stats weekly rank"],
      ["الحضور والسلوك", "list", "attendance excuse behavior"],
      ["المصروفات", "money", "fee payment discount"],
      ["التواصل", "chat", "message meeting complaint notice alert"],
      profile,
    ],
    admin: [
      home,
      ["إدارة المستخدمين", "users", "users application staffday"],
      [
        "الشؤون الأكاديمية",
        "book",
        "classes subject slot attendance grade exam quiz question rank adjust bonus material",
      ],
      ["الشؤون المالية", "money", "fee payment discount expense salary"],
      ["الخدمات المدرسية", "list", "bus clinic inventory behavior"],
      ["التقارير والإحصائيات", "chart", "reports stats early cert"],
      ["التواصل", "chat", "message notice alert complaint excuse meeting"],
      ["إعدادات النظام", "clock", "settings audit profile"],
    ],
  };
const scopes = {
    all: "المدير العام",
    finance: "الحسابات",
    students: "شؤون الطلاب",
    staff: "شؤون العاملين",
    exams: "الامتحانات",
    supervisor: "الإشراف",
    clinic: "العيادة",
  },
  allowed = {
    finance: "fee payment discount expense salary",
    students: "classes attendance excuse application bus",
    staff: "staffday",
    exams: "grade exam quiz question subject",
    supervisor: "behavior complaint",
    clinic: "clinic",
  };
let D,
  M,
  R,
  C,
  nav,
  page = "home",
  kid = 0,
  filter = "",
  period = 0,
  quizTimer,
  flashTimer,
  callback,
  active = 0;
const rows = (k) => D.rows.filter((r) => r.kind == k),
  people = (k) => D.users.filter((u) => u.role == k && !u.disabled),
  user = (i) => D.users.find((u) => u.id == i) || {},
  nameOf = (i) => E(user(i).name || "—"),
  byId = (i) => D.rows.find((r) => r.id == i) || {},
  students = () => people("student"),
  child = () => user(kid),
  mine = (k) => rows(k).filter((x) => x.student == kid),
  items = (k) =>
    rows(k).filter(
      (x) =>
        !["parent", "student"].includes(R) ||
        ((!x.student || x.student == kid) &&
          (!x.group || x.group == child().group) &&
          (!x.grade || x.grade == child().group?.split("/")[0])),
    ),
  mean = (a) =>
    a.length ? Math.round(a.reduce((s, x) => s + x, 0) / a.length) : null,
  avg = (i) =>
    mean(
      rows("grade")
        .filter((x) => x.student == i)
        .map((x) => x.score),
    ),
  pct = (v) => (v == null ? "—" : v + "%"),
  when = (v) => E((v || "").replace("T", " ").slice(0, 16)),
  local = () => {
    let d = new Date();
    return new Date(+d - d.getTimezoneOffset() * 60000)
      .toISOString()
      .slice(0, 19);
  };
const btn = (t, fn, cls = "") =>
    '<button type="button" class="' +
    cls +
    '" onclick="' +
    fn +
    '">' +
    t +
    "</button>",
  link = (k, t, cls = "") => btn(t || names[k], "go('" + k + "')", cls),
  panel = (t, b) =>
    '<section class="panel">' +
    (t ? "<h3>" + t + "</h3>" : "") +
    b +
    "</section>",
  empty = (s = "لا توجد سجلات حتى الآن") =>
    '<div class="empty">' + s + "</div>",
  tag = (t) => '<span class="tag">' + t + "</span>",
  row = (a, b = "") =>
    '<div class="row item"><div>' +
    a +
    '</div><div class="actions">' +
    b +
    "</div></div>",
  actions = (...a) => '<div class="actions">' + a.join("") + "</div>",
  stat = (k, t, v) =>
    '<div class="stat"><span class="badge">' +
    icon(k) +
    "</span><div><small>" +
    t +
    "</small><b>" +
    v +
    "</b></div></div>",
  stats = (a) =>
    '<div class="stats">' + a.map((x) => stat(...x)).join("") + "</div>",
  bar = (t, n) =>
    '<div class="bar"><div class="row">' +
    t +
    "<b>" +
    pct(n) +
    '</b></div><progress max="100" value="' +
    Math.min(100, n || 0) +
    '"></progress></div>',
  table = (head, a) =>
    a.length
      ? '<div class="scroll"><table><thead><tr>' +
        head
          .split("|")
          .map((t) => "<th>" + t + "</th>")
          .join("") +
        "</tr></thead><tbody>" +
        a
          .map(
            (line) =>
              "<tr>" +
              line.map((x) => "<td>" + (x ?? "—") + "</td>").join("") +
              "</tr>",
          )
          .join("") +
        "</tbody></table></div>"
      : empty(),
  file = (r) =>
    r.file ? '<a href="/file/' + r.id + '">↓ ' + E(r.file) + "</a>" : "",
  printBtn = () => btn("طباعة / PDF", "print()", "quiet");
function toast(t) {
  let a = $("toast");
  a.hidden = false;
  a.textContent = t;
  clearTimeout(flashTimer);
  flashTimer = setTimeout(() => (a.hidden = true), 3500);
}
async function api(path, data, f) {
  let opt = { headers: { "X-Madar": "1" } };
  if (data) {
    opt.method = "POST";
    if (f) {
      let fd = new FormData();
      fd.append("data", JSON.stringify(data));
      fd.append("file", f);
      opt.body = fd;
    } else {
      opt.headers["Content-Type"] = "application/json";
      opt.body = JSON.stringify(data);
    }
  }
  let res = await fetch("/" + path, opt);
  if (res.status == 401) {
    login();
    throw Error("سجّل الدخول");
  }
  let ret = await res
    .json()
    .catch(() => ({ error: "راجع حجم الملف والبيانات" }));
  if (res.status === 403 && ret.firstLogin) {
    passwordSetup();
    throw Error("غيّر كلمة المرور المؤقتة للمتابعة");
  }
  if (!res.ok) throw Error(ret.error || "حدث خطأ");
  return ret;
}
function avatar(u, large = false) {
  const cls = "avatar" + (large ? " portraitLarge" : "");
  return u.portrait
    ? '<img class="' +
        cls +
        '" alt="صورة الطالب" src="/portrait/' +
        u.id +
        "?v=" +
        E(u.portrait) +
        '">'
    : '<span class="' + cls + '">' + E(u.name?.[0] || "") + "</span>";
}
function studentLabel(u) {
  return '<span class="flex">' + avatar(u) + E(u.name) + "</span>";
}
function photoSettings() {
  return panel(
    "الصورة الشخصية • اختياري",
    '<div class="flex">' +
      avatar(M, true) +
      '<div><p>تقدر تسيب مكان الصورة فاضي وتستخدم حسابك عادي.</p><small>JPG أو PNG أو WebP حتى ٥ ميجابايت. تظهر لولي أمرك ومدرسيك ومدير النظام فقط معك.</small></div></div><form id="photo" onsubmit="savePhoto(event)"><label>اختر صورة من جهازك<input name="file" type="file" required accept="image/jpeg,image/png,image/webp"></label><div class="actions"><button class="primary">' +
      (M.portrait ? "تغيير الصورة" : "رفع الصورة") +
      "</button>" +
      (M.portrait ? btn("حذف الصورة", "removePhoto()", "warn") : "") +
      "</div></form>",
  );
}
async function savePhoto(event) {
  event.preventDefault();
  const f = event.target.elements.file.files[0];
  if (!f || f.size > 5 * 1024 * 1024) return toast("اختر صورة حتى ٥ ميجابايت");
  await send({ kind: "portrait" }, f);
}
function removePhoto() {
  if (confirm("حذف صورتك الشخصية؟")) send({ kind: "deletePortrait" });
}
function brand(t) {
  return (
    '<div class="brand">' +
    (D && C?.logo
      ? '<img class="avatar" alt="شعار المدرسة" src="/portrait/0?v=' +
        E(C.logo) +
        '">'
      : icon("logo")) +
    "<div>مدار<small>" +
    E(t) +
    "</small></div></div>"
  );
}
function login() {
  stopUpdates();
  D = null;
  dlg.close();
  clearInterval(quizTimer);
  app.innerHTML =
    '<div class="login"><section class="cover">' +
    brand("منصة إدارة المدرسة") +
    '<div><h1>أهلاً بك في مدار</h1><p>تابع يومك الدراسي من مكان واحد.</p></div><img src="/static/school.svg"></section><section class="panel"><h1>تسجيل الدخول</h1><form id="sign"><label>كود المستخدم<input name="login" required autocomplete="username"></label><label>كلمة المرور<input name="password" type="password" required autocomplete="current-password"></label><button class="primary">دخول</button></form><small>حسابات الطلاب والمدرسين وأولياء الأمور تصدر من إدارة المدرسة فقط. طلب الالتحاق لا ينشئ حسابًا.</small></section></div>';
  if (location.port === "5056")
    $("sign").insertAdjacentHTML(
      "afterend",
      '<small>تجربة فقط • بعد التفعيل استخدم كود الحساب وكلمتك الجديدة</small><div class="grid">' +
        Object.keys(roles)
          .map((k) => btn(roles[k], "signin('" + k + "','Madar123!')"))
          .join("") +
        "</div>",
    );
  $("sign").insertAdjacentHTML(
    "beforeend",
    "<small>نسيت كلمة المرور؟ تواصل مع إدارة المدرسة لإصدار كلمة مؤقتة بعد التحقق من هويتك.</small>",
  );
  $("sign").insertAdjacentHTML(
    "afterend",
    btn("التقديم للمدرسة", "applyNow()", "quiet"),
  );
  $("sign").onsubmit = (e) => {
    e.preventDefault();
    signin(...new FormData(e.target).values());
  };
}
function applyNow() {
  modal(
    "طلب التحاق",
    '<form id="apply">' +
      field("title", "اسم الطالب") +
      field("group", "الصف المطلوب") +
      field("text", "بيانات التواصل", "area") +
      '<button class="primary">تقديم الطلب</button></form>',
  );
  $("apply").onsubmit = async (e) => {
    e.preventDefault();
    try {
      await api("apply", Object.fromEntries(new FormData(e.target)));
      dlg.close();
      toast("تم تقديم الطلب");
    } catch (e) {
      $("error").textContent = e.message;
    }
  };
}
function passwordSetup() {
  stopUpdates();
  D = null;
  dlg.close();
  clearInterval(quizTimer);
  app.innerHTML =
    '<div class="login"><section class="cover">' +
    brand("تفعيل الحساب") +
    '<div><h1>تفعيل حساب مدار</h1><p>خطوة واحدة قبل فتح حسابك.</p></div><img src="/static/school.svg"></section><section class="panel"><h2>تغيير كلمة المرور المؤقتة</h2><p class="dim">اختار كلمة مرور خاصة بيك من ٨ أحرف على الأقل، مختلفة عن اللي استلمتها من الإدارة.</p><form id="setup"><label>كلمة المرور الجديدة<input autocomplete="new-password" type="password" name="password" required minlength="8"></label><label>تأكيد كلمة المرور<input autocomplete="new-password" type="password" name="confirm" required minlength="8"></label><div class="err" role="alert" id="setupError"></div><button class="primary">حفظ وفتح الحساب</button></form>' +
    btn("تسجيل الخروج", "logout()", "quiet") +
    "</section></div>";
  $("setup").onsubmit = async (e) => {
    e.preventDefault();
    const form = e.target,
      submit = form.querySelector("button"),
      d = Object.fromEntries(new FormData(form));
    if (d.password !== d.confirm) {
      $("setupError").textContent = "تأكيد كلمة المرور غير مطابق";
      return;
    }
    submit.disabled = true;
    try {
      await api("first-password", d);
      page = "home";
      kid = 0;
      filter = "";
      await reload();
      toast("تم تغيير كلمة المرور");
    } catch (err) {
      if ($("setupError")) $("setupError").textContent = err.message;
      submit.disabled = false;
    }
  };
}
async function signin(login, password) {
  try {
    const result = await api("login", { login, password });
    kid = 0;
    page = "home";
    filter = "";
    if (result.firstLogin) return passwordSetup();
    await reload();
  } catch (e) {
    toast(e.message);
  }
}
async function logout() {
  await api("logout", {});
  login();
}
async function reload() {
  D = await api("refresh", {});
  watchUpdates();
  M = D.me;
  R = M.role;
  C = rows("settings")[0];
  if (!students().some((s) => s.id == kid)) kid = students()[0]?.id || 0;
  nav = navs[R].map(([n, i, ks]) => [
    n,
    i,
    ks
      .split(" ")
      .filter(
        (k) =>
          R != "admin" ||
          M.scope == "all" ||
          ("home message notice alert profile " + allowed[M.scope])
            .split(" ")
            .includes(k),
      ),
  ]).filter((x) => x[2].length);
  render();
}
function go(k) {
  if (!nav.some((x) => x[2].includes(k)))
    return toast("هذا القسم غير متاح لهذا الحساب");
  page = k;
  filter = "";
  dlg.close();
  if (innerWidth <= 900) document.body.classList.remove("fold");
  render();
  scrollTo(0, 0);
}
function opt(a, v) {
  return a
    .map(
      ([key, t]) =>
        '<option value="' +
        E(key) +
        '" ' +
        (key == v ? "selected" : "") +
        ">" +
        E(t) +
        "</option>",
    )
    .join("");
}
function selector() {
  return (
    '<select aria-label="الطالب" onchange="kid=+this.value;render()">' +
    opt(
      students().map((s) => [s.id, s.name + " • " + s.group]),
      kid,
    ) +
    "</select>"
  );
}
function render() {
  let tab = nav.find((x) => x[2].includes(page)) || nav[0],
    ks = nav.flatMap((x) => x[2]),
    unread = rows("message").filter((r) => r.to == M.id && !r.read).length;
  app.innerHTML =
    "<aside>" +
    brand(C.title) +
    btn("إغلاق ×", "document.body.classList.remove('fold')", "mobile") +
    nav
      .map((a) =>
        btn(
          icon(a[1]) + a[0],
          "go('" + a[2][0] + "')",
          tab == a ? "active" : "",
        ),
      )
      .join("") +
    '<div class="bottom"><small>' +
    E(C.year) +
    "<br>" +
    E(C.term) +
    "</small></div>" +
    btn(icon("logout") + "تسجيل الخروج", "logout()") +
    '</aside><div class="shell"><header><div class="flex">' +
    btn(icon("menu"), "document.body.classList.toggle('fold')", "plain") +
    '<input type="search" placeholder="بحث في مدار…" list="search" onchange="searchFor(this.value)"><datalist id="search">' +
    ks.map((k) => "<option>" + names[k] + "</option>").join("") +
    '</datalist></div><div class="flex">' +
    btn(localStorage.lang == "en" ? "ع" : "EN", "lang()", "plain") +
    btn(icon("moon"), "theme()", "plain") +
    link(
      "message",
      icon("chat") + (unread ? "<em>" + unread + "</em>" : ""),
      "pill quiet",
    ) +
    link("alert", icon("bell"), "quiet") +
    '<div class="user">' +
    avatar(M) +
    "<div><b>" +
    E(M.name) +
    "</b><small>" +
    E(M.subject || scopes[M.scope] || roles[R]) +
    '</small></div></div></div></header><main><div class="title"><h1>' +
    names[page] +
    "</h1>" +
    (R == "parent"
      ? selector()
      : "<small>" +
        new Date().toLocaleDateString("ar-EG", {
          weekday: "long",
          day: "numeric",
          month: "long",
          year: "numeric",
        }) +
        "</small>") +
    "</div>" +
    (tab[2].length > 1
      ? '<div class="tabs">' +
        tab[2]
          .map((k) => link(k, null, page == k ? "active" : "plain"))
          .join("") +
        "</div>"
      : "") +
    content() +
    "</main></div>";
  translateUI();
}
function searchFor(s) {
  let k = nav.flatMap((a) => a[2]).find((x) => names[x].includes(s));
  if (k) go(k);
  else toast("اكتب اسم قسم من القائمة");
}
function alertsToggle() {
  let k = "silent" + M.id;
  localStorage[k] = localStorage[k] == "yes" ? "no" : "yes";
  render();
}
function theme() {
  localStorage.dark = document.body.classList.toggle("dark");
}
function modal(t, body) {
  dlg.innerHTML =
    '<div class="title"><h2>' +
    t +
    "</h2>" +
    btn("×", "dlg.close()", "quiet") +
    '</div><div id="error" class="err"></div>' +
    body;
  translateUI();
  dlg.showModal();
  dlg.scrollTop = 0;
}
async function send(data, f, quiet = false) {
  try {
    let a = await api("act", data, f);
    if (!quiet) {
      dlg.close();
      await reload();
      toast("تم الحفظ بنجاح");
    }
    return a;
  } catch (e) {
    if (dlg.open) $("error").textContent = e.message;
    else toast(e.message);
  }
}
const command = (k, id) => send({ kind: k, id });
const gnames = () =>
  R == "teacher" ? M.groups : rows("class").map((r) => r.group);
function field(k, t, type = "text", v = "", optional = false) {
  let attr = ' name="' + k + '" ' + (optional ? "" : "required") + " ",
    a = Array.isArray(type)
      ? "<select " + attr + ">" + opt(type, v) + "</select>"
      : type == "area"
        ? "<textarea " + attr + ">" + E(v) + "</textarea>"
        : type == "check"
          ? '<input type="checkbox" name="' +
            k +
            '" ' +
            (v ? "checked" : "") +
            ">"
          : "<input " +
            attr +
            ' type="' +
            type +
            '" value="' +
            E(v) +
            '" ' +
            (type == "number" ? 'step="any"' : "") +
            ">";
  return "<label>" + t + a + "</label>";
}
const choices = (a) => a.map((x) => [x, x]),
  numKeys =
    "delta extra deduction owner student parent to score amount capacity total passmark weekday minutes tries variants target week daily hw final count".split(
      " ",
    );
function form(kind, html, id = 0, title = names[kind], extra = {}) {
  modal(
    title,
    '<form id="entry">' + html + '<button class="primary">حفظ</button></form>',
  );
  $("entry").onsubmit = async (e) => {
    e.preventDefault();
    let d = { kind, id, ...extra };
    if (kind == "quiz") d.questions = [];
    if (kind == "user" || kind == "edit") d.groups = [];
    let f;
    for (let a of e.target.elements) {
      let k = a.name;
      if (!k) continue;
      if (a.type == "file") f = a.files[0];
      else if (
        a.type == "checkbox" &&
        ["questions", "groups", "targets"].includes(k)
      ) {
        d[k] ??= [];
        if (a.checked) d[k].push(k == "groups" ? a.value : +a.value);
      } else
        d[k] =
          a.type == "checkbox"
            ? a.checked
            : numKeys.includes(k)
              ? +a.value
              : a.type === "password"
                ? a.value
                : a.value.trim();
    }
    if (
      kind === "import" ||
      ((kind === "edit" || kind === "user") &&
        d.role === "student" &&
        d.parent !== (user(id).parent || 0))
    ) {
      const note =
        kind === "import"
          ? "هل راجعت هوية كل ولي أمر وصلة القرابة قبل استيراد روابط الأبناء؟"
          : "الطالب " +
            d.name +
            " • " +
            (d.parent
              ? "ربط بحساب " +
                user(d.parent).name +
                " (" +
                user(d.parent).login +
                ")"
              : "فك الارتباط الحالي") +
            "\nهل راجعت الهوية وصلة القرابة وتؤكد التغيير؟";
      if (!confirm(note)) return;
      d.verified = true;
    }
    let button = e.target.querySelector("button");
    button.disabled = true;
    await send(d, f);
    button.disabled = false;
  };
}
const upload = () =>
    field(
      "file",
      "مرفق اختياري • PDF، صورة، Word أو Excel حتى ٥ ميجا",
      "file",
      "",
      true,
    ),
  checklist = (k, a, v = []) =>
    a
      .map(
        ([i, t]) =>
          '<label class="check"><input name="' +
          k +
          '" type="checkbox" value="' +
          E(i) +
          '" ' +
          (v.includes(i) ? "checked" : "") +
          ">" +
          E(t) +
          "</label>",
      )
      .join(""),
  days = [
    "الأحد",
    "الإثنين",
    "الثلاثاء",
    "الأربعاء",
    "الخميس",
    "الجمعة",
    "السبت",
  ];
function create(k, id = 0) {
  let r = byId(id),
    F = field,
    title = F("title", "العنوان أو البيان"),
    text = F("text", "التفاصيل", "area"),
    date = F("date", "التاريخ", "date", D.today),
    room = F("room", "القاعة"),
    group = F("group", "الفصل", choices(gnames())),
    grade = F(
      "grade",
      "الصف (الجزء قبل /)",
      choices([...new Set(gnames().map((x) => x.split("/")[0]))]),
      r.grade,
    ),
    lesson = F("lesson", "الدرس", "text", r.lesson),
    student = F(
      "student",
      "الطالب",
      students().map((x) => [x.id, x.name + " • " + x.group]),
      kid,
    ),
    teachers = people("teacher").map((x) => [x.id, x.name + " • " + x.subject]),
    teacher = F("owner", "المدرس", teachers),
    amount = F("amount", "القيمة", "number"),
    score = F("score", "الدرجة من 100", "number", r.score),
    start = F("start", "البداية", "time", "08:00"),
    due = F("due", "آخر موعد", "datetime-local"),
    status = F(
      "status",
      "الحالة",
      choices(["حاضر", "غائب", "متأخر", "انصراف مبكر"]),
    ),
    q =
      grade +
      F("unit", "الوحدة", "text", r.unit, true) +
      lesson +
      F("level", "الصعوبة", choices(["سهل", "متوسط", "صعب"]), r.level) +
      F("title", "السؤال", "area", r.title) +
      F(
        "choices",
        "الاختيارات مفصولة بعلامة | أو اتركها لإجابة قصيرة",
        "text",
        r.choices,
        true,
      ) +
      F("answer", "الإجابة الصحيحة", "text", r.answer) +
      F("explain", "شرح الإجابة", "area", r.explain),
    fields = {
      availability:
        date +
        F(
          "start",
          "البداية",
          choices(
            Array.from(
              { length: 24 },
              (_, j) =>
                String(7 + Math.floor(j / 2)).padStart(2, "0") +
                ":" +
                (j % 2 ? "30" : "00"),
            ),
          ),
        ),
      quota:
        teacher +
        grade +
        lesson +
        F("target", "عدد الأسئلة المطلوب", "number", 5) +
        F("deadline", "الموعد النهائي", "date"),
      promote:
        F("source", "نقل الطلاب من", choices(gnames())) +
        F("destination", "إلى الفصل", choices(gnames())) +
        "<small>تتغير عضوية الفصل لجميع طلابه مع بقاء السجلات السابقة.</small>",
      broadcast:
        F("audience", "الفئة", [
          ["all", "الجميع"],
          ...Object.entries(roles).slice(1),
        ]) +
        F("group", "الفصل", [["", "الكل"], ...choices(gnames())], "", true) +
        text,
      class:
        F("group", "رمز الصف والفصل مثل 1/أ") +
        title +
        room +
        F("capacity", "السعة", "number", 30),
      subject:
        F("title", "اسم المادة") +
        grade +
        F("total", "المجموع", "number", 100) +
        F("passmark", "درجة النجاح", "number", 50) +
        F("text", "تفاصيل المادة", "area", "", true),
      slot:
        teacher +
        group +
        "<small>تُحدد المادة تلقائيًا من تكليف المدرس.</small>" +
        room +
        F(
          "weekday",
          "اليوم",
          days.map((x, i) => [i, x]),
        ) +
        start +
        F("end", "النهاية", "time", "08:45"),
      exam: group + title + date + start + room,
      attendance: student + date + status,
      staffday: teacher + date + status,
      generate: F(
        "count",
        "حصص إضافية لكل مدرس في كل فصل أسبوعياً",
        "number",
        1,
      ),
      scan: F("token", "امسح كود الطالب بقارئ QR متصل كلوحة مفاتيح"),
      question: q,
      revise: q,
      material: group + title + text + upload(),
      homework:
        group +
        F("student", "تخصيص لطالب", [
          [0, "كل الفصل"],
          ...students().map((x) => [x.id, x.name + " • " + x.group]),
        ]) +
        title +
        lesson +
        text +
        due +
        F("late", "قبول التسليم المتأخر", "check") +
        "<details><summary>تخصيص لمجموعة من الفصل بدلًا من طالب واحد</summary><small>اترك الاختيار السابق على كل الفصل ثم حدد الأسماء هنا.</small>" +
        checklist(
          "targets",
          students().map((s) => [s.id, s.name + " • " + s.group]),
        ) +
        "</details>" +
        upload() +
        "<b>أسئلة اختيارية من البنك للتصحيح الآلي</b>" +
        checklist(
          "questions",
          rows("question")
            .filter((x) => !x.private)
            .map((x) => [x.id, x.grade + " • " + x.title]),
        ),
      submission: F("text", "إجابتك", "area", "", true) + upload(),
      review:
        score +
        F("feedback", "ملاحظات التصحيح", "area", "", true) +
        F("valid", "محاولة فعلية تستحق نقاط الواجب", "check", r.valid),
      quiz:
        group +
        title +
        lesson +
        F("start", "وقت الفتح", "datetime-local", local().slice(0, 16)) +
        due +
        F("minutes", "المدة بالدقائق", "number", 15) +
        F("tries", "عدد المحاولات", "number", 1) +
        F("release", "عرض النتيجة", choices(["فوري", "بعد الإغلاق"])) +
        F("variants", "عدد النماذج • الافتراضي تغيير ترتيب الأسئلة", [
          [1, "نموذج واحد"],
          [2, "A / B"],
          [3, "A / B / C"],
          [4, "A / B / C / D"],
        ]) +
        F(
          "balanced",
          "قسّم الأسئلة إلى نماذج مختلفة ومتساوية في الدرس والصعوبة والنوع",
          "check",
        ) +
        F("direct", "سؤال مباشر خاص بالاختبار (اختياري)", "area", "", true) +
        F(
          "solution",
          "إجابة قصيرة صحيحة أو اتركها فارغة للتصحيح اليدوي",
          "text",
          "",
          true,
        ) +
        "<b>أسئلة من بنك المادة</b>" +
        btn("اختيار عشوائي من نفس الصف", "randomQuestions()") +
        checklist(
          "questions",
          rows("question")
            .filter((x) => !x.private)
            .map((x) => [x.id, x.grade + " • " + x.title]),
        ),
      grade:
        student +
        F(
          "type",
          "نوع التقييم",
          choices(["كويز", "ميدتيرم", "فاينل", "تقييم"]),
        ) +
        title +
        lesson +
        score,
      rescore: score,
      bonus:
        student +
        F("amount", "عدد النقاط", choices([1, 2, 3, 4, 5])) +
        F("title", "سبب البونص"),
      adjust: student + amount + F("title", "سبب التصحيح"),
      message:
        F(
          "to",
          "إلى",
          D.users
            .filter((u) => u.contact)
            .map((u) => [u.id, u.name + " • " + (u.subject || roles[u.role])]),
          id,
        ) +
        text +
        upload(),
      meeting: student + F("to", "المدرس", teachers) + date + start + text,
      excuse: student + date + text + upload(),
      complaint: title + text + upload(),
      resolve:
        F(
          "status",
          "تحديث الحالة",
          choices(["مقبول", "مرفوض", "قيد المراجعة", "مغلق"]),
        ) + F("reply", "الرد", "area"),
      notice:
        title +
        text +
        F("group", "الفصل", [["", "الكل"], ...choices(gnames())], "", true) +
        F(
          "audience",
          "الجمهور",
          [["", "الجميع"], ...Object.entries(roles)],
          "",
          true,
        ) +
        F("start", "وقت النشر", "datetime-local", local().slice(0, 16)) +
        upload(),
      expense: title + amount + date,
      salary:
        teacher +
        title +
        F("amount", "الراتب الأساسي", "number") +
        F("extra", "الحوافز", "number", 0) +
        F("deduction", "الخصومات", "number", 0) +
        date,
      inventory:
        title +
        F("amount", "الرصيد الافتتاحي", "number") +
        F("location", "المخزن") +
        F("custodian", "مسؤول العهدة") +
        text,
      application: F("title", "اسم المتقدم") + group + text,
      password:
        F("old", "كلمة المرور الحالية", "password") +
        F("password", "كلمة المرور الجديدة", "password"),
      import: F(
        "file",
        "Excel • أول صف للعناوين ثم الكود، الاسم، الفصل، رقم ولي الأمر، كلمة المرور",
        "file",
      ),
    };
  for (let x of ["payment", "fee", "discount"])
    fields[x] = student + title + amount + date;
  for (let x of ["behavior", "bus", "clinic"])
    fields[x] = student + title + text + date;
  fields.bus +=
    F("driver", "السائق") +
    F("vehicle", "رقم المركبة") +
    F("stop", "محطة ركوب الطالب");
  fields.clinic +=
    F("action", "الإجراء المتخذ") +
    F("follow", "موعد المتابعة", "date", "", true);
  fields.settings = [
    "title",
    "year",
    "term",
    "termstart",
    "target",
    "deadline",
    "passmark",
    "hw",
    "daily",
    "week",
    "final",
    "locked",
  ]
    .map((x, j) =>
      F(
        x,
        [
          "اسم المدرسة",
          "السنة الدراسية",
          "الفصل الدراسي",
          "بداية الترم",
          "هدف الأسئلة لكل مدرس",
          "الموعد النهائي",
          "نسبة النجاح",
          "نقاط الواجب",
          "نقاط يوم الحضور",
          "مكافأة الأسبوع",
          "أقصى نقاط الفاينل",
          "قفل إدخال وتعديل الدرجات",
        ][j],
        x == "locked"
          ? "check"
          : numKeys.includes(x)
            ? "number"
            : ["termstart", "deadline"].includes(x)
              ? "date"
              : "text",
        C[x] ?? (x == "termstart" ? D.today.slice(0, 4) + "-09-01" : ""),
      ),
    )
    .join("");
  form(
    k,
    fields[k],
    id,
    names[k] ||
      {
        promote: "نقل فصل كامل",
        broadcast: "رسالة جماعية",
        scan: "حضور بالرمز",
        import: "استيراد الطلاب",
        revise: "تعديل السؤال",
      }[k],
    k == "submission" ? { task: id } : {},
  );
}
function randomQuestions() {
  let a = [...document.querySelectorAll("[name=questions]")];
  a.forEach((x) => (x.checked = false));
  a = a.filter(
    (x) =>
      byId(+x.value).grade == $("entry").elements.group.value.split("/")[0],
  );
  let n = +prompt("عدد الأسئلة من " + a.length, a.length);
  while (n-- > 0 && a.length)
    a.splice(Math.floor(Math.random() * a.length), 1)[0].checked = true;
}
function account(role, id = 0) {
  if (["student", "teacher"].includes(role) && !gnames().length)
    return modal(
      "إضافة فصل",
      "أضف الفصل قبل إنشاء الحساب." +
        actions(btn("إضافة فصل", "create('class')")),
    );
  if (role === "teacher" && !rows("subject").length)
    return modal(
      "إضافة مادة",
      "سجّل المادة للصف قبل تكليف المدرس." +
        actions(btn("إضافة مادة", "create('subject')")),
    );
  let u = user(id),
    s = field("name", "الاسم بالكامل", "text", u.name);
  if (!id)
    s +=
      field("login", "كود الدخول") +
      field("password", "كلمة مرور مؤقتة (٨ أحرف على الأقل)", "password");
  if (!id && role !== "admin")
    s +=
      "<small>سيُطلب من صاحب الحساب تغيير كلمة المرور قبل فتح حسابه لأول مرة.</small>";
  if (role == "student")
    s +=
      field("group", "الفصل", choices(gnames()), u.group) +
      field(
        "parent",
        "ولي الأمر",
        [
          [0, "بدون ربط"],
          ...D.users
            .filter(
              (x) => x.role === "parent" && (!x.disabled || x.id == u.parent),
            )
            .map((x) => [
              x.id,
              x.name +
                " • " +
                x.login +
                " • #" +
                x.id +
                (x.disabled ? " (موقوف)" : ""),
            ]),
        ],
        u.parent,
      );
  if (role == "teacher")
    s +=
      field(
        "subject",
        "المادة المسجلة",
        [
          ["", "اختر المادة"],
          ...choices([...new Set(rows("subject").map((r) => r.title))]),
        ],
        u.subject,
      ) +
      '<b>الفصول المكلّف بها</b><div class="stack" id="teachingRooms"></div>';
  if (role == "admin")
    s += field("scope", "الصلاحيات", Object.entries(scopes), u.scope);
  form(id ? "edit" : "user", s, id, roles[role], { role });
  if (role === "teacher") {
    const subject = $("entry").elements.subject;
    function updateRooms() {
      const grades = new Set(
        rows("subject")
          .filter((x) => x.title === subject.value)
          .map((x) => x.grade),
      );
      const list = gnames().filter((x) => grades.has(x.split("/")[0]));
      $("teachingRooms").innerHTML = list.length
        ? checklist(
            "groups",
            choices(list),
            subject.value === u.subject ? u.groups : [],
          )
        : "<small>اختر المادة لعرض فصولها. لو فصل مش ظاهر، سجّل المادة للصف بتاعه أولًا.</small>";
    }
    subject.onchange = updateRooms;
    updateRooms();
  }
}
const addBtn = (k, t = "إضافة") =>
    btn(icon("plus") + t, "create('" + k + "')", "primary"),
  doBtn = (t, k, id) => btn(t, "create('" + k + "'," + id + ")"),
  cmd = (t, k, id) => btn(t, "command('" + k + "'," + id + ")", "quiet"),
  download = (k) => '<a href="/excel/' + k + '">Excel ↓</a>';
function issueTemporary(id) {
  const target = user(id);
  const label =
    E(target.name) + " • " + E(target.login) + " • " + roles[target.role];
  modal(
    "إصدار كلمة مرور مؤقتة",
    '<form id="issueTemporary"><b>' +
      label +
      '</b><p>هيتم إلغاء كلمة المرور الحالية وإنهاء الجلسات المفتوحة. الكلمة الجديدة صالحة لمدة ٢٤ ساعة.</p><label class="check"><input type="checkbox" required name="verified">تحققت من هوية صاحب الحساب</label><label>كلمة مرورك أنت كمدير<input type="password" autocomplete="current-password" required name="adminPassword"></label><button class="primary">إصدار كلمة مؤقتة</button></form>',
  );
  const f = $("issueTemporary");
  f.onsubmit = async (e) => {
    e.preventDefault();
    const b = f.querySelector("button");
    b.disabled = true;
    try {
      const result = await api("reset-password", {
        id,
        verified: f.elements.verified.checked,
        adminPassword: f.elements.adminPassword.value,
      });
      if (!dlg.open || !f.isConnected) return;
      modal(
        "سلّم الكلمة لصاحب الحساب فقط",
        '<div class="stack"><b>' +
          label +
          '</b><p>الكلمة بتظهر هنا مرة واحدة. صاحب الحساب لازم يغيّرها عند الدخول.</p><input id="temporaryValue" dir="ltr" readonly aria-label="كلمة المرور المؤقتة" style="text-align:center;font: bold 21px monospace"><p>صالحة حتى ' +
          new Date(result.expires * 1000).toLocaleString("ar-EG") +
          "</p>" +
          btn("تم التسليم وإغلاق النافذة", "dlg.close()", "primary") +
          "</div>",
      );
      const input = $("temporaryValue");
      input.value = result.temporary;
      input.onclick = () => input.select();
      dlg.addEventListener(
        "close",
        () => {
          input.value = "";
        },
        { once: true },
      );
    } catch (err) {
      if (f.isConnected) $("error").textContent = err.message;
      else toast(err.message);
    } finally {
      f.elements.adminPassword.value = "";
      b.disabled = false;
    }
  };
}
function users() {
  return (
    actions(
      ...Object.keys(roles).map((k) =>
        btn("+ " + roles[k], "account('" + k + "')"),
      ),
      addBtn("import", "استيراد"),
      addBtn("promote", "نقل فصل كامل"),
      download("user"),
    ) +
    panel(
      "",
      table(
        "رقم|الاسم|الكود|الحساب|الفصل أو المادة|ولي الأمر|إدارة",
        D.users.map((u) => [
          u.id,
          u.role === "student" ? studentLabel(u) : E(u.name),
          E(u.login),
          roles[u.role],
          u.role === "teacher"
            ? E(u.subject) + "<br><small>" + E(u.groups.join("، ")) + "</small>"
            : E(u.group || scopes[u.scope]),
          u.role === "student"
            ? u.parent
              ? nameOf(u.parent) + " #" + u.parent
              : "بدون ربط"
            : "—",
          actions(
            btn("تعديل", "account('" + u.role + "'," + u.id + ")"),
            u.id != M.id
              ? cmd(u.disabled ? "تفعيل" : "إيقاف", "disable", u.id)
              : "",
            u.id !== M.id && !u.disabled
              ? btn("كلمة مرور مؤقتة", "issueTemporary(" + u.id + ")", "quiet")
              : "",
            u.role == "student" ? btn("QR", "showQR(" + u.id + ")") : "",
          ),
        ]),
      ),
    )
  );
}
function showQR(i) {
  modal(nameOf(i), '<img class="qr" src="/qr/' + i + '">');
}
function rankData(i) {
  let a = D.ranks
      .filter((r) => r.grade == user(i).group?.split("/")[0])
      .sort((a, b) => b.totals[period] - a.totals[period]),
    r = a.find((r) => r.id == i),
    n = r?.totals[period] || 0,
    pos = a.filter((x) => x.totals[period] > n).length + 1;
  return { a, r, n, pos };
}
const levels = ["Bronze", "Silver", "Gold", "Diamond", "Master", "Legend"],
  level = (n) => levels[[50, 100, 200, 350, 500].filter((x) => x <= n).length];
function leaderboard() {
  let { a, r, n, pos } = rankData(kid);
  if (!r) return empty();
  let next = a[pos - 2],
    l = r.ledger,
    awards = [
      l.filter((x) => x[1] == "حضور").length >= 20 ? "مثابر" : "",
      mine("grade").filter((x) => x.score == 100 && x.type == "كويز").length >=
      5
        ? "القناص"
        : "",
      mine("submission").filter((x) => x.valid).length >= 30 ? "المجتهد" : "",
      pos == 1 && n > 0 ? "متصدر الترتيب" : "",
      sustained(kid) ? "المستمر" : "",
      fullAttendance(kid) ? "الملتزم" : "",
    ].filter(Boolean);
  return (
    actions(
      R == "admin" ? selector() : "",
      ...["الإجمالي", "آخر ٧ أيام", "آخر ٣٠ يوم", "الترم", "السنة"].map(
        (t, i) =>
          btn(
            t,
            "period=" + i + ";render()",
            period == i ? "primary" : "quiet",
          ),
      ),
    ) +
    stats([
      ["award", "المركز", pos + " من " + a.length],
      ["chart", "النقاط", n],
      ["award", "المستوى", level(r.totals[0])],
      [
        "chart",
        "لتجاوز المركز الأعلى",
        next ? next.totals[period] - n + 1 : "في الصدارة",
      ],
    ]) +
    (R != "parent" ? podium(a) : "") +
    panel(
      "الأوسمة",
      awards.map(tag).join(" ") || "واصل التقدم للحصول على أول وسام",
    ) +
    (R == "parent"
      ? ""
      : panel(
          "ترتيب الصف " + E(r.grade),
          table(
            "المركز|الطالب|النقاط",
            a.map((x) => [
              a.findIndex((y) => y.totals[period] == x.totals[period]) + 1,
              x.id == kid ? tag(E(x.name)) : E(x.name),
              x.totals[period],
            ]),
          ),
        )) +
    panel(
      "سجل النقاط الكامل",
      table(
        "التاريخ|السبب|النقاط",
        l.map((x) => x.map(E)),
      ),
    )
  );
}
function chart(a) {
  return a.length
    ? '<div class="chart">' +
        a
          .slice(-8)
          .map(
            (x) =>
              "<div><b>" +
              x.score +
              '%</b><i style="height:' +
              x.score * 1.32 +
              'px"></i><small>' +
              E(x.lesson) +
              "</small></div>",
          )
          .join("") +
        "</div>"
    : empty("لا توجد تقييمات كافية");
}
function perf(i) {
  let n = avg(i);
  return n == null
    ? "لم يُقيّم"
    : n >= 85
      ? "متفوق"
      : n < 60
        ? "يحتاج مساعدة"
        : "متوسط";
}
function roster(early = false) {
  let a = students().filter(
    (s) =>
      (!filter || perf(s.id) == filter) &&
      (!early || perf(s.id) == "يحتاج مساعدة" || decline(s.id)),
  );
  return (
    actions(
      ...["", "متفوق", "متوسط", "يحتاج مساعدة", "لم يُقيّم"].map((x) =>
        btn(
          x || "الكل",
          "filter='" + x + "';render()",
          filter == x ? "primary" : "quiet",
        ),
      ),
    ) +
    panel(
      "",
      table(
        "الطالب|الفصل|المتوسط|الحالة|المتابعة",
        a.map((s) => [
          studentLabel(s),
          E(s.group),
          pct(avg(s.id)),
          tag(perf(s.id)) + (decline(s.id) ? " ↓" : ""),
          btn(
            R === "teacher" ? "الملف وتحليل الأخطاء" : "الملف الدراسي",
            "kid=" + s.id + ";go('stats')",
          ),
        ]),
      ),
    )
  );
}
function decline(i) {
  let a = rows("grade").filter((r) => r.student == i);
  return a.some((r) => {
    let b = a.filter((x) => x.subject == r.subject);
    return b.length > 1 && b.at(-1).score < b.at(-2).score - 10;
  });
}
function lessonBreakdown() {
  const lessons = new Map();
  for (const e of D.evidence.filter((v) => v.student === kid)) {
    const key = [e.unit, e.lesson].filter(Boolean).join(" • ");
    if (!lessons.has(key))
      lessons.set(key, { title: key, events: [], questions: new Map() });
    const l = lessons.get(key);
    l.events.push(e);
    const id = JSON.stringify([e.question, e.title, e.expected]);
    if (!l.questions.has(id)) l.questions.set(id, []);
    l.questions.get(id).push(e);
  }
  return [...lessons.values()]
    .map((l) => {
      const histories = [...l.questions.values()].filter((h) =>
        h.some((e) => e.result != "correct"),
      );
      const active = histories.filter((h) => h.at(-1).result != "correct");
      const wrong = l.events.filter((e) => e.result == "wrong").length;
      const blank = l.events.filter((e) => e.result == "blank").length;
      return {
        ...l,
        histories,
        active,
        wrong,
        blank,
        priority: active.filter((h) => h.at(-1).result == "wrong").length,
      };
    })
    .sort(
      (a, b) =>
        b.priority - a.priority ||
        b.active.length - a.active.length ||
        b.wrong - a.wrong,
    );
}
function supportTask(i) {
  const l = lessonBreakdown()[i];
  create("homework");
  const form = $("entry").elements;
  form.group.value = child().group;
  form.student.value = kid;
  form.lesson.value = l.title;
  form.title.value = "تدريب تقوية • " + l.title;
  form.text.value =
    "راجع الدرس، ثم أعد حل الأسئلة المحددة مع كتابة كل إجابة في سطر مستقل.";
  const ids = l.active.map((h) => h.at(-1).question);
  let count = 0;
  for (let box of document.querySelectorAll("#entry [name=questions]")) {
    box.checked =
      ids.includes(+box.value) &&
      byId(+box.value).grade === child().group.split("/")[0];
    if (box.checked) count++;
  }
  if (!count) form.text.value = "راجع الدرس واكتب خطوات الحل بالتفصيل.";
  $("error").textContent =
    "مسودة خاصة بالطالب " +
    child().name +
    " • تم اختيار " +
    count +
    " من أسئلة البنك المتاحة. راجع الأسئلة وحدد موعد التسليم قبل الحفظ.";
}
function diagnosis() {
  const lessons = lessonBreakdown();
  const heading = avatar(child()) + " تحليل الأخطاء • " + nameOf(kid);
  if (!lessons.length)
    return panel(
      heading,
      empty(
        "لا توجد إجابات على أسئلة قابلة للتصحيح الآلي حتى الآن. الدرجات وحدها لا تحدد السؤال الذي أخطأ فيه الطالب.",
      ),
    );
  const first = lessons[0];
  let intro = first.active.length
    ? '<div class="focusTopic"><b>' +
      (first.priority ? "ابدأ بمراجعة " : "تابع الأسئلة المتروكة في ") +
      E(first.title) +
      "</b><p>عدد الأسئلة التي تحتاج متابعة حسب آخر إجابة لكل سؤال • " +
      first.active.length +
      "</p></div>"
    : tag("لا توجد أخطاء معلّقة في آخر إجابة لكل سؤال");
  return panel(
    heading,
    intro +
      '<p class="dim">الترتيب حسب عدد الأسئلة المختلفة التي ما زالت خاطئة، ثم المتروكة. الإحصائيات تشمل المحاولات السابقة، وآخر تسليم لكل واجب.</p>' +
      lessons
        .map((l, i) => {
          const lines = l.histories
            .sort(
              (a, b) =>
                Number(a.at(-1).result == "correct") -
                Number(b.at(-1).result == "correct"),
            )
            .map((h) => {
              const q = h.at(-1),
                errors = h.filter((x) => x.result == "wrong").length;
              const label =
                q.result == "correct"
                  ? "صحّح الإجابة لاحقًا"
                  : q.result == "blank"
                    ? "لم يُجب"
                    : errors > 1
                      ? "خطأ متكرر"
                      : "إجابة خاطئة";
              return (
                '<article class="mistake">' +
                row(
                  "<b>" + E(q.title) + "</b>",
                  q.result == "correct"
                    ? tag(label)
                    : '<span class="warn">' + label + "</span>",
                ) +
                '<div class="grid"><div><small>آخر إجابة للطالب</small><p class="text">' +
                E(q.response ?? "الإجابة غير محفوظة") +
                (q.response === "" ? "بدون إجابة" : "") +
                '</p></div><div><small>الإجابة الصحيحة</small><p class="text">' +
                E(q.expected) +
                "</p></div></div>" +
                (q.explain ? '<p class="dim">' + E(q.explain) + "</p>" : "") +
                "<details><summary>سجل المحاولات (" +
                h.length +
                ")</summary>" +
                table(
                  "التاريخ|المصدر|إجابة الطالب|النتيجة",
                  h
                    .slice()
                    .reverse()
                    .map((x) => [
                      when(x.at),
                      E(x.source),
                      E(x.response ?? "الإجابة غير محفوظة") || "—",
                      { correct: "صحيحة", wrong: "خطأ", blank: "متروكة" }[
                        x.result
                      ],
                    ]),
                ) +
                "</details></article>"
              );
            })
            .join("");
          return (
            '<details class="topic" ' +
            (i == 0 ? "open" : "") +
            "><summary>" +
            E(l.title) +
            " • " +
            l.wrong +
            " خطأ من " +
            l.events.length +
            " محاولة • متروك " +
            l.blank +
            "</summary>" +
            (l.active.length
              ? btn("تجهيز واجب تقوية للطالب", "supportTask(" + i + ")")
              : "") +
            (lines || tag("كل الإجابات صحيحة")) +
            "</details>"
          );
        })
        .join(""),
  );
}

function analysisPage(weekly = false) {
  let s = child(),
    a = mine("grade").filter(
      (r) => !weekly || Date.now() - Date.parse(r.at) <= 604800000,
    ),
    b = mine("attendance").filter(
      (r) => !weekly || Date.now() - Date.parse(r.date) <= 604800000,
    ),
    hw = items("homework").filter(
      (x) =>
        (!x.group || x.group == s.group) && (!x.student || x.student == kid),
    ),
    sub = mine("submission").filter((x) => hw.some((y) => y.id == x.task)),
    lessons = [...new Set(a.map((x) => x.subject + " • " + x.lesson))],
    bank = mine("practice");
  const practiceSummary = bank.length
    ? panel(
        "نتائج التدريب حسب الدرس",
        [...new Set(bank.map((x) => x.lesson))]
          .map((t) =>
            bar(
              E(t),
              mean(
                bank
                  .filter((x) => x.lesson == t)
                  .map((x) => (x.correct ? 100 : 0)),
              ),
            ),
          )
          .join(""),
      )
    : "";
  return (
    actions(
      ["admin", "teacher"].includes(R) ? selector() : "",
      printBtn(),
      R == "teacher"
        ? doBtn("راسل الطالب", "message", kid) +
            (s.parent ? doBtn("راسل ولي الأمر", "message", s.parent) : "")
        : "",
    ) +
    stats([
      ["chart", "متوسط التقييمات", pct(mean(a.map((x) => x.score)))],
      ["list", "الواجبات الكلية", sub.length + "/" + hw.length],
      [
        "award",
        "إجمالي البونص",
        mine("bonus").reduce((t, x) => t + x.amount, 0),
      ],
      R == "teacher"
        ? [
            "book",
            "دقة التدريب",
            pct(mean(bank.map((x) => (x.correct ? 100 : 0)))),
          ]
        : ["users", "متوسط الفصل العام", pct(D.avg[s.group])],
    ]) +
    (R === "teacher" ? diagnosis() : R === "student" ? recommendations() : "") +
    '<div class="split">' +
    panel("تطور النتائج • " + E(s.name), chart(a)) +
    panel(
      "نقاط القوة والضعف",
      lessons
        .map((l) => {
          let n = mean(
            a
              .filter((x) => x.subject + " • " + x.lesson == l)
              .map((x) => x.score),
          );
          return bar(
            E(l) + " • " + (n < 60 ? "يحتاج تدريب" : n >= 85 ? "قوي" : "متوسط"),
            n,
          );
        })
        .join("") || empty(),
    ) +
    "</div>" +
    practiceSummary +
    panel(
      "نتائج التقييمات",
      table(
        "المادة|التقييم|الدرجة|التاريخ",
        a.map((x) => [E(x.subject), E(x.title), x.score, when(x.at)]),
      ),
    ) +
    (R == "teacher"
      ? panel(
          "سجل البونص",
          table(
            "السبب|القيمة",
            mine("bonus").map((x) => [E(x.title), x.amount]),
          ),
        )
      : panel(
          "الحضور",
          b.filter((x) => x.status == "حاضر").length + " من " + b.length,
        )) +
    (R == "student" ? link("question", "تدرّب على الدروس من بنك الأسئلة") : "")
  );
}
function work() {
  let a = items("homework").reverse();
  return (
    (R == "teacher" ? actions(addBtn("homework", "واجب جديد")) : "") +
    a
      .map((t) => {
        let subs = rows("submission").filter((x) => x.task == t.id),
          sub = subs.find((x) => x.student == kid),
          late = t.due < local();
        let b =
          row(
            E(t.subject) + " • " + E(t.lesson),
            tag("التسليم " + when(t.due)),
          ) +
          '<p class="text">' +
          E(t.text) +
          "</p>" +
          file(t);
        if (t.questions?.length && R != "parent")
          b +=
            "<small>اكتب كل إجابة في سطر مستقل بنفس الترتيب</small>" +
            t.questions
              .map((q, j) =>
                row(j + 1 + " • " + E(byId(q).title), E(byId(q).choices)),
              )
              .join("");
        if (sub && R == "student")
          b += row("إجابتك • " + E(sub.text), file(sub));
        if (R == "teacher")
          b += table(
            "الطالب|الإجابة|المرفق|الدرجة|التصحيح",
            students()
              .filter(
                (x) => x.group == t.group && (!t.student || x.id == t.student),
              )
              .map((s) => {
                let z = subs.find((x) => x.student == s.id);
                return [
                  E(s.name),
                  z
                    ? '<div style="max-width:300px" class="text">' +
                      E(z.text) +
                      "</div>"
                    : "لم يسلم",
                  z ? file(z) : "",
                  z?.score,
                  z ? doBtn("تصحيح", "review", z.id) : "",
                ];
              }),
          );
        else
          b += row(
            tag(sub ? "تم التسليم" : late ? "متأخر" : "مطلوب") +
              " " +
              (sub
                ? E(sub.score ?? "قيد التصحيح") + " " + E(sub.feedback)
                : ""),
            R == "student" && (!late || t.late)
              ? doBtn(sub ? "إعادة التسليم" : "حل الواجب", "submission", t.id)
              : "",
          );
        return panel(E(t.title), b);
      })
      .join("") +
    (a.length ? "" : empty())
  );
}
function bank() {
  let a = rows("question").filter((x) => !x.private && !x.reserved),
    target = C.target;
  let head =
    R == "teacher"
      ? actions(addBtn("question", "إضافة سؤال")) +
        panel(
          "الالتزام المطلوب حتى " + E(C.deadline),
          bar(
            a.length +
              " من " +
              target +
              " • المتبقي " +
              Math.max(target - a.length, 0),
            Math.min(100, Math.round((a.length * 100) / (target || 1))),
          ),
        )
      : R == "admin"
        ? panel(
            "متابعة التزام المدرسين",
            table(
              "المدرس|المطلوب|المنجز|الحالة",
              people("teacher").map((t) => {
                let n = a.filter((x) => x.owner == t.id).length;
                return [
                  E(t.name),
                  target,
                  n,
                  n >= target
                    ? "مكتمل"
                    : D.today > C.deadline
                      ? "متأخر"
                      : "قيد الإنجاز",
                ];
              }),
            ),
          )
        : actions(
            btn("اختبار تدريبي", "drills()", "primary"),
            btn("سؤال عشوائي", "randomPractice()"),
            btn("المحفوظة", "filter='saved';render()"),
            btn("أخطائي", "filter='errors';render()"),
            btn("الكل", "filter='';render()"),
          );
  return (
    head +
    (R === "student" ? recommendations() : quotas()) +
    panel(
      "الأسئلة",
      '<input id="filter" placeholder="ابحث بالمادة أو الدرس أو الصعوبة" oninput="filterRows(this.value)">' +
        a
          .filter(
            (x) =>
              !filter ||
              (filter == "saved"
                ? localStorage["save" + M.id + "_" + x.id]
                : mine("practice").some(
                    (p) => p.question == x.id && !p.correct,
                  )),
          )
          .map(
            (x) =>
              '<article data-question="' +
              x.id +
              '">' +
              row(
                "<b>" +
                  E(x.title) +
                  "</b><br><small>" +
                  [x.subject, x.unit, x.lesson, x.level].map(E).join(" • ") +
                  "</small>",
                R == "student"
                  ? actions(
                      btn(
                        localStorage["save" + M.id + "_" + x.id]
                          ? "إلغاء الحفظ"
                          : "حفظ",
                        "saveQ(" + x.id + ")",
                      ),
                      btn("حل", "practice(" + x.id + ")", "primary"),
                    )
                  : E(x.answer) +
                      " " +
                      (R == "teacher" ? doBtn("تعديل", "revise", x.id) : ""),
              ) +
              "</article>",
          )
          .join(""),
    )
  );
}
function filterRows(s) {
  document
    .querySelectorAll("[data-question]")
    .forEach(
      (a) =>
        (a.hidden = !a.innerText.includes(s) && !a.textContent.includes(s)),
    );
}
function saveQ(i) {
  let k = "save" + M.id + "_" + i;
  if (localStorage[k]) delete localStorage[k];
  else localStorage[k] = 1;
  render();
}
function randomPractice() {
  let a = [...document.querySelectorAll("article:not([hidden])")];
  if (a.length)
    practice(+a[Math.floor(Math.random() * a.length)].dataset.question);
  else toast("لا توجد أسئلة مطابقة");
}
function ask(q, v) {
  return (
    "<h3>" +
    E(q.title) +
    "</h3>" +
    (q.choices
      ? q.choices
          .split("|")
          .map(
            (c) =>
              '<label class="check"><input type="radio" name="q' +
              q.id +
              '" value="' +
              E(c) +
              '" ' +
              (v == c ? "checked" : "") +
              ">" +
              E(c) +
              "</label>",
          )
          .join("")
      : field(
          "q" + q.id,
          q.essay ? "إجابة مقالية" : "إجابة قصيرة",
          q.essay ? "area" : "text",
          v,
          true,
        ))
  );
}
function practice(i) {
  let q = byId(i);
  modal(
    E(q.lesson),
    '<form id="practice">' +
      ask(q, "") +
      '<button class="primary">تحقق من الإجابة</button></form>',
  );
  $("practice").onsubmit = async (e) => {
    e.preventDefault();
    let answer = new FormData(e.target).get("q" + i);
    if (!answer) return;
    let r = await send({ kind: "practice", id: i, answer }, null, true);
    if (r) {
      modal(
        r.correct ? "إجابة صحيحة" : "حاول مرة أخرى",
        row("الإجابة الصحيحة", E(r.answer)) +
          "<p>" +
          E(r.explain) +
          "</p>" +
          btn("سؤال آخر", "randomPractice()"),
      );
      await reload();
    }
  };
}
function quizzes() {
  return (
    (R == "teacher" ? actions(addBtn("quiz", "إنشاء كويز")) : "") +
    (items("quiz")
      .reverse()
      .map((t) => {
        let attempts = rows("attempt").filter((a) => a.task == t.id),
          open = attempts.find((a) => !a.done),
          can = local() >= t.start || !t.start;
        let info =
          row(
            E(t.subject) +
              " • " +
              t.minutes +
              " دقيقة • " +
              (t.count ?? t.forms?.[0]?.length ?? t.questions?.length ?? 0) +
              " أسئلة",
            tag("حتى " + when(t.due)),
          ) + (t.start ? "يفتح " + when(t.start) : "");
        if (R == "student")
          return panel(
            E(t.title),
            info +
              row(
                "المحاولات " + attempts.length + " / " + t.tries,
                open
                  ? btn("استكمال", "take(" + open.id + ")")
                  : attempts.length < t.tries && t.due > local() && can
                    ? btn("ابدأ الكويز", "begin(" + t.id + ")", "primary")
                    : tag("غير متاح"),
              ) +
              attempts
                .filter((a) => a.done)
                .map((a) =>
                  row(
                    a.pending
                      ? "بانتظار التصحيح"
                      : a.score == null
                        ? "تظهر النتيجة بعد الإغلاق"
                        : pct(a.score) + " " + E(a.feedback),
                    a.review ? btn("مراجعة", "reviewQuiz(" + a.id + ")") : "",
                  ),
                )
                .join(""),
          );
        let done = attempts.filter((a) => a.done && !a.pending);
        if (R == "teacher")
          info += attempts
            .filter((a) => a.pending)
            .map((a) =>
              row(nameOf(a.student), btn("تصحيح يدوي", "manual(" + a.id + ")")),
            )
            .join("");
        return panel(
          E(t.title),
          info +
            row("متوسط المحاولات", pct(mean(done.map((x) => x.score)))) +
            table(
              "الطالب|المحاولات|أفضل درجة",
              students()
                .filter((x) => x.group == t.group)
                .map((s) => {
                  let list = done.filter((x) => x.student == s.id);
                  return [
                    E(s.name),
                    list.length,
                    list.length
                      ? Math.max(...list.map((x) => x.score))
                      : "لم يسلم",
                  ];
                }),
            ) +
            t.questions
              .filter((i) => !byId(i).essay)
              .map((i) =>
                bar(
                  "نسبة الخطأ • " + E(byId(i).title),
                  mean(
                    done
                      .filter((a) => a.order.includes(i))
                      .map((a) =>
                        sameAnswer(a.answers[i], byId(i).answer) ? 0 : 100,
                      ),
                  ),
                ),
              )
              .join(""),
        );
      })
      .join("") || empty())
  );
}
async function begin(i) {
  if (await send({ kind: "start", id: i })) {
    let a = rows("attempt").find((x) => x.task == i && !x.done);
    if (a) take(a.id);
  }
}
function manual(i) {
  let a = byId(i);
  form(
    "essaymark",
    a.order.map((q) => row(E(byId(q).title), E(a.answers[q]))).join("") +
      field("score", "درجة الاختبار الكامل من 100", "number") +
      field("feedback", "ملاحظات", "area", "", true),
    i,
    "التصحيح اليدوي",
  );
}
function reviewQuiz(i) {
  let a = byId(i);
  modal(
    "مراجعة الإجابات",
    a.review
      .map((r, j) =>
        row(
          E(r.title) +
            "<br>إجابتك • " +
            E(a.answers[a.order[j]]) +
            "<br>" +
            E(r.explain),
          tag(E(r.answer)),
        ),
      )
      .join(""),
  );
}
function take(i) {
  let a = byId(i);
  active = i;
  modal(
    'الوقت المتبقي <b id="remaining"></b>',
    '<form id="paper">' +
      a.order
        .map((q) =>
          ask(
            a.paper.find((x) => x.id == q),
            a.answers[q],
          ),
        )
        .join("") +
      '<button class="primary">تسليم نهائي</button></form>',
  );
  let queue = Promise.resolve(),
    answers = () =>
      Object.fromEntries(
        [...new FormData($("paper"))].map(([k, v]) => [k.slice(1), v]),
      );
  function saveDraft() {
    let d = answers();
    queue = queue.then(() =>
      send({ kind: "draft", id: i, answers: d }, null, true),
    );
  }
  $("paper").oninput = saveDraft;
  $("paper").onsubmit = async (e) => {
    e.preventDefault();
    let d = answers();
    clearInterval(quizTimer);
    await queue;
    if (await send({ kind: "finish", id: i, answers: d })) active = 0;
  };
  clearInterval(quizTimer);
  quizTimer = setInterval(async () => {
    if (!$("remaining") || !dlg.open) {
      clearInterval(quizTimer);
      active = 0;
      return;
    }
    let n = Math.max(0, Math.ceil((Date.parse(a.until) - Date.now()) / 1000));
    $("remaining").textContent =
      Math.floor(n / 60) + ":" + String(n % 60).padStart(2, "0");
    if (!n) {
      clearInterval(quizTimer);
      await queue;
      active = 0;
      dlg.close();
      await reload();
      toast("انتهى الوقت وتم تسليم المحاولة");
    }
  }, 250);
}
function money() {
  let sum = (k) => items(k).reduce((t, x) => t + x.amount, 0),
    due = sum("fee") - sum("discount") - sum("payment");
  return stats([
    ["money", "المستحقات", sum("fee")],
    ["money", "المدفوع", sum("payment")],
    ["money", "الخصومات", sum("discount")],
    ["money", "الرصيد المطلوب", due],
  ]);
}
function messages() {
  return (
    actions(
      addBtn("message", "رسالة جديدة"),
      M.scope == "all" ? addBtn("broadcast", "رسالة جماعية") : "",
      btn("تحديث", "reload()"),
    ) +
    (rows("message")
      .reverse()
      .map((x) =>
        panel(
          "",
          row(
            "<b>" +
              nameOf(x.owner) +
              " ← " +
              nameOf(x.to) +
              "</b><br><small>" +
              when(x.at) +
              "</small>",
            actions(
              x.read
                ? tag("مقروءة")
                : x.to == M.id
                  ? cmd("تأكيد القراءة", "read", x.id)
                  : tag("مرسلة"),
              doBtn("رد", "message", x.to == M.id ? x.owner : x.to),
            ),
          ) +
            '<p class="text">' +
            E(x.text) +
            "</p>" +
            file(x),
        ),
      )
      .join("") || empty())
  );
}
function alerts() {
  const visibleKeys = new Set(nav.flatMap((t) => t[2]));
  let list = items("notice").concat(
    rows("message").filter((x) => x.to == M.id && !x.read),
    items("homework"),
    items("digest"),
    ...(R === "parent" ? [] : items("quiz")),
    items("exam"),
    items("slot"),
    items("grade"),
    items("bonus"),
    items("attendance").filter((r) => r.status != "حاضر"),
    items("behavior"),
    items("meeting"),
    items("excuse"),
    items("complaint"),
  );
  return (
    (R == "teacher" &&
    rows("question").filter((x) => !x.private).length < C.target
      ? row(
          "متبقي " +
            (C.target - rows("question").filter((x) => !x.private).length) +
            " سؤال",
          link("question"),
        )
      : "") +
    (["parent", "student"].includes(R) && decline(kid)
      ? row("تراجع في أحد التقييمات", link("stats"))
      : "") +
    panel(
      "آخر التحديثات",
      list
        .filter((x) => visibleKeys.has(x.kind) || x.kind === "digest")
        .sort((a, b) => b.at.localeCompare(a.at))
        .slice(0, 40)
        .map((r) =>
          row(
            "<b>" +
              names[r.kind] +
              "</b> • " +
              E(r.title || r.status || user(r.owner).name) +
              "<br><small>" +
              when(r.at) +
              "</small>",
            link(
              r.kind === "digest"
                ? "weekly"
                : R === "parent" && r.kind === "quiz"
                  ? "exam"
                  : r.kind,
              "عرض",
            ),
          ),
        )
        .join("") || empty(),
    )
  );
}
function generic(k) {
  let admin = R == "admin",
    teacher = R == "teacher",
    a = items(k).reverse(),
    can =
      (admin &&
        (k !== "notice" || M.scope === "all") &&
        ![
          "bonus",
          "audit",
          "material",
          "complaint",
          "excuse",
          "meeting",
        ].includes(k)) ||
      (teacher && ["grade", "bonus", "material", "behavior"].includes(k)) ||
      (R == "parent" && ["excuse", "complaint", "meeting"].includes(k));
  let top = actions(
    can && k !== "meeting" && !(admin && k === "grade") ? addBtn(k) : "",
    admin && k == "slot" ? addBtn("generate", "توليد حصص إضافية") : "",
    admin && k == "attendance" ? addBtn("scan", "حضور QR") : "",
    admin && (k !== "notice" || M.scope === "all") ? download(k) : "",
    printBtn(),
  );
  if (k === "meeting") top += meetings();
  if (k === "grade" && ["student", "parent"].includes(R)) top += transcript();
  if (["fee", "payment", "discount", "salary", "expense"].includes(k))
    top += money();
  if (k == "grade")
    top += panel(
      "متوسط الدرجات",
      bar(
        C.locked ? "الإدخال مغلق" : "متوسط التقييمات الظاهرة",
        mean(a.map((x) => x.score)),
      ),
    );
  if (k == "attendance")
    top += panel(
      "نسبة الحضور",
      bar(
        "الحضور من الأيام المسجلة",
        mean(a.map((x) => (x.status == "حاضر" ? 100 : 0))),
      ),
    );
  if (k == "slot")
    return (
      top +
      panel(
        "الجدول الأسبوعي",
        table(
          "اليوم|الحصة|الفصل|المادة|المدرس|القاعة|",
          a
            .sort(
              (x, y) => x.weekday - y.weekday || x.start.localeCompare(y.start),
            )
            .map((r) => [
              r.weekday == new Date().getDay()
                ? tag(
                    days[r.weekday] +
                      (r.start <= local().slice(11, 16) &&
                      r.end > local().slice(11, 16)
                        ? " • الآن"
                        : ""),
                  )
                : days[r.weekday],
              E(r.start + " – " + r.end),
              E(r.group),
              E(r.title) + (r.reserve ? tag("احتياطي") : ""),
              nameOf(r.owner),
              E(r.room),
              admin
                ? actions(
                    btn("احتياطي", "serviceAction('substitute'," + r.id + ")"),
                    cmd("حذف", "remove", r.id),
                  )
                : "",
            ]),
        ),
      )
    );
  if (k == "audit")
    return (
      top +
      panel(
        "",
        table(
          "المستخدم|العملية|المرجع|الوقت",
          a.map((r) => [
            nameOf(r.owner),
            E(names[r.title] || r.title),
            E(r.text),
            when(r.at),
          ]),
        ),
      )
    );
  if (k == "grade")
    return (
      top +
      panel(
        "",
        table(
          "الطالب|المادة|التقييم|النوع|الدرجة|حالة النشر|",
          a.map((r) => [
            nameOf(r.student),
            E(r.subject),
            E(r.title),
            E(r.type),
            pct(r.score),
            r.published ? tag("منشور") : "بانتظار الاعتماد",
            actions(
              (teacher && !C.locked) || admin
                ? doBtn("تعديل", "rescore", r.id)
                : "",
              admin ? cmd(r.published ? "إخفاء" : "نشر", "publish", r.id) : "",
            ),
          ]),
        ),
      )
    );
  return (
    top +
    (a
      .map((r) => {
        let left = [
            r.student ? nameOf(r.student) : "",
            r.owner &&
            [
              "staffday",
              "salary",
              "bonus",
              "material",
              "meeting",
              "complaint",
              "excuse",
            ].includes(k)
              ? nameOf(r.owner)
              : "",
            E(r.title),
            E(r.group),
            E(r.subject),
          ]
            .filter(Boolean)
            .join(" • "),
          right = [
            E(r.date),
            when(r.start),
            r.status ? tag(E(r.status)) : "",
            r.amount != null ? tag(E(r.amount)) : "",
            E(r.room),
            r.capacity ? "السعة " + E(r.capacity) : "",
            r.total ? "الدرجة " + E(r.total) : "",
            r.grade ? "الصف " + E(r.grade) : "",
          ]
            .filter(Boolean)
            .join(" • ");
        return panel(
          "",
          row("<b>" + left + "</b>", right) +
            '<p class="text">' +
            E(r.text) +
            "</p>" +
            extraInfo(r) +
            (r.reply ? row("الرد", E(r.reply)) : "") +
            actions(
              file(r),
              admin &&
                (k !== "notice" || M.scope === "all") &&
                ["exam", "notice", "class", "inventory"].includes(k)
                ? cmd("حذف", "remove", r.id)
                : "",
              (teacher || admin) &&
                ["excuse", "meeting", "complaint", "application"].includes(k)
                ? doBtn("متابعة", "resolve", r.id)
                : "",
              k === "inventory"
                ? btn("صرف أو إضافة", "serviceAction('stock'," + r.id + ")")
                : "",
              k == "payment" ? btn("إيصال", "receipt(" + r.id + ")") : "",
            ),
        );
      })
      .join("") || empty())
  );
}
function receipt(id) {
  let r = byId(id);
  modal(
    "إيصال رقم " + id,
    panel(
      E(C.title),
      row(nameOf(r.student), E(r.date)) + row(E(r.title), r.amount + " ج.م"),
    ) + printBtn(),
  );
}
function dashboard() {
  let admin = R == "admin",
    teacher = R == "teacher",
    a = items("slot")
      .filter((x) => x.weekday == new Date().getDay())
      .sort((a, b) => a.start.localeCompare(b.start)),
    p = rankData(kid),
    hw = items("homework"),
    q = items("quiz"),
    att = mine("attendance");
  if (admin && M.scope != "all")
    return (
      panel(
        "مهام " + E(scopes[M.scope]),
        actions(
          ...nav
            .flatMap((x) => x[2])
            .slice(1)
            .map((k) => link(k)),
        ),
      ) +
      panel(
        "آخر الإعلانات",
        items("notice")
          .map((r) => row(E(r.title)))
          .join("") || empty(),
      )
    );
  let mainStats = admin
    ? [
        ["users", "الطلاب", students().length],
        ["book", "المدرسون", people("teacher").length],
        ["users", "أولياء الأمور", people("parent").length],
        ["home", "الفصول", rows("class").length],
      ]
    : teacher
      ? [
          ["calendar", "حصص اليوم", a.length],
          ["users", "طلابي", students().length],
          [
            "award",
            "المتفوقون",
            students().filter((s) => perf(s.id) == "متفوق").length,
          ],
          [
            "book",
            "يحتاجون مساعدة",
            students().filter((s) => perf(s.id) == "يحتاج مساعدة").length,
          ],
        ]
      : [
          ["chart", "متوسط الدرجات", pct(avg(kid))],
          [
            "calendar",
            "الحضور",
            pct(mean(att.map((r) => (r.status == "حاضر" ? 100 : 0)))),
          ],
          ["award", "ترتيب الصف", p.pos + " من " + p.a.length],
          ["logo", R == "parent" ? "النقاط" : "نقاطي", p.n],
        ];
  let welcome = admin
    ? "نظرة على " + E(C.title)
    : teacher
      ? E(M.subject) + " • " + M.groups.length + " فصول دراسية"
      : R == "parent"
        ? "ملخص متابعة " + nameOf(kid)
        : "المستوى " + level(p.n) + " • الفصل " + E(M.group);
  let hero =
    '<div class="hero"><div><h1>أهلاً، ' +
    E(M.name.split(" ")[0]) +
    "</h1><p>" +
    welcome +
    "</p>" +
    link(
      admin ? "reports" : teacher ? "roster" : "stats",
      admin ? "عرض التقارير" : teacher ? "متابعة طلابي" : "استكشف الأداء",
    ) +
    '</div><img src="/static/school.svg"></div>';
  let quick = admin
    ? actions(
        link("users", "إدارة الحسابات"),
        addBtn("attendance", "تسجيل حضور"),
        addBtn("notice", "نشر إعلان"),
        link("application"),
      )
    : teacher
      ? actions(
          addBtn("quiz", "كويز جديد"),
          addBtn("homework", "واجب جديد"),
          addBtn("grade", "تسجيل درجة"),
          addBtn("bonus", "منح بونص"),
        )
      : R == "parent"
        ? actions(
            addBtn("message", "تواصل"),
            addBtn("excuse", "عذر غياب"),
            link("meeting", "طلب مقابلة"),
            link("weekly"),
          )
        : actions(
            link("homework"),
            link("quiz"),
            link("question"),
            link("rank"),
          );
  let slots = panel(
    "حصص اليوم",
    (a
      .slice(0, 5)
      .map((x) =>
        row(
          "<b>" +
            E(x.title) +
            "</b><br><small>" +
            E(x.group) +
            " • قاعة " +
            E(x.room) +
            "</small>",
          tag(E(x.start) + " – " + E(x.end)),
        ),
      )
      .join("") || empty("لا توجد حصص اليوم")) +
      link("slot", "الجدول الأسبوعي", "plain"),
  );
  let next = panel(
    "المهام القادمة",
    ([...hw, ...(R === "parent" ? [] : q), ...items("exam")]
      .filter(
        (r) =>
          (r.due || r.date) >= D.today &&
          nav.some((x) => x[2].includes(r.kind)),
      )
      .sort((x, y) => (x.due || x.date).localeCompare(y.due || y.date))
      .slice(0, 4)
      .map((r) =>
        row(
          "<b>" +
            E(r.title) +
            "</b><br><small>" +
            when(r.due || r.date) +
            "</small>",
          link(r.kind),
        ),
      )
      .join("") || empty()) +
      (teacher
        ? bar(
            "إنجاز بنك الأسئلة",
            Math.min(
              100,
              Math.round(
                (100 * rows("question").filter((x) => !x.private).length) /
                  (C.target || 1),
              ),
            ),
          )
        : ""),
  );
  let progress = panel(
    admin
      ? "متوسط نتائج الفصول"
      : teacher
        ? "توزيع مستوى الطلاب"
        : "نتائج التقييمات الأخيرة",
    admin
      ? Object.entries(D.avg)
          .map(([k, v]) => bar(E(k), v))
          .join("")
      : teacher
        ? ["متفوق", "متوسط", "يحتاج مساعدة"]
            .map((x) =>
              bar(
                x,
                Math.round(
                  (100 * students().filter((s) => perf(s.id) == x).length) /
                    (students().length || 1),
                ),
              ),
            )
            .join("")
        : chart(mine("grade")),
  );
  let feed = panel(
    "إعلانات المدرسة",
    items("notice")
      .slice(-3)
      .map((r) => row(E(r.title), link("notice", "عرض")))
      .join("") || empty(),
  );
  let updates = teacher
    ? row(
        "واجبات تنتظر التصحيح",
        link(
          "homework",
          String(rows("submission").filter((x) => x.score == null).length) +
            " واجب",
        ),
      )
    : R == "parent" && att.some((x) => x.date == D.today && x.status == "غائب")
      ? row("تم تسجيل غياب اليوم", link("excuse"))
      : "";
  return (
    hero +
    stats(mainStats) +
    quick +
    updates +
    '<div class="split">' +
    progress +
    (admin
      ? panel(
          "متابعة اليوم",
          row(
            "الحضور",
            rows("attendance").filter(
              (r) => r.date == D.today && r.status == "حاضر",
            ).length,
          ) +
            row(
              "الغياب",
              rows("attendance").filter(
                (r) => r.date == D.today && r.status == "غائب",
              ).length,
            ) +
            row(
              "شكاوى مفتوحة",
              rows("complaint").filter((x) => x.status != "مغلق").length,
            ) +
            link("early"),
        )
      : next) +
    "</div>" +
    (admin ? money() : "") +
    '<div class="split">' +
    slots +
    feed +
    "</div>"
  );
}
function reportExtras() {
  let grades = rows("grade"),
    years = [...new Set(grades.map((x) => x.at.slice(0, 4)))],
    sum = (k) => rows(k).reduce((n, x) => n + x.amount, 0);
  return (
    panel(
      "مؤشرات المدرسين",
      table(
        "المدرس|متوسط المادة|الواجبات|الكويزات|الأسئلة|أيام الحضور",
        people("teacher").map((t) => {
          let owned = (k) => rows(k).filter((x) => x.owner == t.id);
          return [
            E(t.name),
            pct(mean(owned("grade").map((x) => x.score))),
            owned("homework").length,
            owned("quiz").length,
            owned("question").filter((x) => !x.private).length,
            owned("staffday").filter((x) => x.status == "حاضر").length,
          ];
        }),
      ),
    ) +
    panel(
      "مقارنة السنوات الميلادية",
      years
        .map((y) =>
          bar(
            E(y),
            mean(grades.filter((x) => x.at.startsWith(y)).map((x) => x.score)),
          ),
        )
        .join(""),
    ) +
    panel(
      "الملخص المالي",
      row("إجمالي النفقات والرواتب", sum("expense") + sum("salary")) +
        row(
          "صافي التحصيل بعد المصروفات",
          sum("payment") - sum("expense") - sum("salary"),
        ),
    )
  );
}
function content() {
  let k = page;
  if (
    R === "parent" &&
    !students().length &&
    !["message", "profile", "notice", "alert", "complaint"].includes(k)
  )
    return panel(
      "لا يوجد أبناء مرتبطون بالحساب",
      "تواصل مع إدارة المدرسة لمراجعة الهوية وربط الأبناء. معرفة كود الطالب وحدها لا تمنح صلاحية الاطلاع على بياناته." +
        actions(link("message", "مراسلة الإدارة")),
    );
  if (k == "home") return dashboard();
  if (k == "users") return users();
  if (k == "children")
    return (
      '<p class="dim">إدارة المدرسة فقط تقدر تربط الأبناء أو تفك الربط بعد مراجعة الهوية.</p><div class="grid">' +
      students()
        .map((s) =>
          panel(
            studentLabel(s),
            row(E(s.group), btn("عرض الملف", "kid=" + s.id + ";go('stats')")),
          ),
        )
        .join("") +
      "</div>"
    );
  if (k == "message") return messages();
  if (k == "alert") return alerts();
  if (k === "material") return libraryList();
  if (k == "homework") return work();
  if (k == "quiz") return quizzes();
  if (k == "question") return bank();
  if (k == "rank") return leaderboard();
  if (k == "stats" && !kid) return empty("لا يوجد طلاب متاحون حاليًا");
  if (k == "stats" || k == "weekly")
    return (
      (k === "weekly" ? weeklyReports() : "") + analysisPage(k == "weekly")
    );
  if (k == "roster" || k == "early") return roster(k == "early");
  if (k == "reports")
    return (
      reportExtras() +
      actions(
        printBtn(),
        ...["user", "grade", "attendance", "payment", "bonus"].map(
          (x) => '<a href="/excel/' + x + '">' + names[x] + " ↓</a>",
        ),
      ) +
      money() +
      panel(
        "تقرير التقييمات المنشورة وغير المنشورة",
        table(
          "الطالب|الفصل|المتوسط|مؤشر النجاح|المستوى",
          students().map((s) => [
            E(s.name),
            E(s.group),
            pct(avg(s.id)),
            avg(s.id) == null
              ? "—"
              : avg(s.id) >= C.passmark
                ? "ناجح"
                : "دون حد النجاح",
            perf(s.id),
          ]),
        ),
      ) +
      panel(
        "أداء المواد",
        [...new Set(rows("grade").map((x) => x.subject))]
          .map((t) =>
            bar(
              E(t),
              mean(
                rows("grade")
                  .filter((x) => x.subject == t)
                  .map((x) => x.score),
              ),
            ),
          )
          .join(""),
      )
    );
  if (k == "cert" && !kid) return empty("أضف طالبًا أولًا");
  if (k == "cert")
    return (
      transcript() +
      actions(selector(), printBtn()) +
      '<div class="cert"><h2>' +
      E(C.title) +
      "</h2><h1>" +
      (avg(kid) >= 85 ? "شهادة تقدير" : "بيان مستوى") +
      "</h1><h2>" +
      nameOf(kid) +
      "</h2><p>الفصل " +
      E(child().group) +
      " • " +
      E(C.term) +
      "</p><h1>" +
      pct(avg(kid)) +
      "</h1><p>متوسط التقييمات المسجلة • " +
      E(C.year) +
      "</p></div>"
    );
  if (k == "profile")
    return (
      (R === "student" ? photoSettings() : "") +
      panel(
        "تفضيلات الجهاز",
        actions(
          btn(
            "تنبيهات التحديثات • " +
              (localStorage["silent" + M.id] == "yes" ? "متوقفة" : "مفعلة"),
            "alertsToggle()",
          ),
          btn("العربية / English", "lang()"),
        ),
      ) +
      panel(
        E(M.name),
        row("نوع الحساب", roles[R]) +
          row("كود الدخول", E(M.login)) +
          row("الفصل أو المادة", E(M.group || M.subject || "—")) +
          actions(
            addBtn("password", "تغيير كلمة المرور"),
            btn("المظهر", "theme()"),
            btn("تسجيل الخروج", "logout()"),
          ),
      ) +
      (R == "student"
        ? panel("رمز تسجيل الحضور", '<img class="qr" src="/qr/' + M.id + '">')
        : "")
    );
  if (k == "settings")
    return panel(
      E(C.title),
      row("السنة الدراسية", E(C.year)) +
        row("الفصل الدراسي", E(C.term)) +
        row("هدف بنك الأسئلة", C.target) +
        row("حالة الدرجات", C.locked ? "مغلقة" : "مفتوحة") +
        actions(
          btn(
            "شعار المدرسة",
            "form('schoolLogo',field('file','صورة الشعار • PNG أو JPG أو WebP حتى ٥ ميجابايت','file'))",
          ),
          C.logo ? cmd("إزالة الشعار", "clearLogo", 0) : "",
          btn("تجهيز عام جديد", "yearSetup()"),
          btn("توزيع الدرجات", "weights()"),
          btn("تعديل الإعدادات", "create('settings')", "primary"),
          '<a href="/backup">نسخة احتياطية ↓</a>',
        ),
    );
  return generic(k == "classes" ? "class" : k);
}
if (localStorage.dark == "true") document.body.classList.add("dark");
reload().catch((e) => {
  if (!$("setup")) login();
});
setInterval(pullUpdates, 15000);
setInterval(classReminders, 30000);
document.addEventListener("visibilitychange", () => {
  if (!document.hidden) pullUpdates();
});
