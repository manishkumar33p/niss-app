// NISS Technology – apps launcher (PWA). Data: Firestore (project retail-e714f)
import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js';
import { getAuth, onAuthStateChanged, signInWithEmailAndPassword, signOut } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js';
import { getFirestore, collection, doc, onSnapshot, setDoc, deleteDoc, addDoc, getDocs, updateDoc, query, orderBy, limit } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js';
import { qrSvg } from '/qr.js?v=7';

const SUPER_ADMIN = 'manishkumar33p@gmail.com';
const app = initializeApp({
  apiKey: 'AIzaSyCMwI9Z17ZbbsgoVUrwa2WeKpGfetc2CnE',
  authDomain: 'retail-e714f.firebaseapp.com',
  projectId: 'retail-e714f',
  storageBucket: 'retail-e714f.firebasestorage.app',
  messagingSenderId: '555189930865',
  appId: '1:555189930865:web:c0346cfd822f1c997944d0',
});
const auth = getAuth(app);
const db = getFirestore(app);

const DEFAULT_APPS = [
  { id: 'property', name: 'Property CRM', desc: 'Leads, site visits, deals aur follow-up', icon: '🏠', color: '#0ea5e9', url: '', status: 'live', order: 1 },
  { id: 'salon', name: 'Salon & Spa', desc: 'Appointments, billing, membership, leads', icon: '💆', color: '#db2777', url: 'https://parlour.nisstechnology.com', status: 'live', order: 2 },
  { id: 'retail', name: 'NISS Retail', desc: 'GST billing, POS, stock aur accounts', icon: '🧾', color: '#0284c7', url: 'https://retail.nisstechnology.com', status: 'live', order: 3 },
  { id: 'medical', name: 'NISS Medical', desc: 'Pharmacy billing, batch & expiry', icon: '💊', color: '#059669', url: '', status: 'soon', order: 4 },
];
const DEFAULT_SETTINGS = { tagline: 'Smart software for every business', phone: '', wa: '', email: '', web: 'https://www.nisstechnology.com' };

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const safeUrl = (u) => (/^https?:\/\//i.test(u || '') ? u : '');
const toast = (m) => { const t = $('toast'); t.textContent = m; t.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => { t.hidden = true; }, 2600); };

let apps = [];
let settings = { ...DEFAULT_SETTINGS };
let isAdmin = false;
let editing = null;
let interestApp = null;

$('yr').textContent = new Date().getFullYear();

