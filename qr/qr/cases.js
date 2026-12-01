// الملاحظات والمخالفات: عرضها وإجراءات الوكيل والموجه (مشتركة بين بطاقة الطالب ولوحة المتابعة)
import { esc, db, toast, fmtDate } from "./common.js";
import { doc, updateDoc, deleteDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

export const KINDS = { behavior: "ملاحظة سلوكية", academic: "ملاحظة دراسية" };
export const DEGREES = { 1: "الدرجة الأولى", 2: "الدرجة الثانية", 3: "الدرجة الثالثة", 4: "الدرجة الرابعة", 5: "الدرجة الخامسة" };
export const ACTS = { opinion: "رأي الموجه", treatment: "معالجة الموجه" };
const isDeputy = (r) => r === "deputy" || r === "admin";
const isCounselor = (r) => r === "counselor" || r === "admin";

export function caseLabel(c) { return c.degree ? "مخالفة سلوكية · " + DEGREES[c.degree] : KINDS[c.kind] || c.kind; }
export function caseStatus(c) {
  if (c.cAct) return { t: ACTS[c.cAct], cls: "ok" };
  if (c.cPending) return { t: "بانتظار الموجه", cls: "warn" };
  if (c.status === "done") return { t: "تمت المعالجة", cls: "ok" };
  return { t: c.dNote ? "عند الوكيل" : "بانتظار الوكيل", cls: "new" };
}

/* بطاقة ملاحظة واحدة. stu: {name, grade, cls} لإظهار اسم الطالب في لوحة المتابعة */
export function caseHTML(c, ctx, stu) {
  const st = caseStatus(c), role = ctx.role, now = Date.now();
  const mineFresh = c.by === ctx.user.uid && c.status === "open" && !c.dBy && c.at && now - c.at.toMillis() < 864e5;
  const canDel = role === "admin" || mineFresh;
  const dep = isDeputy(role) && c.status === "open", cou = isCounselor(role) && c.cPending;
  return `<div class="item case" data-case="${esc(c.id)}">
    <div class="h"><span><span class="tag ${c.degree ? "behavior" : c.kind === "academic" ? "academic" : "behavior"}">${esc(caseLabel(c))}</span> <span class="st ${st.cls}">${esc(st.t)}</span></span><span class="meta">${esc(fmtDate(c.at))}</span></div>
    ${stu ? `<div><a href="s.html?c=${esc(c.code)}"><b>${esc(stu.name)}</b></a> <span class="meta">${esc(stu.grade)} — فصل ${esc(stu.cls)}</span></div>` : ""}
    <div>${esc(c.note)}</div>
    <div class="meta">رصدها: ${esc(c.byName)}</div>
    ${c.dNote || c.dBy ? `<div class="sub"><b>الوكيل${c.dName ? " (" + esc(c.dName) + ")" : ""}:</b> ${esc(c.dNote || "")}${c.status === "done" ? " ✓ تمت المعالجة" : ""} <span class="meta">${esc(fmtDate(c.dAt))}</span></div>` : ""}
    ${c.cAct ? `<div class="sub"><b>${esc(ACTS[c.cAct])}${c.cName ? " (" + esc(c.cName) + ")" : ""}:</b> ${esc(c.cNote)} <span class="meta">${esc(fmtDate(c.cAt))}</span></div>` : ""}
    ${dep ? `<div class="act"><textarea data-dn maxlength="500" placeholder="ملاحظة الوكيل (اختياري مع «تمت المعالجة»)">${esc(c.dNote || "")}</textarea>
      <div class="row"><button class="btn small primary" type="button" data-done>تمت المعالجة</button><button class="btn small" type="button" data-dsave>حفظ الملاحظة فقط</button></div></div>` : ""}
    ${cou ? `<div class="act"><textarea data-cn maxlength="500" placeholder="اكتب رأيك أو ما تم في المعالجة"></textarea>
      <div class="row"><button class="btn small primary" type="button" data-cact="opinion">💬 إبداء الرأي</button><button class="btn small primary" type="button" data-cact="treatment">🩺 معالجة</button></div></div>` : ""}
    ${canDel ? `<div><button class="btn link danger" type="button" data-cdel>حذف</button></div>` : ""}
  </div>`;
}

/* يربط أزرار الإجراءات داخل الحاوية، ثم يستدعي reload بعد أي تغيير */
export function wireCases(root, ctx, list, reload) {
  root.querySelectorAll(".case").forEach((el) => {
    const c = list.find((x) => x.id === el.dataset.case); if (!c) return;
    const ref = doc(db, "cases", c.id);
    const dep = async (done) => {
      const dNote = el.querySelector("[data-dn]").value.trim();
      if (!done && dNote.length < 2) { toast("اكتب الملاحظة أولاً."); return; }
      const status = done ? "done" : c.status;
      const cPending = status === "done" && !!c.degree && c.degree >= 2 && !c.cAct;
      try { await updateDoc(ref, { dNote, dBy: ctx.user.uid, dName: ctx.staff.name, dAt: serverTimestamp(), status, cPending }); toast(done ? (cPending ? "تمت المعالجة، وأُحيلت للموجه" : "تمت المعالجة") : "حُفظت الملاحظة"); reload(); }
      catch (e) { toast("تعذّر الحفظ. تأكد من الإنترنت ومن صلاحيتك."); }
    };
    const b1 = el.querySelector("[data-done]"); if (b1) b1.onclick = () => dep(true);
    const b2 = el.querySelector("[data-dsave]"); if (b2) b2.onclick = () => dep(false);
    el.querySelectorAll("[data-cact]").forEach((b) => b.onclick = async () => {
      const cNote = el.querySelector("[data-cn]").value.trim();
      if (cNote.length < 3) { toast("اكتب رأيك أو ما تم في المعالجة."); return; }
      try { await updateDoc(ref, { cAct: b.dataset.cact, cNote, cBy: ctx.user.uid, cName: ctx.staff.name, cAt: serverTimestamp(), cPending: false }); toast("حُفظ"); reload(); }
      catch (e) { toast("تعذّر الحفظ. تأكد من الإنترنت ومن صلاحيتك."); }
    });
    const d = el.querySelector("[data-cdel]"); if (d) d.onclick = async () => {
      if (!confirm("حذف هذه الملاحظة؟")) return;
      try { await deleteDoc(ref); toast("حُذفت"); reload(); } catch (e) { toast("لا تستطيع حذفها."); }
    };
  });
}
