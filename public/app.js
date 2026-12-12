const $ = s => document.querySelector(s);
const API = async (m, u, b) => {
  const r = await fetch('/api/' + u, { method: m, headers: { 'Content-Type': 'application/json' }, body: b && JSON.stringify(b) });
  if (r.status === 401) { location.href = '/login.html'; throw new Error(t('يرجى تسجيل الدخول')); }
  const j = await r.json().catch(() => ({ error: 'الخادم غير متصل. شغّل npm start ثم افتح http://localhost:3000' }));
  if (!r.ok) throw new Error(t(j.error)); return j;
};
const e = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const money = n => (+n || 0).toFixed(3) + ' ' + t('د.أ');
const COURTS = ['محكمة الصلح', 'محكمة البداية', 'محكمة الاستئناف', 'محكمة التمييز', 'المحكمة الإدارية', 'المحكمة الشرعية'];
const STATUS = ['جارية', 'مؤجلة', 'محكومة', 'مغلقة'];
const REQ = ['name', 'title', 'client_id', 'case_id', 'amount'];
const D = { clients: [], cases: [], payments: [] };
let tab = 'home', cur;

const M = {
  clients: { t: 'الموكلون', o: 'موكل',
    cols: [['name', 'الاسم'], ['national_id', 'الرقم الوطني'], ['phone', 'الهاتف'], ['cases_count', 'عدد القضايا']],
    form: [['name', 'الاسم الكامل'], ['national_id', 'الرقم الوطني'], ['phone', 'الهاتف', 'tel'], ['email', 'البريد الإلكتروني', 'email'], ['address', 'العنوان']] },
  cases: { t: 'القضايا', o: 'قضية',
    cols: [['case_no', 'رقم القضية'], ['title', 'الموضوع'], ['client_name', 'الموكل'], ['court', 'المحكمة', r => e(t(r.court))],
      ['status', 'الحالة', r => `<span class="badge b${STATUS.indexOf(r.status)}">${e(t(r.status))}</span>`], ['next_session', 'الجلسة القادمة'],
      ['agreed_fee', 'الأتعاب', r => money(r.agreed_fee)], ['rest', 'المتبقي', r => money(r.agreed_fee - r.paid)]],
    form: [['case_no', 'رقم القضية'], ['title', 'موضوع القضية'], ['client_id', 'الموكل', 'select', 'clients'], ['court', 'المحكمة', 'select', COURTS],
      ['opponent', 'الخصم'], ['status', 'الحالة', 'select', STATUS], ['next_session', 'موعد الجلسة القادمة', 'date'],
      ['agreed_fee', 'الأتعاب المتفق عليها (د.أ)', 'number'], ['notes', 'ملاحظات', 'textarea']] },
  payments: { t: 'الأتعاب والدفعات', o: 'دفعة',
    cols: [['paid_on', 'التاريخ'], ['client_name', 'الموكل'], ['title', 'القضية'], ['amount', 'المبلغ', r => money(r.amount)], ['note', 'ملاحظات']],
    form: [['case_id', 'القضية', 'select', 'cases'], ['amount', 'المبلغ (د.أ)', 'number'], ['paid_on', 'تاريخ الدفعة', 'date'], ['note', 'ملاحظات']] }
};

const opts = s => s === 'clients' ? D.clients.map(x => [x.id, x.name]) : D.cases.map(x => [x.id, `${x.case_no || ''} ${x.title} - ${x.client_name}`]);
const card = (l, v) => `<div class="card">${t(l)}<b>${v}</b></div>`;
const bar = (h, x = '') => `<div class="bar"><h2>${h}</h2>${x}</div>`;
const tbl = (heads, rows, n, empty) => `<div class="table-wrap"><table><thead><tr>${heads.map(x => `<th>${t(x)}</th>`).join('')}</tr></thead><tbody>${rows || `<tr><td colspan="${n}" class="empty">${t(empty)}</td></tr>`}</tbody></table></div>`;