/* ---------- Public view ---------- */
function renderApps() {
  const list = (apps.length ? apps : DEFAULT_APPS).filter((a) => a.status !== 'hidden').sort((a, b) => (a.order || 0) - (b.order || 0));
  $('apps').innerHTML = list.map((a) => {
    const live = a.status === 'live' && safeUrl(a.url);
    return `<button class="app ${a.status === 'soon' ? 'soon' : ''}" data-id="${esc(a.id)}">
      <span class="badge ${a.status === 'soon' ? 'soon' : 'live'}">${a.status === 'soon' ? 'Coming Soon' : live ? 'Live' : 'Jaldi'}</span>
      <span class="ic" style="background:${esc(a.color || '#0284c7')}">${esc(a.icon || '📱')}</span>
      <b>${esc(a.name)}</b>
      <small>${esc(a.desc || '')}</small>
    </button>`;
  }).join('') + `<button class="app order" data-id="__order">
      <span class="badge agent">Agent</span>
      <span class="ic" style="background:#7c3aed">📝</span>
      <b>Others · Naya Order</b>
      <small>Field agent: client form, plan aur payment</small>
    </button>`;
}
$('apps').addEventListener('click', (e) => {
  const b = e.target.closest('.app'); if (!b) return;
  if (b.dataset.id === '__order') { openOrder(); return; }
  const a = (apps.length ? apps : DEFAULT_APPS).find((x) => x.id === b.dataset.id); if (!a) return;
  const url = safeUrl(a.url);
  if (a.status === 'live' && url) { window.location.href = url; return; }
  interestApp = a;
  $('intTitle').textContent = `${a.name} – Coming Soon`;
  $('interest').showModal();
});
const SVG = {
  call: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.5c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z"/></svg>',
  wa: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8s-.4-.1-.6.1-.7.8-.8 1-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.3-.4.7-1.4.1-.2 0-.3 0-.5l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6a2.7 2.7 0 0 0 1.8-1.3 2.2 2.2 0 0 0 .2-1.3c-.1-.1-.3-.2-.5-.3z"/></svg>',
  mail: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 6-10 7L2 6"/></svg>',
  web: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M2 12h20M12 2a15 15 0 0 1 0 20M12 2a15 15 0 0 0 0 20"/></svg>',
};
function renderContact() {
  const s = settings;
  $('tagline').textContent = s.tagline || DEFAULT_SETTINGS.tagline;
  const wa = String(s.wa || '').replace(/\D/g, '');
  const waLink = wa && `https://wa.me/${wa}?text=${encodeURIComponent('Namaste NISS Technology, mujhe software ki jaankari chahiye.')}`;
  const items = [
    s.phone && { cls: 'call', icon: SVG.call, label: 'Call', href: `tel:${s.phone}` },
    waLink && { cls: 'wa', icon: SVG.wa, label: 'WhatsApp', href: waLink },
    s.email && { cls: 'mail', icon: SVG.mail, label: 'Email', href: `mailto:${s.email}` },
    safeUrl(s.web) && { cls: 'web', icon: SVG.web, label: 'Website', href: s.web },
  ].filter(Boolean);
  $('dock').innerHTML = items.map((i) => `<a class="dock-btn ${i.cls}" href="${esc(i.href)}"><span class="dock-ic">${i.icon}</span><span>${i.label}</span></a>`).join('');
  $('dock').hidden = !items.length;
  document.body.classList.toggle('has-dock', items.length > 0);
  $('help').innerHTML = `<div class="help-txt"><b>Demo ya madad chahiye?</b><span>Hamari team aapke business ke hisaab se software set karke degi.</span></div>`
    + (waLink ? `<a class="help-btn" href="${esc(waLink)}">${SVG.wa}<span>WhatsApp par baat karein</span></a>`
      : s.phone ? `<a class="help-btn" href="tel:${esc(s.phone)}">${SVG.call}<span>Call karein</span></a>` : '');
}

onSnapshot(collection(db, 'hubApps'), (s) => {
  apps = s.docs.map((d) => ({ id: d.id, ...d.data() }));
  renderApps(); if (isAdmin) renderAdmin();
}, () => renderApps());
onSnapshot(doc(db, 'hubSettings', 'main'), (s) => { settings = { ...DEFAULT_SETTINGS, ...(s.exists() ? s.data() : {}) }; renderContact(); fillSettings(); }, () => renderContact());
renderApps(); renderContact();

/* ---------- Interest form ---------- */
$('intCancel').onclick = () => $('interest').close();
$('interestForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  try {
    await addDoc(collection(db, 'hubLeads'), { app: interestApp ? interestApp.name : '', name: $('intName').value.trim().slice(0, 80), phone: $('intPhone').value.trim().slice(0, 20), business: $('intBiz').value.trim().slice(0, 120), at: new Date().toISOString() });
    $('interest').close(); e.target.reset(); toast('Dhanyavaad! Hum aapse jaldi sampark karenge.');
  } catch { toast('Abhi save nahi hua, dobara try karein'); }
});

