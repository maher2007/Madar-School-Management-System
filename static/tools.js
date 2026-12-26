// School workflows which reuse the shared form, data and permission helpers.
function drills(lessonId = 0) {
  const available = rows("question").filter((q) => !q.reserved && !q.private);
  if (!available.length) {
    toast("لا توجد أسئلة تدريب متاحة حاليًا");
    return;
  }
  const picked = byId(lessonId),
    options = (key) => [
      ["", "الكل"],
      ...choices([...new Set(available.map((x) => x[key]).filter(Boolean))]),
    ];
  modal(
    "اختبار تدريبي",
    '<form id="drillSettings">' +
      field("subject", "المادة", options("subject"), picked.subject, true) +
      field("lesson", "الدرس", options("lesson"), picked.lesson, true) +
      field("level", "الصعوبة", options("level"), "", true) +
      field(
        "count",
        "عدد الأسئلة • حتى ٥٠",
        "number",
        Math.min(available.length, 5),
      ) +
      field("wrong", "من أخطائي السابقة فقط", "check") +
      '<small id="pool"></small><button class="primary">بدء التدريب</button></form>',
  );
  const f = $("drillSettings");
  function candidate() {
    const e = f.elements;
    return available.filter(
      (q) =>
        ["subject", "lesson", "level"].every(
          (k) => !e[k].value || q[k] === e[k].value,
        ) &&
        (!e.wrong.checked ||
          mine("practice").some((r) => r.question === q.id && !r.correct)),
    );
  }
  function refreshPool() {
    let n = candidate().length;
    $("pool").textContent = "عدد الأسئلة المطابقة • " + n;
    f.elements.count.max = Math.min(n, 50);
    f.elements.count.min = 1;
    f.elements.count.value = Math.max(
      1,
      Math.min(+f.elements.count.value, n, 50),
    );
    f.querySelector("button").disabled = !n;
  }
  f.onchange = refreshPool;
  refreshPool();
  f.onsubmit = (e) => {
    e.preventDefault();
    const pool = candidate();
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    const chosen = pool.slice(0, +f.elements.count.value);
    modal(
      "تدريب • " + chosen.length + " أسئلة",
      '<form id="drill">' +
        chosen.map((q) => ask(q, "")).join("") +
        '<button class="primary">تصحيح التدريب</button></form>',
    );
    $("drill").onsubmit = async (e) => {
      e.preventDefault();
      let b = e.target.querySelector("button"),
        data = new FormData(e.target);
      const responses = chosen.map((q) => ({
        id: q.id,
        answer: (data.get("q" + q.id) || "").trim(),
      }));
      if (responses.some((r) => !r.answer)) {
        $("error").textContent = "أجب عن جميع الأسئلة أولًا";
        dlg.scrollTop = 0;
        return;
      }
      b.disabled = true;
      const out = await send({ kind: "drill", responses }, null, true);
      b.disabled = false;
      if (!out) return;
      modal(
        "النتيجة • " +
          out.results.filter((x) => x.correct).length +
          " من " +
          chosen.length,
        out.results
          .map((x, i) =>
            row(
              E(chosen[i].title) +
                "<br>إجابتك • " +
                E(responses[i].answer) +
                "<br>الإجابة الصحيحة • " +
                E(x.answer) +
                "<br><small>" +
                E(x.explain) +
                "</small>",
              tag(x.correct ? "صحيح" : "راجع الدرس"),
            ),
          )
          .join("") + btn("تدريب آخر", "drills()"),
      );
      await reload();
    };
  };
}
function recommendations() {
  let data = rows("question").filter((x) => !x.reserved),
    used = new Set(),
    lessons = [];
  for (const q of data) {
    const key = q.subject + " • " + q.lesson;
    if (used.has(key)) continue;
    used.add(key);
    const results = mine("grade").filter(
        (r) => r.subject === q.subject && r.lesson === q.lesson,
      ),
      practice = mine("practice")
        .filter((r) => r.subject === q.subject && r.lesson === q.lesson)
        .slice(-10);
    const scores = results
      .map((x) => x.score)
      .concat(practice.map((x) => (x.correct ? 100 : 0)));
    if (scores.length && mean(scores) < 70)
      lessons.push({ key, id: q.id, avg: mean(scores) });
  }
  return lessons.length
    ? panel(
        "تدريبات مقترحة",
        lessons
          .sort((x, y) => x.avg - y.avg)
          .slice(0, 4)
          .map((x) =>
            row(
              E(x.key) + " • " + pct(x.avg),
              btn("ابدأ التدريب", "drills(" + x.id + ")"),
            ),
          )
          .join(""),
      )
    : "";
}
function quotas() {
  let list = rows("quota");
  if (!list.length && M.scope !== "all") return "";
  return panel(
    "هدف الأسئلة لكل درس",
    (M.scope === "all" ? addBtn("quota", "تحديد أو تعديل هدف") : "") +
      table(
        "المدرس|الصف|الدرس|المنجز|المطلوب|الموعد|الحالة",
        list.map((x) => {
          const n = rows("question").filter(
            (q) =>
              !q.private &&
              q.owner === x.owner &&
              q.lesson === x.lesson &&
              q.grade === x.grade &&
              q.subject === x.subject,
          ).length;
          return [
            nameOf(x.owner),
            E(x.grade),
            E(x.lesson),
            n,
            x.target,
            E(x.deadline),
            tag(
              n >= x.target
                ? "مكتمل"
                : D.today > x.deadline
                  ? "متأخر"
                  : "متبقي " + (x.target - n),
            ),
          ];
        }),
      ),
  );
}
function meetings() {
  const slots = rows("availability")
    .filter((x) => x.date + "T" + x.start > local())
    .sort((x, y) => (x.date + x.start).localeCompare(y.date + y.start));
  if (R === "teacher")
    return panel(
      "ساعات استقبال أولياء الأمور",
      addBtn("availability", "إتاحة موعد نصف ساعة") +
        slots
          .map((x) =>
            row(when(x.date + "T" + x.start), tag(x.booked ? "محجوز" : "متاح")),
          )
          .join(""),
    );
  if (R === "parent")
    return panel(
      "المواعيد المتاحة",
      slots
        .filter(
          (x) => !x.booked && user(x.owner).groups?.includes(child().group),
        )
        .map((x) =>
          row(
            nameOf(x.owner) + " • " + when(x.date + "T" + x.start),
            btn("حجز", "bookSlot(" + x.id + ")"),
          ),
        )
        .join("") || empty("لم يُتح المدرسون مواعيد قادمة لهذا الابن"),
    );
  return "";
}
function bookSlot(id) {
  let slot = byId(id);
  form(
    "meeting",
    row(nameOf(slot.owner), when(slot.date + "T" + slot.start)) +
      field("text", "سبب المقابلة", "area"),
    0,
    "تأكيد موعد " + nameOf(kid),
    { student: kid, to: slot.owner, available: id },
  );
}
function weights() {
  const list = ["كويز", "تقييم", "ميدتيرم", "فاينل"];
  const defaults = [20, 10, 20, 50];
  modal(
    "توزيع درجات المادة",
    '<form id="weights"><p>تُطبّق على كل المواد. لازم يكون مجموع النسب ١٠٠٪.</p>' +
      list
        .map((k, i) =>
          field(k, k + " %", "number", C.weights?.[k] ?? defaults[i]),
        )
        .join("") +
      '<button class="primary">حفظ</button></form>',
  );
  $("weights").onsubmit = (e) => {
    e.preventDefault();
    send({
      kind: "weights",
      ...Object.fromEntries(
        [...new FormData(e.target)].map(([k, v]) => [k, Number(v)]),
      ),
    });
  };
}
function weighted(i) {
  const grades = rows("grade").filter((x) => x.student == i && x.published);
  let subjects = rows("subject")
    .filter((x) => x.grade === user(i).group?.split("/")[0])
    .map((x) => x.title);
  return [...new Set(subjects.concat(grades.map((x) => x.subject)))].map(
    (subject) => {
      let group = grades.filter((x) => x.subject === subject),
        missing = [],
        score = 0;
      for (let [type, w] of Object.entries(C.weights || {})) {
        if (!w) continue;
        let values = group.filter((x) => x.type === type).map((x) => x.score);
        if (!values.length) missing.push(type);
        else
          score +=
            (values.reduce((s, n) => s + n, 0) * w) / (100 * values.length);
      }
      const spec = rows("subject").find(
        (x) => x.title === subject && x.grade === user(i).group?.split("/")[0],
      );
      const pass = spec?.total
        ? (100 * spec.passmark) / spec.total
        : C.passmark;
      return {
        subject,
        score: missing.length ? null : Math.round(score * 100) / 100,
        missing,
        pass,
      };
    },
  );
}
function transcript() {
  if (!C.weights) return "";
  return panel(
    "النتيجة الموزونة • الدرجات المنشورة فقط",
    table(
      "المادة|النسبة|الحالة",
      weighted(kid).map((x) => [
        E(x.subject),
        pct(x.score),
        x.missing.length
          ? "ينقص " + x.missing.join("، ")
          : x.score >= x.pass
            ? "ناجح"
            : "دون درجة النجاح",
      ]),
    ),
  );
}
function weeklyReports() {
  return panel(
    "تقارير الأسابيع المكتملة",
    table(
      "الفترة|متوسط التقييمات|الحضور|الواجبات",
      mine("digest")
        .reverse()
        .map((x) => [
          E(x.title),
          pct(x.average),
          x.present + " من " + x.days,
          x.hw,
        ]),
    ),
  );
}
function podium(a) {
  const results = a.filter(
    (x) => a.findIndex((y) => y.totals[period] === x.totals[period]) < 3,
  );
  return panel(
    "منصة المتصدرين",
    '<div class="winners">' +
      results
        .map(
          (x) =>
            "<div><small>المركز " +
            (a.findIndex((y) => y.totals[period] === x.totals[period]) + 1) +
            "</small><h3>" +
            E(x.name) +
            "</h3><b>" +
            x.totals[period] +
            " نقطة</b></div>",
        )
        .join("") +
      "</div>",
  );
}
function extraInfo(r) {
  const properties = {
    base: "الأساسي",
    extra: "الحوافز",
    deduction: "الخصومات",
    driver: "السائق",
    vehicle: "رقم المركبة",
    stop: "محطة الركوب",
    custodian: "مسؤول العهدة",
    location: "المخزن",
    follow: "المتابعة",
    action: "الإجراء",
  };
  return (
    Object.keys(properties)
      .filter((k) => r[k] != null && r[k] !== "")
      .map((k) => row(properties[k], E(r[k])))
      .join("") +
    (r.changes
      ? table(
          "التاريخ|التغير|السبب|المسؤول",
          r.changes.map((x) => [when(x[0]), x[1], E(x[2]), nameOf(x[3])]),
        )
      : "")
  );
}
function serviceAction(k, id) {
  const r = byId(id);
  if (k === "stock")
    form(
      k,
      field("delta", "الكمية بالموجب للإضافة أو السالب للصرف", "number") +
        field("reason", "السبب"),
      id,
      "حركة مخزون",
    );
  if (k === "substitute") {
    const eligible = people("teacher").filter(
      (x) =>
        x.id !== r.owner &&
        x.groups.includes(r.group) &&
        !rows("slot").some(
          (s) =>
            s.weekday === r.weekday &&
            s.owner === x.id &&
            s.start < r.end &&
            s.end > r.start,
        ),
    );
    if (!eligible.length)
      return toast("لا يوجد مدرس آخر متاح ومكلّف بهذا الفصل");
    form(
      k,
      "سيتم استبدال المدرس في الحصة الأسبوعية حتى يتم تعديلها مجددًا." +
        field(
          "owner",
          "المدرس المتاح",
          eligible.map((t) => [t.id, t.name + " • " + t.subject]),
        ),
      id,
      "تكليف احتياطي",
    );
  }
}
function libraryList() {
  const data = items("material").reverse();
  return (
    actions(
      R === "teacher" ? addBtn("material", "رفع محتوى") : "",
      printBtn(),
    ) +
    panel(
      "مصادر الدراسة",
      '<input placeholder="بحث بالمادة أو العنوان" oninput="filterRows(this.value)">' +
        (data
          .map(
            (r) =>
              '<article data-question="' +
              r.id +
              '">' +
              row(
                "<b>" +
                  E(r.title) +
                  "</b> • " +
                  E(r.subject) +
                  '<p class="text">' +
                  E(r.text) +
                  "</p><small>" +
                  nameOf(r.owner) +
                  " • " +
                  when(r.at) +
                  "</small>",
                file(r),
              ) +
              "</article>",
          )
          .join("") || empty()),
    )
  );
}
function sameAnswer(a, b) {
  const normalize = (x) =>
    String(x ?? "")
      .trim()
      .replace(/[٠-٩]/g, (c) => "٠١٢٣٤٥٦٧٨٩".indexOf(c))
      .replaceAll("٫", ".");
  return !!normalize(a) && normalize(a) === normalize(b);
}
function yearSetup() {
  const rooms = gnames();
  modal(
    "تجهيز نسخة للعام الجديد",
    '<form id="yearCopy"><p>ينشئ ملفًا مستقلًا دون تغيير العام الحالي. يشمل الحسابات والفصول والمواد وأسئلة التدريب والمخزون. تبدأ الدرجات والمدفوعات والجداول والرسائل فارغة.</p>' +
      field("year", "اسم العام الجديد") +
      field("start", "بداية الدراسة", "date") +
      "<h3>الفصل الحالي ← الفصل الجديد</h3>" +
      rooms
        .map((room, i) => field("dest" + i, room, choices(rooms), room))
        .join("") +
      "<small>يشمل النقل كل طلاب الفصل. راجع تكليفات المدرسين والطلاب بعد الاستعادة. احتفظ بنسخة العام السابق قبل أي استبدال.</small>" +
      field("password", "كلمة مرور مدير النظام", "password") +
      '<button class="primary">تنزيل قاعدة العام الجديد</button></form>',
  );
  $("yearCopy").onsubmit = async (e) => {
    e.preventDefault();
    const f = e.target,
      values = new FormData(f),
      data = {
        year: values.get("year"),
        start: values.get("start"),
        password: values.get("password"),
        destinations: Object.fromEntries(
          rooms.map((r, i) => [r, values.get("dest" + i)]),
        ),
      };
    const button = f.querySelector("button");
    button.disabled = true;
    try {
      let res = await fetch("/year-copy", {
        method: "POST",
        headers: { "X-Madar": "1", "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw Error((await res.json()).error || "راجع البيانات");
      const a = document.createElement("a");
      a.href = URL.createObjectURL(await res.blob());
      a.download = "Madar-New-Year.sqlite";
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 30000);
      dlg.close();
      toast("تم تجهيز نسخة مستقلة من العام الجديد");
    } catch (error) {
      $("error").textContent = error.message;
    } finally {
      button.disabled = false;
    }
  };
}
let channel = null,
  pulseTimer,
  busyRefresh = false;
function stopUpdates() {
  if (channel) channel.close();
  channel = null;
  clearTimeout(pulseTimer);
}
function watchUpdates() {
  if (channel || !window.EventSource) return;
  channel = new EventSource("/events");
  channel.onmessage = () => {
    clearTimeout(pulseTimer);
    pulseTimer = setTimeout(pullUpdates, 220);
  };
}
async function pullUpdates() {
  if (
    !D ||
    busyRefresh ||
    dlg.open ||
    document.hidden ||
    ["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement.tagName)
  )
    return;
  busyRefresh = true;
  try {
    const previous = D;
    const update = await api("refresh", {});
    if (previous !== D || dlg.open) return;
    if (update.me.id !== M.id) {
      location.reload();
      return;
    }
    if (JSON.stringify(update) !== JSON.stringify(D)) {
      const newMessage = update.rows.some(
        (x) =>
          x.kind === "message" &&
          x.to === M.id &&
          !previous.rows.some((y) => y.id === x.id),
      );
      const absence = update.rows.some(
        (x) =>
          x.kind === "attendance" &&
          x.status === "غائب" &&
          !previous.rows.some((y) => y.id === x.id && y.status === x.status),
      );
      await reload();
      if (localStorage["silent" + M.id] !== "yes")
        toast(
          newMessage
            ? "وصلتك رسالة جديدة"
            : absence
              ? "تم تسجيل غياب جديد"
              : "تحديث جديد في حسابك",
        );
    }
  } catch (error) {
    if (D) toast("تعذر التحديث، تأكد أن الخادم مفتوح");
  } finally {
    busyRefresh = false;
  }
}
function classReminders() {
  if (
    !D ||
    !["teacher", "student"].includes(R) ||
    localStorage["silent" + M.id] === "yes"
  )
    return;
  const current = new Date();
  for (const slot of rows("slot")) {
    if (slot.weekday !== current.getDay()) continue;
    const remaining =
      Date.parse(local().slice(0, 10) + "T" + slot.start) - Date.now();
    const key =
      "class_" + M.id + "_" + slot.id + "_" + D.today + "_" + slot.start;
    if (remaining > 0 && remaining <= 600000 && !sessionStorage[key]) {
      sessionStorage[key] = "1";
      toast(
        "حصة " +
          slot.title +
          " بعد " +
          Math.ceil(remaining / 60000) +
          " دقائق • " +
          slot.room,
      );
    }
  }
}
function sustained() {
  const dates = new Set(
    mine("submission")
      .filter((x) => x.valid)
      .map((x) => x.at.slice(0, 10)),
  );
  return [...dates].some((d) =>
    Array.from({ length: 7 }, (_, j) =>
      new Date(Date.parse(d) + 86400000 * j).toISOString().slice(0, 10),
    ).every((k) => dates.has(k)),
  );
}
function fullAttendance() {
  const a = mine("attendance");
  return [...new Set(a.map((x) => x.date.slice(0, 7)))].some((m) => {
    const rows = a.filter((x) => x.date.startsWith(m));
    if (m >= D.today.slice(0, 7) || rows.some((x) => x.status !== "حاضر"))
      return false;
    const n = new Date(
      Date.UTC(+m.slice(0, 4), +m.slice(5, 7), 0),
    ).getUTCDate();
    return Array.from(
      { length: n },
      (_, i) => m + "-" + String(i + 1).padStart(2, "0"),
    )
      .filter((d) => new Date(d).getUTCDay() < 5)
      .every((d) => rows.some((x) => x.date === d));
  });
}