function home() {
  const sum = (a, k) => a.reduce((n, x) => n + (+x[k] || 0), 0), fee = sum(D.cases, 'agreed_fee'), paid = sum(D.payments, 'amount');
  const today = new Date().toISOString().slice(0, 10);
  const up = D.cases.filter(c => c.next_session && c.next_session >= today).sort((a, b) => a.next_session < b.next_session ? -1 : 1).slice(0, 10);
  const due = D.cases.filter(c => c.agreed_fee - c.paid > 0).slice(0, 8);
  return `<div class="cards">${card('الموكلون', D.clients.length)}${card('القضايا الجارية', D.cases.filter(c => c.status === 'جارية').length)}${card('إجمالي الأتعاب', money(fee))}${card('المقبوض', money(paid))}${card('المتبقي', money(fee - paid))}</div>
  ${bar(t('الجلسات القادمة'))}${tbl(['التاريخ', 'رقم القضية', 'الموضوع', 'الموكل', 'المحكمة'], up.map(c => `<tr><td>${e(c.next_session)}</td><td>${e(c.case_no)}</td><td>${e(c.title)}</td><td>${e(c.client_name)}</td><td>${e(t(c.court))}</td></tr>`).join(''), 5, 'لا توجد جلسات قادمة')}
  ${bar(t('أتعاب غير مسددة'))}${tbl(['رقم القضية', 'الموضوع', 'الموكل', 'المتبقي'], due.map(c => `<tr><td>${e(c.case_no)}</td><td>${e(c.title)}</td><td>${e(c.client_name)}</td><td>${money(c.agreed_fee - c.paid)}</td></tr>`).join(''), 4, 'لا توجد أتعاب متبقية')}`;
}

function list(k) {
  const m = M[k];
  const rows = D[k].map(r => `<tr>${m.cols.map(c => `<td>${c[2] ? c[2](r) : e(r[c[0]])}</td>`).join('')}<td class="act">${k === 'cases' ? `<a onclick="cur=${r.id};show('case')">${t('الملف')}</a>` : ''}<a onclick="edit('${k}',${r.id})">${t('تعديل')}</a><a onclick="del('${k}',${r.id})">${t('حذف')}</a></td></tr>`).join('');
  const sel = k === 'cases' ? `<select id="st" aria-label="${t('الحالة')}" onchange="filt()"><option value="">${t('كل الحالات')}</option>${STATUS.map(s => `<option value="${t(s)}">${t(s)}</option>`).join('')}</select>` : '';
  return bar(t(m.t), `<div><input id="q" type="search" placeholder="${t('بحث')}" aria-label="${t('بحث')}" oninput="filt()">${sel}<button onclick="edit('${k}')">${t('إضافة')} ${t(m.o)}</button></div>`)
    + tbl([...m.cols.map(c => c[1]), ''], rows, 9, 'لا توجد سجلات');
}

const filt = () => {
  const q = $('#q').value, s = $('#st') ? $('#st').value : '';
  document.querySelectorAll('tbody tr').forEach(tr => tr.hidden = !(tr.textContent.includes(q) && tr.textContent.includes(s)));
};

function detail() {
  const c = D.cases.find(x => x.id === cur), ps = D.payments.filter(p => p.case_id === cur);
  const kv = (l, v) => `<div><span>${t(l)}</span>${e(v) || '—'}</div>`;
  return bar(`${t('ملف القضية')} ${e(c.case_no)}`, `<div class="np"><button class="ghost" onclick="show('cases')">${t('رجوع')}</button><button class="ghost" onclick="print()">${t('طباعة')}</button><button onclick="edit('cases',${cur})">${t('تعديل')}</button></div>`)
  + `<div class="kv">${kv('الموضوع', c.title)}${kv('الموكل', c.client_name)}${kv('المحكمة', t(c.court))}${kv('الخصم', c.opponent)}${kv('الحالة', t(c.status))}${kv('الجلسة القادمة', c.next_session)}${kv('ملاحظات', c.notes)}</div>
  <div class="cards">${card('الأتعاب المتفق عليها', money(c.agreed_fee))}${card('المقبوض', money(c.paid))}${card('المتبقي', money(c.agreed_fee - c.paid))}</div>`
  + bar(t('الدفعات'), `<button class="np" onclick="edit('payments',0,{case_id:${cur}})">${t('تسجيل دفعة')}</button>`)
  + tbl(['التاريخ', 'المبلغ', 'ملاحظات', ''], ps.map(p => `<tr><td>${e(p.paid_on)}</td><td>${money(p.amount)}</td><td>${e(p.note)}</td><td class="act"><a onclick="edit('payments',${p.id})">${t('تعديل')}</a><a onclick="del('payments',${p.id})">${t('حذف')}</a></td></tr>`).join(''), 4, 'لا توجد دفعات مسجلة');
}