/* ---------- Admin ---------- */
document.querySelectorAll('[data-close]').forEach((b) => { b.onclick = () => $('admin').close(); });
$('adminBtn').onclick = () => { $('admin').showModal(); };
onAuthStateChanged(auth, async (u) => {
  isAdmin = !!(u && u.email && u.email.toLowerCase() === SUPER_ADMIN);
  $('adminLogin').hidden = isAdmin; $('adminPanel').hidden = !isAdmin;
  if (u && !isAdmin) { $('lgErr').textContent = 'Ye account admin nahi hai'; await signOut(auth); }
  if (isAdmin) {
    // Default apps sirf tab daalo jab server par sach me ek bhi app na ho (refresh par edit mitne wala bug fix)
    try {
      const existing = await getDocs(collection(db, 'hubApps'));
      if (existing.empty) { for (const a of DEFAULT_APPS) { const { id, ...rest } = a; await setDoc(doc(db, 'hubApps', id), rest); } }
    } catch { /* ignore */ }
    renderAdmin(); loadLeads(); watchOrders();
  } else stopOrders();
});
$('loginForm').addEventListener('submit', async (e) => {
  e.preventDefault(); $('lgErr').textContent = '';
  try { await signInWithEmailAndPassword(auth, $('lgEmail').value.trim(), $('lgPass').value); $('lgPass').value = ''; }
  catch { $('lgErr').textContent = 'Galat email ya password'; }
});
$('logoutBtn').onclick = () => signOut(auth);

function renderAdmin() {
  const list = [...apps].sort((a, b) => (a.order || 0) - (b.order || 0));
  $('adminList').innerHTML = list.map((a) => `<div class="arow">
    <span class="ic" style="background:${esc(a.color)}">${esc(a.icon)}</span>
    <div><b>${esc(a.name)}</b> · <span>${a.status === 'live' ? 'Live' : a.status === 'soon' ? 'Coming Soon' : 'Chhupa'}</span><small>${esc(a.url || 'Link nahi diya')}</small></div>
    <button class="btn ghost" data-edit="${esc(a.id)}">Edit</button></div>`).join('');
}
$('adminList').addEventListener('click', (e) => { const id = e.target.dataset.edit; if (id) openEditor(apps.find((a) => a.id === id)); });
$('addApp').onclick = () => openEditor(null);

function openEditor(a) {
  editing = a;
  $('edTitle').textContent = a ? `Edit: ${a.name}` : 'Naya App';
  $('edName').value = a ? a.name : '';
  $('edDesc').value = a ? a.desc || '' : '';
  $('edUrl').value = a ? a.url || '' : '';
  $('edIcon').value = a ? a.icon || '' : '📱';
  $('edColor').value = a ? a.color || '#0284c7' : '#0284c7';
  $('edStatus').value = a ? a.status : 'live';
  $('edOrder').value = a ? a.order || 1 : apps.length + 1;
  $('edPlans').value = a && Array.isArray(a.plans) ? a.plans.map((p) => [p.name, p.price, p.note].filter((x) => x !== '' && x != null).join(' | ')).join('\n') : '';
  $('edDelete').hidden = !a; $('edErr').textContent = '';
  $('editor').showModal();
}
$('edCancel').onclick = () => $('editor').close();
$('appForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const url = $('edUrl').value.trim();
  if (url && !safeUrl(url)) { $('edErr').textContent = 'Link https:// se shuru hona chahiye'; return; }
  const data = { name: $('edName').value.trim(), desc: $('edDesc').value.trim(), url, icon: $('edIcon').value.trim() || '📱', color: $('edColor').value, status: $('edStatus').value, order: Number($('edOrder').value) || 1, plans: parsePlans($('edPlans').value), updatedAt: new Date().toISOString() };
  try {
    if (editing) await setDoc(doc(db, 'hubApps', editing.id), data);
    else await addDoc(collection(db, 'hubApps'), data);
    $('editor').close(); toast('Save ho gaya – sabke app me dikh jayega');
  } catch (err) { $('edErr').textContent = 'Save nahi hua: ' + err.message; }
});
$('edDelete').onclick = async () => {
  if (!editing || !confirm(`"${editing.name}" hatana hai?`)) return;
  await deleteDoc(doc(db, 'hubApps', editing.id)); $('editor').close(); toast('Hata diya');
};

