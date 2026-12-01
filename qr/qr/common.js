// الدخول والصلاحيات المشتركة بين صفحات نظام الرصد
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {
  getAuth, onAuthStateChanged, GoogleAuthProvider, signInWithPopup, signOut,
  signInWithEmailAndPassword, createUserWithEmailAndPassword, sendPasswordResetEmail
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { getFirestore, doc, getDoc, setDoc, serverTimestamp, collection, query, where, getCountFromServer } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import * as CFG from "./firebase-config.js";
const { firebaseConfig, SCHOOL_NAME } = CFG;
const ADMIN_EMAILS = CFG.ADMIN_EMAILS || [], ADMIN_HASHES = CFG.ADMIN_EMAIL_HASHES || [];

export const $ = (id) => document.getElementById(id);
export const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
export const school = SCHOOL_NAME;
export const TYPES = {
  project: { label: "درجة مشروع", short: "مشروع", score: true },
  excellence: { label: "سلوك متميز", short: "سلوك متميز", score: true },
  behavior: { label: "ملاحظة سلوكية", short: "ملاحظة سلوكية", score: false },
  academic: { label: "ملاحظة دراسية", short: "ملاحظة دراسية", score: false }
};
export const ROLES = { pending: "بانتظار الموافقة", view: "اطلاع", record: "رصد", deputy: "وكيل", counselor: "موجه طلابي", admin: "مدير", off: "موقوف" };
export const PRINCIPAL = CFG.PRINCIPAL_NAME || "";
export const SCHOOL_YEAR = CFG.SCHOOL_YEAR || "";

/* معايير السلوك المتميز كما في استمارة الوزارة. who: المعني بالرصد */
export const SEMS = { 1: "الفصل الدراسي الأول", 2: "الفصل الدراسي الثاني" };
const ACT = "المشاركة في مجالات الأنشطة المدرسية: ";
export const CRITERIA = [
  { k: "att", t: "انضباط الطالب وعدم غيابه بدون عذر خلال الفصل الدراسي", s: 6, who: "deputy" },
  { k: "c1", t: "المشاركة في الخدمة المجتمعية خارج المدرسة", s: 6, who: "counselor" },
  { k: "c2", t: "تقديم فعالية حوارية", s: 6, who: "counselor" },
  { k: "c3", t: "المشاركة في حملة توعوية", s: 6, who: "counselor" },
  { k: "c4", t: "عرض تجارب شخصية ناجحة", s: 6, who: "counselor" },
  { k: "c5", t: "الالتحاق ببرنامج أو دورة", s: 6, who: "counselor" },
  { k: "t1", t: ACT + "مهارة الاتصال", s: 4, who: "teachers" },
  { k: "t2", t: ACT + "مهارة القيادة والمسؤولية", s: 4, who: "teachers" },
  { k: "t3", t: ACT + "المهارات الرقمية", s: 4, who: "teachers" },
  { k: "t4", t: ACT + "مهارة إدارة الوقت", s: 4, who: "teachers" },
  { k: "r1", t: "كتابة رسالة شكر", s: 2, who: "leader" },
  { k: "r2", t: "المشاركة في الإذاعة", s: 2, who: "leader" },
  { k: "r3", t: "تقديم مقترح لصالح المجتمع المدرسي", s: 2, who: "leader" },
  { k: "r4", t: "التعاون مع الزملاء والمعلمين وإدارة المدرسة", s: 2, who: "leader" },
  { k: "oth", t: "سلوك متميز غير ما ذُكر في موضوعات وممارسات السلوك المتميز المقترحة", s: null, who: "committee" }
];
export const WHO = { deputy: "وكيل المدرسة", counselor: "الموجه الطلابي", teachers: "جميع المعلمين (النشاط الصفي)", leader: "رائد الصف", committee: "لجنة التوجيه الطلابي" };
export const critOf = (k) => CRITERIA.find((c) => c.k === k);
/* من يرصد المعيار (مطابق لقواعد الأمان) */
export function canCrit(role, k) {
  const c = critOf(k); if (!c) return false;
  if (role === "admin") return true;
  if (c.who === "deputy") return role === "deputy";
  if (c.who === "counselor" || c.who === "committee") return role === "counselor";
  return ["record", "deputy", "counselor"].includes(role);
}
export const canRecordRole = (role) => ["record", "deputy", "counselor", "admin"].includes(role);
export const todayISO = () => { const d = new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };
export const hijri = (iso) => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || ""); if (!m) return ""; return new Date(+m[1], +m[2] - 1, +m[3], 12).toLocaleDateString("ar-SA-u-ca-islamic-umalqura-nu-latn", { day: "numeric", month: "numeric", year: "numeric" }); };

