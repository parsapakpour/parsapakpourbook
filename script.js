/* ===================== Storage layer ===================== */
const DB = {
  books: JSON.parse(localStorage.getItem("lib_books") || "[]"),
  members: JSON.parse(localStorage.getItem("lib_members") || "[]"),
  loans: JSON.parse(localStorage.getItem("lib_loans") || "[]"),
};
function save(key) {
  localStorage.setItem("lib_" + key, JSON.stringify(DB[key]));
}
function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}
function todayISO() {
  return new Date().toISOString().slice(0, 10);
}
function addDays(iso, n) {
  const d = new Date(iso);
  d.setDate(d.getDate() + n);
  return d.toISOString().slice(0, 10);
}
function fmtDate(iso) {
  if (!iso) return "—";
  const [y, m, d] = iso.split("-");
  return `${d}/${m}/${y}`;
}

/* seed demo data on first run */
if (!localStorage.getItem("lib_seeded")) {
  DB.books = [
    {
      id: uid(),
      title: "کیمیاگر",
      author: "پائولو کوئلیو",
      category: "رمان",
      callNo: "PZ-113",
      copies: 3,
    },
    {
      id: uid(),
      title: "بوف کور",
      author: "صادق هدایت",
      category: "ادبیات فارسی",
      callNo: "FA-027",
      copies: 2,
    },
    {
      id: uid(),
      title: "ملت عشق",
      author: "الیف شافاک",
      category: "رمان",
      callNo: "PZ-208",
      copies: 4,
    },
    {
      id: uid(),
      title: "تاریخ ایران باستان",
      author: "حسن پیرنیا",
      category: "تاریخ",
      callNo: "HX-511",
      copies: 1,
    },
  ];
  DB.members = [
    { id: uid(), name: "سارا محمدی", phone: "09121234567", joined: todayISO() },
    { id: uid(), name: "امیر رضایی", phone: "09351234567", joined: todayISO() },
  ];
  const b0 = DB.books[0].id,
    m0 = DB.members[0].id;
  DB.loans = [
    {
      id: uid(),
      bookId: b0,
      memberId: m0,
      borrowDate: addDays(todayISO(), -20),
      dueDate: addDays(todayISO(), -6),
      returnDate: null,
    },
  ];
  save("books");
  save("members");
  save("loans");
  localStorage.setItem("lib_seeded", "1");
}

/*  Toast  */
let toastTimer = null;
function toast(msg, isErr = false) {
  const t = document.getElementById("toast");
  t.textContent = msg;
  t.className = "toast show" + (isErr ? " err" : "");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => (t.className = "toast"), 2200);
}

/*  Modal helpers  */
function openModal(html) {
  document.getElementById("modal").innerHTML = html;
  document.getElementById("overlay").classList.add("show");
}
function closeModal() {
  document.getElementById("overlay").classList.remove("show");
}
document.getElementById("overlay").addEventListener("click", (e) => {
  if (e.target.id === "overlay") closeModal();
});

function confirmDialog(title, text, onYes) {
  openModal(`
    <div class="modal-head"><h2>${title}</h2><button class="modal-close" onclick="closeModal()">✕</button></div>
    <div class="modal-body"><p class="confirm-text">${text}</p></div>
    <div class="modal-foot">
      <button class="btn btn-danger" id="confirmYes">حذف کن</button>
      <button class="btn btn-ghost" onclick="closeModal()">انصراف</button>
    </div>`);
  document.getElementById("confirmYes").onclick = () => {
    onYes();
    closeModal();
  };
}

/* field validation helper */
function setFieldError(fieldEl, msg) {
  fieldEl.classList.add("invalid");
  fieldEl.querySelector(".err").textContent = msg;
}
function clearFieldError(fieldEl) {
  fieldEl.classList.remove("invalid");
}