function edit(k, id, pre) {
  const m = M[k], r = D[k].find(x => x.id === id) || pre || {};
  $('#f').innerHTML = `<h3>${t(id ? 'تعديل' : 'إضافة')} ${t(m.o)}</h3>` + m.form.map(([n, l, ty = 'text', s]) => {
    let i;
    if (ty === 'select') {
      const o = Array.isArray(s) ? s.map(x => [x, t(x)]) : opts(s);
      i = `<select name="${n}" required>${o.map(([a, b]) => `<option value="${e(a)}" ${a == r[n] ? 'selected' : ''}>${e(b)}</option>`).join('')}</select>`;
    } else if (ty === 'textarea') i = `<textarea name="${n}" rows="3">${e(r[n])}</textarea>`;
    else i = `<input name="${n}" type="${ty}" value="${e(r[n])}" ${ty === 'number' ? 'step="0.001" min="0"' : ''} ${REQ.includes(n) ? 'required' : ''}>`;
    return `<label>${t(l)}${i}</label>`;
  }).join('') + `<div class="btns"><button>${t('حفظ')}</button><button type="button" class="ghost" onclick="$('#dlg').close()">${t('إلغاء')}</button></div>`;
  $('#f').onsubmit = async ev => {
    ev.preventDefault();
    try { await API(id ? 'PUT' : 'POST', k + (id ? '/' + id : ''), Object.fromEntries(new FormData(ev.target))); $('#dlg').close(); await load(); }
    catch (x) { alert(x.message); }
  };
  $('#dlg').showModal();
}

async function del(k, id) {
  if (!confirm(t('هل أنت متأكد من الحذف؟'))) return;
  try { await API('DELETE', `${k}/${id}`); await load(); } catch (x) { alert(x.message); }
}

// ----- account menu (⋮) -----
function menu() { const m = $('#mn'); m.hidden = !m.hidden; $('#dots').setAttribute('aria-expanded', !m.hidden); }
async function out() { await API('POST', 'logout', {}); location.href = '/login.html'; }
async function sw() { await API('POST', 'logout', {}); location.href = '/login.html?switch=1'; }
function pw() {
  $('#f').innerHTML = `<h3>${t('تغيير كلمة المرور')}</h3><label>${t('كلمة المرور الحالية')}<input name="old" type="password" required autocomplete="new-password"></label><label>${t('كلمة المرور الجديدة (8 أحرف على الأقل)')}<input name="password" type="password" minlength="8" required autocomplete="new-password"></label><div class="btns"><button>${t('حفظ')}</button><button type="button" class="ghost" onclick="$('#dlg').close()">${t('إلغاء')}</button></div>`;
  $('#f').onsubmit = async ev => {
    ev.preventDefault();
    try { await API('POST', 'password', Object.fromEntries(new FormData(ev.target))); $('#dlg').close(); alert(t('تم تغيير كلمة المرور')); }
    catch (x) { alert(x.message); }
  };
  $('#dlg').showModal();
}

function show(v) {
  tab = v;
  document.querySelectorAll('nav a').forEach(a => a.classList.toggle('on', a.dataset.t === (v === 'case' ? 'cases' : v)));
  $('#view').innerHTML = v === 'home' ? home() : v === 'case' ? detail() : list(v);
}
async function load() { for (const k in D) D[k] = await API('GET', k); show(tab); }
function relang() { $('#dots').setAttribute('aria-label', t('القائمة')); show(tab); }

document.querySelectorAll('nav a').forEach(a => a.onclick = ev => { ev.preventDefault(); show(a.dataset.t); });
document.onclick = ev => { if (!ev.target.closest('#dots')) $('#mn').hidden = true; };
$('#dots').setAttribute('aria-label', t('القائمة'));
API('GET', 'me').then(u => { $('#who').textContent = u.username; return load(); });