let toastT = null;
export function toast(text) {
  let el = document.querySelector(".toast");
  if (!el) { el = document.createElement("div"); el.className = "toast"; el.setAttribute("role", "status"); document.body.appendChild(el); }
  el.textContent = text; el.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => { el.hidden = true; }, 3500);
}
export const fmtDate = (ts) => {
  const d = ts && ts.toDate ? ts.toDate() : ts instanceof Date ? ts : null; if (!d) return "الآن";
  return d.toLocaleDateString("ar-SA-u-ca-islamic-umalqura-nu-latn", { day: "numeric", month: "long" }) + " · " + d.toLocaleTimeString("ar-SA-u-nu-latn", { hour: "numeric", minute: "2-digit" });
};

const configured = !!(firebaseConfig.apiKey && firebaseConfig.projectId);
export const app = configured ? initializeApp(firebaseConfig) : null;
export const auth = app ? getAuth(app) : null;
export const db = app ? getFirestore(app) : null;
if (auth) auth.languageCode = "ar";

const AUTH_ERR = {
  "auth/invalid-credential": "البريد أو كلمة المرور غير صحيحة.",
  "auth/wrong-password": "كلمة المرور غير صحيحة.",
  "auth/user-not-found": "لا يوجد حساب بهذا البريد. اضغط «حساب جديد».",
  "auth/email-already-in-use": "هذا البريد له حساب مسبقاً. اضغط «دخول».",
  "auth/weak-password": "كلمة المرور قصيرة: 6 أحرف فأكثر.",
  "auth/invalid-email": "البريد غير صحيح.",
  "auth/popup-closed-by-user": "أُغلقت نافذة Google قبل إكمال الدخول.",
  "auth/popup-blocked": "المتصفح منع نافذة Google. اسمح بالنوافذ المنبثقة ثم أعد المحاولة.",
  "auth/unauthorized-domain": "هذا الموقع غير مضاف في Firebase. راجع الخطوة 4 في دليل الإعداد.",
  "auth/network-request-failed": "لا يوجد اتصال بالإنترنت.",
  "auth/too-many-requests": "محاولات كثيرة. انتظر قليلاً ثم أعد المحاولة."
};
const authMsg = (e) => AUTH_ERR[e && e.code] || "تعذّر الدخول. أعد المحاولة.";

function loginHTML() {
  return `<section class="panel" id="loginPanel">
    <h2>دخول المعلمين</h2>
    <p class="muted">تدخل مرة واحدة على هذا الجوال، ثم تفتح بطاقات الطلاب مباشرة عند مسح الكيو ار.</p>
    <button class="btn primary block" id="gBtn" type="button">الدخول بحساب Google</button>
    <p class="muted" style="text-align:center">أو بالبريد وكلمة المرور</p>
    <label class="f">البريد<input id="lEmail" type="email" autocomplete="email" dir="ltr"></label>
    <label class="f">كلمة المرور<input id="lPass" type="password" autocomplete="current-password" dir="ltr"></label>
    <div class="grid2"><button class="btn" id="lIn" type="button">دخول</button><button class="btn" id="lNew" type="button">حساب جديد</button></div>
    <button class="btn link" id="lReset" type="button">نسيت كلمة المرور</button>
    <p class="msg" id="lMsg"></p>
  </section>`;
}
function wireLogin(root) {
  const m = (cls, t) => { const el = root.querySelector("#lMsg"); el.className = "msg " + cls; el.textContent = t; };
  const creds = () => [root.querySelector("#lEmail").value.trim(), root.querySelector("#lPass").value];
  root.querySelector("#gBtn").onclick = async () => { try { await signInWithPopup(auth, new GoogleAuthProvider()); } catch (e) { m("err", authMsg(e)); } };
  root.querySelector("#lIn").onclick = async () => { const [e, p] = creds(); if (!e || !p) return m("err", "اكتب البريد وكلمة المرور."); try { await signInWithEmailAndPassword(auth, e, p); } catch (x) { m("err", authMsg(x)); } };
  root.querySelector("#lNew").onclick = async () => { const [e, p] = creds(); if (!e || !p) return m("err", "اكتب البريد وكلمة مرور جديدة (6 أحرف فأكثر)."); try { await createUserWithEmailAndPassword(auth, e, p); } catch (x) { m("err", authMsg(x)); } };
  root.querySelector("#lReset").onclick = async () => { const [e] = creds(); if (!e) return m("err", "اكتب بريدك أولاً."); try { await sendPasswordResetEmail(auth, e); m("ok", "أُرسل رابط تغيير كلمة المرور إلى بريدك."); } catch (x) { m("err", authMsg(x)); } };
}

function registerHTML(user) {
  return `<section class="panel">
    <h2>تسجيل معلم جديد</h2>
    <p class="muted">اكتب اسمك ومادتك. بعدها يوافق مدير المدرسة على حسابك ويحدد صلاحيتك.</p>
    <label class="f">الاسم<input id="rName" value="${esc(user.displayName || "")}" autocomplete="name"></label>
    <label class="f">المادة أو العمل<input id="rSubj" placeholder="مثال: رياضيات، وكيل شؤون الطلاب"></label>
    <button class="btn primary block" id="rBtn" type="button">إرسال الطلب للمدير</button>
    <p class="msg" id="rMsg"></p>
  </section>`;
}