function fillSettings() {
  $('stTagline').value = settings.tagline || ''; $('stPhone').value = settings.phone || '';
  $('stWa').value = settings.wa || ''; $('stEmail').value = settings.email || ''; $('stWeb').value = settings.web || '';
  fillPay();
}
$('settingsForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  try {
    await setDoc(doc(db, 'hubSettings', 'main'), { tagline: $('stTagline').value.trim(), phone: $('stPhone').value.trim(), wa: $('stWa').value.trim(), email: $('stEmail').value.trim(), web: $('stWeb').value.trim() }, { merge: true });
    toast('Contact save ho gaya');
  } catch (err) { toast('Save nahi hua: ' + err.message); }
});
async function loadLeads() {
  try {
    const s = await getDocs(query(collection(db, 'hubLeads'), orderBy('at', 'desc'), limit(50)));
    $('leads').innerHTML = s.docs.map((d) => { const l = d.data(); return `<div class="lead"><b>${esc(l.name)}</b> · ${esc(l.phone)} · ${esc(l.app)}<br><small>${esc(l.business)} · ${esc(new Date(l.at).toLocaleString('en-IN'))}</small></div>`; }).join('') || '<span class="muted">Abhi koi lead nahi</span>';
  } catch { $('leads').textContent = 'Leads load nahi hui'; }
}


/* ---------- Helpers ---------- */
function parsePlans(text) {
  return String(text || '').split('\n').map((l) => l.split('|').map((x) => x.trim())).filter((x) => x[0])
    .slice(0, 10).map(([name, price, note]) => ({ name: name.slice(0, 40), price: Number(String(price || '').replace(/[^\d.]/g, '')) || 0, note: (note || '').slice(0, 80) }));
}
const isImg = (u) => /^data:image\/(png|jpe?g|webp);base64,/i.test(u || '');
const rupee = (n) => '₹' + Number(n || 0).toLocaleString('en-IN');
const lsGet = (k) => { try { return localStorage.getItem(k) || ''; } catch { return ''; } };
const lsSet = (k, v) => { try { localStorage.setItem(k, v); } catch { /* ignore */ } };
function compressImage(file, maxW, quality) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file); const img = new Image();
    img.onload = () => {
      const k = Math.min(1, maxW / Math.max(img.width, img.height));
      const c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
      const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url); resolve(c.toDataURL('image/jpeg', quality));
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Photo nahi khuli')); };
    img.src = url;
  });
}

/* ---------- Naya Order (field agent) ---------- */
let oStep = 1;
let oNo = '';
const allApps = () => (apps.length ? apps : DEFAULT_APPS).filter((a) => a.status !== 'hidden').sort((a, b) => (a.order || 0) - (b.order || 0));
const OTHER_APP = { id: 'other', name: 'Other / Custom software', icon: '➕', color: '#64748b' };
const selApp = () => { const v = (document.querySelector('input[name="oApp"]:checked') || {}).value; return v === 'other' ? OTHER_APP : allApps().find((a) => a.id === v); };
const planList = (a) => (a && Array.isArray(a.plans) && a.plans.length ? a.plans : [{ name: 'Custom', price: 0 }]);