/*  Derived helpers  */
function activeLoansForBook(bookId) {
  return DB.loans.filter((l) => l.bookId === bookId && !l.returnDate).length;
}
function availableCopies(book) {
  return book.copies - activeLoansForBook(book.id);
}
function activeLoansForMember(memberId) {
  return DB.loans.filter((l) => l.memberId === memberId && !l.returnDate)
    .length;
}
function bookById(id) {
  return DB.books.find((b) => b.id === id);
}
function memberById(id) {
  return DB.members.find((m) => m.id === id);
}
function isOverdue(loan) {
  return !loan.returnDate && loan.dueDate < todayISO();
}

/*  Router / Tabs  */
const titles = {
  dashboard: ["داشبورد", "نمای کلی وضعیت کتابخانه"],
  books: ["کتاب‌ها", "مدیریت موجودی و مشخصات کتاب‌ها"],
  members: ["اعضا", "مدیریت اعضای کتابخانه"],
  loans: ["امانت‌ها", "ثبت امانت، بازگشت و پیگیری دیرکرد"],
};
let currentTab = "dashboard";
let search = { books: "", members: "", loans: "" };

document.querySelectorAll(".tab-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    document
      .querySelectorAll(".tab-btn")
      .forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    currentTab = btn.dataset.tab;
    render();
  });
});

function render() {
  const [t, s] = titles[currentTab];
  document.getElementById("pageTitle").textContent = t;
  document.getElementById("pageSub").textContent = s;
  const content = document.getElementById("content");
  const actions = document.getElementById("topbarActions");
  actions.innerHTML = "";
  if (currentTab === "books") {
    actions.innerHTML = `<button class="btn btn-primary" onclick="openBookForm()">+ کتاب جدید</button>`;
  } else if (currentTab === "members") {
    actions.innerHTML = `<button class="btn btn-primary" onclick="openMemberForm()">+ عضو جدید</button>`;
  } else if (currentTab === "loans") {
    actions.innerHTML = `<button class="btn btn-primary" onclick="openLoanForm()">+ ثبت امانت</button>`;
  }

  if (currentTab === "dashboard") content.innerHTML = renderDashboard();
  if (currentTab === "books") content.innerHTML = renderBooks();
  if (currentTab === "members") content.innerHTML = renderMembers();
  if (currentTab === "loans") content.innerHTML = renderLoans();

  attachTabEvents();
}

/*  Dashboard  */
function renderDashboard() {
  const totalBooks = DB.books.reduce((s, b) => s + b.copies, 0);
  const totalMembers = DB.members.length;
  const activeLoans = DB.loans.filter((l) => !l.returnDate).length;
  const overdue = DB.loans.filter(isOverdue).length;

  const recentLoans = [...DB.loans]
    .filter((l) => !l.returnDate)
    .sort((a, b) => (a.dueDate < b.dueDate ? -1 : 1))
    .slice(0, 5);
  const lowStock = DB.books.filter((b) => availableCopies(b) <= 0);

  return `
  <div class="stat-row">
    <div class="stat-card"><div class="lbl">مجموع نسخه‌های کتاب</div><div class="val">${totalBooks}</div></div>
    <div class="stat-card"><div class="lbl">تعداد اعضا</div><div class="val">${totalMembers}</div></div>
    <div class="stat-card"><div class="lbl">امانت‌های فعال</div><div class="val">${activeLoans}</div></div>
    <div class="stat-card ${overdue > 0 ? "warn" : ""}"><div class="lbl">دیرکردها</div><div class="val">${overdue}</div></div>
  </div>
  <div class="dash-grid">
    <div>
      <h3 class="panel-title">نزدیک‌ترین سررسیدها</h3>
      <div class="mini-list">
        ${
          recentLoans.length
            ? recentLoans
                .map((l) => {
                  const b = bookById(l.bookId),
                    m = memberById(l.memberId);
                  const od = isOverdue(l);
                  return `<div class="mini-row">
            <span>${b ? b.title : "—"} <span class="muted">← ${m ? m.name : "—"}</span></span>
            <span class="mono" style="color:${od ? "var(--stamp)" : "var(--forest-dark)"};font-size:12px;">${fmtDate(l.dueDate)}${od ? " (دیرکرد)" : ""}</span>
          </div>`;
                })
                .join("")
            : `<div class="empty-note">در حال حاضر امانت فعالی وجود ندارد.</div>`
        }
      </div>
    </div>
    <div>
      <h3 class="panel-title">کتاب‌های بدون نسخه موجود</h3>
      <div class="mini-list">
        ${
          lowStock.length
            ? lowStock
                .map(
                  (b) => `
          <div class="mini-row"><span>${b.title}</span><span class="muted mono">${b.callNo}</span></div>
        `,
                )
                .join("")
            : `<div class="empty-note">همه کتاب‌ها موجودی دارند.</div>`
        }
      </div>
    </div>
  </div>`;
}