/* بريد المدير يُحفظ في الإعدادات مشفّراً (SHA-256) حتى لا يظهر في المستودع العام */
async function isOwnerEmail(user) {
  if (!user || !user.emailVerified) return false;
  const e = String(user.email || "").trim().toLowerCase();
  if (ADMIN_EMAILS.map((x) => String(x).toLowerCase()).includes(e)) return true;
  try { const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(e)); const h = Array.from(new Uint8Array(b)).map((x) => x.toString(16).padStart(2, "0")).join(""); return ADMIN_HASHES.includes(h); }
  catch (err) { return false; }
}

/* يعرض الدخول أو التسجيل أو الانتظار، ثم يستدعي onReady عند اكتمال الصلاحية */
export function gate(root, header, onReady, { need = "view" } = {}) {
  if (!configured) {
    root.innerHTML = `<section class="panel"><h2>لم يُربط Firebase بعد</h2><p>الصق إعدادات مشروعك في ملف <code>qr/firebase-config.js</code> كما في دليل الإعداد.</p></section>`;
    return;
  }
  onAuthStateChanged(auth, async (user) => {
    header.innerHTML = "";
    if (!user) { root.innerHTML = loginHTML(); wireLogin(root); return; }
    header.innerHTML = `<span>${esc(user.email || "")}</span><button class="btn small" id="outBtn" type="button">خروج</button>`;
    $("outBtn").onclick = () => signOut(auth);
    root.innerHTML = `<p class="muted">جارٍ التحقق من الصلاحية…</p>`;
    let staff = null;
    try { const s = await getDoc(doc(db, "staff", user.uid)); staff = s.exists() ? s.data() : null; }
    catch (e) { root.innerHTML = `<p class="msg err">تعذّر الاتصال بقاعدة البيانات. تأكد من الإنترنت ثم حدّث الصفحة.</p>`; return; }
    const owner = await isOwnerEmail(user);
    if (!staff) {
      root.innerHTML = registerHTML(user);
      $("rBtn").onclick = async () => {
        const name = $("rName").value.trim(), subject = $("rSubj").value.trim();
        if (name.length < 3) { $("rMsg").className = "msg err"; $("rMsg").textContent = "اكتب اسمك كاملاً."; return; }
        $("rBtn").disabled = true;
        try {
          await setDoc(doc(db, "staff", user.uid), { name: name.slice(0, 80), subject: subject.slice(0, 60), email: user.email || "", role: "pending", createdAt: serverTimestamp() });
          location.reload();
        } catch (e) { $("rBtn").disabled = false; $("rMsg").className = "msg err"; $("rMsg").textContent = "تعذّر إرسال الطلب. أعد المحاولة."; }
      };
      return;
    }
    const role = owner ? "admin" : staff.role;
    const rank = { view: 1, record: 2, deputy: 2, counselor: 2, admin: 3 };
    if (role === "off") { root.innerHTML = `<section class="panel"><h2>الحساب موقوف</h2><p class="muted">راجع مدير المدرسة.</p></section>`; return; }
    if (!rank[role]) {
      root.innerHTML = `<section class="panel"><h2>طلبك عند المدير</h2><p class="muted">سُجّلت باسم «${esc(staff.name)}». بعد موافقة المدير تستطيع فتح بطاقات الطلاب.</p><button class="btn" type="button" onclick="location.reload()">تحديث</button></section>`;
      return;
    }
    if (rank[role] < rank[need]) { root.innerHTML = `<section class="panel"><h2>هذه الصفحة للمدير فقط</h2></section>`; return; }
    onReady({ user, staff, role, owner });
    alertBar(role, root);
  });
}

/* تنبيه عند الدخول: عدد الملاحظات التي تنتظر الوكيل أو الموجه */
async function alertBar(role, root) {
  if (!["deputy", "counselor", "admin"].includes(role) || document.body.dataset.noalert) return;
  const parts = [];
  try {
    if (role === "deputy" || role === "admin") { const n = (await getCountFromServer(query(collection(db, "cases"), where("status", "==", "open")))).data().count; if (n) parts.push(`${n === 1 ? "ملاحظة واحدة" : n === 2 ? "ملاحظتان" : n + (n <= 10 ? " ملاحظات" : " ملاحظة")} بانتظار الوكيل`); }
    if (role === "counselor" || role === "admin") { const n = (await getCountFromServer(query(collection(db, "cases"), where("cPending", "==", true)))).data().count; if (n) parts.push(`${n === 1 ? "مخالفة واحدة" : n === 2 ? "مخالفتان" : n + (n <= 10 ? " مخالفات" : " مخالفة")} بانتظار رأي الموجه أو معالجته`); }
  } catch (e) { return; }
  if (!parts.length) return;
  document.querySelectorAll(".alertbar").forEach((x) => x.remove());
  const el = document.createElement("div"); el.className = "alertbar"; el.setAttribute("role", "alert");
  el.innerHTML = `<span>🔔 ${parts.map(esc).join(" · ")}</span><a href="dash.html#queue">فتح لوحة المتابعة</a>`;
  root.parentNode.insertBefore(el, root);
}