function openOrder() {
  if (oStep === 5 || !$('order').dataset.started) resetOrder();
  $('order').showModal();
}
function resetOrder() {
  $('orderForm').reset(); oNo = ''; $('order').dataset.started = '1';
  $('oAgent').value = lsGet('nissAgent'); $('oAgentPh').value = lsGet('nissAgentPh');
  renderOApps(); fillOPlans(); $('oDriveWrap').hidden = true; goStep(1);
}
function renderOApps() {
  $('oApps').innerHTML = [...allApps(), OTHER_APP].map((a) => `<label><input type="radio" name="oApp" value="${esc(a.id)}"><span class="ic" style="background:${esc(a.color || '#0284c7')}">${esc(a.icon || '📱')}</span><span>${esc(a.name)}${a.status === 'soon' ? ' <small class="muted">(jaldi)</small>' : ''}</span></label>`).join('');
}
function fillOPlans() {
  const ps = planList(selApp());
  $('oPlan').innerHTML = ps.map((p, i) => `<option value="${i}">${esc(p.name)}${p.price ? ' – ' + rupee(p.price) : ''}${p.note ? ' (' + esc(p.note) + ')' : ''}</option>`).join('');
  const p = ps[0]; $('oAmt').value = p && p.price ? p.price : '';
}
$('oApps').addEventListener('change', fillOPlans);
$('oPlan').addEventListener('change', () => { const p = planList(selApp())[Number($('oPlan').value)]; if (p && p.price) $('oAmt').value = p.price; });
$('oBackup').addEventListener('change', () => {
  const drive = $('oBackup').value === 'cloud+drive'; $('oDriveWrap').hidden = !drive;
  if (drive && !$('oDrive').value) $('oDrive').value = $('oEmail').value.trim();
});
$('oClose').onclick = () => $('order').close();
$('oBack').onclick = () => goStep(Math.max(1, oStep - 1));
$('oNew').onclick = () => resetOrder();

function goStep(n) {
  oStep = n; $('oErr').textContent = '';
  document.querySelectorAll('#orderForm .ostep').forEach((s) => { s.hidden = Number(s.dataset.step) !== n; });
  $('oSteps').innerHTML = [1, 2, 3, 4].map((i) => `<i class="${i <= n ? 'on' : ''}"></i>`).join('');
  $('oNav').hidden = n === 5; $('oBack').style.visibility = n === 1 ? 'hidden' : 'visible';
  $('oNext').textContent = n === 3 ? 'Payment par jayein →' : n === 4 ? 'Payment ho gaya – Order bhejein ✓' : 'Aage →';
  if (n === 4) renderPay();
  $('order').scrollTop = 0;
}
function checkStep(n) {
  const v = (id) => $(id).value.trim();
  if (n === 2) {
    if (!v('oBiz') || !v('oOwner')) return 'Business aur owner ka naam bharein';
    if (v('oPhone').replace(/\D/g, '').length < 10) return 'Sahi mobile number bharein (10 ank)';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v('oEmail'))) return 'Sahi email bharein';
  }
  if (n === 3) {
    if (!selApp()) return 'Software chuniye';
    if (!(Number(v('oAmt')) > 0)) return 'Amount bharein';
    if ($('oBackup').value === 'cloud+drive' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v('oDrive'))) return 'Drive backup ke liye sahi email bharein';
  }
  if (n === 4 && v('oUtr').replace(/[^0-9a-z]/gi, '').length < 6) return 'Payment ka UTR / Transaction ID bharein';
  return '';
}
function upiLink(amt) {
  const s = settings; if (!s.upiId) return '';
  return `upi://pay?pa=${encodeURIComponent(s.upiId)}&pn=${encodeURIComponent(s.payName || 'NISS Technology')}&am=${Number(amt).toFixed(2)}&cu=INR&tn=${encodeURIComponent('NISS ' + oNo)}`;
}
function renderPay() {
  if (!oNo) oNo = 'N' + Date.now().toString(36).toUpperCase().slice(-6);
  const a = selApp(); const p = planList(a)[Number($('oPlan').value)] || {}; const amt = Number($('oAmt').value) || 0; const s = settings;
  $('oSum').innerHTML = `<div class="amt">${rupee(amt)}</div><div><b>${esc($('oBiz').value)}</b> · ${esc(a ? a.name : '')} · ${esc(p.name || '')}</div><small class="muted">Order No. ${esc(oNo)}</small>`;
  const link = upiLink(amt);
  if (link) $('oQr').innerHTML = qrSvg(link, 220) + `<div>Kisi bhi UPI app se scan karein<br>(${rupee(amt)} apne aap aa jayega)</div>`;
  else if (isImg(s.qrImg)) $('oQr').innerHTML = `<img src="${s.qrImg}" alt="Payment QR"><div>Scan karke <b>${rupee(amt)}</b> bhejein</div>`;
  else $('oQr').innerHTML = '<div class="muted" style="max-width:220px">QR abhi set nahi hai. Neeche bank details se pay karein ya NISS se sampark karein.</div>';
  const mobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
  $('oUpiBtn').hidden = !(link && mobile); if (link) $('oUpiBtn').href = link;
  const rows = [['UPI ID', s.upiId], ['Bank', s.bankName], ['Naam', s.accName], ['A/c No.', s.accNo], ['IFSC', s.ifsc]].filter((r) => r[1]);
  $('oBank').innerHTML = rows.map(([k, val]) => `<div><span>${k}</span><b>${esc(val)}</b><button type="button" class="copy" data-copy="${esc(val)}">Copy</button></div>`).join('');
  const card = safeUrl(s.payLink); $('oCard').hidden = !card; if (card) $('oCard').href = card;
}
$('oBank').addEventListener('click', async (e) => {
  const v = e.target.dataset.copy; if (!v) return;
  try { await navigator.clipboard.writeText(v); toast('Copy ho gaya'); } catch { toast(v); }
});