/*  Books  */
function renderBooks() {
  const q = search.books.trim();
  const list = DB.books.filter(
    (b) => !q || (b.title + b.author + b.category + b.callNo).includes(q),
  );
  return `
  <div class="toolbar">
    <div class="search-wrap">
      <input type="text" placeholder="جستجوی عنوان، نویسنده یا دسته…" value="${search.books}" data-search="books">
      <svg viewBox="0 0 24 24" fill="none" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="M21 21l-3.8-3.8"/></svg>
    </div>
  </div>
  <div class="card-grid">
    ${
      list.length
        ? list
            .map((b) => {
              const avail = availableCopies(b);
              return `
      <div class="idx-card">
        <div class="top-row">
          <span class="call-no">${b.callNo}</span>
          <span class="stamp-badge ${avail > 0 ? "stamp-ok" : "stamp-out"}">${avail > 0 ? avail + " موجود" : "ناموجود"}</span>
        </div>
        <h3>${b.title}</h3>
        <div class="author">${b.author}</div>
        <div class="meta-line"><span>دسته</span><b style="direction:rtl;font-family:'Vazirmatn'">${b.category || "—"}</b></div>
        <div class="meta-line"><span>تعداد نسخه</span><b>${b.copies}</b></div>
        <div class="card-actions">
          <button class="btn btn-ghost btn-sm" onclick="openBookForm('${b.id}')">ویرایش</button>
          <button class="btn btn-danger btn-sm" onclick="deleteBook('${b.id}')">حذف</button>
        </div>
      </div>`;
            })
            .join("")
        : `<div class="empty-note">کتابی یافت نشد. یک کتاب جدید اضافه کنید.</div>`
    }
  </div>`;
}

function openBookForm(id) {
  const b = id ? bookById(id) : null;
  openModal(`
    <div class="modal-head"><h2>${b ? "ویرایش کتاب" : "کتاب جدید"}</h2><button class="modal-close" onclick="closeModal()">✕</button></div>
    <div class="modal-body">
      <div class="field" id="f-title"><label>عنوان کتاب</label><input id="in-title" value="${b ? b.title : ""}"><div class="err"></div></div>
      <div class="field" id="f-author"><label>نویسنده</label><input id="in-author" value="${b ? b.author : ""}"><div class="err"></div></div>
      <div class="field" id="f-category"><label>دسته‌بندی</label><input id="in-category" value="${b ? b.category || "" : ""}"><div class="err"></div></div>
      <div class="field" id="f-callno"><label>شماره ثبت (Call No)</label><input id="in-callno" class="mono" style="direction:ltr;text-align:left" value="${b ? b.callNo : ""}"><div class="err"></div></div>
      <div class="field" id="f-copies"><label>تعداد نسخه</label><input id="in-copies" type="number" min="1" value="${b ? b.copies : 1}"><div class="err"></div></div>
    </div>
    <div class="modal-foot">
      <button class="btn btn-primary" onclick="saveBook('${b ? b.id : ""}')">${b ? "ذخیره تغییرات" : "افزودن کتاب"}</button>
      <button class="btn btn-ghost" onclick="closeModal()">انصراف</button>
    </div>`);
}

