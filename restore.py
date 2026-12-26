"""Run only with the local school server stopped and a trusted Madar backup."""

from pathlib import Path
import sqlite3, shutil, sys, time
from tkinter import Tk, filedialog, messagebox

if __name__ == "__main__":
    root = Tk()
    root.withdraw()
    dest = Path(__file__).with_name("private.sqlite")
    source = filedialog.askopenfilename(
        title="اختر نسخة مدار الاحتياطية", filetypes=[("Madar", "*.sqlite")]
    )
    if not source or Path(source).resolve() == dest.resolve():
        sys.exit()
    try:
        con = sqlite3.connect(Path(source).resolve().as_uri() + "?mode=ro", uri=True)
        con.execute("pragma trusted_schema=OFF")
        if con.execute("pragma quick_check").fetchone()[0] != "ok":
            raise ValueError()
        con.execute("select login,pw,uid from auth limit 1")
        con.execute("select id,filename,content from files limit 1")
        if not con.execute(
            "select id,body from records where kind='settings'"
        ).fetchone():
            raise ValueError()
        from werkzeug.security import check_password_hash

        if any(
            check_password_hash(h, "Madar123!")
            for (h,) in con.execute("select pw from auth")
        ):
            raise ValueError("لا تستعد نسخة بحسابات تجريبية في الوضع الخاص")
        con.close()
        if not messagebox.askyesno(
            "مدار",
            "أغلق نافذة تشغيل المدرسة أولًا. هل تريد استعادة هذه النسخة الموثوقة؟ سيتم حفظ نسخة من البيانات الحالية.",
        ):
            sys.exit()
        if dest.exists():
            shutil.copy2(
                dest,
                dest.with_name("before-restore-" + str(time.time_ns()) + ".sqlite"),
            )
        temp = dest.with_suffix(".tmp")
        shutil.copy2(source, temp)
        temp.replace(dest)
        messagebox.showinfo("مدار", "تمت الاستعادة. شغّل النظام من جديد.")
    except Exception as e:
        messagebox.showerror(
            "مدار", "تعذرت الاستعادة، راجع الملف وأغلق الخادم. " + str(e)
        )