$('orderForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const err = checkStep(oStep); if (err) { $('oErr').textContent = err; return; }
  if (oStep < 4) { goStep(oStep + 1); return; }
  const btn = $('oNext'); btn.disabled = true; btn.textContent = 'Bhej rahe hain…';
  try {
    let shot = '';
    const f = $('oShot').files[0];
    if (f) { shot = await compressImage(f, 1000, 0.6); if (shot.length > 600000) shot = await compressImage(f, 700, 0.5); if (shot.length > 600000) shot = ''; }
    const a = selApp(); const p = planList(a)[Number($('oPlan').value)] || {};
    const v = (id, n) => $(id).value.trim().slice(0, n);
    const data = {
      no: oNo, agent: v('oAgent', 60), agentPhone: v('oAgentPh', 15),
      biz: v('oBiz', 100), owner: v('oOwner', 60), phone: v('oPhone', 15), email: v('oEmail', 80).toLowerCase(), city: v('oCity', 150), gstin: v('oGst', 15).toUpperCase(),
      appId: a.id, appName: a.name, plan: p.name || '', planPrice: Number(p.price) || 0, amount: Number($('oAmt').value) || 0,
      backup: $('oBackup').value, driveEmail: $('oBackup').value === 'cloud+drive' ? v('oDrive', 80).toLowerCase() : '', note: v('oNote', 200),
      utr: v('oUtr', 40), shot, status: 'pending', at: new Date().toISOString(),
    };
    await addDoc(collection(db, 'hubOrders'), data);
    lsSet('nissAgent', data.agent); lsSet('nissAgentPh', data.agentPhone);
    $('oNo').textContent = oNo;
    const wa = String(settings.wa || '').replace(/\D/g, '');
    $('oWa').hidden = !wa;
    if (wa) $('oWa').href = `https://wa.me/${wa}?text=${encodeURIComponent(`Naya order ${oNo}\n${data.biz} (${data.owner}, ${data.phone})\n${data.appName} – ${data.plan}\nAmount: ${rupee(data.amount)}\nUTR: ${data.utr}${data.agent ? '\nAgent: ' + data.agent : ''}`)}`;
    goStep(5);
  } catch (ex) {
    $('oErr').textContent = 'Order nahi gaya, internet check karke dobara try karein. (' + (ex.message || ex) + ')';
  } finally { btn.disabled = false; if (oStep === 4) btn.textContent = 'Payment ho gaya – Order bhejein ✓'; }
});