function saveBook(id) {
  const title = document.getElementById("in-title");
  const author = document.getElementById("in-author");
  const category = document.getElementById("in-category");
  const callno = document.getElementById("in-callno");
  const copies = document.getElementById("in-copies");
  let ok = true;
  ["title", "author", "category", "callno", "copies"].forEach((k) =>
    clearFieldError(document.getElementById("f-" + k)),
  );

  if (!title.value.trim()) {
    setFieldError(document.getElementById("f-title"), "عنوان کتاب الزامی است.");
    ok = false;
  }
  if (!author.value.trim()) {
    setFieldError(
      document.getElementById("f-author"),
      "نام نویسنده الزامی است.",
    );
    ok = false;
  }
  if (!callno.value.trim()) {
    setFieldError(document.getElementById("f-callno"), "شماره ثبت الزامی است.");
    ok = false;
  } else {
    const dup = DB.books.find(
      (b) =>
        b.callNo.toLowerCase() === callno.value.trim().toLowerCase() &&
        b.id !== id,
    );
    if (dup) {
      setFieldError(
        document.getElementById("f-callno"),
        "این شماره ثبت قبلاً استفاده شده است.",
      );
      ok = false;
    }
  }
  const copiesNum = parseInt(copies.value, 10);
  if (!copiesNum || copiesNum < 1) {
    setFieldError(
      document.getElementById("f-copies"),
      "تعداد نسخه باید حداقل ۱ باشد.",
    );
    ok = false;
  }
  if (id) {
    const existing = bookById(id);
    if (existing && copiesNum < activeLoansForBook(id)) {
      setFieldError(
        document.getElementById("f-copies"),
        "تعداد نسخه نمی‌تواند کمتر از امانت‌های فعال باشد.",
      );
      ok = false;
    }
  }
  if (!ok) return;

  if (id) {
    const b = bookById(id);
    Object.assign(b, {
      title: title.value.trim(),
      author: author.value.trim(),
      category: category.value.trim(),
      callNo: callno.value.trim(),
      copies: copiesNum,
    });
    toast("کتاب ویرایش شد.");
  } else {
    DB.books.push({
      id: uid(),
      title: title.value.trim(),
      author: author.value.trim(),
      category: category.value.trim(),
      callNo: callno.value.trim(),
      copies: copiesNum,
    });
    toast("کتاب جدید اضافه شد.");
  }
  save("books");
  closeModal();
  render();
}

function deleteBook(id) {
  if (activeLoansForBook(id) > 0) {
    toast("این کتاب دارای امانت فعال است و قابل حذف نیست.", true);
    return;
  }
  const b = bookById(id);
  confirmDialog(
    "حذف کتاب",
    `آیا از حذف «${b.title}» مطمئن هستید؟ این عملیات قابل بازگشت نیست.`,
    () => {
      DB.books = DB.books.filter((x) => x.id !== id);
      save("books");
      toast("کتاب حذف شد.");
      render();
    },
  );
}

/*  Members  */
function renderMembers() {
  const q = search.members.trim();
  const list = DB.members.filter((m) => !q || (m.name + m.phone).includes(q));
  return `
  <div class="toolbar">
    <div class="search-wrap">
      <input type="text" placeholder="جستجوی نام یا شماره تماس…" value="${search.members}" data-search="members">
      <svg viewBox="0 0 24 24" fill="none" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="M21 21l-3.8-3.8"/></svg>
    </div>
  </div>
  <div class="card-grid">
    ${
      list.length
        ? list
            .map((m) => {
              const active = activeLoansForMember(m.id);
              return `
      <div class="idx-card">
        <div class="top-row">
          <span class="call-no">عضویت ${fmtDate(m.joined)}</span>
          <span class="stamp-badge ${active > 0 ? "stamp-out" : "stamp-ok"}">${active > 0 ? active + " امانت فعال" : "بدون امانت"}</span>
        </div>
        <h3>${m.name}</h3>
        <div class="author mono" style="direction:ltr;text-align:right">${m.phone || "—"}</div>
        <div class="card-actions">
          <button class="btn btn-ghost btn-sm" onclick="openMemberForm('${m.id}')">ویرایش</button>
          <button class="btn btn-danger btn-sm" onclick="deleteMember('${m.id}')">حذف</button>
        </div>
      </div>`;
            })
            .join("")
        : `<div class="empty-note">عضوی یافت نشد. یک عضو جدید اضافه کنید.</div>`
    }
  </div>`;
}

