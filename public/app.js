// NISS Technology – apps launcher (PWA). Data: Firestore (project retail-e714f)
import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js';
import { getAuth, onAuthStateChanged, signInWithEmailAndPassword, signOut } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js';
import { getFirestore, collection, doc, onSnapshot, setDoc, deleteDoc, addDoc, getDocs, query, orderBy, limit } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js';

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
  }).join('') || '<div class="loading">Abhi koi app nahi</div>';
}
$('apps').addEventListener('click', (e) => {
  const b = e.target.closest('.app'); if (!b) return;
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
    if (!apps.length) { for (const a of DEFAULT_APPS) { const { id, ...rest } = a; await setDoc(doc(db, 'hubApps', id), rest); } }
    renderAdmin(); loadLeads();
  }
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
  $('edDelete').hidden = !a; $('edErr').textContent = '';
  $('editor').showModal();
}
$('edCancel').onclick = () => $('editor').close();
$('appForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const url = $('edUrl').value.trim();
  if (url && !safeUrl(url)) { $('edErr').textContent = 'Link https:// se shuru hona chahiye'; return; }
  const data = { name: $('edName').value.trim(), desc: $('edDesc').value.trim(), url, icon: $('edIcon').value.trim() || '📱', color: $('edColor').value, status: $('edStatus').value, order: Number($('edOrder').value) || 1, updatedAt: new Date().toISOString() };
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
}
$('settingsForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  try {
    await setDoc(doc(db, 'hubSettings', 'main'), { tagline: $('stTagline').value.trim(), phone: $('stPhone').value.trim(), wa: $('stWa').value.trim(), email: $('stEmail').value.trim(), web: $('stWeb').value.trim() });
    toast('Contact save ho gaya');
  } catch (err) { toast('Save nahi hua: ' + err.message); }
});
async function loadLeads() {
  try {
    const s = await getDocs(query(collection(db, 'hubLeads'), orderBy('at', 'desc'), limit(50)));
    $('leads').innerHTML = s.docs.map((d) => { const l = d.data(); return `<div class="lead"><b>${esc(l.name)}</b> · ${esc(l.phone)} · ${esc(l.app)}<br><small>${esc(l.business)} · ${esc(new Date(l.at).toLocaleString('en-IN'))}</small></div>`; }).join('') || '<span class="muted">Abhi koi lead nahi</span>';
  } catch { $('leads').textContent = 'Leads load nahi hui'; }
}

/* ---------- PWA ---------- */
if (window.matchMedia('(display-mode: standalone)').matches || navigator.standalone) { const ib = $('installBtn'); if (ib) ib.hidden = true; }
if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