/* ---------- Admin: Orders ---------- */
const ST = { pending: 'Payment check karna hai', paid: 'Payment mila', done: 'Account ban gaya', rejected: 'Reject' };
let orders = []; let ordFilter = 'pending'; let unsubOrders = null;
function watchOrders() {
  if (unsubOrders) return;
  unsubOrders = onSnapshot(query(collection(db, 'hubOrders'), orderBy('at', 'desc'), limit(300)), (s) => {
    orders = s.docs.map((d) => ({ id: d.id, ...d.data() })); renderOrders();
    if ($('ordView').open && $('ordView').dataset.id) openOrdView($('ordView').dataset.id);
  }, () => { $('orders').textContent = 'Orders load nahi hue (rules deploy kiye?)'; });
}
function stopOrders() { if (unsubOrders) { unsubOrders(); unsubOrders = null; } orders = []; }
function renderOrders() {
  const pend = orders.filter((o) => o.status === 'pending').length;
  $('ordCount').textContent = pend ? `${pend} naye` : '';
  const list = ordFilter === 'all' ? orders : orders.filter((o) => o.status === ordFilter);
  $('orders').innerHTML = list.map((o) => `<button type="button" class="ord" data-id="${esc(o.id)}">
    <div><b>${esc(o.biz)}</b> · ${rupee(o.amount)}<small>${esc(o.appName)} · ${esc(o.plan)} · ${esc(o.no)} · ${esc(new Date(o.at).toLocaleString('en-IN'))}${o.agent ? ' · Agent: ' + esc(o.agent) : ''}</small></div>
    <span class="st ${esc(o.status)}">${esc(ST[o.status] || o.status)}</span></button>`).join('') || '<span class="muted">Is list me koi order nahi</span>';
}
$('ordTabs').addEventListener('click', (e) => {
  const f = e.target.dataset.f; if (!f) return; ordFilter = f;
  $('ordTabs').querySelectorAll('button').forEach((b) => b.classList.toggle('on', b.dataset.f === f)); renderOrders();
});
$('orders').addEventListener('click', (e) => { const b = e.target.closest('.ord'); if (b) openOrdView(b.dataset.id); });

function openOrdView(id) {
  const o = orders.find((x) => x.id === id); if (!o) return;
  $('ordView').dataset.id = id;
  const app = allApps().find((a) => a.id === o.appId); const appUrl = app && safeUrl(app.url);
  const ph = String(o.phone || '').replace(/\D/g, ''); const wa = ph.length === 10 ? '91' + ph : ph;
  const kv = [['Order No.', o.no], ['Status', ST[o.status] || o.status], ['Business', o.biz], ['Owner', o.owner], ['Mobile', o.phone], ['Email (login)', o.email], ['City / Address', o.city], ['GSTIN', o.gstin],
    ['Software', o.appName], ['Plan', `${o.plan}${o.planPrice ? ' (list ' + rupee(o.planPrice) + ')' : ''}`], ['Amount', rupee(o.amount)], ['Backup', o.backup === 'cloud+drive' ? 'Cloud + Google Drive' : 'Cloud'], ['Drive email', o.driveEmail],
    ['UTR / Txn ID', o.utr], ['Agent', [o.agent, o.agentPhone].filter(Boolean).join(' · ')], ['Note', o.note], ['Order time', new Date(o.at).toLocaleString('en-IN')], ['Admin note', o.adminNote]].filter((r) => r[1]);
  const acts = {
    pending: `<button class="btn" data-st="paid">✅ Payment mil gaya</button><button class="btn danger" data-st="rejected">❌ Payment nahi mila</button>`,
    paid: `${appUrl ? `<a class="btn ghost" href="${esc(appUrl)}" target="_blank" rel="noopener">${esc(o.appName)} kholein ↗</a>` : ''}<button class="btn" data-st="done">🎉 Account ban gaya</button>`,
    done: '', rejected: `<button class="btn ghost" data-st="pending">↺ Wapas check list me</button>`,
  }[o.status] || '';
  $('ordBody').innerHTML = `<div class="row between"><h3>${esc(o.biz)}</h3><button class="btn ghost" data-x>Band</button></div>
    <div class="kv">${kv.map(([k, v]) => `<span>${esc(k)}</span><b>${esc(v)}</b>`).join('')}</div>
    ${isImg(o.shot) ? `<b>Payment screenshot</b><img class="shot" src="${o.shot}" alt="Payment screenshot">` : '<p class="muted">Screenshot nahi diya</p>'}
    <p class="muted">Pehle apne bank / UPI app me UTR <b>${esc(o.utr)}</b> aur ${rupee(o.amount)} check karein, phir button dabayein.</p>
    <label>Admin note (optional)<input id="ordNote" maxlength="200" value="${esc(o.adminNote || '')}"></label>
    <div class="row">${acts}${wa ? `<a class="btn ghost" href="https://wa.me/${esc(wa)}" target="_blank" rel="noopener">WhatsApp client</a>` : ''}</div>`;
  if (!$('ordView').open) $('ordView').showModal();
}
$('ordView').addEventListener('click', async (e) => {
  if (e.target.closest('[data-x]')) { $('ordView').dataset.id = ''; $('ordView').close(); return; }
  const st = e.target.dataset.st; const id = $('ordView').dataset.id; if (!st || !id) return;
  e.target.disabled = true;
  try {
    await updateDoc(doc(db, 'hubOrders', id), { status: st, adminNote: $('ordNote').value.trim().slice(0, 200), [st + 'At']: new Date().toISOString() });
    toast(ST[st] + ' – save ho gaya');
  } catch (ex) { toast('Save nahi hua: ' + ex.message); e.target.disabled = false; }
});