function openMemberForm(id) {
  const m = id ? memberById(id) : null;
  openModal(`
    <div class="modal-head"><h2>${m ? "ویرایش عضو" : "عضو جدید"}</h2><button class="modal-close" onclick="closeModal()">✕</button></div>
    <div class="modal-body">
      <div class="field" id="f-name"><label>نام و نام خانوادگی</label><input id="in-name" value="${m ? m.name : ""}"><div class="err"></div></div>
      <div class="field" id="f-phone"><label>شماره تماس</label><input id="in-phone" class="mono" style="direction:ltr;text-align:left" value="${m ? m.phone : ""}" placeholder="09xxxxxxxxx"><div class="err"></div></div>
    </div>
    <div class="modal-foot">
      <button class="btn btn-primary" onclick="saveMember('${m ? m.id : ""}')">${m ? "ذخیره تغییرات" : "افزودن عضو"}</button>
      <button class="btn btn-ghost" onclick="closeModal()">انصراف</button>
    </div>`);
}

function saveMember(id) {
  const name = document.getElementById("in-name");
  const phone = document.getElementById("in-phone");
  ["name", "phone"].forEach((k) =>
    clearFieldError(document.getElementById("f-" + k)),
  );
  let ok = true;
  if (!name.value.trim()) {
    setFieldError(document.getElementById("f-name"), "نام عضو الزامی است.");
    ok = false;
  }
  const phoneVal = phone.value.trim();
  if (!/^0\d{10}$/.test(phoneVal)) {
    setFieldError(
      document.getElementById("f-phone"),
      "شماره تماس معتبر وارد کنید (۱۱ رقم، شروع با ۰).",
    );
    ok = false;
  }
  if (!ok) return;

  if (id) {
    Object.assign(memberById(id), { name: name.value.trim(), phone: phoneVal });
    toast("اطلاعات عضو ویرایش شد.");
  } else {
    DB.members.push({
      id: uid(),
      name: name.value.trim(),
      phone: phoneVal,
      joined: todayISO(),
    });
    toast("عضو جدید اضافه شد.");
  }
  save("members");
  closeModal();
  render();
}

function deleteMember(id) {
  if (activeLoansForMember(id) > 0) {
    toast("این عضو دارای امانت فعال است و قابل حذف نیست.", true);
    return;
  }
  const m = memberById(id);
  confirmDialog("حذف عضو", `آیا از حذف «${m.name}» مطمئن هستید؟`, () => {
    DB.members = DB.members.filter((x) => x.id !== id);
    save("members");
    toast("عضو حذف شد.");
    render();
  });
}

/*  Loans  */
function renderLoans() {
  const q = search.loans.trim();
  let list = [...DB.loans].sort(
    (a, b) =>
      (a.returnDate ? 1 : 0) - (b.returnDate ? 1 : 0) ||
      (a.dueDate < b.dueDate ? -1 : 1),
  );
  if (q) {
    list = list.filter((l) => {
      const b = bookById(l.bookId),
        m = memberById(l.memberId);
      return ((b ? b.title : "") + (m ? m.name : "")).includes(q);
    });
  }
  return `
  <div class="toolbar">
    <div class="search-wrap">
      <input type="text" placeholder="جستجوی کتاب یا عضو…" value="${search.loans}" data-search="loans">
      <svg viewBox="0 0 24 24" fill="none" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="M21 21l-3.8-3.8"/></svg>
    </div>
  </div>
  <div class="tbl-wrap">
  <table>
    <thead><tr>
      <th>کتاب</th><th>عضو</th><th class="mono">تاریخ امانت</th><th class="mono">سررسید</th><th>وضعیت</th><th>عملیات</th>
    </tr></thead>
    <tbody>
      ${
        list.length
          ? list
              .map((l) => {
                const b = bookById(l.bookId),
                  m = memberById(l.memberId);
                let statusHtml;
                if (l.returnDate)
                  statusHtml = `<span class="stamp-badge stamp-ok">بازگردانده شد</span>`;
                else if (isOverdue(l))
                  statusHtml = `<span class="stamp-badge stamp-out">دیرکرد</span>`;
                else
                  statusHtml = `<span class="stamp-badge stamp-ok">در امانت</span>`;
                return `<tr>
          <td>${b ? b.title : '<span class="muted">حذف‌شده</span>'}</td>
          <td>${m ? m.name : '<span class="muted">حذف‌شده</span>'}</td>
          <td class="mono">${fmtDate(l.borrowDate)}</td>
          <td class="mono">${fmtDate(l.dueDate)}</td>
          <td>${statusHtml}</td>
          <td>${l.returnDate ? "" : `<button class="btn btn-ghost btn-sm" onclick="returnLoan('${l.id}')">ثبت بازگشت</button>`}</td>
        </tr>`;
              })
              .join("")
          : `<tr><td colspan="6" class="empty-note">امانتی ثبت نشده است.</td></tr>`
      }
    </tbody>
  </table>
  </div>`;
}

function openLoanForm() {
  const availableBooks = DB.books.filter((b) => availableCopies(b) > 0);
  if (availableBooks.length === 0) {
    toast("هیچ کتاب موجودی برای امانت وجود ندارد.", true);
    return;
  }
  if (DB.members.length === 0) {
    toast("ابتدا یک عضو ثبت کنید.", true);
    return;
  }
  openModal(`
    <div class="modal-head"><h2>ثبت امانت جدید</h2><button class="modal-close" onclick="closeModal()">✕</button></div>
    <div class="modal-body">
      <div class="field" id="f-book"><label>کتاب</label>
        <select id="in-book">${availableBooks.map((b) => `<option value="${b.id}">${b.title} (${availableCopies(b)} موجود)</option>`).join("")}</select>
        <div class="err"></div>
      </div>
      <div class="field" id="f-member"><label>عضو</label>
        <select id="in-member">${DB.members.map((m) => `<option value="${m.id}">${m.name}</option>`).join("")}</select>
        <div class="err"></div>
      </div>
      <div class="field" id="f-due"><label>مدت امانت (روز)</label>
        <input id="in-days" type="number" min="1" value="14">
        <div class="err"></div>
      </div>
    </div>
    <div class="modal-foot">
      <button class="btn btn-primary" onclick="saveLoan()">ثبت امانت</button>
      <button class="btn btn-ghost" onclick="closeModal()">انصراف</button>
    </div>`);
}

function saveLoan() {
  const bookSel = document.getElementById("in-book");
  const memberSel = document.getElementById("in-member");
  const days = document.getElementById("in-days");
  clearFieldError(document.getElementById("f-due"));
  const daysNum = parseInt(days.value, 10);
  if (!daysNum || daysNum < 1) {
    setFieldError(
      document.getElementById("f-due"),
      "مدت امانت باید حداقل ۱ روز باشد.",
    );
    return;
  }
  const book = bookById(bookSel.value);
  if (availableCopies(book) <= 0) {
    toast("نسخه موجودی برای این کتاب باقی نمانده است.", true);
    closeModal();
    render();
    return;
  }

  DB.loans.push({
    id: uid(),
    bookId: bookSel.value,
    memberId: memberSel.value,
    borrowDate: todayISO(),
    dueDate: addDays(todayISO(), daysNum),
    returnDate: null,
  });
  save("loans");
  toast("امانت با موفقیت ثبت شد.");
  closeModal();
  render();
}

function returnLoan(id) {
  const l = DB.loans.find((x) => x.id === id);
  l.returnDate = todayISO();
  save("loans");
  toast("بازگشت کتاب ثبت شد.");
  render();
}

/*  Search  */
function attachTabEvents() {
  const s = document.querySelector("[data-search]");
  if (s) {
    s.addEventListener("input", (e) => {
      search[e.target.dataset.search] = e.target.value;
      const pos = e.target.selectionStart;
      render();
      const el = document.querySelector("[data-search]");
      if (el) {
        el.focus();
        el.setSelectionRange(pos, pos);
      }
    });
  }
}

render();