/* ---------- Admin: Payment details ---------- */
let pendingQr = null;
function fillPay() {
  const s = settings;
  $('pyName').value = s.payName || ''; $('pyUpi').value = s.upiId || ''; $('pyBank').value = s.bankName || ''; $('pyAcc').value = s.accName || '';
  $('pyNo').value = s.accNo || ''; $('pyIfsc').value = s.ifsc || ''; $('pyLink').value = s.payLink || '';
  const img = pendingQr || (isImg(s.qrImg) ? s.qrImg : '');
  $('pyQrPrev').innerHTML = img ? `<img src="${img}" alt="QR">` : ''; $('pyQrDel').hidden = !isImg(s.qrImg);
}
$('pyQr').addEventListener('change', async () => {
  const f = $('pyQr').files[0]; if (!f) return;
  try { pendingQr = await compressImage(f, 700, 0.85); $('pyQrPrev').innerHTML = `<img src="${pendingQr}" alt="QR">`; } catch (ex) { toast(ex.message); }
});
$('pyQrDel').onclick = async () => { try { await setDoc(doc(db, 'hubSettings', 'main'), { qrImg: '' }, { merge: true }); pendingQr = null; toast('QR photo hata di'); } catch (ex) { toast(ex.message); } };
$('payForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const upi = $('pyUpi').value.trim(); const link = $('pyLink').value.trim();
  if (upi && !/^[\w.\-]{2,}@[a-zA-Z][\w]{1,}$/.test(upi)) { toast('UPI ID sahi nahi lag rahi (jaise naam@okaxis)'); return; }
  if (link && !safeUrl(link)) { toast('Card link https:// se shuru hona chahiye'); return; }
  const data = { payName: $('pyName').value.trim(), upiId: upi, bankName: $('pyBank').value.trim(), accName: $('pyAcc').value.trim(), accNo: $('pyNo').value.replace(/\s/g, ''), ifsc: $('pyIfsc').value.trim().toUpperCase(), payLink: link };
  if (pendingQr) data.qrImg = pendingQr;
  try { await setDoc(doc(db, 'hubSettings', 'main'), data, { merge: true }); pendingQr = null; $('pyQr').value = ''; toast('Payment details save ho gaye'); } catch (ex) { toast('Save nahi hua: ' + ex.message); }
});

/* ---------- PWA ---------- */
if (window.matchMedia('(display-mode: standalone)').matches || navigator.standalone) { const ib = $('installBtn'); if (ib) ib.hidden = true; }
if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
