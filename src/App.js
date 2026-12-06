import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { initializeApp } from 'firebase/app';
import { getDatabase, ref, set, onValue } from 'firebase/database';

// CSS للموبايل
const mobileCSS = `
  @import url('https://fonts.googleapis.com/css2?family=Tajawal:wght@400;500;700;800&display=swap');
  * { margin: 0; padding: 0; box-sizing: border-box; }
  html, body { font-family: 'Tajawal', 'Segoe UI', Arial, sans-serif; direction: rtl; background: #f2f6f3; -webkit-font-smoothing: antialiased; }
  button, input, select, textarea { font-family: inherit; }
  button { transition: transform .12s ease, filter .15s ease, box-shadow .15s ease; }
  button:hover { filter: brightness(1.06); }
  button:active { transform: scale(0.97); }
  input:focus, select:focus, textarea:focus { outline: 2px solid #2c7a65; outline-offset: 0; border-color: #2c7a65 !important; }
  ::-webkit-scrollbar { width: 8px; height: 8px; }
  ::-webkit-scrollbar-thumb { background: #b7cbc2; border-radius: 8px; }
  table tbody tr:hover { filter: brightness(0.97); }
  @keyframes fhPop { from { opacity: 0; transform: translateY(10px) scale(0.98); } to { opacity: 1; transform: none; } }
  div[style*="position: fixed"] > div { animation: fhPop .2s ease-out; }
  .fh-nav { transition: background .15s ease; }
  .fh-nav:hover { background: rgba(255,255,255,0.12) !important; }
`;

const useIsMobile = () => {
  const [isMobile, setIsMobile] = useState(window.innerWidth <= 768);
  useEffect(() => {
    const handler = () => setIsMobile(window.innerWidth <= 768);
    window.addEventListener('resize', handler);
    return () => window.removeEventListener('resize', handler);
  }, []);
  return isMobile;
};

// Firebase Config
const firebaseConfig = {
  apiKey: "AIzaSyDKVch1VTErpbv6RckVKpZC_ACWXld7ajM",
  authDomain: "sheep-farm2-pro.firebaseapp.com",
  databaseURL: "https://sheep-farm2-pro-default-rtdb.firebaseio.com",
  projectId: "sheep-farm2-pro",
  storageBucket: "sheep-farm2-pro.appspot.com",
  messagingSenderId: "610995382085",
  appId: "1:610995382085:web:ede6bf321d4947e9f2002c"
};

const app = initializeApp(firebaseConfig);
const database = getDatabase(app);

const DEFAULT_ADMIN = {
  'abunabi_user': {
    emails: ['abunabi@gmail.com', 'abunabi20@gmail.com', 'abunabi22@gmail.com', 'abunabi4@gmail.com', 'abunabi2000@hotmail.com'],
    password: 'Abunabi@2024',
    role: 'admin'
  },
  'majiid_user': {
    emails: ['majiid1.q8@gmail.com', 'majiid.q8@gmail.com'],
    password: 'Majiid@2024',
    role: 'admin'
  }
};

const calculateAge = (startDate) => {
  const start = new Date(startDate);
  const now = new Date();
  let years = now.getFullYear() - start.getFullYear();
  let months = now.getMonth() - start.getMonth();
  if (months < 0) { years--; months += 12; }
  return { years, months };
};

const formatAge = (startDate) => {
  const age = calculateAge(startDate);
  if (age.years === 0 && age.months === 0) return 'جديد (أقل من شهر)';
  if (age.years === 0) return `${age.months} شهر`;
  if (age.months === 0) return `${age.years} سنة`;
  return `${age.years} سنة و ${age.months} شهر`;
};

const EMPTY_FORM = {
  number: '', gender: 'female', birthDate: new Date().toISOString().split('T')[0],
  status: 'active', notes: '', offspringCount: 0, healthStatus: 'healthy', healthNotes: '',
  purchasePrice: '', purchaseDate: '',
  saleDate: '', salePrice: '', slaughterDate: '', slaughterType: 'regular',
  slaughterLocation: '', slaughterNotes: '', deathDate: '', deathCause: '',
  tagColor: '', tagNo: '', barn: '', motherNumber: ''
};

const freshBirthForm = () => {
  const d = new Date();
  return {
    date: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`,
    count: 1, notes: '', registerLambs: true, lambs: [], deadCount: 0, weanDays: ''
  };
};

// ============================================================
// ===== FarmHub Pro v2 : الأدوات المشتركة والتصميم الجديد =====
// ============================================================

// ألوان التصميم الجديد (أخضر هادئ + ذهبي ناعم)
const T = {
  dark: '#14352c', mid: '#1d4a3d', primary: '#2c7a65', soft: '#eef5f1', bg: '#f2f6f3',
  gold: '#e9b949', text: '#1f2a26', muted: '#6b7b74', border: '#dbe7e0',
  red: '#d9534f', amber: '#e8a33d', blue: '#3b82a0', purple: '#7b5ea7'
};

const cardStyle = {
  background: 'white', borderRadius: '14px', border: '1px solid #e3ece7',
  boxShadow: '0 1px 3px rgba(20,53,44,0.07)'
};

const inputStyle = {
  padding: '9px 11px', border: '1px solid #cfdcd5', borderRadius: '8px',
  width: '100%', fontSize: '14px', background: 'white', color: '#1f2a26'
};

const btnStyle = (bg, color) => ({
  background: bg || T.primary, color: color || 'white', border: 'none',
  padding: '9px 16px', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold', fontSize: '13px'
});

// أوامر التواريخ (كلها ميلادية)
const pd = (s) => {
  if (!s) return null;
  const d = new Date(`${String(s).slice(0, 10)}T00:00:00`);
  return isNaN(d.getTime()) ? null : d;
};

const toISO = (d) => {
  const x = new Date(d);
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;
};

const todayStart = () => {
  const t = new Date();
  t.setHours(0, 0, 0, 0);
  return t;
};

const addMonthsTo = (d, m) => {
  const r = new Date(d);
  const day = r.getDate();
  r.setMonth(r.getMonth() + m);
  if (r.getDate() !== day) r.setDate(0);
  return r;
};

const daysBetween = (a, b) => Math.round((b.getTime() - a.getTime()) / 86400000);

const fmtDate = (d) => (d ? new Date(d).toLocaleDateString('en-GB') : '-');

// عمر الحيوان في تاريخ معين (أشهر + أيام)
const ageParts = (birthStr, atDate) => {
  const b = pd(birthStr);
  if (!b) return null;
  let months = (atDate.getFullYear() - b.getFullYear()) * 12 + (atDate.getMonth() - b.getMonth());
  let anchor = addMonthsTo(b, months);
  if (anchor > atDate) { months -= 1; anchor = addMonthsTo(b, months); }
  return { months: Math.max(months, 0), days: Math.max(daysBetween(anchor, atDate), 0), totalDays: daysBetween(b, atDate) };
};

const ageText = (p) => {
  if (!p) return '-';
  if (p.totalDays < 0) return 'لم يولد بعد';
  const y = Math.floor(p.months / 12);
  const m = p.months % 12;
  const parts = [];
  if (y > 0) parts.push(`${y} سنة`);
  if (m > 0) parts.push(`${m} شهر`);
  if (p.days > 0 || parts.length === 0) parts.push(`${p.days} يوم`);
  return parts.join(' و ');
};

// موعد عيد الأضحى القادم (تقويم أم القرى) مع قيمة احتياطية
const computeNextEid = () => {
  const today = todayStart();
  try {
    const fmt = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', { day: 'numeric', month: 'numeric', year: 'numeric' });
    for (let i = 0; i < 420; i++) {
      const d = new Date(today.getTime() + i * 86400000);
      const parts = fmt.formatToParts(d);
      const day = parseInt(parts.find(p => p.type === 'day').value, 10);
      const mon = parseInt(parts.find(p => p.type === 'month').value, 10);
      if (mon === 12 && day === 10) return d;
    }
  } catch (err) {
    // نستخدم القائمة الاحتياطية
  }
  const fallback = ['2027-05-16', '2028-05-05', '2029-04-24', '2030-04-14', '2031-04-03'];
  const found = fallback.map(pd).find(d => d >= today);
  return found || pd('2027-05-16');
};

const toArr = (v) => (Array.isArray(v) ? v : Object.values(v || {}));

const getEidDate = (settings) => (settings && settings.eidDate ? pd(settings.eidDate) : null) || computeNextEid();

const hijriText = (d) => {
  try {
    return new Intl.DateTimeFormat('ar-SA-u-ca-islamic-umalqura-nu-latn', { day: 'numeric', month: 'long', year: 'numeric' }).format(d);
  } catch (err) {
    return '';
  }
};

// إعدادات افتراضية (تحفظ في Firebase وتتزامن بين الأجهزة)
const TAG_PRESETS = [
  { name: 'أحمر', hex: '#D9453B' }, { name: 'أزرق', hex: '#2F6FB5' }, { name: 'أخضر', hex: '#2E9E5B' },
  { name: 'برتقالي', hex: '#EE8A2B' }, { name: 'أسود', hex: '#222222' }, { name: 'وردي', hex: '#E87DA8' },
  { name: 'بنفسجي', hex: '#7B5EA7' }, { name: 'سماوي', hex: '#3BB4C8' }, { name: 'بني', hex: '#8B5A2B' }
];

const DEFAULT_SETTINGS = {
  tagColors: [
    { id: 'yellow', name: 'أصفر', hex: '#F2C230', species: 'sheep', from: 1, to: 200 },
    { id: 'white', name: 'أبيض', hex: '#FFFFFF', species: 'goat', from: 1, to: 100 }
  ],
  barns: [],
  udhiyahMonths: { sheep: 6, goat: 12, other: 12 },
  eidDate: ''
};

const SPECIES_LABEL = { sheep: '🐑 ضان (نعيمي)', goat: '🐐 ماعز' };
const typeLabel = (t) => SPECIES_LABEL[t] || `🐄 ${t}`;

const isActiveAnimal = (a) => a.status !== 'sold' && a.status !== 'slaughtered' && a.status !== 'dead';

const flattenAnimals = (animals) => {
  const out = [];
  Object.entries(animals || {}).forEach(([type, group]) => {
    if (group && typeof group === 'object') {
      Object.entries(group).forEach(([id, data]) => out.push({ id, type, ...data }));
    }
  });
  return out;
};

const statusText = (s) => {
  if (s === 'active' || s === 'productive' || !s) return '✓ نشط';
  if (s === 'sold') return '💰 مباع';
  if (s === 'dead') return '☠️ نافق';
  return '🔪 مذبوح';
};

const udhiyahMonthsFor = (settings, type) => {
  const m = (settings && settings.udhiyahMonths) || DEFAULT_SETTINGS.udhiyahMonths;
  const v = m[type] != null ? m[type] : m.other;
  return parseInt(v, 10) || 6;
};

// أهلية الأضحية لحيوان واحد
const udhiyahInfo = (a, eid, settings) => {
  const b = pd(a.birthDate);
  if (!b) return null;
  const months = udhiyahMonthsFor(settings, a.type);
  const eligibleDate = addMonthsTo(b, months);
  const eligible = eligibleDate <= eid;
  return {
    months, eligibleDate, eligible,
    ageAtEid: ageParts(a.birthDate, eid),
    shortDays: eligible ? 0 : daysBetween(eid, eligibleDate)
  };
};

const hexLight = (hex) => {
  const h = (hex || '#ffffff').replace('#', '');
  const r = parseInt(h.substring(0, 2), 16) || 0;
  const g = parseInt(h.substring(2, 4), 16) || 0;
  const b = parseInt(h.substring(4, 6), 16) || 0;
  return (0.299 * r + 0.587 * g + 0.114 * b) > 170;
};

const findTagColor = (colors, id) => (colors || []).find(c => c.id === id) || null;

const defaultTagColorFor = (colors, type) => (colors || []).find(c => c.species === type) || null;

const downloadCSV = (name, rows) => {
  const esc = (v) => `"${String(v == null ? '' : v).replace(/"/g, '""')}"`;
  const csv = '﻿' + rows.map(r => r.map(esc).join(',')).join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${name}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
};

// ===== هوك المزامنة الفورية بين الأجهزة =====
const useFarmData = (userId, key, initial) => {
  const initRef = useRef(initial);
  const [val, setVal] = useState(() => {
    try {
      const s = localStorage.getItem(`fh2_${key}`);
      return s ? JSON.parse(s) : initial;
    } catch (err) {
      return initial;
    }
  });

  useEffect(() => {
    if (!userId) return undefined;
    const unsub = onValue(ref(database, `users/${userId}/${key}`), (snap) => {
      const v = snap.exists() ? snap.val() : initRef.current;
      setVal(v);
      try { localStorage.setItem(`fh2_${key}`, JSON.stringify(v)); } catch (err) { /* تجاهل */ }
    });
    return () => unsub();
  }, [userId, key]);

  const save = useCallback((next) => {
    setVal(next);
    try { localStorage.setItem(`fh2_${key}`, JSON.stringify(next)); } catch (err) { /* تجاهل */ }
    if (userId) set(ref(database, `users/${userId}/${key}`), next).catch(() => {});
  }, [userId, key]);

  return [val, save];
};

// ===== مكونات واجهة مشتركة =====
const PageShell = ({ title, icon, subtitle, onClose, children, accent }) => (
  <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: T.bg, zIndex: 1200, overflowY: 'auto', direction: 'rtl' }}>
    <div style={{ position: 'sticky', top: 0, zIndex: 5, background: `linear-gradient(135deg, ${T.dark}, ${accent || T.mid})`, color: 'white', padding: '14px 16px', display: 'flex', alignItems: 'center', gap: '12px', boxShadow: '0 2px 12px rgba(0,0,0,0.25)' }}>
      <button onClick={onClose} style={{ background: 'rgba(255,255,255,0.15)', border: 'none', color: 'white', width: '38px', height: '38px', borderRadius: '10px', cursor: 'pointer', fontSize: '18px', flexShrink: 0 }}>→</button>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontWeight: 800, fontSize: '18px' }}>{icon} {title}</div>
        {subtitle && <div style={{ fontSize: '12px', opacity: 0.8, marginTop: '2px' }}>{subtitle}</div>}
      </div>
    </div>
    <div style={{ maxWidth: '1100px', margin: '0 auto', padding: '16px 14px 40px' }}>{children}</div>
  </div>
);

const Tabs = ({ tabs, value, onChange }) => (
  <div style={{ display: 'flex', gap: '8px', overflowX: 'auto', paddingBottom: '6px', marginBottom: '14px' }}>
    {tabs.map(t => (
      <button key={t.key} onClick={() => onChange(t.key)} style={{ flexShrink: 0, padding: '9px 15px', borderRadius: '22px', border: value === t.key ? `2px solid ${T.primary}` : '2px solid transparent', background: value === t.key ? T.primary : 'white', color: value === t.key ? 'white' : T.text, fontWeight: 'bold', fontSize: '13px', cursor: 'pointer', boxShadow: '0 1px 3px rgba(0,0,0,0.08)' }}>
        {t.label}
      </button>
    ))}
  </div>
);

const Stat = ({ label, value, color, sub, icon, onClick }) => (
  <div onClick={onClick} style={{ ...cardStyle, padding: '14px', textAlign: 'center', cursor: onClick ? 'pointer' : 'default', borderTop: `4px solid ${color || T.primary}` }}>
    <div style={{ fontSize: '12px', color: T.muted, marginBottom: '4px' }}>{icon} {label}</div>
    <div style={{ fontSize: '26px', fontWeight: 800, color: color || T.primary, lineHeight: 1.1 }}>{value}</div>
    {sub && <div style={{ fontSize: '11px', color: T.muted, marginTop: '4px' }}>{sub}</div>}
  </div>
);

const Bar = ({ value, max, color, height }) => (
  <div style={{ background: '#e8efeb', borderRadius: '8px', height: `${height || 10}px`, overflow: 'hidden' }}>
    <div style={{ width: `${max > 0 ? Math.min(100, (value / max) * 100) : 0}%`, background: color || T.primary, height: '100%', borderRadius: '8px', transition: 'width .4s' }} />
  </div>
);

const SectionTitle = ({ children, action }) => (
  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', margin: '18px 0 10px' }}>
    <h3 style={{ margin: 0, fontSize: '16px', color: T.dark, fontWeight: 800 }}>{children}</h3>
    {action}
  </div>
);

const Empty = ({ text }) => (
  <div style={{ ...cardStyle, padding: '30px', textAlign: 'center', color: T.muted, fontSize: '13px' }}>{text}</div>
);

// ===== بطاقة الوسم المعلّق (نفس شكل الرقم الحقيقي بثقب وحلقة) =====
const EAR_TAG_PATH = 'M22 34 L30.4 34 A22 22 0 1 1 69.6 34 L78 34 A16 16 0 0 1 94 50 L94 110 A16 16 0 0 1 78 126 L22 126 A16 16 0 0 1 6 110 L6 50 A16 16 0 0 1 22 34 Z M58 24 A8 8 0 1 0 42 24 A8 8 0 1 0 58 24 Z';

const EarTag = ({ color, no, width, mark, ghost, faded, selected }) => {
  const w = width || 64;
  const h = Math.round(w * 1.3);
  const hex = faded ? '#e3e8e5' : (color ? color.hex : '#d5ddd9');
  const light = hexLight(hex);
  const txt = no === '' || no == null ? '؟' : String(no);
  const fs = txt.length <= 2 ? 46 : txt.length === 3 ? 38 : 30;
  const ink = ghost || faded ? '#8a9a92' : (light ? 'rgba(25,35,30,0.8)' : 'rgba(255,255,255,0.94)');
  const edge = ghost ? '#aebcb4' : 'rgba(0,0,0,0.28)';
  return (
    <svg width={w} height={h} viewBox="0 0 100 130" role="img" aria-label={`${color ? color.name : 'وسم'} ${txt}`} style={{ display: 'block', flexShrink: 0, filter: selected ? 'drop-shadow(0 0 3px #1d4a3d) drop-shadow(0 0 1px #1d4a3d)' : ghost ? 'none' : 'drop-shadow(0 1px 2px rgba(0,0,0,0.28))' }}>
      <path d={EAR_TAG_PATH} fillRule="evenodd" fill={ghost ? 'rgba(255,255,255,0.7)' : hex} stroke={edge} strokeWidth="2.4" strokeDasharray={ghost ? '5 4' : undefined} />
      {!ghost && !faded && <rect x="13" y="40" width="74" height="12" rx="6" fill="rgba(255,255,255,0.2)" />}
      {!ghost && <circle cx="50" cy="24" r="7" fill="none" stroke="#8d9893" strokeWidth="2.8" />}
      <text x="50" y="86" textAnchor="middle" fontSize={fs} fontWeight="900" fontFamily="Arial, Helvetica, sans-serif" fill="#ffffff" opacity={light && !ghost && !faded ? 0.45 : 0} transform="translate(0 1.4)">{txt}</text>
      <text x="50" y="86" textAnchor="middle" fontSize={fs} fontWeight="900" fontFamily="Arial, Helvetica, sans-serif" fill={ink} textDecoration={faded ? 'line-through' : undefined}>{txt}</text>
      {mark ? <text x="50" y="116" textAnchor="middle" fontSize="17" fontWeight="800" fontFamily="Arial, Helvetica, sans-serif" fill={ink} opacity="0.85">{mark}</text> : null}
    </svg>
  );
};

// شارة الوسم الصغيرة (تستخدم في القوائم)
const TagChip = ({ color, no, size }) => {
  if (!color || (no === '' || no == null)) return null;
  const s = size || 30;
  return (
    <span title={`${color.name} ${no}`} style={{ display: 'inline-flex', verticalAlign: 'middle' }}>
      <EarTag color={color} no={no} width={Math.round(s * 1.15)} />
    </span>
  );
};

// خريطة الأرقام المستخدمة لكل لون
const takenTagMap = (all) => {
  const m = {};
  (all || []).forEach(x => {
    if (isActiveAnimal(x) && x.tagColor && x.tagNo !== undefined && x.tagNo !== '' && x.tagNo !== null) {
      (m[x.tagColor] = m[x.tagColor] || {})[String(x.tagNo)] = x;
    }
  });
  return m;
};

// أول الأرقام الشاغرة ضمن نطاق اللون
const freeTagNumbers = (taken, color, extra, limit) => {
  const out = [];
  if (!color) return out;
  const used = taken || {};
  const skip = extra || [];
  const to = parseInt(color.to, 10) || 0;
  for (let i = parseInt(color.from, 10) || 1; i <= to && out.length < limit; i++) {
    if (!used[String(i)] && skip.indexOf(String(i)) === -1) out.push(i);
  }
  return out;
};

// منتقي الوسم: معاينة حية + ألوان + رقم + أرقام مقترحة
const TagPicker = ({ colors, colorId, no, onChange, all, selfId, reserved, mark, previewWidth }) => {
  const color = findTagColor(colors, colorId);
  const taken = (takenTagMap(all)[colorId]) || {};
  const holder = color && no !== '' && no != null ? taken[String(no)] : null;
  const clash = holder && holder.id !== selfId ? holder : null;
  const resClash = color && no !== '' && (reserved || []).indexOf(String(no)) !== -1;
  const free = freeTagNumbers(taken, color, reserved, 8);
  return (
    <div style={{ display: 'flex', gap: '12px', alignItems: 'flex-start' }}>
      <div style={{ textAlign: 'center' }}>
        <EarTag color={color} no={no} width={previewWidth || 66} mark={mark} ghost={!color} />
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginBottom: '8px' }}>
          {(colors || []).map(c => (
            <button type="button" key={c.id} onClick={() => onChange({ tagColor: c.id })} style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '5px 10px', borderRadius: '18px', cursor: 'pointer', fontSize: '12px', fontWeight: 'bold', border: colorId === c.id ? `2px solid ${T.primary}` : '2px solid #d6e2db', background: colorId === c.id ? T.soft : 'white', color: T.dark }}>
              <span style={{ width: '16px', height: '16px', borderRadius: '50%', background: c.hex, border: '2px solid #9aa9a1' }} />{c.name}
            </button>
          ))}
          <button type="button" onClick={() => onChange({ tagColor: '', tagNo: '' })} style={{ padding: '5px 10px', borderRadius: '18px', cursor: 'pointer', fontSize: '12px', border: colorId ? '2px solid #d6e2db' : `2px solid ${T.primary}`, background: colorId ? 'white' : T.soft, color: T.muted }}>بدون وسم</button>
        </div>
        {color && (
          <div>
            <input type="number" inputMode="numeric" min="1" placeholder={free.length ? `رقم الوسم (التالي ${free[0]})` : 'رقم الوسم'} value={no === undefined || no === null ? '' : no} onChange={e => onChange({ tagNo: e.target.value })} style={{ ...inputStyle, fontSize: '16px', fontWeight: 'bold', textAlign: 'center' }} />
            {(clash || resClash) && <div style={{ color: T.red, fontSize: '12px', marginTop: '4px', fontWeight: 'bold' }}>⚠️ الرقم {no} ({color.name}) {clash ? `مستخدم لدى الحيوان #${clash.number}` : 'مكرر في هذه الولادة'}</div>}
            {free.length > 0 && (
              <div style={{ marginTop: '8px' }}>
                <div style={{ fontSize: '11px', color: T.muted, marginBottom: '4px' }}>الأرقام المقترحة (شاغرة):</div>
                <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                  {free.map(n => (
                    <button type="button" key={n} onClick={() => onChange({ tagNo: String(n) })} style={{ minWidth: '38px', padding: '5px 9px', borderRadius: '8px', cursor: 'pointer', fontWeight: 800, fontSize: '13px', border: String(no) === String(n) ? `2px solid ${T.dark}` : '1px solid #c7d6cd', background: String(no) === String(n) ? T.soft : 'white', color: T.dark }}>{n}</button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

// آخر تاريخ ميلاد يؤهل للأضحية يوم العيد، لكل نوع
const CutoffList = ({ animals, settings, eid }) => {
  const types = Object.keys(animals || {});
  const all = flattenAnimals(animals).filter(isActiveAnimal);
  return (
    <div style={{ background: 'rgba(255,255,255,0.7)', border: '1px dashed #e0c36a', borderRadius: '10px', padding: '10px 12px', marginTop: '10px' }}>
      <div style={{ fontSize: '12px', fontWeight: 'bold', color: '#7a5a12', marginBottom: '6px' }}>📌 آخر تاريخ ميلاد يضحي يوم العيد</div>
      {types.map(t => {
        const m = udhiyahMonthsFor(settings, t);
        const cutoff = addMonthsTo(eid, -m);
        const after = all.filter(a => a.type === t && pd(a.birthDate) && pd(a.birthDate) > cutoff).length;
        return (
          <div key={t} style={{ fontSize: '12px', lineHeight: 1.9, color: '#444' }}>
            {typeLabel(t)}: من وُلد في <b style={{ color: '#1e7a46' }}>{fmtDate(cutoff)}</b> أو قبله (عمر {m} أشهر فأكثر)
            {after > 0 && <span style={{ color: '#b3382f' }}> · {after} رأس وُلد بعده</span>}
          </div>
        );
      })}
    </div>
  );
};

// ============================================================
// ===== لوحة القيادة الرئيسية =====
// ============================================================
const HomeDashboard = ({ animals, settings, allAlerts, tasks, smartConsumption, userName, onNav, onAddAnimal }) => {
  const all = useMemo(() => flattenAnimals(animals), [animals]);
  const active = useMemo(() => all.filter(isActiveAnimal), [all]);
  const today = todayStart();
  const eid = useMemo(() => getEidDate(settings), [settings]);
  const eidDays = daysBetween(today, eid);

  const stats = useMemo(() => {
    const t = todayStart();
    const females = active.filter(a => a.gender === 'female').length;
    const males = active.filter(a => a.gender === 'male').length;
    const sick = active.filter(a => a.healthStatus === 'sick').length;
    const untagged = active.filter(a => a.tagNo === undefined || a.tagNo === '' || a.tagNo === null).length;
    let births90 = 0;
    all.forEach(a => {
      Object.values(a.births || {}).forEach(b => {
        const bd = pd(b.date);
        if (bd && daysBetween(bd, t) >= 0 && daysBetween(bd, t) <= 90) births90 += parseInt(b.count, 10) || 0;
      });
    });
    const yearStart = new Date(t.getFullYear(), 0, 1);
    const soldYear = all.filter(a => a.status === 'sold' && pd(a.saleDate) && pd(a.saleDate) >= yearStart);
    const revenueYear = soldYear.reduce((s, a) => s + (parseFloat(a.salePrice) || 0), 0);
    return { females, males, sick, untagged, births90, soldYear: soldYear.length, revenueYear };
  }, [active, all]);

  const ageBuckets = useMemo(() => {
    const t = todayStart();
    const b = [
      { label: 'حملان (أقل من 6 أشهر)', n: 0, color: '#e9b949' },
      { label: '6 إلى 12 شهر', n: 0, color: '#8cc084' },
      { label: 'سنة إلى 3 سنوات', n: 0, color: '#2c7a65' },
      { label: '3 إلى 5 سنوات', n: 0, color: '#3b82a0' },
      { label: 'أكثر من 5 سنوات (عويد)', n: 0, color: '#7b5ea7' }
    ];
    active.forEach(a => {
      const p = ageParts(a.birthDate, t);
      if (!p) return;
      if (p.months < 6) b[0].n++;
      else if (p.months < 12) b[1].n++;
      else if (p.months < 36) b[2].n++;
      else if (p.months < 60) b[3].n++;
      else b[4].n++;
    });
    return b;
  }, [active]);

  const eidStats = useMemo(() => {
    let ok = 0; let no = 0;
    active.forEach(a => {
      const info = udhiyahInfo(a, eid, settings);
      if (!info) return;
      if (info.eligible) ok++; else no++;
    });
    return { ok, no };
  }, [active, eid, settings]);

  const byType = useMemo(() => Object.keys(animals || {}).map(type => {
    const list = active.filter(a => a.type === type);
    const tagged = list.filter(a => a.tagNo !== undefined && a.tagNo !== '' && a.tagNo !== null).length;
    return { type, total: list.length, females: list.filter(a => a.gender === 'female').length, males: list.filter(a => a.gender === 'male').length, tagged };
  }), [animals, active]);

  const order = { critical: 0, high: 1, medium: 2 };
  const topAlerts = [...allAlerts].sort((a, b) => (order[a.urgency] ?? 3) - (order[b.urgency] ?? 3)).slice(0, 5);
  const countU = (u) => allAlerts.filter(a => a.urgency === u).length;

  const upcomingTasks = useMemo(() => (tasks || [])
    .filter(tk => tk.active !== false && tk.due)
    .sort((a, b) => String(a.due).localeCompare(String(b.due)))
    .slice(0, 5), [tasks]);

  const lowFeeds = useMemo(() => (smartConsumption || [])
    .filter(f => f && f.daysUntilNext !== null && f.daysUntilNext !== undefined)
    .sort((a, b) => a.daysUntilNext - b.daysUntilNext)
    .slice(0, 3), [smartConsumption]);

  const hour = new Date().getHours();
  const greet = hour < 5 ? 'مساء الخير' : hour < 12 ? 'صباح الخير' : hour < 18 ? 'نهارك سعيد' : 'مساء الخير';
  const maxAge = Math.max(1, ...ageBuckets.map(x => x.n));
  const urgencyColor = { critical: T.red, high: '#e67e22', medium: '#d4a017' };

  return (
    <div style={{ direction: 'rtl' }}>
      {/* الترحيب */}
      <div style={{ background: `linear-gradient(135deg, ${T.dark}, ${T.primary})`, borderRadius: '18px', padding: '20px', color: 'white', marginBottom: '14px', position: 'relative', overflow: 'hidden' }}>
        <div style={{ position: 'absolute', left: '-20px', top: '-30px', fontSize: '130px', opacity: 0.08 }}>🐑</div>
        <div style={{ fontSize: '13px', opacity: 0.85 }}>{greet}</div>
        <div style={{ fontSize: '24px', fontWeight: 800, marginTop: '2px' }}>{userName || 'مربّي الغنم'}</div>
        <div style={{ fontSize: '12px', opacity: 0.85, marginTop: '8px', display: 'flex', gap: '14px', flexWrap: 'wrap' }}>
          <span>📅 {today.toLocaleDateString('en-GB')}</span>
          {hijriText(today) && <span>🌙 {hijriText(today)}</span>}
          <span>🟢 متزامن مباشرة بين الأجهزة</span>
        </div>
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginTop: '14px' }}>
          <button onClick={onAddAnimal} style={{ ...btnStyle(T.gold, T.dark), padding: '9px 14px' }}>➕ إضافة حيوان</button>
          <button onClick={() => onNav('alerts')} style={{ ...btnStyle('rgba(255,255,255,0.18)'), padding: '9px 14px' }}>🚨 التنبيهات ({allAlerts.length})</button>
          <button onClick={() => onNav('tasks')} style={{ ...btnStyle('rgba(255,255,255,0.18)'), padding: '9px 14px' }}>📅 المهام</button>
          <button onClick={() => onNav('tags')} style={{ ...btnStyle('rgba(255,255,255,0.18)'), padding: '9px 14px' }}>🏷️ الأوسمة</button>
        </div>
      </div>

      {/* مؤشرات سريعة */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(135px, 1fr))', gap: '10px', marginBottom: '14px' }}>
        <Stat icon="🐑" label="الرؤوس النشطة" value={active.length} color={T.primary} sub={`${stats.females} أنثى · ${stats.males} ذكر`} onClick={() => onNav('herd')} />
        <Stat icon="🍼" label="مواليد آخر 90 يوم" value={stats.births90} color="#2e9e5b" onClick={() => onNav('reports')} />
        <Stat icon="⚠️" label="مريضة" value={stats.sick} color={stats.sick > 0 ? T.red : T.muted} />
        <Stat icon="🏷️" label="بدون وسم" value={stats.untagged} color={stats.untagged > 0 ? '#d4a017' : T.primary} sub="اضغط للترقيم" onClick={() => onNav('tags')} />
        <Stat icon="💰" label={`مبيعات ${today.getFullYear()}`} value={stats.revenueYear.toLocaleString('en-US')} color={T.blue} sub={`${stats.soldYear} رأس`} onClick={() => onNav('sales')} />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '14px' }}>
        {/* بطاقة العيد */}
        <div onClick={() => onNav('udhiyah')} style={{ ...cardStyle, padding: '18px', cursor: 'pointer', background: 'linear-gradient(135deg, #fff8e1, #fff)', borderColor: '#f1dc9a' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ fontWeight: 800, color: T.dark, fontSize: '15px' }}>🕌 عيد الأضحى</div>
            <div style={{ fontSize: '13px', fontWeight: 'bold', color: '#7a5a12', textAlign: 'left' }}>
              {eid.toLocaleDateString('ar-SA-u-ca-gregory-nu-latn', { weekday: 'long' })} {fmtDate(eid)}
              {hijriText(eid) && <div style={{ fontSize: '11px', fontWeight: 'normal', color: T.muted }}>{hijriText(eid)}</div>}
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px', margin: '10px 0' }}>
            <span style={{ fontSize: '42px', fontWeight: 800, color: '#b7791f', lineHeight: 1 }}>{eidDays > 0 ? eidDays : 0}</span>
            <span style={{ fontSize: '14px', color: T.muted }}>يوم متبقي</span>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
            <div style={{ background: '#e6f4ea', borderRadius: '10px', padding: '10px', textAlign: 'center' }}>
              <div style={{ fontSize: '22px', fontWeight: 800, color: '#1e7a46' }}>{eidStats.ok}</div>
              <div style={{ fontSize: '11px', color: '#1e7a46' }}>يضحي يوم العيد</div>
            </div>
            <div style={{ background: '#fdecea', borderRadius: '10px', padding: '10px', textAlign: 'center' }}>
              <div style={{ fontSize: '22px', fontWeight: 800, color: '#b3382f' }}>{eidStats.no}</div>
              <div style={{ fontSize: '11px', color: '#b3382f' }}>لا يضحي (صغير)</div>
            </div>
          </div>
          <CutoffList animals={animals} settings={settings} eid={eid} />
        </div>

        {/* التنبيهات */}
        <div style={{ ...cardStyle, padding: '18px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
            <div style={{ fontWeight: 800, color: T.dark, fontSize: '15px' }}>🚨 التنبيهات</div>
            <button onClick={() => onNav('alerts')} style={{ ...btnStyle(T.soft, T.primary), padding: '6px 12px', fontSize: '12px' }}>عرض الكل</button>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '6px', marginBottom: '10px' }}>
            {[['حرجة', 'critical', T.red], ['عالية', 'high', '#e67e22'], ['متوسطة', 'medium', '#d4a017']].map(([l, k, c]) => (
              <div key={k} style={{ background: `${c}18`, borderRadius: '10px', padding: '8px', textAlign: 'center' }}>
                <div style={{ fontSize: '20px', fontWeight: 800, color: c }}>{countU(k)}</div>
                <div style={{ fontSize: '11px', color: c }}>{l}</div>
              </div>
            ))}
          </div>
          {topAlerts.length === 0 ? (
            <div style={{ textAlign: 'center', color: '#2e9e5b', fontWeight: 'bold', padding: '10px', fontSize: '13px' }}>✅ كل شيء تحت السيطرة</div>
          ) : topAlerts.map(al => (
            <div key={al.id} onClick={al.action} style={{ display: 'flex', gap: '8px', alignItems: 'flex-start', padding: '8px 4px', borderTop: '1px solid #eef2ef', cursor: 'pointer' }}>
              <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: urgencyColor[al.urgency] || T.muted, marginTop: '6px', flexShrink: 0 }} />
              <div style={{ fontSize: '12px', lineHeight: 1.5 }}>
                <b>{al.item}</b> <span style={{ color: T.muted }}>({al.system})</span>
                <div style={{ color: '#555' }}>{al.msg}</div>
              </div>
            </div>
          ))}
        </div>

        {/* توزيع الأنواع */}
        <div style={{ ...cardStyle, padding: '18px' }}>
          <div style={{ fontWeight: 800, color: T.dark, fontSize: '15px', marginBottom: '12px' }}>🐑 القطيع حسب النوع</div>
          {byType.length === 0 && <div style={{ color: T.muted, fontSize: '13px' }}>لا توجد بيانات</div>}
          {byType.map(t => {
            const col = defaultTagColorFor(settings.tagColors, t.type);
            return (
              <div key={t.type} style={{ marginBottom: '12px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '13px', marginBottom: '4px' }}>
                  <span style={{ fontWeight: 'bold', display: 'flex', alignItems: 'center', gap: '6px' }}>
                    {col && <span style={{ width: '12px', height: '12px', borderRadius: '50%', background: col.hex, border: '1.5px solid #9aa9a1', display: 'inline-block' }} />}
                    {typeLabel(t.type)}
                  </span>
                  <span style={{ color: T.muted }}>{t.total} رأس · {t.females} أنثى · {t.males} ذكر</span>
                </div>
                <Bar value={t.tagged} max={Math.max(t.total, 1)} color={col ? col.hex : T.primary} height={9} />
                <div style={{ fontSize: '11px', color: T.muted, marginTop: '3px' }}>الموسوم بأرقام: {t.tagged} من {t.total}</div>
              </div>
            );
          })}
        </div>

        {/* الأعمار */}
        <div style={{ ...cardStyle, padding: '18px' }}>
          <div style={{ fontWeight: 800, color: T.dark, fontSize: '15px', marginBottom: '12px' }}>📊 الفئات العمرية</div>
          {ageBuckets.map(b => (
            <div key={b.label} style={{ marginBottom: '9px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', marginBottom: '3px' }}>
                <span>{b.label}</span><b>{b.n}</b>
              </div>
              <Bar value={b.n} max={maxAge} color={b.color} height={8} />
            </div>
          ))}
        </div>

        {/* المهام */}
        <div style={{ ...cardStyle, padding: '18px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
            <div style={{ fontWeight: 800, color: T.dark, fontSize: '15px' }}>📅 المهام القادمة</div>
            <button onClick={() => onNav('tasks')} style={{ ...btnStyle(T.soft, T.primary), padding: '6px 12px', fontSize: '12px' }}>إدارة</button>
          </div>
          {upcomingTasks.length === 0 && <div style={{ color: T.muted, fontSize: '13px' }}>لا توجد مهام. أضف تطعيمات وتذكيرات من صفحة المهام.</div>}
          {upcomingTasks.map(tk => {
            const d = daysBetween(today, pd(tk.due) || today);
            return (
              <div key={tk.id} style={{ display: 'flex', justifyContent: 'space-between', gap: '8px', padding: '8px 0', borderTop: '1px solid #eef2ef', fontSize: '13px' }}>
                <span>{tk.title}</span>
                <b style={{ color: d < 0 ? T.red : d <= 3 ? '#e67e22' : T.primary, whiteSpace: 'nowrap' }}>{d < 0 ? `متأخر ${-d} يوم` : d === 0 ? 'اليوم' : `بعد ${d} يوم`}</b>
              </div>
            );
          })}
        </div>

        {/* الأعلاف */}
        <div style={{ ...cardStyle, padding: '18px' }}>
          <div style={{ fontWeight: 800, color: T.dark, fontSize: '15px', marginBottom: '10px' }}>🌾 أقرب نفاذ للأعلاف</div>
          {lowFeeds.length === 0 && <div style={{ color: T.muted, fontSize: '13px' }}>لا توجد بيانات كافية بعد</div>}
          {lowFeeds.map(f => (
            <div key={f.id || f.name} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderTop: '1px solid #eef2ef', fontSize: '13px' }}>
              <span>{f.name || f.feedName}</span>
              <b style={{ color: f.daysUntilNext <= 7 ? T.red : f.daysUntilNext <= 14 ? '#e67e22' : T.primary }}>{f.daysUntilNext <= 0 ? 'نفد' : `${f.daysUntilNext} يوم`}</b>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

// ============================================================
// ===== سجل الأوسمة: الأرقام والألوان =====
// ============================================================
const TagRegistryPage = ({ animals, settings, saveSettings, onSaveAnimal, onClose }) => {
  const colors = settings.tagColors || [];
  const [tab, setTab] = useState('map');
  const [colorId, setColorId] = useState(colors[0] ? colors[0].id : '');
  const [picked, setPicked] = useState(null);
  const [typeFilter, setTypeFilter] = useState('all');
  const [draft, setDraft] = useState({});
  const [newColor, setNewColor] = useState({ name: '', hex: '#D9453B', species: '', from: 1, to: 100 });

  const all = useMemo(() => flattenAnimals(animals), [animals]);
  const takenMap = useMemo(() => takenTagMap(all), [all]);
  const color = findTagColor(colors, colorId) || colors[0] || null;

  const holders = useMemo(() => {
    const m = {};
    if (!color) return m;
    all.forEach(a => {
      if (a.tagColor === color.id && a.tagNo !== undefined && a.tagNo !== '' && a.tagNo !== null) {
        const key = String(a.tagNo);
        if (!m[key] || isActiveAnimal(a)) m[key] = a;
      }
    });
    return m;
  }, [all, color]);

  const usedCount = Object.values(holders).filter(isActiveAnimal).length;
  const total = color ? Math.max(0, (parseInt(color.to, 10) || 0) - (parseInt(color.from, 10) || 1) + 1) : 0;
  const freeNumbers = useMemo(() => {
    if (!color) return [];
    const out = [];
    for (let i = parseInt(color.from, 10) || 1; i <= (parseInt(color.to, 10) || 0); i++) {
      const h = holders[String(i)];
      if (!h || !isActiveAnimal(h)) out.push(i);
    }
    return out;
  }, [color, holders]);

  const untagged = useMemo(() => all
    .filter(a => isActiveAnimal(a) && (a.tagNo === undefined || a.tagNo === '' || a.tagNo === null))
    .filter(a => typeFilter === 'all' || a.type === typeFilter)
    .sort((a, b) => (parseInt(a.number, 10) || 0) - (parseInt(b.number, 10) || 0)), [all, typeFilter]);

  const assign = (a, colObj, no) => {
    if (!colObj || no === '' || no === undefined) { alert('اختر رقماً'); return; }
    const clash = all.find(x => x.id !== a.id && isActiveAnimal(x) && x.tagColor === colObj.id && String(x.tagNo) === String(no));
    if (clash) { alert(`الرقم ${no} (${colObj.name}) مستخدم لدى الحيوان رقم ${clash.number}`); return; }
    const data = { ...a, tagColor: colObj.id, tagNo: String(no) };
    const type = a.type;
    const id = a.id;
    delete data.id;
    delete data.type;
    onSaveAnimal(type, id, data);
  };

  const autoAssign = () => {
    if (untagged.length === 0) return;
    if (!window.confirm(`سيتم ترقيم ${untagged.length} حيوان تلقائياً بالتسلسل حسب لون كل نوع. هل تريد المتابعة؟`)) return;
    const taken = {};
    all.forEach(a => {
      if (isActiveAnimal(a) && a.tagColor && a.tagNo !== undefined && a.tagNo !== '' && a.tagNo !== null) taken[`${a.tagColor}_${a.tagNo}`] = true;
    });
    let done = 0;
    untagged.forEach(a => {
      const col = defaultTagColorFor(colors, a.type);
      if (!col) return;
      for (let i = parseInt(col.from, 10) || 1; i <= (parseInt(col.to, 10) || 0); i++) {
        if (!taken[`${col.id}_${i}`]) {
          taken[`${col.id}_${i}`] = true;
          const data = { ...a, tagColor: col.id, tagNo: String(i) };
          const type = a.type; const id = a.id;
          delete data.id; delete data.type;
          onSaveAnimal(type, id, data);
          done++;
          break;
        }
      }
    });
    alert(`تم ترقيم ${done} حيوان`);
  };

  const updateColor = (id, patch) => saveSettings({ ...settings, tagColors: colors.map(c => c.id === id ? { ...c, ...patch } : c) });

  const addColor = () => {
    if (!newColor.name) { alert('اكتب اسم اللون'); return; }
    const c = { id: `c_${Date.now()}`, name: newColor.name, hex: newColor.hex, species: newColor.species, from: parseInt(newColor.from, 10) || 1, to: parseInt(newColor.to, 10) || 100 };
    saveSettings({ ...settings, tagColors: [...colors, c] });
    setNewColor({ name: '', hex: '#D9453B', species: '', from: 1, to: 100 });
  };

  const removeColor = (c) => {
    const inUse = all.some(a => a.tagColor === c.id);
    if (inUse) { alert('هذا اللون مستخدم في حيوانات مسجلة، لا يمكن حذفه'); return; }
    if (!window.confirm(`حذف لون ${c.name}؟`)) return;
    saveSettings({ ...settings, tagColors: colors.filter(x => x.id !== c.id) });
  };

  const typeKeys = Object.keys(animals || {});

  return (
    <PageShell title="سجل الأوسمة" icon="🏷️" subtitle="أرقام الأذن والألوان لكل نوع، مع خريطة الأرقام المستخدمة والشاغرة" onClose={onClose}>
      <Tabs value={tab} onChange={setTab} tabs={[
        { key: 'map', label: '🗺️ خريطة الأرقام' },
        { key: 'quick', label: `⚡ ترقيم سريع (${untagged.length})` },
        { key: 'colors', label: '🎨 الألوان والأنواع' }
      ]} />

      {tab === 'map' && (
        <div>
          {colors.length === 0 && <Empty text="لا توجد ألوان. أضف لوناً من تبويب الألوان." />}
          {color && (
            <div>
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '12px' }}>
                {colors.map(c => (
                  <button key={c.id} onClick={() => { setColorId(c.id); setPicked(null); }} style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '8px 14px', borderRadius: '22px', border: color.id === c.id ? `2px solid ${T.primary}` : '2px solid #d6e2db', background: color.id === c.id ? T.soft : 'white', cursor: 'pointer', fontWeight: 'bold', fontSize: '13px' }}>
                    <span style={{ width: '18px', height: '18px', borderRadius: '50%', background: c.hex, border: '2px solid #9aa9a1' }} />
                    {c.name} {c.species ? `· ${typeLabel(c.species)}` : ''}
                  </button>
                ))}
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))', gap: '10px', marginBottom: '12px' }}>
                <Stat label="المستخدم" value={usedCount} color={T.primary} sub={`من ${total}`} />
                <Stat label="الشاغر" value={freeNumbers.length} color="#2e9e5b" />
                <Stat label="أول رقم شاغر" value={freeNumbers[0] !== undefined ? freeNumbers[0] : '-'} color="#d4a017" />
              </div>
              <Bar value={usedCount} max={Math.max(total, 1)} color={color.hex === '#FFFFFF' ? '#9aa9a1' : color.hex} height={12} />
              <div style={{ ...cardStyle, padding: '14px', marginTop: '12px' }}>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(54px, 1fr))', gap: '8px 4px', justifyItems: 'center' }}>
                  {Array.from({ length: total }, (_, i) => (parseInt(color.from, 10) || 1) + i).map(n => {
                    const h = holders[String(n)];
                    const used = h && isActiveAnimal(h);
                    const gone = h && !isActiveAnimal(h);
                    return (
                      <button key={n} onClick={() => setPicked({ n, h })} style={{ border: 'none', background: 'transparent', padding: '2px', cursor: 'pointer' }}>
                        <EarTag color={color} no={n} width={44} ghost={!used && !gone} faded={!!gone} selected={!!picked && picked.n === n} mark={used ? (h.gender === 'male' ? '♂' : '♀') : ''} />
                      </button>
                    );
                  })}
                </div>
                <div style={{ display: 'flex', gap: '14px', flexWrap: 'wrap', fontSize: '11px', color: T.muted, marginTop: '10px' }}>
                  <span>🏷️ ملوّن: مستخدم الآن</span><span>◌ منقّط: شاغر</span><span>▫ رمادي مشطوب: كان لحيوان خرج من القطيع (يمكن إعادة استخدامه)</span>
                </div>
              </div>
              {picked && (
                <div style={{ ...cardStyle, padding: '14px', marginTop: '12px', borderColor: T.primary }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <b style={{ color: T.dark }}>الرقم {picked.n} ({color.name})</b>
                    <button onClick={() => setPicked(null)} style={{ ...btnStyle('#eee', '#333'), padding: '4px 10px' }}>✕</button>
                  </div>
                  {picked.h ? (
                    <div style={{ fontSize: '13px', lineHeight: 1.9, marginTop: '8px' }}>
                      <div>الحيوان: <b>#{picked.h.number}</b> · {typeLabel(picked.h.type)} · {picked.h.gender === 'male' ? 'ذكر' : 'أنثى'}</div>
                      <div>العمر: {ageText(ageParts(picked.h.birthDate, todayStart()))}</div>
                      <div>الحالة: <b>{statusText(picked.h.status)}</b></div>
                      {picked.h.motherNumber && <div>الأم: #{picked.h.motherNumber}</div>}
                    </div>
                  ) : (
                    <div style={{ marginTop: '8px' }}>
                      <div style={{ fontSize: '13px', color: T.muted, marginBottom: '8px' }}>رقم شاغر. اختر حيواناً بدون وسم لإسناده:</div>
                      <div style={{ display: 'flex', gap: '8px' }}>
                        <select id="tag-pick-animal" defaultValue="" style={{ ...inputStyle, flex: 1 }}>
                          <option value="">اختر حيواناً</option>
                          {all.filter(a => isActiveAnimal(a) && (a.tagNo === undefined || a.tagNo === '' || a.tagNo === null)).map(a => (
                            <option key={`${a.type}-${a.id}`} value={`${a.type}|${a.id}`}>{typeLabel(a.type)} #{a.number} · {a.gender === 'male' ? 'ذكر' : 'أنثى'} · {ageText(ageParts(a.birthDate, todayStart()))}</option>
                          ))}
                        </select>
                        <button onClick={() => {
                          const v = document.getElementById('tag-pick-animal').value;
                          if (!v) { alert('اختر حيواناً'); return; }
                          const [ty, id] = v.split('|');
                          const a = all.find(x => x.type === ty && x.id === id);
                          if (a) { assign(a, color, picked.n); setPicked(null); }
                        }} style={btnStyle()}>إسناد</button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {tab === 'quick' && (
        <div>
          <div style={{ ...cardStyle, padding: '12px', marginBottom: '12px', display: 'flex', gap: '10px', flexWrap: 'wrap', alignItems: 'center' }}>
            <select value={typeFilter} onChange={e => setTypeFilter(e.target.value)} style={{ ...inputStyle, width: 'auto', minWidth: '140px' }}>
              <option value="all">كل الأنواع</option>
              {typeKeys.map(t => <option key={t} value={t}>{typeLabel(t)}</option>)}
            </select>
            <button onClick={autoAssign} disabled={untagged.length === 0} style={btnStyle(T.gold, T.dark)}>🪄 ترقيم الكل تلقائياً</button>
            <span style={{ fontSize: '12px', color: T.muted }}>اكتب الرقم المعلّق على عنق الحيوان واضغط حفظ. الرقم القديم في السجل يبقى كما هو.</span>
          </div>
          {untagged.length === 0 && <Empty text="كل الحيوانات النشطة لها أوسمة 🎉" />}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(290px, 1fr))', gap: '10px' }}>
            {untagged.map(a => {
              const col = defaultTagColorFor(colors, a.type);
              const key = `${a.type}-${a.id}`;
              const taken = col ? (takenMap[col.id] || {}) : {};
              const free = freeTagNumbers(taken, col, [], 6);
              const nextFree = free.length ? String(free[0]) : '';
              const shown = draft[key] !== undefined && draft[key] !== '' ? draft[key] : nextFree;
              return (
                <div key={key} style={{ ...cardStyle, padding: '12px', display: 'flex', gap: '12px', alignItems: 'flex-start' }}>
                  <EarTag color={col} no={shown || '؟'} width={58} ghost={!col} mark={a.gender === 'male' ? '♂' : '♀'} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ marginBottom: '6px' }}>
                      <b style={{ color: T.dark }}>#{a.number} · {typeLabel(a.type)}</b>
                      <div style={{ fontSize: '12px', color: T.muted }}>{a.gender === 'male' ? 'ذكر' : 'أنثى'} · {ageText(ageParts(a.birthDate, todayStart()))}</div>
                    </div>
                    {!col && <span style={{ fontSize: '12px', color: T.red }}>لا يوجد لون لهذا النوع</span>}
                    {col && (
                      <div>
                        <div style={{ display: 'flex', gap: '8px' }}>
                          <input type="number" inputMode="numeric" min="1" placeholder={nextFree ? `التالي: ${nextFree}` : 'الرقم'} value={draft[key] !== undefined ? draft[key] : ''} onChange={e => setDraft(p => ({ ...p, [key]: e.target.value }))} style={{ ...inputStyle, flex: 1, fontWeight: 'bold', textAlign: 'center' }} />
                          <button onClick={() => { assign(a, col, shown); setDraft(p => { const n = { ...p }; delete n[key]; return n; }); }} style={btnStyle()}>حفظ</button>
                        </div>
                        {free.length > 0 && (
                          <div style={{ display: 'flex', gap: '5px', flexWrap: 'wrap', marginTop: '7px' }}>
                            {free.map(n => (
                              <button key={n} onClick={() => setDraft(p => ({ ...p, [key]: String(n) }))} style={{ padding: '3px 9px', borderRadius: '8px', cursor: 'pointer', fontWeight: 800, fontSize: '12px', border: String(shown) === String(n) ? `2px solid ${T.dark}` : '1px solid #c7d6cd', background: String(shown) === String(n) ? T.soft : 'white', color: T.dark }}>{n}</button>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {tab === 'colors' && (
        <div>
          <div style={{ fontSize: '13px', color: T.muted, marginBottom: '10px' }}>لكل لون نطاق أرقام ونوع افتراضي. عند إضافة حيوان جديد يُقترح لون نوعه تلقائياً. يمكنك إضافة ألوان أخرى مستقبلاً.</div>
          {colors.map(c => (
            <div key={c.id} style={{ ...cardStyle, padding: '12px', marginBottom: '10px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '10px' }}>
                <TagChip color={c} no={c.from} size={34} />
                <b style={{ flex: 1 }}>{c.name}</b>
                <button onClick={() => removeColor(c)} style={{ ...btnStyle('#fdecea', T.red), padding: '6px 10px' }}>🗑️</button>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))', gap: '8px' }}>
                <div><label style={{ fontSize: '11px', color: T.muted }}>الاسم</label><input value={c.name} onChange={e => updateColor(c.id, { name: e.target.value })} style={inputStyle} /></div>
                <div><label style={{ fontSize: '11px', color: T.muted }}>اللون</label><input type="color" value={c.hex} onChange={e => updateColor(c.id, { hex: e.target.value })} style={{ ...inputStyle, padding: '2px', height: '40px' }} /></div>
                <div><label style={{ fontSize: '11px', color: T.muted }}>النوع الافتراضي</label>
                  <select value={c.species || ''} onChange={e => updateColor(c.id, { species: e.target.value })} style={inputStyle}>
                    <option value="">بدون</option>
                    {typeKeys.map(t => <option key={t} value={t}>{typeLabel(t)}</option>)}
                  </select>
                </div>
                <div><label style={{ fontSize: '11px', color: T.muted }}>من رقم</label><input type="number" value={c.from} onChange={e => updateColor(c.id, { from: parseInt(e.target.value, 10) || 1 })} style={inputStyle} /></div>
                <div><label style={{ fontSize: '11px', color: T.muted }}>إلى رقم</label><input type="number" value={c.to} onChange={e => updateColor(c.id, { to: parseInt(e.target.value, 10) || 1 })} style={inputStyle} /></div>
              </div>
            </div>
          ))}
          <div style={{ ...cardStyle, padding: '14px', borderStyle: 'dashed', borderColor: T.primary }}>
            <b style={{ color: T.dark }}>➕ إضافة لون جديد</b>
            <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', margin: '10px 0' }}>
              {TAG_PRESETS.map(p => (
                <button key={p.name} onClick={() => setNewColor(n => ({ ...n, name: p.name, hex: p.hex }))} style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '5px 10px', borderRadius: '16px', border: '1px solid #cfdcd5', background: 'white', cursor: 'pointer', fontSize: '12px' }}>
                  <span style={{ width: '14px', height: '14px', borderRadius: '50%', background: p.hex }} />{p.name}
                </button>
              ))}
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))', gap: '8px' }}>
              <input placeholder="اسم اللون" value={newColor.name} onChange={e => setNewColor(n => ({ ...n, name: e.target.value }))} style={inputStyle} />
              <input type="color" value={newColor.hex} onChange={e => setNewColor(n => ({ ...n, hex: e.target.value }))} style={{ ...inputStyle, padding: '2px', height: '40px' }} />
              <select value={newColor.species} onChange={e => setNewColor(n => ({ ...n, species: e.target.value }))} style={inputStyle}>
                <option value="">بدون نوع افتراضي</option>
                {typeKeys.map(t => <option key={t} value={t}>{typeLabel(t)}</option>)}
              </select>
              <input type="number" placeholder="من" value={newColor.from} onChange={e => setNewColor(n => ({ ...n, from: e.target.value }))} style={inputStyle} />
              <input type="number" placeholder="إلى" value={newColor.to} onChange={e => setNewColor(n => ({ ...n, to: e.target.value }))} style={inputStyle} />
            </div>
            <button onClick={addColor} style={{ ...btnStyle(), marginTop: '10px' }}>إضافة اللون</button>
          </div>
        </div>
      )}
    </PageShell>
  );
};

// ============================================================
// ===== تقرير الأضاحي: أهلية الأضحية يوم العيد =====
// ============================================================
const UdhiyahPage = ({ animals, settings, saveSettings, onClose }) => {
  const [tab, setTab] = useState('ok');
  const [typeFilter, setTypeFilter] = useState('all');
  const [sexFilter, setSexFilter] = useState('all');
  const [q, setQ] = useState('');
  const eid = useMemo(() => getEidDate(settings), [settings]);
  const today = todayStart();
  const daysLeft = daysBetween(today, eid);
  const typeKeys = Object.keys(animals || {});

  const rows = useMemo(() => flattenAnimals(animals)
    .filter(isActiveAnimal)
    .map(a => ({ a, info: udhiyahInfo(a, eid, settings) }))
    .filter(r => r.info)
    .filter(r => typeFilter === 'all' || r.a.type === typeFilter)
    .filter(r => sexFilter === 'all' || r.a.gender === sexFilter)
    .filter(r => {
      if (!q) return true;
      return String(r.a.number).includes(q) || String(r.a.tagNo || '').includes(q);
    })
    .sort((x, y) => x.info.shortDays - y.info.shortDays), [animals, eid, settings, typeFilter, sexFilter, q]);

  const ok = rows.filter(r => r.info.eligible);
  const no = rows.filter(r => !r.info.eligible);
  const soon = no.filter(r => r.info.shortDays <= 30);
  const shown = tab === 'ok' ? ok : tab === 'no' ? no : tab === 'soon' ? soon : rows;
  const setMonths = (k, v) => saveSettings({ ...settings, udhiyahMonths: { ...settings.udhiyahMonths, [k]: parseInt(v, 10) || 0 } });

  const exportRows = () => downloadCSV('udhiyah-report', [
    ['الرقم', 'الوسم', 'النوع', 'الجنس', 'تاريخ الميلاد', 'العمر يوم العيد', 'يضحي؟', 'يتأهل بتاريخ', 'ينقصه (يوم)'],
    ...shown.map(r => [r.a.number, r.a.tagNo ? `${(findTagColor(settings.tagColors, r.a.tagColor) || {}).name || ''} ${r.a.tagNo}` : '', typeLabel(r.a.type), r.a.gender === 'male' ? 'ذكر' : 'أنثى', fmtDate(pd(r.a.birthDate)), ageText(r.info.ageAtEid), r.info.eligible ? 'نعم' : 'لا', fmtDate(r.info.eligibleDate), r.info.shortDays])
  ]);

  return (
    <PageShell title="تقرير الأضاحي" icon="🕌" subtitle={`عيد الأضحى ${fmtDate(eid)} ${hijriText(eid) ? '· ' + hijriText(eid) : ''}`} onClose={onClose} accent="#7a5a12">
      <div style={{ ...cardStyle, padding: '18px', marginBottom: '14px', background: 'linear-gradient(135deg, #fff8e1, #ffffff)', borderColor: '#f1dc9a', textAlign: 'center' }}>
        <div style={{ fontSize: '13px', color: T.muted }}>المتبقي على العيد</div>
        <div style={{ fontSize: '46px', fontWeight: 800, color: '#b7791f', lineHeight: 1.1 }}>{daysLeft > 0 ? daysLeft : 0} <span style={{ fontSize: '16px' }}>يوم</span></div>
        <div style={{ fontSize: '14px', fontWeight: 'bold', color: '#7a5a12', marginTop: '6px' }}>{eid.toLocaleDateString('ar-SA-u-ca-gregory-nu-latn', { weekday: 'long' })} {fmtDate(eid)} {hijriText(eid) ? `· ${hijriText(eid)}` : ''}</div>
        <div style={{ fontSize: '12px', color: T.muted, marginTop: '4px' }}>الحساب يتم على عمر الحيوان يوم العيد وليس اليوم، حسب الحد الأدنى لكل نوع</div>
        <div style={{ textAlign: 'right' }}><CutoffList animals={animals} settings={settings} eid={eid} /></div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(125px, 1fr))', gap: '10px', marginBottom: '14px' }}>
        <Stat icon="✅" label="يضحي يوم العيد" value={ok.length} color="#1e7a46" onClick={() => setTab('ok')} />
        <Stat icon="⏳" label="لا يضحي" value={no.length} color="#b3382f" onClick={() => setTab('no')} />
        <Stat icon="🔜" label="يتأهل خلال 30 يوم" value={soon.length} color="#d4a017" sub="بعد العيد مباشرة" onClick={() => setTab('soon')} />
        <Stat icon="🐏" label="ذكور مؤهلة" value={ok.filter(r => r.a.gender === 'male').length} color={T.primary} />
      </div>

      <div style={{ ...cardStyle, padding: '12px', marginBottom: '12px' }}>
        <div style={{ fontWeight: 'bold', color: T.dark, marginBottom: '8px', fontSize: '13px' }}>⚙️ إعدادات الحساب (تتزامن بين الأجهزة)</div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '10px' }}>
          <div>
            <label style={{ fontSize: '11px', color: T.muted }}>تاريخ العيد (فارغ = تلقائي)</label>
            <input type="date" value={settings.eidDate || ''} onChange={e => saveSettings({ ...settings, eidDate: e.target.value })} style={inputStyle} />
          </div>
          {typeKeys.map(t => (
            <div key={t}>
              <label style={{ fontSize: '11px', color: T.muted }}>الحد الأدنى بالأشهر: {typeLabel(t)}</label>
              <input type="number" min="1" value={udhiyahMonthsFor(settings, t)} onChange={e => setMonths(t, e.target.value)} style={inputStyle} />
            </div>
          ))}
        </div>
        <div style={{ fontSize: '11px', color: T.muted, marginTop: '8px', lineHeight: 1.7 }}>
          الحد الأدنى للضان 6 أشهر وللماعز سنة كاملة (12 شهراً)، ويمكنك تغيير الرقم لأي نوع من الخانات أعلاه.
        </div>
      </div>

      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '12px' }}>
        <select value={typeFilter} onChange={e => setTypeFilter(e.target.value)} style={{ ...inputStyle, width: 'auto' }}>
          <option value="all">كل الأنواع</option>
          {typeKeys.map(t => <option key={t} value={t}>{typeLabel(t)}</option>)}
        </select>
        <select value={sexFilter} onChange={e => setSexFilter(e.target.value)} style={{ ...inputStyle, width: 'auto' }}>
          <option value="all">ذكور وإناث</option>
          <option value="male">ذكور</option>
          <option value="female">إناث</option>
        </select>
        <input placeholder="بحث برقم الحيوان أو الوسم" value={q} onChange={e => setQ(e.target.value)} style={{ ...inputStyle, flex: 1, minWidth: '160px' }} />
        <button onClick={exportRows} style={btnStyle(T.gold, T.dark)}>⬇️ تصدير Excel</button>
      </div>

      <Tabs value={tab} onChange={setTab} tabs={[
        { key: 'ok', label: `✅ يضحي (${ok.length})` }, { key: 'no', label: `⏳ لا يضحي (${no.length})` },
        { key: 'soon', label: `🔜 قريب (${soon.length})` }, { key: 'all', label: `📋 الكل (${rows.length})` }
      ]} />

      {shown.length === 0 && <Empty text="لا توجد حيوانات في هذه القائمة" />}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '10px' }}>
        {shown.map(({ a, info }) => {
          const col = findTagColor(settings.tagColors, a.tagColor);
          return (
            <div key={`${a.type}-${a.id}`} style={{ ...cardStyle, padding: '12px', borderRight: `5px solid ${info.eligible ? '#2e9e5b' : '#d9534f'}` }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '8px' }}>
                {col && a.tagNo ? <TagChip color={col} no={a.tagNo} /> : null}
                <b style={{ color: T.dark, flex: 1 }}>#{a.number} · {a.gender === 'male' ? '🐏 ذكر' : '🐑 أنثى'}</b>
                <span style={{ background: info.eligible ? '#e6f4ea' : '#fdecea', color: info.eligible ? '#1e7a46' : '#b3382f', fontWeight: 'bold', fontSize: '12px', padding: '4px 10px', borderRadius: '12px' }}>
                  {info.eligible ? 'يضحي ✓' : 'لا يضحي'}
                </span>
              </div>
              <div style={{ fontSize: '12px', lineHeight: 1.9, color: '#444' }}>
                <div>{typeLabel(a.type)} · ميلاده {fmtDate(pd(a.birthDate))}</div>
                <div>عمره اليوم: <b>{ageText(ageParts(a.birthDate, today))}</b></div>
                <div>عمره يوم العيد: <b style={{ color: info.eligible ? '#1e7a46' : '#b3382f' }}>{ageText(info.ageAtEid)}</b></div>
                {!info.eligible && <div style={{ color: '#b3382f' }}>ينقصه {info.shortDays} يوم، يتأهل بتاريخ {fmtDate(info.eligibleDate)}</div>}
              </div>
            </div>
          );
        })}
      </div>
    </PageShell>
  );
};

// ============================================================
// ===== مركز التقارير =====
// ============================================================
const SLAUGHTER_LABELS = { regular: 'ذبح عادي', charity: 'صدقة', udhiyah: 'أضحية', aqiqah: 'عقيقة', gift: 'هدية', guest: 'ضيافة' };

const ReportsHub = ({ animals, settings, finance, onOpen, onClose }) => {
  const [tab, setTab] = useState('hub');
  const [finMonths, setFinMonths] = useState(12);
  const today = todayStart();
  const all = useMemo(() => flattenAnimals(animals), [animals]);
  const active = useMemo(() => all.filter(isActiveAnimal), [all]);
  const typeKeys = Object.keys(animals || {});

  // ----- تركيبة القطيع -----
  const composition = useMemo(() => {
    const cats = [
      { label: 'حملان (أقل من 6 أشهر)', test: m => m < 6 },
      { label: 'فطيم (6 إلى 12 شهر)', test: m => m >= 6 && m < 12 },
      { label: 'شباب (1 إلى 3 سنوات)', test: m => m >= 12 && m < 36 },
      { label: 'بالغ (3 إلى 5 سنوات)', test: m => m >= 36 && m < 60 },
      { label: 'عويد (أكثر من 5 سنوات)', test: m => m >= 60 }
    ];
    return typeKeys.map(type => {
      const list = active.filter(a => a.type === type);
      const rows = cats.map(c => {
        const inCat = list.filter(a => { const p = ageParts(a.birthDate, today); return p && c.test(p.months); });
        return { label: c.label, f: inCat.filter(a => a.gender === 'female').length, m: inCat.filter(a => a.gender === 'male').length };
      });
      return { type, total: list.length, rows };
    });
  }, [typeKeys, active, today]);

  // ----- الولادات -----
  const births = useMemo(() => {
    const events = [];
    all.forEach(a => {
      Object.values(a.births || {}).forEach(b => {
        const d = pd(b.date);
        if (d) events.push({ mother: a, date: d, count: parseInt(b.count, 10) || 0 });
      });
    });
    const lambs = events.reduce((s, e) => s + e.count, 0);
    const twins = events.filter(e => e.count >= 2).length;
    const months = Array.from({ length: 12 }, (_, i) => {
      const d = new Date(today.getFullYear(), today.getMonth() - 11 + i, 1);
      return { key: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`, label: `${String(d.getMonth() + 1).padStart(2, '0')}/${String(d.getFullYear()).slice(2)}`, n: 0 };
    });
    events.forEach(e => { const k = toISO(e.date).slice(0, 7); const m = months.find(x => x.key === k); if (m) m.n += e.count; });
    const byMother = {};
    events.forEach(e => {
      const k = `${e.mother.type}-${e.mother.id}`;
      if (!byMother[k]) byMother[k] = { mother: e.mother, events: 0, lambs: 0, last: e.date };
      byMother[k].events += 1;
      byMother[k].lambs += e.count;
      if (e.date > byMother[k].last) byMother[k].last = e.date;
    });
    const ranking = Object.values(byMother).sort((a, b) => b.lambs - a.lambs).slice(0, 10);
    const late = active
      .filter(a => a.gender === 'female')
      .filter(a => { const p = ageParts(a.birthDate, today); return p && p.months >= 12; })
      .map(a => {
        const k = `${a.type}-${a.id}`;
        const last = byMother[k] ? byMother[k].last : null;
        return { a, last, since: last ? daysBetween(last, today) : null };
      })
      .filter(r => r.since === null || r.since > 365)
      .sort((x, y) => (y.since === null ? 99999 : y.since) - (x.since === null ? 99999 : x.since));
    return { events, lambs, twins, months, ranking, late, avgLitter: events.length ? lambs / events.length : 0 };
  }, [all, active, today]);

  // ----- الخروج والنفوق -----
  const exits = useMemo(() => {
    const sold = all.filter(a => a.status === 'sold');
    const slaughtered = all.filter(a => a.status === 'slaughtered');
    const dead = all.filter(a => a.status === 'dead');
    const byKind = {};
    slaughtered.forEach(a => { const k = a.slaughterType || 'regular'; byKind[k] = (byKind[k] || 0) + 1; });
    const revenue = sold.reduce((s, a) => s + (parseFloat(a.salePrice) || 0), 0);
    const deadRows = dead.map(a => ({ a, age: pd(a.deathDate) ? ageParts(a.birthDate, pd(a.deathDate)) : null }));
    const rate = all.length ? (dead.length / all.length) * 100 : 0;
    return { sold, slaughtered, dead, byKind, revenue, deadRows, rate };
  }, [all]);

  // ----- المالية -----
  const fin = useMemo(() => {
    const months = Array.from({ length: finMonths }, (_, i) => {
      const d = new Date(today.getFullYear(), today.getMonth() - (finMonths - 1) + i, 1);
      return { key: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`, label: `${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`, end: new Date(d.getFullYear(), d.getMonth() + 1, 0), rev: 0, buy: 0, feed: 0, vet: 0, workers: 0, food: 0 };
    });
    const put = (dateStr, field, val) => {
      if (!dateStr || !val) return;
      const m = months.find(x => x.key === String(dateStr).slice(0, 7));
      if (m) m[field] += val;
    };
    all.forEach(a => {
      if (a.status === 'sold') put(a.saleDate, 'rev', parseFloat(a.salePrice) || 0);
      put(a.purchaseDate, 'buy', parseFloat(a.purchasePrice) || 0);
    });
    toArr(finance.feedPurchases).forEach(p => put(p.date, 'feed', parseFloat(p.totalCost) || ((parseFloat(p.qty) || 0) * (parseFloat(p.pricePerUnit) || 0))));
    toArr(finance.vetPurchases).forEach(p => put(p.date, 'vet', (parseFloat(p.qty) || 0) * (parseFloat(p.pricePerUnit) || 0)));
    toArr(finance.foodRecords).forEach(r => put(r.date, 'food', parseFloat(r.totalCost) || 0));
    toArr(finance.workers).forEach(w => {
      const isActive = w.status !== 'travel' && w.status !== 'terminated';
      const sal = parseFloat(w.salary) || 0;
      if (isActive && sal > 0) {
        const start = pd(w.startDate);
        months.forEach(m => { if (!start || start <= m.end) m.workers += sal; });
      }
      (w.costs || []).forEach(c => put(c.date, 'workers', parseFloat(c.amount) || 0));
    });
    months.forEach(m => { m.cost = m.buy + m.feed + m.vet + m.workers + m.food; m.net = m.rev - m.cost; });
    const sum = (f) => months.reduce((s, m) => s + m[f], 0);
    const totals = { rev: sum('rev'), buy: sum('buy'), feed: sum('feed'), vet: sum('vet'), workers: sum('workers'), food: sum('food'), cost: sum('cost'), net: sum('net') };
    return { months, totals };
  }, [all, finance, finMonths, today]);

  const maxFin = Math.max(1, ...fin.months.map(m => Math.max(m.rev, m.cost)));
  const money = (n) => Math.round(n).toLocaleString('en-US');

  const tiles = [
    { key: 'herd', icon: '🧬', label: 'تركيبة القطيع', desc: 'الفئات العمرية لكل نوع', local: true },
    { key: 'births', icon: '🍼', label: 'تقرير الولادات', desc: 'التوائم، أفضل الأمهات، المتأخرات', local: true },
    { key: 'exits', icon: '☠️', label: 'النفوق والخروج', desc: 'بيع، ذبح، نفوق، نسبة النفوق', local: true },
    { key: 'finance', icon: '💹', label: 'الملخص المالي', desc: 'إيرادات ومصروفات شهرياً', local: true },
    { key: 'udhiyah', icon: '🕌', label: 'تقرير الأضاحي', desc: 'من يضحي يوم العيد' },
    { key: 'tags', icon: '🏷️', label: 'سجل الأوسمة', desc: 'خريطة الأرقام والألوان' },
    { key: 'age', icon: '👴', label: 'تقرير العويد', desc: 'الكبار وآخر ولادة' },
    { key: 'numbers', icon: '🔢', label: 'تقرير الأرقام', desc: 'قائمة بكل الأرقام' },
    { key: 'sales', icon: '💰', label: 'المبيعات والأرباح', desc: 'سجل البيع والربح' },
    { key: 'production', icon: '📈', label: 'تقرير الإنتاج', desc: 'ترتيب الإناث بالإنتاج' }
  ];

  const th = { padding: '9px', textAlign: 'right', fontSize: '12px', background: T.soft, color: T.dark, fontWeight: 'bold' };
  const td = { padding: '9px', fontSize: '13px', borderBottom: '1px solid #eef2ef' };

  return (
    <PageShell title="مركز التقارير" icon="📑" subtitle="كل تقارير المزرعة في مكان واحد" onClose={onClose}>
      {tab !== 'hub' && <button onClick={() => setTab('hub')} style={{ ...btnStyle(T.soft, T.primary), marginBottom: '12px' }}>← كل التقارير</button>}

      {tab === 'hub' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '12px' }}>
          {tiles.map(t => (
            <div key={t.key} onClick={() => (t.local ? setTab(t.key) : onOpen(t.key))} style={{ ...cardStyle, padding: '16px', cursor: 'pointer', transition: 'transform .15s' }}>
              <div style={{ fontSize: '30px' }}>{t.icon}</div>
              <div style={{ fontWeight: 800, color: T.dark, margin: '6px 0 2px' }}>{t.label}</div>
              <div style={{ fontSize: '12px', color: T.muted }}>{t.desc}</div>
              {t.local && <span style={{ display: 'inline-block', marginTop: '8px', background: '#fff3cd', color: '#8a6d00', fontSize: '10px', fontWeight: 'bold', padding: '2px 8px', borderRadius: '10px' }}>جديد</span>}
            </div>
          ))}
        </div>
      )}

      {tab === 'herd' && (
        <div>
          {composition.length === 0 && <Empty text="لا توجد بيانات" />}
          {composition.map(c => (
            <div key={c.type} style={{ ...cardStyle, marginBottom: '14px', overflow: 'hidden' }}>
              <div style={{ background: T.dark, color: 'white', padding: '12px 14px', display: 'flex', justifyContent: 'space-between' }}>
                <b>{typeLabel(c.type)}</b><span>{c.total} رأس نشط</span>
              </div>
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                  <thead><tr><th style={th}>الفئة</th><th style={th}>♀ إناث</th><th style={th}>♂ ذكور</th><th style={th}>المجموع</th><th style={{ ...th, width: '35%' }}>النسبة</th></tr></thead>
                  <tbody>
                    {c.rows.map(r => (
                      <tr key={r.label}>
                        <td style={td}>{r.label}</td><td style={td}>{r.f}</td><td style={td}>{r.m}</td><td style={{ ...td, fontWeight: 'bold' }}>{r.f + r.m}</td>
                        <td style={td}><Bar value={r.f + r.m} max={Math.max(c.total, 1)} color={T.primary} height={8} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'births' && (
        <div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: '10px', marginBottom: '14px' }}>
            <Stat icon="🐣" label="مرات الولادة" value={births.events.length} color={T.primary} />
            <Stat icon="🍼" label="إجمالي المواليد" value={births.lambs} color="#2e9e5b" />
            <Stat icon="👯" label="نسبة التوائم" value={births.events.length ? `${Math.round((births.twins / births.events.length) * 100)}%` : '-'} color="#d4a017" sub={`${births.twins} ولادة توأم`} />
            <Stat icon="⚖️" label="متوسط الولادة" value={births.avgLitter ? births.avgLitter.toFixed(2) : '-'} color={T.blue} sub="مولود لكل ولادة" />
          </div>
          <SectionTitle>المواليد آخر 12 شهراً</SectionTitle>
          <div style={{ ...cardStyle, padding: '14px', display: 'flex', alignItems: 'flex-end', gap: '6px', height: '170px' }}>
            {births.months.map(m => {
              const mx = Math.max(1, ...births.months.map(x => x.n));
              return (
                <div key={m.key} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'flex-end', height: '100%' }}>
                  <div style={{ fontSize: '11px', fontWeight: 'bold', color: T.primary }}>{m.n || ''}</div>
                  <div style={{ width: '100%', maxWidth: '28px', height: `${(m.n / mx) * 100}px`, minHeight: m.n ? '4px' : '1px', background: m.n ? T.primary : '#dbe7e0', borderRadius: '6px 6px 0 0' }} />
                  <div style={{ fontSize: '9px', color: T.muted, marginTop: '4px' }}>{m.label}</div>
                </div>
              );
            })}
          </div>
          <SectionTitle>🏆 أفضل الأمهات</SectionTitle>
          {births.ranking.length === 0 ? <Empty text="لا توجد ولادات مسجلة بعد" /> : (
            <div style={{ ...cardStyle, overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead><tr><th style={th}>#</th><th style={th}>الأم</th><th style={th}>مرات الولادة</th><th style={th}>المواليد</th><th style={th}>آخر ولادة</th></tr></thead>
                <tbody>
                  {births.ranking.map((r, i) => (
                    <tr key={`${r.mother.type}-${r.mother.id}`}>
                      <td style={td}>{i + 1}</td><td style={{ ...td, fontWeight: 'bold' }}>#{r.mother.number} {r.mother.tagNo ? `(وسم ${r.mother.tagNo})` : ''}</td>
                      <td style={td}>{r.events}</td><td style={td}>{r.lambs}</td><td style={td}>{fmtDate(r.last)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <SectionTitle>⏰ إناث بالغة لم تلد منذ أكثر من سنة ({births.late.length})</SectionTitle>
          {births.late.length === 0 ? <Empty text="كل الإناث البالغة ولدت خلال السنة الأخيرة" /> : (
            <div style={{ ...cardStyle, overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead><tr><th style={th}>الرقم</th><th style={th}>النوع</th><th style={th}>العمر</th><th style={th}>آخر ولادة</th></tr></thead>
                <tbody>
                  {births.late.slice(0, 40).map(r => (
                    <tr key={`${r.a.type}-${r.a.id}`}>
                      <td style={{ ...td, fontWeight: 'bold' }}>#{r.a.number}</td><td style={td}>{typeLabel(r.a.type)}</td>
                      <td style={td}>{ageText(ageParts(r.a.birthDate, today))}</td>
                      <td style={{ ...td, color: T.red }}>{r.last ? `منذ ${r.since} يوم` : 'لم تلد (حسب السجل)'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {tab === 'exits' && (
        <div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: '10px', marginBottom: '14px' }}>
            <Stat icon="💰" label="مباع" value={exits.sold.length} color={T.blue} sub={`${money(exits.revenue)} ريال`} />
            <Stat icon="🔪" label="مذبوح" value={exits.slaughtered.length} color="#e67e22" />
            <Stat icon="☠️" label="نافق" value={exits.dead.length} color={T.red} />
            <Stat icon="📉" label="نسبة النفوق" value={`${exits.rate.toFixed(1)}%`} color={exits.rate > 5 ? T.red : '#2e9e5b'} sub="من إجمالي السجل" />
          </div>
          <SectionTitle>أنواع الذبح</SectionTitle>
          {Object.keys(exits.byKind).length === 0 ? <Empty text="لا توجد ذبائح مسجلة" /> : (
            <div style={{ ...cardStyle, padding: '14px' }}>
              {Object.entries(exits.byKind).map(([k, n]) => (
                <div key={k} style={{ marginBottom: '10px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', marginBottom: '3px' }}><span>{SLAUGHTER_LABELS[k] || k}</span><b>{n}</b></div>
                  <Bar value={n} max={exits.slaughtered.length} color="#e67e22" height={8} />
                </div>
              ))}
            </div>
          )}
          <SectionTitle>سجل النفوق</SectionTitle>
          {exits.deadRows.length === 0 ? <Empty text="لا يوجد نفوق مسجل. لتسجيل نفوق: عدّل الحيوان واختر الحالة (نافق) مع التاريخ والسبب. ويمكنك استرجاعه بإعادة الحالة إلى نشط." /> : (
            <div style={{ ...cardStyle, overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead><tr><th style={th}>الرقم</th><th style={th}>النوع</th><th style={th}>تاريخ النفوق</th><th style={th}>العمر عند النفوق</th><th style={th}>السبب</th></tr></thead>
                <tbody>
                  {exits.deadRows.map(r => (
                    <tr key={`${r.a.type}-${r.a.id}`}>
                      <td style={{ ...td, fontWeight: 'bold' }}>#{r.a.number}</td><td style={td}>{typeLabel(r.a.type)}</td>
                      <td style={td}>{r.a.deathDate ? fmtDate(pd(r.a.deathDate)) : '-'}</td><td style={td}>{r.age ? ageText(r.age) : '-'}</td><td style={td}>{r.a.deathCause || '-'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {tab === 'finance' && (
        <div>
          <div style={{ display: 'flex', gap: '8px', marginBottom: '12px', alignItems: 'center' }}>
            <span style={{ fontSize: '13px' }}>الفترة:</span>
            {[3, 6, 12, 24].map(n => (
              <button key={n} onClick={() => setFinMonths(n)} style={{ ...btnStyle(finMonths === n ? T.primary : 'white', finMonths === n ? 'white' : T.text), border: '1px solid #cfdcd5', padding: '6px 14px' }}>{n} شهر</button>
            ))}
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: '10px', marginBottom: '14px' }}>
            <Stat icon="📥" label="الإيرادات" value={money(fin.totals.rev)} color="#2e9e5b" sub="ريال" />
            <Stat icon="📤" label="المصروفات" value={money(fin.totals.cost)} color="#e67e22" sub="ريال" />
            <Stat icon="📊" label="الصافي" value={money(fin.totals.net)} color={fin.totals.net >= 0 ? T.primary : T.red} sub="ريال" />
            <Stat icon="🐑" label="تكلفة الرأس شهرياً" value={active.length ? money(fin.totals.cost / finMonths / active.length) : '-'} color={T.blue} sub="ريال / رأس نشط" />
          </div>
          <SectionTitle>توزيع المصروفات</SectionTitle>
          <div style={{ ...cardStyle, padding: '14px' }}>
            {[['🌾 الأعلاف', fin.totals.feed, '#d4a017'], ['👷 العمال (رواتب وتكاليف)', fin.totals.workers, '#7b5ea7'], ['🍽️ الزاد', fin.totals.food, '#e67e22'], ['🩺 الأدوية', fin.totals.vet, '#2e9e5b'], ['🐑 شراء حيوانات', fin.totals.buy, T.blue]].map(([l, v, c]) => (
              <div key={l} style={{ marginBottom: '10px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', marginBottom: '3px' }}><span>{l}</span><b>{money(v)} ({fin.totals.cost ? Math.round((v / fin.totals.cost) * 100) : 0}%)</b></div>
                <Bar value={v} max={Math.max(fin.totals.cost, 1)} color={c} height={8} />
              </div>
            ))}
          </div>
          <SectionTitle>شهرياً</SectionTitle>
          <div style={{ ...cardStyle, overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '560px' }}>
              <thead><tr><th style={th}>الشهر</th><th style={th}>الإيرادات</th><th style={th}>المصروفات</th><th style={th}>الصافي</th><th style={{ ...th, width: '28%' }}>المقارنة</th></tr></thead>
              <tbody>
                {[...fin.months].reverse().map(m => (
                  <tr key={m.key}>
                    <td style={td}>{m.label}</td><td style={{ ...td, color: '#2e9e5b' }}>{money(m.rev)}</td><td style={{ ...td, color: '#e67e22' }}>{money(m.cost)}</td>
                    <td style={{ ...td, fontWeight: 'bold', color: m.net >= 0 ? T.primary : T.red }}>{money(m.net)}</td>
                    <td style={td}>
                      <Bar value={m.rev} max={maxFin} color="#2e9e5b" height={6} />
                      <div style={{ height: '3px' }} />
                      <Bar value={m.cost} max={maxFin} color="#e67e22" height={6} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div style={{ fontSize: '11px', color: T.muted, marginTop: '10px', lineHeight: 1.8 }}>
            ملاحظة: رواتب العمال تُحسب شهرياً للعمال النشطين حالياً من تاريخ مباشرتهم. تُحسب المبيعات بتاريخ البيع وشراء الحيوانات بتاريخ الشراء. الغاز والمواطير والصيانة غير مشمولة هنا.
          </div>
        </div>
      )}
    </PageShell>
  );
};

// ============================================================
// ===== المهام والتذكيرات (تطعيم، علاج، فحص) مع التكرار =====
// ============================================================
const REPEAT_OPTIONS = [
  { v: 0, l: 'مرة واحدة' }, { v: 1, l: 'كل يوم' }, { v: 7, l: 'كل أسبوع' }, { v: 14, l: 'كل أسبوعين' },
  { v: 30, l: 'كل شهر' }, { v: 90, l: 'كل 3 أشهر' }, { v: 180, l: 'كل 6 أشهر' }, { v: 365, l: 'كل سنة' }
];

const TASK_CATEGORIES = ['تطعيم', 'علاج', 'فحص', 'مضاد طفيليات', 'وزن', 'تقليم أظلاف', 'تغذية', 'أخرى'];

const TASK_TEMPLATES = [
  { title: 'تطعيم الحمى القلاعية', category: 'تطعيم', repeat: 180 },
  { title: 'تطعيم الجدري', category: 'تطعيم', repeat: 365 },
  { title: 'تطعيم التسمم المعوي', category: 'تطعيم', repeat: 180 },
  { title: 'تطعيم حمى الوادي المتصدع', category: 'تطعيم', repeat: 365 },
  { title: 'جرعة مضاد طفيليات', category: 'مضاد طفيليات', repeat: 90 },
  { title: 'تقليم الأظلاف', category: 'تقليم أظلاف', repeat: 180 },
  { title: 'وزن الحملان', category: 'وزن', repeat: 30 },
  { title: 'فحص الحمل', category: 'فحص', repeat: 0 }
];

const TasksPage = ({ tasks, saveTasks, settings, saveSettings, animalTypes, onClose }) => {
  const blank = { title: '', category: 'تطعيم', target: 'all', due: toISO(new Date()), repeatDays: 0, note: '' };
  const [form, setForm] = useState(blank);
  const [editId, setEditId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [newBarn, setNewBarn] = useState('');
  const today = todayStart();
  const barns = settings.barns || [];

  const targetLabel = (t) => {
    if (!t || t === 'all') return 'كل القطيع';
    if (t.startsWith('type:')) return typeLabel(t.slice(5));
    if (t.startsWith('barn:')) return `حظيرة ${t.slice(5)}`;
    return t;
  };

  const save = () => {
    if (!form.title) { alert('اكتب عنوان المهمة'); return; }
    if (!form.due) { alert('اختر التاريخ'); return; }
    if (editId) {
      saveTasks(tasks.map(t => t.id === editId ? { ...t, ...form, repeatDays: parseInt(form.repeatDays, 10) || 0 } : t));
    } else {
      saveTasks([...tasks, { id: `tk_${Date.now()}`, ...form, repeatDays: parseInt(form.repeatDays, 10) || 0, active: true, history: [] }]);
    }
    setForm(blank); setEditId(null); setShowForm(false);
  };

  const done = (t) => {
    const hist = [...(t.history || []), { date: toISO(new Date()) }];
    if (t.repeatDays > 0) {
      const due = pd(t.due) || today;
      const base = due > today ? due : today;
      const next = new Date(base.getTime() + t.repeatDays * 86400000);
      saveTasks(tasks.map(x => x.id === t.id ? { ...x, due: toISO(next), history: hist } : x));
    } else {
      saveTasks(tasks.map(x => x.id === t.id ? { ...x, active: false, history: hist } : x));
    }
  };

  const remove = (t) => { if (window.confirm('حذف هذه المهمة؟')) saveTasks(tasks.filter(x => x.id !== t.id)); };

  const addBarn = () => {
    const name = newBarn.trim();
    if (!name || barns.includes(name)) return;
    saveSettings({ ...settings, barns: [...barns, name] });
    setNewBarn('');
  };

  const open = tasks.filter(t => t.active !== false).map(t => ({ t, d: daysBetween(today, pd(t.due) || today) })).sort((a, b) => a.d - b.d);
  const groups = [
    { label: '🔴 متأخرة', color: T.red, items: open.filter(x => x.d < 0) },
    { label: '🟠 اليوم وخلال 7 أيام', color: '#e67e22', items: open.filter(x => x.d >= 0 && x.d <= 7) },
    { label: '🟢 لاحقاً', color: T.primary, items: open.filter(x => x.d > 7) }
  ];
  const finished = tasks.filter(t => t.active === false);

  return (
    <PageShell title="المهام والتذكيرات" icon="📅" subtitle="تطعيمات وعلاجات وفحوصات بتكرار تلقائي، وتظهر في التنبيهات" onClose={onClose}>
      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '12px' }}>
        <button onClick={() => { setForm(blank); setEditId(null); setShowForm(true); }} style={btnStyle()}>➕ مهمة جديدة</button>
        <div style={{ display: 'flex', gap: '6px', flex: 1, minWidth: '220px' }}>
          <input placeholder="إضافة حظيرة (مثال: حظيرة 1)" value={newBarn} onChange={e => setNewBarn(e.target.value)} style={inputStyle} />
          <button onClick={addBarn} style={btnStyle(T.gold, T.dark)}>＋ حظيرة</button>
        </div>
      </div>
      {barns.length > 0 && (
        <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginBottom: '12px' }}>
          {barns.map(b => (
            <span key={b} style={{ background: T.soft, border: '1px solid #cfdcd5', borderRadius: '16px', padding: '4px 10px', fontSize: '12px' }}>
              🏠 {b} <button onClick={() => { if (window.confirm(`حذف الحظيرة ${b}؟`)) saveSettings({ ...settings, barns: barns.filter(x => x !== b) }); }} style={{ background: 'none', border: 'none', color: T.red, cursor: 'pointer' }}>✕</button>
            </span>
          ))}
        </div>
      )}

      {showForm && (
        <div style={{ ...cardStyle, padding: '16px', marginBottom: '14px', borderColor: T.primary }}>
          <b style={{ color: T.dark }}>{editId ? '✏️ تعديل المهمة' : '➕ مهمة جديدة'}</b>
          {!editId && (
            <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', margin: '10px 0' }}>
              <span style={{ fontSize: '12px', color: T.muted, alignSelf: 'center' }}>قوالب مقترحة (اضبط المواعيد مع الطبيب البيطري):</span>
              {TASK_TEMPLATES.map(tp => (
                <button key={tp.title} onClick={() => setForm(f => ({ ...f, title: tp.title, category: tp.category, repeatDays: tp.repeat }))} style={{ padding: '4px 10px', borderRadius: '14px', border: '1px solid #cfdcd5', background: 'white', cursor: 'pointer', fontSize: '12px' }}>{tp.title}</button>
              ))}
            </div>
          )}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '10px', marginTop: '10px' }}>
            <div><label style={{ fontSize: '11px', color: T.muted }}>العنوان</label><input value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} style={inputStyle} /></div>
            <div><label style={{ fontSize: '11px', color: T.muted }}>التصنيف</label>
              <select value={form.category} onChange={e => setForm({ ...form, category: e.target.value })} style={inputStyle}>{TASK_CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}</select>
            </div>
            <div><label style={{ fontSize: '11px', color: T.muted }}>يشمل</label>
              <select value={form.target} onChange={e => setForm({ ...form, target: e.target.value })} style={inputStyle}>
                <option value="all">كل القطيع</option>
                {animalTypes.map(t => <option key={t} value={`type:${t}`}>{typeLabel(t)}</option>)}
                {barns.map(b => <option key={b} value={`barn:${b}`}>حظيرة {b}</option>)}
              </select>
            </div>
            <div><label style={{ fontSize: '11px', color: T.muted }}>الموعد</label><input type="date" value={form.due} onChange={e => setForm({ ...form, due: e.target.value })} style={inputStyle} /></div>
            <div><label style={{ fontSize: '11px', color: T.muted }}>التكرار</label>
              <select value={REPEAT_OPTIONS.some(o => o.v === parseInt(form.repeatDays, 10)) ? parseInt(form.repeatDays, 10) : 'custom'} onChange={e => setForm({ ...form, repeatDays: e.target.value === 'custom' ? 10 : parseInt(e.target.value, 10) })} style={inputStyle}>
                {REPEAT_OPTIONS.map(o => <option key={o.v} value={o.v}>{o.l}</option>)}
                <option value="custom">كل عدد أيام مخصص</option>
              </select>
            </div>
            {!REPEAT_OPTIONS.some(o => o.v === parseInt(form.repeatDays, 10)) && (
              <div><label style={{ fontSize: '11px', color: T.muted }}>كل كم يوم</label><input type="number" min="1" value={form.repeatDays} onChange={e => setForm({ ...form, repeatDays: e.target.value })} style={inputStyle} /></div>
            )}
            <div style={{ gridColumn: '1 / -1' }}><label style={{ fontSize: '11px', color: T.muted }}>ملاحظة</label><input value={form.note} onChange={e => setForm({ ...form, note: e.target.value })} style={inputStyle} /></div>
          </div>
          <div style={{ display: 'flex', gap: '8px', marginTop: '12px' }}>
            <button onClick={save} style={btnStyle()}>💾 حفظ</button>
            <button onClick={() => { setShowForm(false); setEditId(null); }} style={btnStyle('#e5e9e7', '#333')}>إلغاء</button>
          </div>
        </div>
      )}

      {open.length === 0 && <Empty text="لا توجد مهام نشطة. أضف أول مهمة من الزر أعلاه أو اختر قالباً جاهزاً." />}
      {groups.map(g => g.items.length > 0 && (
        <div key={g.label}>
          <SectionTitle>{g.label} ({g.items.length})</SectionTitle>
          <div style={{ display: 'grid', gap: '8px' }}>
            {g.items.map(({ t, d }) => (
              <div key={t.id} style={{ ...cardStyle, padding: '12px', borderRight: `5px solid ${g.color}`, display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
                <div style={{ flex: 1, minWidth: '180px' }}>
                  <div style={{ fontWeight: 'bold', color: T.dark }}>{t.title}</div>
                  <div style={{ fontSize: '12px', color: T.muted, marginTop: '2px' }}>
                    {t.category} · {targetLabel(t.target)} · {fmtDate(pd(t.due))} {t.repeatDays > 0 ? `· يتكرر كل ${t.repeatDays} يوم` : ''}
                  </div>
                  {t.note && <div style={{ fontSize: '12px', color: '#555', marginTop: '2px' }}>{t.note}</div>}
                </div>
                <b style={{ color: g.color, fontSize: '13px', whiteSpace: 'nowrap' }}>{d < 0 ? `متأخر ${-d} يوم` : d === 0 ? 'اليوم' : `بعد ${d} يوم`}</b>
                <button onClick={() => done(t)} style={btnStyle('#2e9e5b')}>✅ تم</button>
                <button onClick={() => { setForm({ title: t.title, category: t.category, target: t.target, due: t.due, repeatDays: t.repeatDays, note: t.note || '' }); setEditId(t.id); setShowForm(true); window.scrollTo(0, 0); }} style={btnStyle('#e8f0ec', T.primary)}>✏️</button>
                <button onClick={() => remove(t)} style={btnStyle('#fdecea', T.red)}>🗑️</button>
              </div>
            ))}
          </div>
        </div>
      ))}
      {finished.length > 0 && (
        <div>
          <SectionTitle>✔️ منتهية ({finished.length})</SectionTitle>
          {finished.slice(-10).reverse().map(t => (
            <div key={t.id} style={{ ...cardStyle, padding: '10px 12px', marginBottom: '6px', display: 'flex', justifyContent: 'space-between', fontSize: '13px', color: T.muted }}>
              <span>{t.title} ({targetLabel(t.target)})</span>
              <span>أُنجزت {fmtDate(pd((t.history || [])[(t.history || []).length - 1] ? t.history[t.history.length - 1].date : t.due))} <button onClick={() => remove(t)} style={{ background: 'none', border: 'none', cursor: 'pointer' }}>🗑️</button></span>
            </div>
          ))}
        </div>
      )}
    </PageShell>
  );
};

// ============================================================
// ===== حاسبة العليقة والتسمين =====
// ============================================================
const FEEDCALC_DEFAULT = {
  heads: 20,
  lines: [
    { id: 'l1', name: 'شعير', kg: 0.6, price: 1.4 },
    { id: 'l2', name: 'برسيم', kg: 0.5, price: 1.2 },
    { id: 'l3', name: 'مكعب', kg: 0.3, price: 1.6 }
  ],
  startW: 25, targetW: 45, gainG: 200, buyPrice: 450, sellPerKg: 32, extra: 0.3
};

const FeedCalcPage = ({ userId, onClose }) => {
  const [c, setC] = useFarmData(userId, 'feedCalc', FEEDCALC_DEFAULT);
  const num = (v) => parseFloat(v) || 0;
  const lines = c.lines || [];
  const perHead = lines.reduce((s, l) => s + num(l.kg) * num(l.price), 0) + num(c.extra);
  const kgPerHead = lines.reduce((s, l) => s + num(l.kg), 0);
  const days = num(c.gainG) > 0 ? Math.ceil(((num(c.targetW) - num(c.startW)) * 1000) / num(c.gainG)) : 0;
  const feedTotal = perHead * days;
  const costHead = num(c.buyPrice) + feedTotal;
  const revenue = num(c.targetW) * num(c.sellPerKg);
  const profit = revenue - costHead;
  const costPerKgGain = num(c.targetW) > num(c.startW) ? feedTotal / (num(c.targetW) - num(c.startW)) : 0;
  const dm = ((num(c.startW) + num(c.targetW)) / 2) * 0.035;
  const upd = (patch) => setC({ ...c, ...patch });
  const updLine = (id, patch) => upd({ lines: lines.map(l => l.id === id ? { ...l, ...patch } : l) });
  const fmt2 = (n) => (Math.round(n * 100) / 100).toLocaleString('en-US');

  return (
    <PageShell title="حاسبة العليقة والتسمين" icon="🧮" subtitle="تكلفة العلف اليومية وربحية التسمين (تُحفظ وتتزامن)" onClose={onClose} accent="#6b4f12">
      <SectionTitle>1) تكلفة العليقة اليومية للرأس</SectionTitle>
      <div style={{ ...cardStyle, padding: '14px' }}>
        {lines.map(l => (
          <div key={l.id} style={{ display: 'grid', gridTemplateColumns: '1.4fr 1fr 1fr auto', gap: '8px', marginBottom: '8px', alignItems: 'end' }}>
            <div><label style={{ fontSize: '11px', color: T.muted }}>العلف</label><input value={l.name} onChange={e => updLine(l.id, { name: e.target.value })} style={inputStyle} /></div>
            <div><label style={{ fontSize: '11px', color: T.muted }}>كجم / رأس / يوم</label><input type="number" step="0.05" value={l.kg} onChange={e => updLine(l.id, { kg: e.target.value })} style={inputStyle} /></div>
            <div><label style={{ fontSize: '11px', color: T.muted }}>سعر الكجم (ريال)</label><input type="number" step="0.05" value={l.price} onChange={e => updLine(l.id, { price: e.target.value })} style={inputStyle} /></div>
            <button onClick={() => upd({ lines: lines.filter(x => x.id !== l.id) })} style={btnStyle('#fdecea', T.red)}>✕</button>
          </div>
        ))}
        <button onClick={() => upd({ lines: [...lines, { id: `l${Date.now()}`, name: '', kg: 0, price: 0 }] })} style={btnStyle(T.soft, T.primary)}>➕ إضافة علف</button>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '10px', marginTop: '12px' }}>
          <div><label style={{ fontSize: '11px', color: T.muted }}>مصاريف أخرى يومية / رأس (ماء، أدوية)</label><input type="number" step="0.05" value={c.extra} onChange={e => upd({ extra: e.target.value })} style={inputStyle} /></div>
          <div><label style={{ fontSize: '11px', color: T.muted }}>عدد الرؤوس</label><input type="number" value={c.heads} onChange={e => upd({ heads: e.target.value })} style={inputStyle} /></div>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: '10px', marginTop: '12px' }}>
          <Stat label="كمية العلف / رأس / يوم" value={`${fmt2(kgPerHead)} كجم`} color={T.primary} />
          <Stat label="تكلفة الرأس يومياً" value={fmt2(perHead)} color="#e67e22" sub="ريال" />
          <Stat label="تكلفة القطيع يومياً" value={fmt2(perHead * num(c.heads))} color={T.blue} sub="ريال" />
          <Stat label="تكلفة القطيع شهرياً" value={fmt2(perHead * num(c.heads) * 30)} color={T.purple} sub="ريال" />
        </div>
      </div>

      <SectionTitle>2) ربحية التسمين</SectionTitle>
      <div style={{ ...cardStyle, padding: '14px' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: '10px' }}>
          <div><label style={{ fontSize: '11px', color: T.muted }}>وزن البداية (كجم)</label><input type="number" value={c.startW} onChange={e => upd({ startW: e.target.value })} style={inputStyle} /></div>
          <div><label style={{ fontSize: '11px', color: T.muted }}>الوزن المستهدف (كجم)</label><input type="number" value={c.targetW} onChange={e => upd({ targetW: e.target.value })} style={inputStyle} /></div>
          <div><label style={{ fontSize: '11px', color: T.muted }}>الزيادة اليومية (جرام)</label><input type="number" value={c.gainG} onChange={e => upd({ gainG: e.target.value })} style={inputStyle} /></div>
          <div><label style={{ fontSize: '11px', color: T.muted }}>سعر شراء / تكلفة الرأس</label><input type="number" value={c.buyPrice} onChange={e => upd({ buyPrice: e.target.value })} style={inputStyle} /></div>
          <div><label style={{ fontSize: '11px', color: T.muted }}>سعر بيع الكيلو القائم</label><input type="number" value={c.sellPerKg} onChange={e => upd({ sellPerKg: e.target.value })} style={inputStyle} /></div>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: '10px', marginTop: '12px' }}>
          <Stat label="مدة التسمين" value={`${days} يوم`} color={T.primary} />
          <Stat label="تكلفة العلف للرأس" value={fmt2(feedTotal)} color="#e67e22" sub="ريال" />
          <Stat label="إجمالي تكلفة الرأس" value={fmt2(costHead)} color={T.blue} sub="ريال" />
          <Stat label="سعر البيع المتوقع" value={fmt2(revenue)} color="#2e9e5b" sub="ريال" />
          <Stat label="ربح الرأس" value={fmt2(profit)} color={profit >= 0 ? '#2e9e5b' : T.red} sub={`${fmt2(profit * num(c.heads))} ريال للقطيع`} />
          <Stat label="تكلفة علف كل كجم زيادة" value={fmt2(costPerKgGain)} color={T.purple} sub="ريال" />
        </div>
        <div style={{ fontSize: '12px', color: T.muted, marginTop: '10px', lineHeight: 1.8 }}>
          مرجع تقريبي: احتياج المادة الجافة نحو 3 إلى 4% من وزن الجسم، أي حوالي {fmt2(dm)} كجم مادة جافة يومياً عند متوسط الوزن. الأرقام الافتراضية تقديرية، عدّلها حسب أسعارك الفعلية.
        </div>
      </div>
    </PageShell>
  );
};

// ============================================================
// ===== لوحة القطيع الذكية: الحمل، بطاقات الأوسمة، الفلاتر =====
// ============================================================

const GESTATION_DAYS = 150;      // مدة الحمل للضأن والماعز تقريباً
const NEAR_BIRTH_DAYS = 10;      // قريبة الولادة: باقٍ 10 أيام أو أقل
const FARM_LAT = 26.43;          // الدمام
const FARM_LON = 50.10;

const speciesShort = (t) => (t === 'sheep' ? 'ضأن' : t === 'goat' ? 'ماعز' : t);

// فئة العمر التقديرية حسب الأسنان (من تاريخ الميلاد)
const ageClassOf = (birthDate) => {
  const p = ageParts(birthDate, todayStart());
  if (!p || p.totalDays < 0) return '-';
  const m = p.months;
  if (m < 4) return 'مولود';
  if (m < 6) return 'فطيم';
  if (m < 12) return 'جذع';
  if (m < 24) return 'ثني';
  if (m < 36) return 'رباع';
  if (m < 48) return 'سديس';
  return 'جامع';
};

// حالة الحمل لحيوان واحد
const pregInfo = (a) => {
  if (!a || a.gender !== 'female' || !a.pregDate) return null;
  const start = pd(a.pregDate);
  if (!start) return null;
  const t = todayStart();
  const days = daysBetween(start, t);
  const due = new Date(start.getTime() + GESTATION_DAYS * 86400000);
  const left = daysBetween(t, due);
  return { days, due, left, near: left <= NEAR_BIRTH_DAYS && left >= 0, overdue: left < 0 };
};

const stripAnimal = (a) => {
  const { id, type, ...rest } = a;
  return rest;
};

// بطاقة الحيوان بشكل الوسم المعلّق
const HerdTagCard = ({ a, color, selected, selectMode, onClick }) => {
  const pi = pregInfo(a);
  const hex = color ? color.hex : '#cfd8d3';
  const light = hexLight(hex);
  let status = null;
  if (pi) {
    status = pi.overdue
      ? { txt: `تجاوزت الموعد ${-pi.left} يوم`, bg: '#fdecea', fg: T.red }
      : pi.near
        ? { txt: `تلد خلال ${pi.left} يوم`, bg: '#fff3df', fg: '#b86b00' }
        : { txt: `حامل منذ (${pi.days}) يوم`, bg: '#f3edfa', fg: T.purple };
  } else if (a.fattening) {
    status = { txt: 'تسمين', bg: '#eef5f1', fg: T.primary };
  } else if (a.healthStatus === 'sick') {
    status = { txt: 'مريض', bg: '#fdecea', fg: T.red };
  }
  return (
    <div onClick={onClick} style={{ ...cardStyle, cursor: 'pointer', overflow: 'hidden', textAlign: 'center', position: 'relative', border: selected ? `2px solid ${T.dark}` : cardStyle.border, background: selected ? '#f4faf7' : 'white' }}>
      <div style={{ height: '30px', background: hex, borderBottom: light ? '1px solid #d9e2dd' : 'none', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <span style={{ width: '13px', height: '13px', borderRadius: '50%', background: '#fff', border: `3px solid ${pi && (pi.near || pi.overdue) ? T.red : '#9aa6a0'}` }} />
      </div>
      {selectMode && (
        <span style={{ position: 'absolute', top: '6px', right: '6px', width: '20px', height: '20px', borderRadius: '6px', background: selected ? T.dark : 'white', border: '2px solid #9aa6a0', color: 'white', fontSize: '13px', lineHeight: '16px' }}>{selected ? '✓' : ''}</span>
      )}
      <div style={{ padding: '8px 6px 10px' }}>
        <div style={{ fontSize: '26px', fontWeight: 900, color: T.dark, lineHeight: 1.1 }}>{a.tagNo || a.number || '؟'}</div>
        <div style={{ fontSize: '12px', color: T.text, marginTop: '4px', lineHeight: 1.6 }}>
          {a.breed ? a.breed : speciesShort(a.type)}<br />
          {a.gender === 'male' ? '♂ ذكر' : '♀ أنثى'}<br />
          {ageClassOf(a.birthDate)}
        </div>
        {status && <div style={{ marginTop: '6px', background: status.bg, color: status.fg, fontSize: '11px', fontWeight: 'bold', borderRadius: '8px', padding: '3px 4px' }}>{status.txt}</div>}
      </div>
    </div>
  );
};

// شريط الطقس (Open-Meteo مجاني وبدون مفتاح)
const useFarmWeather = () => {
  const [w, setW] = useState(null);
  useEffect(() => {
    let alive = true;
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${FARM_LAT}&longitude=${FARM_LON}&current=temperature_2m,relative_humidity_2m&daily=temperature_2m_max,temperature_2m_min&timezone=Asia%2FRiyadh&forecast_days=2`;
    fetch(url).then(r => r.json()).then(d => {
      if (!alive || !d || !d.daily) return;
      setW({
        now: d.current ? Math.round(d.current.temperature_2m) : null,
        hum: d.current ? d.current.relative_humidity_2m : null,
        max: Math.round(d.daily.temperature_2m_max[0]),
        min: Math.round(d.daily.temperature_2m_min[0]),
        tMin: d.daily.temperature_2m_min[1] != null ? Math.round(d.daily.temperature_2m_min[1]) : null
      });
    }).catch(() => {});
    return () => { alive = false; };
  }, []);
  return w;
};

const weatherAdvice = (w) => {
  if (!w) return null;
  const minLow = Math.min(w.min, w.tMin == null ? w.min : w.tMin);
  if (w.max >= 45) return { icon: '🔥', bg: '#fdecea', fg: '#a3261f', txt: 'حرارة شديدة: ظلّل الحلال وضاعف الماء البارد، وتجنب النقل والتحميل وقت الظهر.' };
  if (w.max >= 40) return { icon: '☀️', bg: '#fff3df', fg: '#9a5b12', txt: 'جو حار: تأكد من توفر ماء كافٍ ونظيف وظل لكل الحلال.' };
  if (minLow <= 8) return { icon: '🥶', bg: '#e8f1fb', fg: '#1f5c8f', txt: 'برد الليل شديد: أدخل المواليد والقريبات من الولادة للحظيرة وسد التيارات الهوائية.' };
  if (minLow <= 13) return { icon: '🌙', bg: '#eef3f8', fg: '#33597a', txt: 'ليل بارد: انتبه للمواليد الصغار وتأكد أنها رضعت قبل الليل.' };
  return { icon: '🌤️', bg: '#eef5f1', fg: T.primary, txt: 'الجو معتدل اليوم.' };
};

const SmartHerdPage = ({ animals, settings, animalTypes, alertsCount, onSaveAnimal, onBirth, onNav, onClose }) => {
  const all = useMemo(() => flattenAnimals(animals), [animals]);
  const active = useMemo(() => all.filter(isActiveAnimal), [all]);
  const colors = (settings && settings.tagColors) || [];
  const weather = useFarmWeather();
  const advice = weatherAdvice(weather);

  const [species, setSpecies] = useState('all');
  const [cat, setCat] = useState('all');
  const [q, setQ] = useState('');
  const [listening, setListening] = useState(false);
  const [openId, setOpenId] = useState(null);
  const [selectMode, setSelectMode] = useState(false);
  const [picked, setPicked] = useState({});
  const [bulkDate, setBulkDate] = useState(toISO(new Date()));
  const [showBulkAdd, setShowBulkAdd] = useState(false);
  const [pregForm, setPregForm] = useState({ mode: 'date', date: toISO(new Date()), days: '' });
  const [ba, setBa] = useState({ type: 'sheep', colorId: '', from: '', to: '', gender: 'female', birthDate: '', breed: '', barn: '' });

  const types = useMemo(() => {
    const s = {};
    (animalTypes || []).forEach(t => { s[t] = true; });
    active.forEach(a => { s[a.type] = true; });
    return Object.keys(s);
  }, [animalTypes, active]);

  // ===== المؤشرات =====
  const stats = useMemo(() => {
    const t = todayStart();
    const yearStart = new Date(t.getFullYear(), 0, 1);
    const males = active.filter(a => a.gender === 'male').length;
    const females = active.length - males;
    const preg = active.filter(a => pregInfo(a));
    const near = preg.filter(a => { const p = pregInfo(a); return p.near || p.overdue; });
    const adultFemales = active.filter(a => a.gender === 'female' && (ageParts(a.birthDate, t) || { months: 0 }).months >= 8);
    let born = 0;
    let bornDead = 0;
    all.forEach(a => Object.values(a.births || {}).forEach(b => {
      const bd = pd(b.date);
      if (bd && bd >= yearStart) { born += parseInt(b.count, 10) || 0; bornDead += parseInt(b.deadCount, 10) || 0; }
    }));
    const deadYear = all.filter(a => a.status === 'dead' && pd(a.deathDate) && pd(a.deathDate) >= yearStart).length;
    const pct = (x, y) => (y > 0 ? Math.round((x / y) * 1000) / 10 : 0);
    return {
      total: active.length, males, females,
      malePct: pct(males, active.length), femalePct: pct(females, active.length),
      preg: preg.length, near: near.length, adultFemales: adultFemales.length,
      pregPct: pct(preg.length, adultFemales.length),
      born, bornDead, bornDeadPct: pct(bornDead, born),
      deadYear, mortPct: pct(deadYear, active.length + deadYear),
      sick: active.filter(a => a.healthStatus === 'sick').length,
      untagged: active.filter(a => !a.tagNo).length
    };
  }, [active, all]);

  // ===== أمور تحتاج انتباهك اليوم =====
  const attention = useMemo(() => {
    const out = [];
    const nearList = active.filter(a => { const p = pregInfo(a); return p && p.near; }).sort((x, y) => pregInfo(x).left - pregInfo(y).left);
    const overList = active.filter(a => { const p = pregInfo(a); return p && p.overdue; });
    if (overList.length) out.push({ icon: '⚠️', color: T.red, txt: `${overList.length} تجاوزت موعد الولادة المتوقع: ${overList.slice(0, 6).map(a => a.tagNo || a.number).join('، ')}`, go: 'near' });
    if (nearList.length) out.push({ icon: '🤰', color: '#b86b00', txt: `${nearList.length} قريبة من الولادة: ${nearList.slice(0, 6).map(a => `${a.tagNo || a.number} (${pregInfo(a).left} يوم)`).join('، ')}`, go: 'near' });
    if (stats.sick) out.push({ icon: '🩺', color: T.red, txt: `${stats.sick} حيوان مسجل مريض`, go: 'sick' });
    if (stats.untagged) out.push({ icon: '🏷️', color: T.amber, txt: `${stats.untagged} حيوان بدون رقم وسم`, go: 'untagged' });
    if (advice && (weather.max >= 40 || Math.min(weather.min, weather.tMin == null ? 99 : weather.tMin) <= 13)) out.push({ icon: advice.icon, color: advice.fg, txt: advice.txt });
    if (alertsCount) out.push({ icon: '🚨', color: T.blue, txt: `${alertsCount} تنبيه في مركز التنبيهات`, nav: 'alerts' });
    return out;
  }, [active, stats, advice, weather, alertsCount]);

  const CATS = [
    { key: 'all', icon: '🐑', label: 'الكل' },
    { key: 'male', icon: '♂', label: 'ذكور' },
    { key: 'female', icon: '♀', label: 'إناث' },
    { key: 'preg', icon: '🤰', label: 'حوامل' },
    { key: 'near', icon: '⏳', label: 'قريبة الولادة' },
    { key: 'open', icon: '⭕', label: 'غير حامل' },
    { key: 'young', icon: '🍼', label: 'مواليد' },
    { key: 'fat', icon: '🌾', label: 'تسمين' },
    { key: 'sick', icon: '🩺', label: 'مرضى' },
    { key: 'untagged', icon: '🏷️', label: 'بدون وسم' }
  ];

  const matchCat = useCallback((a, k) => {
    const p = pregInfo(a);
    const months = (ageParts(a.birthDate, todayStart()) || { months: 0 }).months;
    switch (k) {
      case 'male': return a.gender === 'male';
      case 'female': return a.gender !== 'male';
      case 'preg': return !!p;
      case 'near': return !!p && (p.near || p.overdue);
      case 'open': return a.gender !== 'male' && !p && months >= 8;
      case 'young': return months < 4;
      case 'fat': return !!a.fattening;
      case 'sick': return a.healthStatus === 'sick';
      case 'untagged': return !a.tagNo;
      default: return true;
    }
  }, []);

  const bySpecies = useMemo(() => active.filter(a => species === 'all' || a.type === species), [active, species]);

  const list = useMemo(() => {
    const qq = q.trim();
    return bySpecies
      .filter(a => matchCat(a, cat))
      .filter(a => !qq || String(a.tagNo || '') === qq || String(a.number || '').indexOf(qq) !== -1)
      .sort((x, y) => {
        if (cat === 'near' || cat === 'preg') return pregInfo(x).left - pregInfo(y).left;
        return (parseInt(x.tagNo || x.number, 10) || 99999) - (parseInt(y.tagNo || y.number, 10) || 99999);
      });
  }, [bySpecies, cat, q, matchCat]);

  const catCount = (k) => bySpecies.filter(a => matchCat(a, k)).length;

  // ===== البحث الصوتي =====
  const SR = typeof window !== 'undefined' ? (window.SpeechRecognition || window.webkitSpeechRecognition) : null;
  const startVoice = () => {
    if (!SR) { alert('المتصفح لا يدعم البحث الصوتي. جرب Chrome.'); return; }
    const r = new SR();
    r.lang = 'ar-SA';
    r.interimResults = false;
    r.onresult = (e) => {
      const said = (e.results[0][0].transcript || '');
      const digits = said.replace(/[٠-٩]/g, d => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d))).replace(/[^0-9]/g, '');
      setQ(digits || said.trim());
    };
    r.onend = () => setListening(false);
    r.onerror = () => setListening(false);
    setListening(true);
    r.start();
  };

  // ===== حفظ =====
  const save = (a, patch) => onSaveAnimal(a.type, a.id, { ...stripAnimal(a), ...patch });
  const openAnimal = openId ? active.find(a => `${a.type}/${a.id}` === openId) : null;

  const savePreg = () => {
    if (!openAnimal) return;
    let start = null;
    if (pregForm.mode === 'date') start = pd(pregForm.date);
    else {
      const d = parseInt(pregForm.days, 10);
      if (d > 0 && d < GESTATION_DAYS + 30) start = new Date(todayStart().getTime() - d * 86400000);
    }
    if (!start) { alert('أدخل تاريخ التلقيح أو عدد أيام الحمل'); return; }
    save(openAnimal, { pregDate: toISO(start) });
  };

  const pickedList = active.filter(a => picked[`${a.type}/${a.id}`]);
  const togglePick = (a) => setPicked(p => ({ ...p, [`${a.type}/${a.id}`]: !p[`${a.type}/${a.id}`] }));
  const bulkApply = (patchFn, label) => {
    if (!pickedList.length) { alert('اختر حيوانات أولاً'); return; }
    if (!window.confirm(`${label} لعدد ${pickedList.length} حيوان؟`)) return;
    pickedList.forEach(a => { const patch = patchFn(a); if (patch) save(a, patch); });
    setPicked({});
    setSelectMode(false);
  };

  // ===== الإضافة الجماعية بالتسلسل =====
  const baColors = colors.filter(c => !c.species || c.species === ba.type);
  const baColor = findTagColor(colors, ba.colorId) || baColors[0] || null;
  const baPlan = useMemo(() => {
    const f = parseInt(ba.from, 10);
    const t = parseInt(ba.to, 10);
    if (!f || !t || t < f || t - f > 300) return null;
    const taken = baColor ? (takenTagMap(all)[baColor.id] || {}) : {};
    const nums = {};
    active.filter(a => a.type === ba.type).forEach(a => { nums[String(a.number)] = true; });
    const add = [];
    const skip = [];
    for (let n = f; n <= t; n++) {
      if (taken[String(n)] || nums[String(n)]) skip.push(n); else add.push(n);
    }
    return { add, skip };
  }, [ba, baColor, all, active]);

  const runBulkAdd = () => {
    if (!baPlan || !baPlan.add.length) { alert('لا توجد أرقام جديدة للإضافة'); return; }
    if (!window.confirm(`سيتم إضافة ${baPlan.add.length} رأس (${speciesShort(ba.type)}) من ${baPlan.add[0]} إلى ${baPlan.add[baPlan.add.length - 1]}${baPlan.skip.length ? `، وتخطي ${baPlan.skip.length} رقم مستخدم` : ''}. متابعة؟`)) return;
    const stamp = Date.now();
    baPlan.add.forEach(n => {
      onSaveAnimal(ba.type, `${ba.type}-${stamp}-${n}`, {
        ...EMPTY_FORM, number: String(n), gender: ba.gender, birthDate: ba.birthDate || '',
        tagColor: baColor ? baColor.id : '', tagNo: baColor ? String(n) : '', breed: ba.breed, barn: ba.barn
      });
    });
    setShowBulkAdd(false);
    setBa(p => ({ ...p, from: '', to: '' }));
    alert(`✓ تمت إضافة ${baPlan.add.length} رأس`);
  };

  const chip = (on) => ({ flexShrink: 0, padding: '8px 14px', borderRadius: '20px', cursor: 'pointer', fontWeight: 'bold', fontSize: '13px', border: on ? `2px solid ${T.primary}` : '2px solid #dbe7e0', background: on ? T.primary : 'white', color: on ? 'white' : T.text });
  const lbl = { fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '4px', color: T.dark };

  return (
    <PageShell title="لوحة القطيع الذكية" icon="🐑" subtitle="الحمل والولادات · بطاقات الأوسمة · فلاتر سريعة · طقس المزرعة" onClose={onClose}>
      {advice && (
        <div style={{ ...cardStyle, background: advice.bg, border: 'none', padding: '12px 14px', display: 'flex', gap: '12px', alignItems: 'center', marginBottom: '12px' }}>
          <span style={{ fontSize: '30px' }}>{advice.icon}</span>
          <div style={{ flex: 1, color: advice.fg, fontSize: '13px', fontWeight: 'bold', lineHeight: 1.6 }}>
            {advice.txt}
            <div style={{ fontWeight: 'normal', fontSize: '12px', opacity: 0.85 }}>الآن {weather.now}° · العظمى {weather.max}° · الصغرى {weather.min}°{weather.hum != null ? ` · الرطوبة ${weather.hum}%` : ''}</div>
          </div>
        </div>
      )}

      {/* المؤشرات */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gap: '10px' }}>
        <Stat label="إجمالي الحلال" value={stats.total} sub={types.map(t => `${speciesShort(t)} ${active.filter(a => a.type === t).length}`).join(' · ')} onClick={() => setCat('all')} />
        <Stat label="الذكور / الإناث" value={`${stats.males} / ${stats.females}`} color={T.blue} sub={`${stats.malePct}% ذكور · ${stats.femalePct}% إناث`} />
        <Stat label="الحوامل" value={stats.preg} color={T.purple} sub={`${stats.pregPct}% من الإناث البالغة`} onClick={() => setCat('preg')} />
        <Stat label="قريبة الولادة" value={stats.near} color="#b86b00" sub={`خلال ${NEAR_BIRTH_DAYS} أيام أو متأخرة`} onClick={() => setCat('near')} />
        <Stat label="مواليد هذه السنة" value={stats.born} color={T.primary} sub={`نافق عند الولادة ${stats.bornDead} (${stats.bornDeadPct}%)`} />
        <Stat label="نسبة النفوق السنوية" value={`${stats.mortPct}%`} color={T.red} sub={`${stats.deadYear} رأس هذه السنة`} />
      </div>

      {/* أمور تحتاج انتباهك */}
      <SectionTitle>🧠 أمور تحتاج انتباهك اليوم ({attention.length})</SectionTitle>
      {attention.length === 0 ? <Empty text="✓ لا يوجد ما يحتاج انتباهك اليوم" /> : (
        <div style={{ ...cardStyle, padding: '6px 12px' }}>
          {attention.map((x, i) => (
            <div key={i} onClick={() => { if (x.go) setCat(x.go); if (x.nav) onNav(x.nav); }} style={{ display: 'flex', gap: '10px', alignItems: 'flex-start', padding: '9px 0', borderBottom: i < attention.length - 1 ? '1px solid #eef2f0' : 'none', cursor: x.go || x.nav ? 'pointer' : 'default' }}>
              <span style={{ fontSize: '18px' }}>{x.icon}</span>
              <span style={{ fontSize: '13px', color: x.color, fontWeight: 'bold', lineHeight: 1.6 }}>{x.txt}</span>
            </div>
          ))}
        </div>
      )}

      {/* أدوات */}
      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginTop: '16px' }}>
        <button onClick={() => setShowBulkAdd(true)} style={btnStyle(T.primary)}>➕ إضافة جماعية بالتسلسل</button>
        <button onClick={() => { setSelectMode(s => !s); setPicked({}); }} style={btnStyle(selectMode ? T.dark : '#e7efeb', selectMode ? 'white' : T.dark)}>{selectMode ? '✕ إنهاء التحديد' : '☑️ تحديد متعدد'}</button>
      </div>

      {selectMode && (
        <div style={{ ...cardStyle, padding: '12px', marginTop: '10px', background: '#f7fbf9' }}>
          <div style={{ fontSize: '13px', fontWeight: 'bold', color: T.dark, marginBottom: '8px' }}>المحدد: {pickedList.length} · <span onClick={() => { const p = {}; list.forEach(a => { p[`${a.type}/${a.id}`] = true; }); setPicked(p); }} style={{ color: T.blue, cursor: 'pointer' }}>تحديد كل المعروض ({list.length})</span></div>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
            <input type="date" value={bulkDate} onChange={e => setBulkDate(e.target.value)} style={{ ...inputStyle, width: 'auto' }} />
            <button onClick={() => bulkApply(a => (a.gender === 'male' ? null : { pregDate: bulkDate }), `تسجيل تلقيح بتاريخ ${fmtDate(bulkDate)} (للإناث فقط)`)} style={btnStyle(T.purple)}>🤰 تسجيل تلقيح</button>
            <button onClick={() => bulkApply(() => ({ pregDate: '' }), 'إلغاء الحمل')} style={btnStyle('#8a9a92')}>إلغاء الحمل</button>
            <button onClick={() => bulkApply(() => ({ fattening: true }), 'تحويل للتسمين')} style={btnStyle(T.amber)}>🌾 تسمين</button>
            <button onClick={() => bulkApply(() => ({ fattening: false }), 'إلغاء التسمين')} style={btnStyle('#8a9a92')}>إلغاء التسمين</button>
          </div>
        </div>
      )}

      {/* الفلاتر */}
      <SectionTitle>📋 القطيع ({list.length})</SectionTitle>
      <div style={{ display: 'flex', gap: '8px', overflowX: 'auto', paddingBottom: '6px' }}>
        <button onClick={() => setSpecies('all')} style={chip(species === 'all')}>الكل</button>
        {types.map(t => <button key={t} onClick={() => setSpecies(t)} style={chip(species === t)}>{typeLabel(t)}</button>)}
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(96px, 1fr))', gap: '8px', margin: '8px 0 12px' }}>
        {CATS.map(c => (
          <div key={c.key} onClick={() => setCat(c.key)} style={{ ...cardStyle, padding: '10px 4px', textAlign: 'center', cursor: 'pointer', border: cat === c.key ? `2px solid ${T.primary}` : cardStyle.border, background: cat === c.key ? T.soft : 'white' }}>
            <div style={{ fontSize: '20px' }}>{c.icon}</div>
            <div style={{ fontSize: '12px', fontWeight: 'bold', color: T.dark }}>{c.label}</div>
            <div style={{ fontSize: '11px', color: T.muted }}>{catCount(c.key)}</div>
          </div>
        ))}
      </div>
      <div style={{ display: 'flex', gap: '8px', marginBottom: '12px' }}>
        <input value={q} onChange={e => setQ(e.target.value)} inputMode="numeric" placeholder="ابحث برقم الوسم أو الرقم..." style={{ ...inputStyle, flex: 1 }} />
        <button onClick={startVoice} title="بحث بالصوت" style={{ ...btnStyle(listening ? T.red : T.dark), padding: '9px 14px', fontSize: '16px' }}>{listening ? '⏺' : '🎤'}</button>
      </div>

      {list.length === 0 ? <Empty text="لا توجد حيوانات في هذا الفلتر" /> : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(112px, 1fr))', gap: '10px' }}>
          {list.map(a => (
            <HerdTagCard key={`${a.type}/${a.id}`} a={a} color={findTagColor(colors, a.tagColor) || defaultTagColorFor(colors, a.type)} selectMode={selectMode} selected={!!picked[`${a.type}/${a.id}`]}
              onClick={() => { if (selectMode) togglePick(a); else { setOpenId(`${a.type}/${a.id}`); setPregForm({ mode: 'date', date: toISO(new Date()), days: '' }); } }} />
          ))}
        </div>
      )}

      {/* تفاصيل حيوان */}
      {openAnimal && (() => {
        const a = openAnimal;
        const pi = pregInfo(a);
        const col = findTagColor(colors, a.tagColor) || defaultTagColorFor(colors, a.type);
        const age = ageParts(a.birthDate, todayStart());
        const births = Object.values(a.births || {}).sort((x, y) => String(y.date).localeCompare(String(x.date)));
        return (
          <div onClick={() => setOpenId(null)} style={{ position: 'fixed', inset: 0, background: 'rgba(10,30,24,0.6)', zIndex: 1300, display: 'flex', alignItems: 'flex-end', justifyContent: 'center' }}>
            <div onClick={e => e.stopPropagation()} style={{ background: 'white', width: '100%', maxWidth: '520px', maxHeight: '88vh', overflowY: 'auto', borderRadius: '18px 18px 0 0', padding: '16px', direction: 'rtl' }}>
              <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                <EarTag color={col} no={a.tagNo || a.number} width={60} mark={a.gender === 'male' ? '♂' : '♀'} ghost={!col} />
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: '18px', fontWeight: 900, color: T.dark }}>رقم {a.number}{a.breed ? ` · ${a.breed}` : ''}</div>
                  <div style={{ fontSize: '13px', color: T.muted, lineHeight: 1.7 }}>
                    {typeLabel(a.type)} · {a.gender === 'male' ? 'ذكر' : 'أنثى'} · {ageClassOf(a.birthDate)}<br />
                    العمر: {a.birthDate ? ageText(age) : 'غير مسجل'}{a.motherNumber ? ` · الأم ${a.motherNumber}` : ''}{a.barn ? ` · ${a.barn}` : ''}
                  </div>
                </div>
                <button onClick={() => setOpenId(null)} style={{ ...btnStyle('#eef2f0', T.dark), padding: '6px 12px' }}>✕</button>
              </div>

              {a.gender !== 'male' && (
                <div style={{ marginTop: '14px', background: '#f7f3fb', borderRadius: '12px', padding: '12px' }}>
                  <div style={{ fontWeight: 'bold', color: T.purple, marginBottom: '8px' }}>🤰 الحمل</div>
                  {pi ? (
                    <div style={{ fontSize: '13px', lineHeight: 1.9, color: T.text }}>
                      حامل منذ <b>{pi.days}</b> يوم (من {fmtDate(a.pregDate)})<br />
                      الولادة المتوقعة: <b>{fmtDate(pi.due)}</b> {pi.overdue ? <b style={{ color: T.red }}>· متأخرة {-pi.left} يوم</b> : <span>· باقي <b>{pi.left}</b> يوم</span>}
                      <Bar value={Math.min(pi.days, GESTATION_DAYS)} max={GESTATION_DAYS} color={pi.overdue ? T.red : pi.near ? T.amber : T.purple} />
                      <div style={{ display: 'flex', gap: '8px', marginTop: '10px', flexWrap: 'wrap' }}>
                        <button onClick={() => { setOpenId(null); onBirth(a); }} style={btnStyle(T.primary)}>🐣 ولدت: سجل الولادة</button>
                        <button onClick={() => { if (window.confirm('إلغاء الحمل (إجهاض أو تشخيص خاطئ)؟')) save(a, { pregDate: '' }); }} style={btnStyle('#8a9a92')}>إلغاء الحمل</button>
                      </div>
                    </div>
                  ) : (
                    <div>
                      <div style={{ display: 'flex', gap: '6px', marginBottom: '8px' }}>
                        <button onClick={() => setPregForm(p => ({ ...p, mode: 'date' }))} style={chip(pregForm.mode === 'date')}>تاريخ التلقيح</button>
                        <button onClick={() => setPregForm(p => ({ ...p, mode: 'days' }))} style={chip(pregForm.mode === 'days')}>حامل منذ (أيام)</button>
                      </div>
                      {pregForm.mode === 'date'
                        ? <input type="date" value={pregForm.date} onChange={e => setPregForm(p => ({ ...p, date: e.target.value }))} style={inputStyle} />
                        : <input type="number" inputMode="numeric" placeholder="مثال: 60 (حسب السونار)" value={pregForm.days} onChange={e => setPregForm(p => ({ ...p, days: e.target.value }))} style={inputStyle} />}
                      <button onClick={savePreg} style={{ ...btnStyle(T.purple), marginTop: '8px', width: '100%' }}>تسجيل الحمل</button>
                    </div>
                  )}
                </div>
              )}

              <div style={{ display: 'flex', gap: '8px', marginTop: '12px', flexWrap: 'wrap' }}>
                <button onClick={() => save(a, { fattening: !a.fattening })} style={btnStyle(a.fattening ? '#8a9a92' : T.amber)}>{a.fattening ? 'إلغاء التسمين' : '🌾 تحويل للتسمين'}</button>
                <button onClick={() => save(a, { healthStatus: a.healthStatus === 'sick' ? 'healthy' : 'sick' })} style={btnStyle(a.healthStatus === 'sick' ? T.primary : T.red)}>{a.healthStatus === 'sick' ? '✓ تعافى' : '🩺 مريض'}</button>
              </div>

              {a.gender !== 'male' && (
                <div style={{ marginTop: '14px' }}>
                  <div style={{ fontWeight: 'bold', color: T.dark, marginBottom: '6px' }}>سجل الولادات ({births.length}) · إجمالي المواليد {a.offspringCount || 0}</div>
                  {births.length === 0 ? <div style={{ fontSize: '12px', color: T.muted }}>لا توجد ولادات مسجلة</div> : births.slice(0, 8).map((b, i) => (
                    <div key={i} style={{ fontSize: '12px', padding: '6px 0', borderBottom: '1px solid #eef2f0', color: T.text }}>
                      {fmtDate(b.date)} · {b.count} {parseInt(b.count, 10) > 1 ? '(توأم)' : ''}{parseInt(b.deadCount, 10) > 0 ? ` · نافق ${b.deadCount}` : ''}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        );
      })()}

      {/* نافذة الإضافة الجماعية */}
      {showBulkAdd && (
        <div onClick={() => setShowBulkAdd(false)} style={{ position: 'fixed', inset: 0, background: 'rgba(10,30,24,0.6)', zIndex: 1300, display: 'flex', alignItems: 'flex-start', justifyContent: 'center', padding: '12px', overflowY: 'auto' }}>
          <div onClick={e => e.stopPropagation()} style={{ background: 'white', width: '100%', maxWidth: '460px', borderRadius: '16px', padding: '16px', direction: 'rtl', margin: 'auto' }}>
            <div style={{ fontSize: '17px', fontWeight: 900, color: T.dark, marginBottom: '12px' }}>➕ إضافة جماعية بالتسلسل</div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
              <div><label style={lbl}>النوع</label>
                <select value={ba.type} onChange={e => setBa(p => ({ ...p, type: e.target.value, colorId: '' }))} style={inputStyle}>
                  {types.map(t => <option key={t} value={t}>{typeLabel(t)}</option>)}
                </select></div>
              <div><label style={lbl}>لون الوسم</label>
                <select value={baColor ? baColor.id : ''} onChange={e => setBa(p => ({ ...p, colorId: e.target.value }))} style={inputStyle}>
                  {baColors.length === 0 && <option value="">بدون</option>}
                  {baColors.map(c => <option key={c.id} value={c.id}>{c.name} ({c.from}-{c.to})</option>)}
                </select></div>
              <div><label style={lbl}>من رقم</label><input type="number" inputMode="numeric" value={ba.from} onChange={e => setBa(p => ({ ...p, from: e.target.value }))} style={inputStyle} /></div>
              <div><label style={lbl}>إلى رقم</label><input type="number" inputMode="numeric" value={ba.to} onChange={e => setBa(p => ({ ...p, to: e.target.value }))} style={inputStyle} /></div>
              <div><label style={lbl}>الجنس</label>
                <select value={ba.gender} onChange={e => setBa(p => ({ ...p, gender: e.target.value }))} style={inputStyle}>
                  <option value="female">أنثى</option><option value="male">ذكر</option>
                </select></div>
              <div><label style={lbl}>تاريخ الميلاد (تقريبي)</label><input type="date" value={ba.birthDate} onChange={e => setBa(p => ({ ...p, birthDate: e.target.value }))} style={inputStyle} /></div>
              <div><label style={lbl}>السلالة (اختياري)</label><input value={ba.breed} placeholder="نعيمي، نجدي، عارضي..." onChange={e => setBa(p => ({ ...p, breed: e.target.value }))} style={inputStyle} /></div>
              <div><label style={lbl}>الحظيرة (اختياري)</label><input value={ba.barn} onChange={e => setBa(p => ({ ...p, barn: e.target.value }))} style={inputStyle} /></div>
            </div>
            {baPlan && (
              <div style={{ marginTop: '12px', background: T.soft, borderRadius: '10px', padding: '10px', fontSize: '13px', lineHeight: 1.7 }}>
                سيُضاف <b>{baPlan.add.length}</b> رأس{baPlan.skip.length ? <span> · يُتخطى <b>{baPlan.skip.length}</b> رقم مستخدم ({baPlan.skip.slice(0, 10).join('، ')}{baPlan.skip.length > 10 ? '...' : ''})</span> : ''}
              </div>
            )}
            <div style={{ display: 'flex', gap: '8px', marginTop: '14px' }}>
              <button onClick={runBulkAdd} style={{ ...btnStyle(T.primary), flex: 1 }}>إضافة</button>
              <button onClick={() => setShowBulkAdd(false)} style={{ ...btnStyle('#e7efeb', T.dark), flex: 1 }}>إلغاء</button>
            </div>
          </div>
        </div>
      )}
    </PageShell>
  );
};

const App = () => {
  const isMobile = useIsMobile();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [user, setUser] = useState(null);
  const [selectedAnimalType, setSelectedAnimalType] = useState(null);
  const [showDashboard, setShowDashboard] = useState(true);
  const [loginData, setLoginData] = useState({ email: '', password: '' });
  const [showChangePassword, setShowChangePassword] = useState(false);
  const [passwordData, setPasswordData] = useState({ old: '', new: '', confirm: '' });
  const [passwordError, setPasswordError] = useState('');
  const [animalTypes, setAnimalTypes] = useState(['sheep', 'goat']);
  const [showModal, setShowModal] = useState(false);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [selectedAnimal, setSelectedAnimal] = useState(null);
  const [editingId, setEditingId] = useState(null);
  // ✅ مصدر واحد للبيانات - Firebase فقط
  const [animals, setAnimals] = useState({});
  const allAnimalsFlat = useMemo(() => flattenAnimals(animals), [animals]);
  const [firebaseReady, setFirebaseReady] = useState(false);
  const [showAddType, setShowAddType] = useState(false);
  const [newTypeName, setNewTypeName] = useState('');
  const [editingType, setEditingType] = useState(null);
  const [editTypeName, setEditTypeName] = useState('');
  const [loginError, setLoginError] = useState('');
  const [showAdminPanel, setShowAdminPanel] = useState(false);
  const [showAgeReport, setShowAgeReport] = useState(false);
  const [ageReportTab, setAgeReportTab] = useState('list'); // list | lastbirth
  const [ageReportFilter, setAgeReportFilter] = useState({ type: 'all', minYears: 5, minMonths: 0 });
  const [showNumbersReport, setShowNumbersReport] = useState(false);
  const [numbersReportType, setNumbersReportType] = useState('all');
  const [numbersReportFilter, setNumbersReportFilter] = useState('all');
  const [showBirthModal, setShowBirthModal] = useState(false);
  const [birthAnimal, setBirthAnimal] = useState(null);
  const [birthForm, setBirthForm] = useState(freshBirthForm);
  const [birthResult, setBirthResult] = useState(null);
  const [showProductionReport, setShowProductionReport] = useState(false);
  const [productionTab, setProductionTab] = useState('records'); // records | stats
  const [productionReportType, setProductionReportType] = useState('all');
  const [showSalesReport, setShowSalesReport] = useState(false);
  const [salesReportTab, setSalesReportTab] = useState('sales');
  const [salesReportType, setSalesReportType] = useState('all');
  const [salesDateFrom, setSalesDateFrom] = useState('');
  const [salesDateTo, setSalesDateTo] = useState(new Date().toISOString().split('T')[0]);

  // ===== المكتبة البيطرية =====
  const [showVetLibrary, setShowVetLibrary] = useState(false);
  const [vetTab, setVetTab] = useState('inventory'); // inventory | drugnames | purchases | history | costs

  // قائمة أسماء الأدوية الثابتة
  const DEFAULT_DRUG_NAMES = [
    { id: 'dn1', name: 'تايلوزين', unit: 'علبة', category: 'مضاد حيوي', minAlert: 3 },
    { id: 'dn2', name: 'بي كمبلكس', unit: 'علبة', category: 'فيتامينات', minAlert: 3 },
    { id: 'dn3', name: 'أبو ثور', unit: 'علبة', category: 'مضاد حيوي', minAlert: 3 },
    { id: 'dn4', name: 'علاج الإسهال', unit: 'علبة', category: 'علاج', minAlert: 3 },
    { id: 'dn5', name: 'فيتامين E + سيلينيوم', unit: 'علبة', category: 'فيتامينات', minAlert: 2 },
    { id: 'dn6', name: 'ملح معدني', unit: 'كيس', category: 'مكملات', minAlert: 2 },
    { id: 'dn7', name: 'فيتامين A+D', unit: 'علبة', category: 'فيتامينات', minAlert: 2 },
    { id: 'dn8', name: 'مضاد طفيليات', unit: 'علبة', category: 'طفيليات', minAlert: 3 },
    { id: 'dn9', name: 'أوكسيتتراسيكلين', unit: 'علبة', category: 'مضاد حيوي', minAlert: 2 },
    { id: 'dn10', name: 'دكساميثازون', unit: 'علبة', category: 'مضاد التهاب', minAlert: 2 },
    { id: 'dn11', name: 'زنك', unit: 'علبة', category: 'مكملات', minAlert: 2 },
    { id: 'dn12', name: 'بنسلين', unit: 'علبة', category: 'مضاد حيوي', minAlert: 2 },
  ];
  const [drugNames, setDrugNames] = useState(() => {
    const s = localStorage.getItem('vetDrugNames');
    return s ? JSON.parse(s) : DEFAULT_DRUG_NAMES;
  });
  const [showAddDrugName, setShowAddDrugName] = useState(false);
  const [editDrugNameId, setEditDrugNameId] = useState(null);
  const [drugNameForm, setDrugNameForm] = useState({ name: '', unit: 'علبة', category: '', minAlert: 3 });

  // مشتريات الأدوية (كل عملية شراء)
  const [vetPurchases, setVetPurchases] = useState(() => {
    const s = localStorage.getItem('vetPurchases');
    return s ? JSON.parse(s) : [];
  });
  const [showAddVetPurchase, setShowAddVetPurchase] = useState(false);
  const [editVetPurchaseId, setEditVetPurchaseId] = useState(null);
  const [vetPurchaseForm, setVetPurchaseForm] = useState({
    drugId: '', date: new Date().toISOString().split('T')[0],
    qty: '', pricePerUnit: '', expiry: '', notes: ''
  });

  // سحب من المخزون (الاستخدام)
  const [showWithdrawMed, setShowWithdrawMed] = useState(false);
  const [withdrawForm, setWithdrawForm] = useState({
    drugId: '', qty: 1, date: new Date().toISOString().split('T')[0], notes: ''
  });
  const [vetWithdrawals, setVetWithdrawals] = useState(() => {
    const s = localStorage.getItem('vetWithdrawals');
    return s ? JSON.parse(s) : [];
  });

  // إسكات التنبيهات
  const [silencedMedAlerts, setSilencedMedAlerts] = useState(() => {
    const s = localStorage.getItem('silencedMedAlerts');
    return s ? JSON.parse(s) : [];
  });

  // الأدوية القديمة (للتوافق)
  const [medicines, setMedicines] = useState(() => {
    const saved = localStorage.getItem('vetMedicines');
    return saved ? JSON.parse(saved) : [];
  });
  const [showAddMedicine, setShowAddMedicine] = useState(false);
  const [editMedicineId, setEditMedicineId] = useState(null);
  const [medicineForm, setMedicineForm] = useState({ name: '', unit: 'علبة', cost: '' });
  const [showAddMedicineBatch, setShowAddMedicineBatch] = useState(false);
  const [medicineBatchId, setMedicineBatchId] = useState(null);
  const [editBatchId, setEditBatchId] = useState(null);
  const [medicineBatchForm, setMedicineBatchForm] = useState({ boxes: '', expiry: '', purchaseDate: '', cost: '', notes: '' });
  // سجل العلاجات
  const [treatmentRecords, setTreatmentRecords] = useState(() => {
    const saved = localStorage.getItem('vetTreatments');
    return saved ? JSON.parse(saved) : [];
  });
  const [showAddTreatment, setShowAddTreatment] = useState(false);
  const [treatmentForm, setTreatmentForm] = useState({ animalNumber: '', animalType: 'sheep', date: new Date().toISOString().split('T')[0], medicine: '', dose: '', notes: '', result: 'pending' });
  // التجارب الناجحة
  const [experiences, setExperiences] = useState(() => {
    const saved = localStorage.getItem('vetExperiences');
    return saved ? JSON.parse(saved) : [];
  });
  const [showAddExperience, setShowAddExperience] = useState(false);
  const [editExperienceId, setEditExperienceId] = useState(null);
  const [experienceForm, setExperienceForm] = useState({ disease: '', symptoms: '', treatment: '', medicine: '', successRate: 90, notes: '' });

  // ===== نظام مراقبة المواطير =====
  const [showPumpSystem, setShowPumpSystem] = useState(false);
  const [pumpTab, setPumpTab] = useState('pumps'); // pumps | oil | spark | brands
  const [pumps, setPumps] = useState(() => {
    const s = localStorage.getItem('pumpData');
    return s ? JSON.parse(s) : [];
  });
  const [selectedPumpId, setSelectedPumpId] = useState(null);
  const [showAddPump, setShowAddPump] = useState(false);
  const [editPumpId, setEditPumpId] = useState(null);
  const [pumpForm, setPumpForm] = useState({
    name: '', brand: '', purchaseDate: '', lifespan: 730,
    purchaseValue: '',
    status: 'active', notes: '',
    oilType: '', oilCapacity: '', oilInterval: 14, oilChangeHistory: [],
    sparkHistory: [],
  });
  const [showAddOilChange, setShowAddOilChange] = useState(false);
  const [editOilId, setEditOilId] = useState(null);
  const [editOilPumpId, setEditOilPumpId] = useState(null);
  const [oilChangeForm, setOilChangeForm] = useState({ date: new Date().toISOString().split('T')[0], boxes: 1, cost: '', notes: '' });
  const [showAddSpark, setShowAddSpark] = useState(false);
  const [editSparkId, setEditSparkId] = useState(null);
  const [editSparkPumpId, setEditSparkPumpId] = useState(null);
  const [sparkForm, setSparkForm] = useState({ date: new Date().toISOString().split('T')[0], brand: '', cost: '', notes: '' });
  const [pumpBrands, setPumpBrands] = useState(() => {
    const s = localStorage.getItem('pumpBrands');
    return s ? JSON.parse(s) : [];
  });
  const [showAddBrand, setShowAddBrand] = useState(false);
  const [editBrandId, setEditBrandId] = useState(null);
  const [brandForm, setBrandForm] = useState({ name: '', rating: 'good', review: '', price: '' });

  // ===== تتبع البنزين =====
  const [petrolRecords, setPetrolRecords] = useState(() => {
    const s = localStorage.getItem('petrolRecords');
    return s ? JSON.parse(s) : [];
  });
  const [showAddPetrol, setShowAddPetrol] = useState(false);
  const [editPetrolId, setEditPetrolId] = useState(null);
  const [petrolForm, setPetrolForm] = useState({
    pumpId: '', date: new Date().toISOString().split('T')[0],
    price: '', notes: ''
  });

  // ===== نظام الصيانة =====
  const EMPTY_MAINT = { date: new Date().toISOString().split('T')[0], title: '', cost: '', description: '', technician: '', nextDate: '', notes: '' };
  const [pumpMaintenance, setPumpMaintenance] = useState(() => { const s = localStorage.getItem('pumpMaintenance'); return s ? JSON.parse(s) : []; });
  const [showAddPumpMaint, setShowAddPumpMaint] = useState(false);
  const [editPumpMaintId, setEditPumpMaintId] = useState(null);
  const [pumpMaintPumpId, setPumpMaintPumpId] = useState(null);
  const [pumpMaintForm, setPumpMaintForm] = useState(EMPTY_MAINT);
  const [solarMaintenance, setSolarMaintenance] = useState(() => { const s = localStorage.getItem('solarMaintenance'); return s ? JSON.parse(s) : []; });
  const [showAddSolarMaint, setShowAddSolarMaint] = useState(false);
  const [editSolarMaintId, setEditSolarMaintId] = useState(null);
  const [solarMaintForm, setSolarMaintForm] = useState({ ...EMPTY_MAINT, system: 'battery' });
  const [farmMaintenance, setFarmMaintenance] = useState(() => { const s = localStorage.getItem('farmMaintenance'); return s ? JSON.parse(s) : []; });
  const [showAddFarmMaint, setShowAddFarmMaint] = useState(false);
  const [editFarmMaintId, setEditFarmMaintId] = useState(null);
  const [farmMaintForm, setFarmMaintForm] = useState({ ...EMPTY_MAINT, area: '' });
  const [showFarmMaintSystem, setShowFarmMaintSystem] = useState(false);
  const [showAlertsCenter, setShowAlertsCenter] = useState(false);

  // ===== نظام إدارة الفحول =====
  const [showStudSystem, setShowStudSystem] = useState(false);
  const [studTab, setStudTab] = useState('list'); // list | cycles | notes
  const [studs, setStuds] = useState(() => {
    const s = localStorage.getItem('studAnimals');
    return s ? JSON.parse(s) : [];
  });
  const [showAddStud, setShowAddStud] = useState(false);
  const [editStudId, setEditStudId] = useState(null);
  const [studForm, setStudForm] = useState({
    number: '', animalType: 'sheep', breed: '',
    isolationDays: 14, freeDays: 7,
    status: 'free', // free | isolated
    cycleStartDate: '',
    vitamins: '', feedExtra: '', notes: ''
  });
  const [showAddStudNote, setShowAddStudNote] = useState(false);
  const [studNoteId, setStudNoteId] = useState(null);
  const [studNoteForm, setStudNoteForm] = useState({
    date: new Date().toISOString().split('T')[0],
    effective: 'yes', // yes | no | partial
    weight: '', behavior: '', observations: '', vitaminsGiven: '', feedGiven: ''
  });
  const DEFAULT_FEEDS = [
    { id: 'f1', name: 'شعير', unit: 'كيس', unitWeight: 50, stock: 0, minAlert: 5 },
    { id: 'f2', name: 'برسيم', unit: 'كيس', unitWeight: 30, stock: 0, minAlert: 3 },
    { id: 'f3', name: 'رودس', unit: 'كيس', unitWeight: 30, stock: 0, minAlert: 3 },
    { id: 'f4', name: 'تبن', unit: 'ربطة', unitWeight: 10, stock: 0, minAlert: 5 },
    { id: 'f5', name: 'مكعب وافي', unit: 'كيس', unitWeight: 40, stock: 0, minAlert: 3 },
    { id: 'f6', name: 'مكعب فيدكو', unit: 'كيس', unitWeight: 40, stock: 0, minAlert: 3 },
  ];
  // استهلاك يومي افتراضي لكل نوع حيوان (كجم/حيوان/يوم)
  const DEFAULT_CONSUMPTION = {
    sheep: { شعير: 0.5, برسيم: 0.5, رودس: 0.5, تبن: 0, 'مكعب وافي': 0.5, 'مكعب فيدكو': 0 },
    goat:  { شعير: 0.5, برسيم: 0.5, رودس: 0.5, تبن: 0, 'مكعب وافي': 0.5, 'مكعب فيدكو': 0 },
  };
  const [showFeedSystem, setShowFeedSystem] = useState(false);
  const [feedTab, setFeedTab] = useState('stock'); // stock | purchases | consumption | forecast
  const [feeds, setFeeds] = useState(() => { const s = localStorage.getItem('feedData'); return s ? JSON.parse(s) : DEFAULT_FEEDS; });
  const [feedPurchases, setFeedPurchases] = useState(() => { const s = localStorage.getItem('feedPurchases'); return s ? JSON.parse(s) : []; });
  const [feedConsumption, setFeedConsumption] = useState(() => { const s = localStorage.getItem('feedConsumption'); return s ? JSON.parse(s) : DEFAULT_CONSUMPTION; });
  const [showAddFeed, setShowAddFeed] = useState(false);
  const [editFeedId, setEditFeedId] = useState(null);
  const [feedForm, setFeedForm] = useState({ name: '', unit: 'كيس', unitWeight: 50, stock: 0, minAlert: 3 });
  const [showAddPurchase, setShowAddPurchase] = useState(false);
  const [editPurchaseId, setEditPurchaseId] = useState(null);
  const [purchaseForm, setPurchaseForm] = useState({ feedId: '', date: new Date().toISOString().split('T')[0], qty: '', pricePerUnit: '', notes: '', remainingFromPrev: '' });

  // ===== نظام الطاقة الشمسية =====
  const [showSolarSystem, setShowSolarSystem] = useState(false);
  const [solarTab, setSolarTab] = useState('batteries'); // batteries | panels | inverter | costs | lifespan
  const [batteries, setBatteries] = useState(() => {
    const s = localStorage.getItem('solarBatteries');
    return s ? JSON.parse(s) : [];
  });
  const [batteryLocations, setBatteryLocations] = useState(() => {
    const s = localStorage.getItem('batteryLocations');
    return s ? JSON.parse(s) : [];
  });
  const [showAddBattery, setShowAddBattery] = useState(false);
  const [editBatteryId, setEditBatteryId] = useState(null);
  const [batteryForm, setBatteryForm] = useState({
    name: '', location: '', brand: '', country: '',
    capacity: '', voltage: '', purchaseDate: '',
    warrantyYears: 1, lifespanYears: 2, purchasePrice: '',
    serviceStatus: 'active', // active | retired
    notes: ''
  });
  const [newLocationInput, setNewLocationInput] = useState('');
  const [panels, setPanels] = useState(() => {
    const s = localStorage.getItem('solarPanels');
    return s ? JSON.parse(s) : [];
  });
  const [showAddPanel, setShowAddPanel] = useState(false);
  const [editPanelId, setEditPanelId] = useState(null);
  const [panelForm, setPanelForm] = useState({
    name: '', location: '', description: '',
    lastWash: '', washIntervalDays: 60, notes: ''
  });
  const [inverters, setInverters] = useState(() => {
    const s = localStorage.getItem('solarInverters');
    return s ? JSON.parse(s) : [];
  });
  const [showAddInverter, setShowAddInverter] = useState(false);
  const [editInverterId, setEditInverterId] = useState(null);
  const [inverterForm, setInverterForm] = useState({
    name: '', brand: '', capacity: '', purchaseDate: '',
    warrantyYears: 2, purchasePrice: '', serviceStatus: 'active', notes: ''
  });

  // ===== نظام مراقبة الغاز =====
  const [showGasSystem, setShowGasSystem] = useState(false);
  const [gasTab, setGasTab] = useState('cylinders'); // cylinders | refills | stats
  const [gasCylinders, setGasCylinders] = useState(() => {
    const s = localStorage.getItem('gasCylinders');
    return s ? JSON.parse(s) : [];
  });
  const [showAddCylinder, setShowAddCylinder] = useState(false);
  const [editCylinderId, setEditCylinderId] = useState(null);
  const [cylinderForm, setCylinderForm] = useState({
    name: '', description: '', location: '', notes: ''
  });
  const [gasLocations, setGasLocations] = useState(() => { const s = localStorage.getItem('gasLocations'); return s ? JSON.parse(s) : []; });
  const [newGasLocationInput, setNewGasLocationInput] = useState('');
  const [showAddRefill, setShowAddRefill] = useState(false);
  const [editRefillId, setEditRefillId] = useState(null);
  const [refillCylinderId, setRefillCylinderId] = useState(null);
  const [refillForm, setRefillForm] = useState({
    date: new Date().toISOString().split('T')[0], price: '', notes: ''
  });

  // ===== نظام إدارة العمال =====
  const [showWorkersSystem, setShowWorkersSystem] = useState(false);
  const [workersTab, setWorkersTab] = useState('list'); // list | costs | summary
  const [workers, setWorkers] = useState(() => {
    const s = localStorage.getItem('workersData');
    return s ? JSON.parse(s) : [];
  });
  const [showAddWorker, setShowAddWorker] = useState(false);
  const [editWorkerId, setEditWorkerId] = useState(null);
  const [workerForm, setWorkerForm] = useState({
    name: '', description: '', nationality: '', salary: '',
    startDate: '', status: 'active',
    statusDate: '', // تاريخ بدء الحالة الحالية (سفر/إجازة)
    notes: ''
  });
  const [showAddWorkerCost, setShowAddWorkerCost] = useState(false);
  const [workerCostWorkerId, setWorkerCostWorkerId] = useState(null);
  const [workerCostForm, setWorkerCostForm] = useState({
    date: new Date().toISOString().split('T')[0],
    type: 'residence', // residence | ticket | medical | other
    amount: '', description: '', notes: ''
  });
  const [newAdminEmail, setNewAdminEmail] = useState('');
  const [showAddFood, setShowAddFood] = useState(false);
  const [editFoodId, setEditFoodId] = useState(null);
  const [foodForm, setFoodForm] = useState({ date: new Date().toISOString().split('T')[0], type: 'weekly', totalCost: '', notes: '' });

  // ===== تحديثات المخزون اليدوية =====
  const [manualStockUpdates, setManualStockUpdates] = useState(() => {
    const s = localStorage.getItem('manualStockUpdates');
    return s ? JSON.parse(s) : [];
  });
  const [showManualUpdate, setShowManualUpdate] = useState(false);
  const [editManualUpdateId, setEditManualUpdateId] = useState(null);
  const [manualUpdateDate, setManualUpdateDate] = useState(new Date().toISOString().split('T')[0]);
  const [manualUpdateValues, setManualUpdateValues] = useState({});
  const [foodRecords, setFoodRecords] = useState(() => { const s = localStorage.getItem('workerFoodRecords'); return s ? JSON.parse(s) : []; });
  const [adminPanelError, setAdminPanelError] = useState('');
  const [animalForm, setAnimalForm] = useState(EMPTY_FORM);
  const [farmSettings, saveFarmSettings] = useFarmData(user ? user.id : null, 'farmSettings', DEFAULT_SETTINGS);
  const settings = useMemo(() => {
    const fs = farmSettings || {};
    return {
      ...DEFAULT_SETTINGS, ...fs,
      udhiyahMonths: { ...DEFAULT_SETTINGS.udhiyahMonths, ...(fs.udhiyahMonths || {}) },
      tagColors: fs.tagColors && fs.tagColors.length ? fs.tagColors : DEFAULT_SETTINGS.tagColors,
      barns: fs.barns || []
    };
  }, [farmSettings]);
  const [tasksRaw, saveTasks] = useFarmData(user ? user.id : null, 'farmTasks', []);
  const tasks = useMemo(() => (Array.isArray(tasksRaw) ? tasksRaw : Object.values(tasksRaw || {})), [tasksRaw]);
  const eidDate = useMemo(() => getEidDate(settings), [settings]);
  const [activePage, setActivePage] = useState('');
  const [fontScale, setFontScale] = useState(() => parseFloat(localStorage.getItem('fh2_fontScale')) || 1);
  const changeFont = (delta) => {
    const next = Math.min(1.3, Math.max(0.85, Math.round((fontScale + delta) * 100) / 100));
    setFontScale(next);
    try { localStorage.setItem('fh2_fontScale', String(next)); } catch (err) { /* تجاهل */ }
  };
  const [allUsers, setAllUsers] = useState(() => {
    const saved = localStorage.getItem('allUsers');
    return saved ? JSON.parse(saved) : DEFAULT_ADMIN;
  });

  useEffect(() => {
    localStorage.setItem('allUsers', JSON.stringify(allUsers));
  }, [allUsers]);

  // ✅ تحميل المستخدم من localStorage عند البداية فقط
  useEffect(() => {
    const saved = localStorage.getItem('sheepFarmUser');
    if (saved) {
      const userData = JSON.parse(saved);
      setUser(userData);
      const savedType = localStorage.getItem(`selectedType_${userData.id}`);
      if (savedType) setSelectedAnimalType(savedType);
    }
  }, []);

  // ✅ Firebase listener الرئيسي - يستمع لكل بيانات المستخدم
  useEffect(() => {
    if (!user) return;

    setFirebaseReady(false);
    const userRef = ref(database, `users/${user.id}`);

    const unsubscribe = onValue(userRef, (snapshot) => {
      const data = snapshot.val() || {};

      // تحميل أنواع الحيوانات
      if (data.animalTypes && Array.isArray(data.animalTypes)) {
        setAnimalTypes(data.animalTypes);
      }

      // تحميل البيانات مباشرة من Firebase - المصدر الوحيد
      const animalsData = data.animals || {};
      setAnimals(animalsData);
      setFirebaseReady(true);
    }, (error) => {
      console.error('Firebase error:', error);
      setFirebaseReady(true);
    });

    return () => unsubscribe();
  }, [user]);

  // ✅ حفظ أنواع الحيوانات في Firebase
  const saveAnimalTypes = useCallback((types, userId) => {
    set(ref(database, `users/${userId}/animalTypes`), types)
      .catch(err => console.error('Error saving types:', err));
  }, []);

  // ✅ حفظ حيوان في Firebase مباشرة
  const saveAnimalToFirebase = useCallback((userId, animalType, animalId, animalData) => {
    set(ref(database, `users/${userId}/animals/${animalType}/${animalId}`), animalData)
      .catch(err => console.error('Firebase save error:', err));
  }, []);

  // ✅ حذف حيوان من Firebase
  const deleteAnimalFromFirebase = useCallback((userId, animalType, animalId) => {
    set(ref(database, `users/${userId}/animals/${animalType}/${animalId}`), null)
      .catch(err => console.error('Firebase delete error:', err));
  }, []);

  const findUserByEmail = (email) => {
    const lowerEmail = email.toLowerCase().trim();
    for (const [userId, userData] of Object.entries(allUsers)) {
      if (userData.emails.includes(lowerEmail)) {
        return { userId, role: userData.role };
      }
    }
    return null;
  };

  const handleLogin = (e) => {
    e.preventDefault();
    setLoginError('');
    const userFound = findUserByEmail(loginData.email);

    if (!userFound) {
      const newUserId = `user_${Date.now()}`;
      const updatedUsers = {
        ...allUsers,
        [newUserId]: {
          emails: [loginData.email.toLowerCase().trim()],
          password: loginData.password,
          role: 'user'
        }
      };
      setAllUsers(updatedUsers);
      const newUser = {
        id: newUserId,
        email: loginData.email.toLowerCase().trim(),
        name: loginData.email.split('@')[0],
        role: 'user'
      };
      localStorage.setItem('sheepFarmUser', JSON.stringify(newUser));
      setUser(newUser);
      setLoginData({ email: '', password: '' });
      return;
    }

    const userData = allUsers[userFound.userId];
    if (loginData.password !== userData.password) {
      setLoginError('الباسورد غير صحيح!');
      return;
    }

    const u = {
      id: userFound.userId,
      email: loginData.email.toLowerCase().trim(),
      name: userData.name || loginData.email.split('@')[0],
      role: userFound.role
    };
    localStorage.setItem('sheepFarmUser', JSON.stringify(u));
    setUser(u);
    setLoginData({ email: '', password: '' });
  };

  const handleSelectAnimalType = (type) => {
    setSelectedAnimalType(type);
    if (user) localStorage.setItem(`selectedType_${user.id}`, type);
  };

  const handleChangePassword = (e) => {
    e.preventDefault();
    setPasswordError('');
    if (!passwordData.old || !passwordData.new || !passwordData.confirm) {
      setPasswordError('ملء جميع الحقول'); return;
    }
    const userData = allUsers[user.id];
    if (passwordData.old !== userData.password) {
      setPasswordError('الباسورد القديم غير صحيح!'); return;
    }
    if (passwordData.new !== passwordData.confirm) {
      setPasswordError('كلمات المرور الجديدة غير متطابقة!'); return;
    }
    if (passwordData.new.length < 6) {
      setPasswordError('الباسورد الجديد قصير جداً (6 أحرف على الأقل)'); return;
    }
    const updatedUsers = { ...allUsers };
    updatedUsers[user.id].password = passwordData.new;
    setAllUsers(updatedUsers);
    setPasswordData({ old: '', new: '', confirm: '' });
    setShowChangePassword(false);
    alert('تم تغيير كلمة المرور بنجاح!');
  };

  const handleAddAdmin = (e) => {
    e.preventDefault();
    setAdminPanelError('');
    if (!newAdminEmail) { setAdminPanelError('أدخل البريد الإلكتروني'); return; }
    const emailLower = newAdminEmail.toLowerCase().trim();
    for (const userData of Object.values(allUsers)) {
      if (userData.emails.includes(emailLower)) {
        setAdminPanelError('هذا البريد مسجل بالفعل!'); return;
      }
    }
    const newAdminId = `admin_${Date.now()}`;
    const defaultPassword = 'Admin@2024';
    const updatedUsers = { ...allUsers };
    updatedUsers[newAdminId] = {
      emails: [emailLower], password: defaultPassword, role: 'admin', name: emailLower.split('@')[0]
    };
    setAllUsers(updatedUsers);
    setAdminPanelError(`✓ تم إضافة المشرف بنجاح!\nالبريد: ${emailLower}\nالباسورد المؤقت: ${defaultPassword}`);
    setNewAdminEmail('');
  };

  const handleLogout = () => {
    localStorage.removeItem('sheepFarmUser');
    setUser(null);
    setSelectedAnimalType(null);
    setAnimals({});
    setFirebaseReady(false);
    setShowChangePassword(false);
    setShowAdminPanel(false);
  };

  const handleAnimalChange = useCallback((f, v) => {
    setAnimalForm(p => ({ ...p, [f]: v }));
  }, []);

  const handleAddType = () => {
    if (!newTypeName) return alert('أدخل اسم النوع');
    if (animalTypes.includes(newTypeName)) return alert('النوع موجود بالفعل');
    const updated = [...animalTypes, newTypeName];
    setAnimalTypes(updated);
    if (user) saveAnimalTypes(updated, user.id);
    setNewTypeName('');
    setShowAddType(false);
    setTimeout(() => handleSelectAnimalType(newTypeName), 100);
  };

  // حذف نوع حيوان
  const handleDeleteType = (type) => {
    const protectedTypes = ['sheep', 'goat'];
    if (protectedTypes.includes(type)) return alert('لا يمكن حذف الضان أو الماعز');
    if (!window.confirm(`هل تريد حذف نوع "${type}" وكل بياناته؟`)) return;
    const updated = animalTypes.filter(t => t !== type);
    setAnimalTypes(updated);
    if (user) {
      saveAnimalTypes(updated, user.id);
      set(ref(database, `users/${user.id}/animals/${type}`), null)
        .catch(err => console.error('Error deleting type:', err));
    }
  };

  // تعديل اسم نوع حيوان
  const handleRenameType = () => {
    if (!editTypeName.trim()) return alert('أدخل الاسم الجديد');
    if (animalTypes.includes(editTypeName.trim()) && editTypeName.trim() !== editingType) return alert('هذا الاسم موجود بالفعل');
    const updated = animalTypes.map(t => t === editingType ? editTypeName.trim() : t);
    setAnimalTypes(updated);
    if (user) {
      saveAnimalTypes(updated, user.id);
      // نسخ البيانات للاسم الجديد وحذف القديم
      const oldData = animals[editingType] || {};
      set(ref(database, `users/${user.id}/animals/${editTypeName.trim()}`), oldData)
        .then(() => set(ref(database, `users/${user.id}/animals/${editingType}`), null))
        .catch(err => console.error('Error renaming type:', err));
    }
    setEditingType(null);
    setEditTypeName('');
  };

  // ✅ حذف مباشرة من Firebase
  const handleDeleteAnimal = (id) => {
    if (!window.confirm('هل تريد حذف هذا الحيوان؟')) return;
    if (user && selectedAnimalType) {
      deleteAnimalFromFirebase(user.id, selectedAnimalType, id);
    }
  };

  const handleEditAnimal = (id) => {
    const item = animals[selectedAnimalType]?.[id];
    if (item) {
      setAnimalForm(item);
      setEditingId(id);
      setShowModal(true);
    }
  };

  // ✅ حفظ مباشرة في Firebase
  // ✅ حساب تقرير العجائز/العويد
  // ✅ تقرير الأرقام
  const numbersReportData = useMemo(() => {
    const typesToSearch = numbersReportType === 'all' ? Object.keys(animals) : [numbersReportType];
    let all = [];
    typesToSearch.forEach(type => {
      const typeAnimals = animals[type] || {};
      Object.entries(typeAnimals).forEach(([id, data]) => {
        all.push({ id, type, ...data });
      });
    });
    all.sort((a, b) => parseInt(a.number) - parseInt(b.number));
    return {
      all,
      active: all.filter(a => a.status === 'active' || a.status === 'productive'),
      sold: all.filter(a => a.status === 'sold'),
      dead: all.filter(a => a.status === 'slaughtered' || a.status === 'dead'),
      reuse: all.filter(a => a.status === 'sold' || a.status === 'slaughtered' || a.status === 'dead'),
    };
  }, [animals, numbersReportType]);

  // ✅ إعادة تفعيل حيوان
  const handleReactivate = (animal) => {
    if (!window.confirm(`إعادة تفعيل الرقم ${animal.number}؟\nسيتم تغيير حالته إلى نشط.`)) return;
    const updatedAnimal = { ...animal, status: 'active', saleDate: '', salePrice: '', slaughterDate: '', slaughterNotes: '' };
    delete updatedAnimal.id;
    delete updatedAnimal.type;
    delete updatedAnimal.totalMonths;
    delete updatedAnimal.ageYears;
    delete updatedAnimal.ageMonths;
    saveAnimalToFirebase(user.id, animal.type, animal.id, updatedAnimal);
  };

  // ✅ حفظ سجل ولادة
  const handleSaveBirth = () => {
    const cnt = parseInt(birthForm.count, 10) || 0;
    if (!birthForm.date || cnt < 1) { alert('أدخل التاريخ وعدد المواليد'); return; }
    const animal = animals[birthAnimal.type]?.[birthAnimal.id];
    if (!animal) return;
    const reg = birthForm.registerLambs !== false;
    const defCol = defaultTagColorFor(settings.tagColors, birthAnimal.type);
    const lambList = Array.from({ length: cnt }, (_, i) => {
      const l = (birthForm.lambs || [])[i] || {};
      const colId = l.tagColor !== undefined ? l.tagColor : (defCol ? defCol.id : '');
      const no = l.tagNo !== undefined && l.tagNo !== null ? String(l.tagNo).trim() : '';
      return { gender: l.gender || 'female', tagColor: no && colId ? colId : '', tagNo: no && colId ? no : '' };
    });
    if (reg) {
      const existing = flattenAnimals(animals).filter(isActiveAnimal);
      const seen = {};
      for (let i = 0; i < lambList.length; i++) {
        const l = lambList[i];
        if (!l.tagNo) continue;
        const k = `${l.tagColor}_${l.tagNo}`;
        const dup = existing.find(x => x.tagColor === l.tagColor && String(x.tagNo) === l.tagNo);
        if (dup) { alert(`رقم الوسم ${l.tagNo} مستخدم لدى الحيوان #${dup.number}`); return; }
        if (seen[k]) { alert(`رقم الوسم ${l.tagNo} مكرر بين المواليد`); return; }
        seen[k] = true;
      }
    }
    const births = animal.births || {};
    const birthId = `birth_${Date.now()}`;
    const { registerLambs, lambs, ...birthData } = birthForm;
    const males = lambList.filter(l => l.gender === 'male').length;
    const groupGender = males === cnt ? 'male' : males === 0 ? 'female' : 'mixed';
    const dead = parseInt(birthForm.deadCount, 10) || 0;
    const updatedAnimal = {
      ...animal,
      births: { ...births, [birthId]: { ...birthData, count: cnt, gender: groupGender, deadCount: dead } },
      pregDate: '', lastBirthDate: birthForm.date,
      offspringCount: (parseInt(animal.offspringCount, 10) || 0) + cnt
    };
    saveAnimalToFirebase(user.id, birthAnimal.type, birthAnimal.id, updatedAnimal);
    let weanDate = '';
    const wd = parseInt(birthForm.weanDays, 10) || 0;
    if (wd > 0) {
      const d = new Date(pd(birthForm.date).getTime());
      d.setDate(d.getDate() + wd);
      weanDate = toISO(d);
    }
    const stamp = Date.now();
    if (reg) {
      lambList.forEach((l, i) => {
        saveAnimalToFirebase(user.id, birthAnimal.type, `${birthAnimal.type}-${stamp}-${i}`, {
          ...EMPTY_FORM, number: `${animal.number}-${i + 1}`, gender: l.gender, birthDate: birthForm.date, status: 'active',
          tagColor: l.tagColor, tagNo: l.tagNo, barn: animal.barn || '',
          motherNumber: String(animal.number), motherId: birthAnimal.id, notes: birthForm.notes || '', weanDate
        });
      });
    }
    const info = udhiyahInfo({ birthDate: birthForm.date, type: birthAnimal.type }, eidDate, settings);
    setBirthResult({
      reg, dead, weanDate, info, count: cnt, motherNumber: animal.number, type: birthAnimal.type,
      lambs: lambList.map((l, i) => ({ ...l, number: `${animal.number}-${i + 1}` }))
    });
  };

  // ✅ حساب تقرير الإنتاج
  const productionReportData = useMemo(() => {
    const typesToSearch = productionReportType === 'all' ? Object.keys(animals) : [productionReportType];
    let result = [];
    typesToSearch.forEach(type => {
      const typeAnimals = animals[type] || {};
      Object.entries(typeAnimals).forEach(([id, data]) => {
        if (data.gender !== 'female') return;
        const births = data.births || {};
        const birthsList = Object.entries(births).map(([bid, b]) => ({ id: bid, ...b })).sort((a, b) => new Date(a.date) - new Date(b.date));
        const totalBirths = birthsList.reduce((sum, b) => sum + (parseInt(b.count) || 0), 0);
        const age = calculateAge(data.birthDate);
        const totalAgeMonths = age.years * 12 + age.months;
        const entryDate = data.birthDate;
        const yearsActive = age.years || 1;

        // السنوات التي أنتجت فيها
        const yearsWithBirths = new Set(birthsList.map(b => new Date(b.date).getFullYear()));
        const currentYear = new Date().getFullYear();
        const firstYear = new Date(entryDate).getFullYear();
        const totalYears = currentYear - firstYear + 1;
        const emptyYears = [];
        for (let y = firstYear; y <= currentYear; y++) {
          if (!yearsWithBirths.has(y)) emptyYears.push(y);
        }

        const avgPerYear = yearsActive > 0 ? (birthsList.length / yearsActive).toFixed(1) : 0;
        const lastBirth = birthsList[birthsList.length - 1];
        const firstBirth = birthsList[0];

        // نقاط الإنتاج للترتيب
        const score = (birthsList.length * 10) + totalBirths - (emptyYears.length * 3) - (data.healthStatus === 'sick' ? 5 : 0);

        result.push({
          id, type, number: data.number, birthDate: data.birthDate,
          status: data.status, healthStatus: data.healthStatus, healthNotes: data.healthNotes,
          notes: data.notes, age, totalAgeMonths,
          birthsList, totalBirths, totalBirthEvents: birthsList.length,
          yearsWithBirths: [...yearsWithBirths].sort(),
          emptyYears, totalYears, avgPerYear,
          lastBirth, firstBirth, score,
          offspringCount: data.offspringCount || 0
        });
      });
    });
    return result.sort((a, b) => b.score - a.score);
  }, [animals, productionReportType]);

  // ✅ تقرير المبيعات والأرباح
  const salesReportData = useMemo(() => {
    const typesToSearch = salesReportType === 'all' ? Object.keys(animals) : [salesReportType];
    let soldAnimals = [];
    typesToSearch.forEach(type => {
      const typeAnimals = animals[type] || {};
      Object.entries(typeAnimals).forEach(([id, data]) => {
        if (data.status === 'sold' && data.saleDate) {
          // فلترة بالتاريخ
          if (salesDateFrom && data.saleDate < salesDateFrom) return;
          if (salesDateTo && data.saleDate > salesDateTo) return;
          soldAnimals.push({
            id, type, ...data,
            salePriceNum: parseFloat(data.salePrice) || 0,
            purchasePriceNum: parseFloat(data.purchasePrice) || 0,
            profit: (parseFloat(data.salePrice) || 0) - (parseFloat(data.purchasePrice) || 0),
          });
        }
      });
    });
    soldAnimals.sort((a, b) => new Date(b.saleDate) - new Date(a.saleDate));
    const totalSales = soldAnimals.reduce((s, a) => s + a.salePriceNum, 0);
    const totalCost = soldAnimals.reduce((s, a) => s + a.purchasePriceNum, 0);
    const totalProfit = totalSales - totalCost;
    const withProfit = soldAnimals.filter(a => a.purchasePriceNum > 0);
    return { list: soldAnimals, totalSales, totalCost, totalProfit, withProfit };
  }, [animals, salesReportType, salesDateFrom, salesDateTo]);

  // ===== دوال المكتبة البيطرية =====

  // حفظ الأدوية في localStorage + Firebase
  // ===== دوال نظام الأدوية الجديد =====
  const saveDrugNames = useCallback((updated) => {
    setDrugNames(updated);
    localStorage.setItem('vetDrugNames', JSON.stringify(updated));
    if (user) set(ref(database, `users/${user.id}/vetDrugNames`), updated).catch(() => {});
  }, [user]);

  const saveVetPurchases = useCallback((updated) => {
    setVetPurchases(updated);
    localStorage.setItem('vetPurchases', JSON.stringify(updated));
    if (user) set(ref(database, `users/${user.id}/vetPurchases`), updated).catch(() => {});
  }, [user]);

  const saveVetWithdrawals = useCallback((updated) => {
    setVetWithdrawals(updated);
    localStorage.setItem('vetWithdrawals', JSON.stringify(updated));
    if (user) set(ref(database, `users/${user.id}/vetWithdrawals`), updated).catch(() => {});
  }, [user]);

  const saveSilencedMedAlerts = useCallback((updated) => {
    setSilencedMedAlerts(updated);
    localStorage.setItem('silencedMedAlerts', JSON.stringify(updated));
    if (user) set(ref(database, `users/${user.id}/silencedMedAlerts`), updated).catch(() => {});
  }, [user]);

  useEffect(() => {
    if (!user) return;
    onValue(ref(database, `users/${user.id}/vetDrugNames`), (snap) => { if (snap.exists()) setDrugNames(snap.val()); });
    onValue(ref(database, `users/${user.id}/vetPurchases`), (snap) => { if (snap.exists()) setVetPurchases(snap.val()); });
    onValue(ref(database, `users/${user.id}/vetWithdrawals`), (snap) => { if (snap.exists()) setVetWithdrawals(snap.val()); });
    onValue(ref(database, `users/${user.id}/silencedMedAlerts`), (snap) => { if (snap.exists()) setSilencedMedAlerts(snap.val()); });
  }, [user]);

  // حساب المخزون الفعلي لكل دواء (مشتريات - سحوبات)
  const vetInventory = useMemo(() => {
    return drugNames.map(drug => {
      // كل مشتريات هذا الدواء مرتبة بالتاريخ
      const purchases = [...vetPurchases.filter(p => p.drugId === drug.id)]
        .sort((a, b) => new Date(a.date) - new Date(b.date));
      const totalPurchased = purchases.reduce((s, p) => s + (parseFloat(p.qty) || 0), 0);
      const totalWithdrawn = vetWithdrawals.filter(w => w.drugId === drug.id)
        .reduce((s, w) => s + (parseFloat(w.qty) || 0), 0);
      const currentStock = Math.max(0, totalPurchased - totalWithdrawn);
      const isSilenced = silencedMedAlerts.includes(drug.id);
      const needsAlert = !isSilenced && currentStock <= (drug.minAlert || 3);
      const needsCritical = !isSilenced && currentStock < 2;
      // أقدم الدفعات بتاريخ أقرب انتهاء
      const activeBatches = purchases.map((p, i) => {
        return { ...p, remaining: Math.max(0, (parseFloat(p.qty) || 0) - (i === 0 ? totalWithdrawn : 0)) };
      }).filter(b => b.remaining > 0);
      return { ...drug, purchases, totalPurchased, totalWithdrawn, currentStock, needsAlert, needsCritical, activeBatches };
    });
  }, [drugNames, vetPurchases, vetWithdrawals, silencedMedAlerts]);

  // تكاليف الأدوية
  const vetCostStats = useMemo(() => {
    const now = new Date();
    const thisMonth = vetPurchases.filter(p => {
      const d = new Date(p.date);
      return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
    });
    const thisYear = vetPurchases.filter(p => new Date(p.date).getFullYear() === now.getFullYear());
    const monthlyCost = thisMonth.reduce((s, p) => s + (parseFloat(p.qty) || 0) * (parseFloat(p.pricePerUnit) || 0), 0);
    const yearlyCost = thisYear.reduce((s, p) => s + (parseFloat(p.qty) || 0) * (parseFloat(p.pricePerUnit) || 0), 0);
    const totalCost = vetPurchases.reduce((s, p) => s + (parseFloat(p.qty) || 0) * (parseFloat(p.pricePerUnit) || 0), 0);
    // تكلفة حسب نوع الدواء
    const byDrug = drugNames.map(drug => {
      const drugPurchases = vetPurchases.filter(p => p.drugId === drug.id);
      const total = drugPurchases.reduce((s, p) => s + (parseFloat(p.qty) || 0) * (parseFloat(p.pricePerUnit) || 0), 0);
      const count = drugPurchases.reduce((s, p) => s + (parseFloat(p.qty) || 0), 0);
      return { ...drug, total, count };
    }).filter(d => d.total > 0).sort((a, b) => b.total - a.total);
    return { monthlyCost, yearlyCost, totalCost, byDrug };
  }, [vetPurchases, drugNames]);

  const handleSaveVetPurchase = () => {
    if (!vetPurchaseForm.drugId || !vetPurchaseForm.qty || !vetPurchaseForm.date) { alert('اختر الدواء وأدخل الكمية والتاريخ'); return; }
    const data = { ...vetPurchaseForm, qty: parseFloat(vetPurchaseForm.qty) || 0, pricePerUnit: parseFloat(vetPurchaseForm.pricePerUnit) || 0 };
    if (editVetPurchaseId) {
      saveVetPurchases(vetPurchases.map(p => p.id === editVetPurchaseId ? { ...p, ...data } : p));
      setEditVetPurchaseId(null);
    } else {
      saveVetPurchases([...vetPurchases, { id: `vp_${Date.now()}`, ...data }]);
    }
    setVetPurchaseForm({ drugId: '', date: new Date().toISOString().split('T')[0], qty: '', pricePerUnit: '', expiry: '', notes: '' });
    setShowAddVetPurchase(false);
  };

  const handleWithdrawMed = () => {
    if (!withdrawForm.drugId || !withdrawForm.qty) { alert('اختر الدواء وأدخل الكمية'); return; }
    const inv = vetInventory.find(d => d.drugId === withdrawForm.drugId || d.id === withdrawForm.drugId);
    if (inv && parseFloat(withdrawForm.qty) > inv.currentStock) { alert(`المخزون الحالي ${inv.currentStock} فقط`); return; }
    saveVetWithdrawals([...vetWithdrawals, { id: `vw_${Date.now()}`, ...withdrawForm, qty: parseFloat(withdrawForm.qty) || 1 }]);
    setWithdrawForm({ drugId: '', qty: 1, date: new Date().toISOString().split('T')[0], notes: '' });
    setShowWithdrawMed(false);
  };

  const saveMedicines = useCallback((updated) => {
    setMedicines(updated);
    localStorage.setItem('vetMedicines', JSON.stringify(updated));
    if (user) set(ref(database, `users/${user.id}/vetMedicines`), updated).catch(() => {});
  }, [user]);

  const saveTreatments = useCallback((updated) => {
    setTreatmentRecords(updated);
    localStorage.setItem('vetTreatments', JSON.stringify(updated));
    if (user) set(ref(database, `users/${user.id}/vetTreatments`), updated).catch(() => {});
  }, [user]);

  const saveExperiences = useCallback((updated) => {
    setExperiences(updated);
    localStorage.setItem('vetExperiences', JSON.stringify(updated));
    if (user) set(ref(database, `users/${user.id}/vetExperiences`), updated).catch(() => {});
  }, [user]);

  // تحميل بيانات المكتبة من Firebase
  useEffect(() => {
    if (!user) return;
    const vetRef = ref(database, `users/${user.id}/vetMedicines`);
    onValue(vetRef, (snap) => { if (snap.exists()) { setMedicines(snap.val()); } });
    const treatRef = ref(database, `users/${user.id}/vetTreatments`);
    onValue(treatRef, (snap) => { if (snap.exists()) { setTreatmentRecords(snap.val()); } });
    const expRef = ref(database, `users/${user.id}/vetExperiences`);
    onValue(expRef, (snap) => { if (snap.exists()) { setExperiences(snap.val()); } });
  }, [user]);

  // حساب الأيام المتبقية على انتهاء الدواء
  const daysUntilExpiry = (expiryDate) => {
    if (!expiryDate) return null;
    const diff = new Date(expiryDate) - new Date();
    return Math.ceil(diff / (1000 * 60 * 60 * 24));
  };

  const handleSaveMedicine = () => {
    if (!medicineForm.name) { alert('أدخل اسم الدواء'); return; }
    let updated;
    if (editMedicineId) {
      // تعديل الاسم والوحدة والتكلفة فقط
      updated = medicines.map(m => m.id === editMedicineId ? { ...m, name: medicineForm.name, unit: medicineForm.unit, cost: parseFloat(medicineForm.cost) || 0 } : m);
    } else {
      // إضافة دواء جديد بدون دفعات — تُضاف لاحقاً
      const newMed = { id: `m_${Date.now()}`, name: medicineForm.name, unit: medicineForm.unit, cost: parseFloat(medicineForm.cost) || 0, batches: [] };
      updated = [...medicines, newMed];
    }
    saveMedicines(updated);
    setMedicineForm({ name: '', unit: 'علبة', cost: '' });
    setEditMedicineId(null);
    setShowAddMedicine(false);
  };

  const handleSaveMedicineBatch = () => {
    if (!medicineBatchForm.boxes || !medicineBatchForm.expiry) { alert('أدخل الكمية وتاريخ الانتهاء'); return; }
    const med = medicines.find(m => m.id === medicineBatchId);
    if (!med) return;
    const batches = med.batches || [];
    const batchData = {
      boxes: parseFloat(medicineBatchForm.boxes) || 0,
      expiry: medicineBatchForm.expiry,
      purchaseDate: medicineBatchForm.purchaseDate || '',
      cost: parseFloat(medicineBatchForm.cost) || 0,
      notes: medicineBatchForm.notes
    };
    let updatedBatches;
    if (editBatchId) {
      updatedBatches = batches.map(b => b.id === editBatchId ? { ...b, ...batchData } : b);
    } else {
      updatedBatches = [...batches, { id: `batch_${Date.now()}`, ...batchData }];
    }
    const updated = medicines.map(m => m.id === medicineBatchId ? { ...m, batches: updatedBatches } : m);
    saveMedicines(updated);
    setMedicineBatchForm({ boxes: '', expiry: '', purchaseDate: '', cost: '', notes: '' });
    setShowAddMedicineBatch(false);
    setMedicineBatchId(null);
    setEditBatchId(null);
  };

  const handleDeleteMedicine = (id) => {
    if (!window.confirm('حذف هذا الدواء؟')) return;
    saveMedicines(medicines.filter(m => m.id !== id));
  };

  const handleSaveTreatment = () => {
    if (!treatmentForm.animalNumber || !treatmentForm.medicine) { alert('أدخل رقم الحيوان والدواء'); return; }
    const updated = [...treatmentRecords, { id: `t_${Date.now()}`, ...treatmentForm }];
    saveTreatments(updated);
    setTreatmentForm({ animalNumber: '', animalType: 'sheep', date: new Date().toISOString().split('T')[0], medicine: '', dose: '', notes: '', result: 'pending' });
    setShowAddTreatment(false);
  };

  const handleSaveExperience = () => {
    if (!experienceForm.disease || !experienceForm.treatment) { alert('أدخل المرض وطريقة العلاج'); return; }
    let updated;
    if (editExperienceId) {
      updated = experiences.map(e => e.id === editExperienceId ? { ...e, ...experienceForm } : e);
    } else {
      updated = [...experiences, { id: `exp_${Date.now()}`, ...experienceForm }];
    }
    saveExperiences(updated);
    setExperienceForm({ disease: '', symptoms: '', treatment: '', medicine: '', successRate: 90, notes: '' });
    setEditExperienceId(null);
    setShowAddExperience(false);
  };

  // إجمالي تكلفة المخزون
  // إجمالي المخزون والتكلفة مع دعم الدفعات
  const totalInventoryCost = useMemo(() => medicines.reduce((s, m) => {
    const batches = m.batches || [];
    if (batches.length > 0) return s + batches.reduce((bs, b) => bs + ((parseFloat(m.cost) || 0) * (parseFloat(b.boxes) || 0)), 0);
    return s + ((parseFloat(m.cost) || 0) * (parseFloat(m.boxes) || 0));
  }, 0), [medicines]);

  // الدفعات المنتهية قريباً (خلال 90 يوم) — تنبيه لكل دفعة منفصلة
  const expiringBatches = useMemo(() => {
    const result = [];
    medicines.forEach(med => {
      const batches = med.batches || [];
      if (batches.length > 0) {
        batches.forEach(batch => {
          const d = daysUntilExpiry(batch.expiry);
          if (d !== null && d <= 90) result.push({ ...batch, medicineName: med.name, medicineId: med.id, unit: med.unit });
        });
      } else {
        const d = daysUntilExpiry(med.expiry);
        if (d !== null && d <= 90) result.push({ id: med.id, boxes: med.boxes, expiry: med.expiry, medicineName: med.name, medicineId: med.id, unit: med.unit, notes: '' });
      }
    });
    return result.sort((a, b) => new Date(a.expiry) - new Date(b.expiry));
  }, [medicines]);

  const expiringMedicines = expiringBatches; // للتوافق مع الكود القديم

  // ===== دوال المواطير =====
  const savePumps = useCallback((updated) => {
    setPumps(updated);
    localStorage.setItem('pumpData', JSON.stringify(updated));
    if (user) set(ref(database, `users/${user.id}/pumps`), updated).catch(() => {});
  }, [user]);

  const savePumpBrands = useCallback((updated) => {
    setPumpBrands(updated);
    localStorage.setItem('pumpBrands', JSON.stringify(updated));
    if (user) set(ref(database, `users/${user.id}/pumpBrands`), updated).catch(() => {});
  }, [user]);

  // تحميل بيانات المواطير من Firebase
  useEffect(() => {
    if (!user) return;
    onValue(ref(database, `users/${user.id}/pumps`), (snap) => { if (snap.exists()) setPumps(snap.val()); });
    onValue(ref(database, `users/${user.id}/pumpBrands`), (snap) => { if (snap.exists()) setPumpBrands(snap.val()); });
  }, [user]);

  // ===== دوال البنزين =====
  const savePetrolRecords = useCallback((updated) => {
    setPetrolRecords(updated);
    localStorage.setItem('petrolRecords', JSON.stringify(updated));
    if (user) set(ref(database, `users/${user.id}/petrolRecords`), updated).catch(() => {});
  }, [user]);

  useEffect(() => {
    if (!user) return;
    onValue(ref(database, `users/${user.id}/petrolRecords`), (snap) => { if (snap.exists()) setPetrolRecords(snap.val()); });
  }, [user]);

  const petrolStats = useMemo(() => {
    // احسب لكل ماطور
    return pumps.map(pump => {
      const records = [...petrolRecords.filter(r => r.pumpId === pump.id)]
        .sort((a, b) => new Date(a.date) - new Date(b.date));
      if (records.length === 0) return { ...pump, records: [], avgDays: null, lastFill: null, daysLeft: null, totalSpent: 0, needsAlert: false };
      const totalSpent = records.reduce((s, r) => s + (parseFloat(r.price) || 0), 0);
      const lastFill = records[records.length - 1];
      const daysSinceLast = Math.floor((new Date() - new Date(lastFill.date)) / 86400000);
      let avgDays = null;
      if (records.length >= 2) {
        const gaps = [];
        for (let i = 1; i < records.length; i++) {
          const gap = Math.floor((new Date(records[i].date) - new Date(records[i-1].date)) / 86400000);
          if (gap > 0) gaps.push(gap);
        }
        if (gaps.length > 0) avgDays = Math.round(gaps.reduce((a, b) => a + b, 0) / gaps.length);
      }
      const daysLeft = avgDays ? Math.max(0, avgDays - daysSinceLast) : null;
      const alertDays = avgDays ? Math.round(avgDays * 0.25) : 3;
      const needsAlert = daysLeft !== null && daysLeft <= alertDays;
      const avgPrice = records.length > 0 ? totalSpent / records.length : 0;
      const monthlyCost = avgDays ? (avgPrice / avgDays) * 30 : null;
      const yearlyCost = avgDays ? (avgPrice / avgDays) * 365 : null;
      const nextEstimate = avgDays ? new Date(new Date(lastFill.date).getTime() + avgDays * 86400000).toISOString().split('T')[0] : null;
      const pct = avgDays && daysLeft !== null ? Math.round((daysLeft / avgDays) * 100) : null;
      return { ...pump, records, avgDays, lastFill, daysSinceLast, daysLeft, totalSpent, needsAlert, alertDays, avgPrice, monthlyCost, yearlyCost, nextEstimate, pct };
    });
  }, [pumps, petrolRecords]);

  const petrolTotalStats = useMemo(() => {
    const total = petrolStats.reduce((s, p) => s + p.totalSpent, 0);
    const monthly = petrolStats.reduce((s, p) => s + (p.monthlyCost || 0), 0);
    const yearly = petrolStats.reduce((s, p) => s + (p.yearlyCost || 0), 0);
    return { total, monthly, yearly };
  }, [petrolStats]);

  const handleSavePetrol = () => {
    if (!petrolForm.pumpId || !petrolForm.date) { alert('اختر الماطور وأدخل التاريخ'); return; }
    if (editPetrolId) {
      savePetrolRecords(petrolRecords.map(r => r.id === editPetrolId ? { ...r, ...petrolForm, price: parseFloat(petrolForm.price) || 0 } : r));
      setEditPetrolId(null);
    } else {
      savePetrolRecords([...petrolRecords, { id: `pet_${Date.now()}`, ...petrolForm, price: parseFloat(petrolForm.price) || 0 }]);
    }
    setPetrolForm({ pumpId: '', date: new Date().toISOString().split('T')[0], price: '', notes: '' });
    setShowAddPetrol(false);
  };

  // ===== دوال الصيانة =====
  const savePumpMaint = useCallback((updated) => {
    setPumpMaintenance(updated);
    localStorage.setItem('pumpMaintenance', JSON.stringify(updated));
    if (user) set(ref(database, `users/${user.id}/pumpMaintenance`), updated).catch(() => {});
  }, [user]);

  const saveSolarMaint = useCallback((updated) => {
    setSolarMaintenance(updated);
    localStorage.setItem('solarMaintenance', JSON.stringify(updated));
    if (user) set(ref(database, `users/${user.id}/solarMaintenance`), updated).catch(() => {});
  }, [user]);

  const saveFarmMaint = useCallback((updated) => {
    setFarmMaintenance(updated);
    localStorage.setItem('farmMaintenance', JSON.stringify(updated));
    if (user) set(ref(database, `users/${user.id}/farmMaintenance`), updated).catch(() => {});
  }, [user]);

  useEffect(() => {
    if (!user) return;
    onValue(ref(database, `users/${user.id}/pumpMaintenance`), (snap) => { if (snap.exists()) setPumpMaintenance(snap.val()); });
    onValue(ref(database, `users/${user.id}/solarMaintenance`), (snap) => { if (snap.exists()) setSolarMaintenance(snap.val()); });
    onValue(ref(database, `users/${user.id}/farmMaintenance`), (snap) => { if (snap.exists()) setFarmMaintenance(snap.val()); });
  }, [user]);

  // أيام حتى الصيانة القادمة
  const daysUntilMaint = (nextDate) => {
    if (!nextDate) return null;
    return Math.ceil((new Date(nextDate) - new Date()) / 86400000);
  };

  const handleSavePumpMaint = () => {
    if (!pumpMaintForm.title || !pumpMaintForm.date) { alert('أدخل العنوان والتاريخ'); return; }
    if (editPumpMaintId) {
      savePumpMaint(pumpMaintenance.map(r => r.id === editPumpMaintId ? { ...r, ...pumpMaintForm, cost: parseFloat(pumpMaintForm.cost) || 0 } : r));
      setEditPumpMaintId(null);
    } else {
      savePumpMaint([...pumpMaintenance, { id: `pm_${Date.now()}`, pumpId: pumpMaintPumpId, ...pumpMaintForm, cost: parseFloat(pumpMaintForm.cost) || 0 }]);
    }
    setPumpMaintForm({ date: new Date().toISOString().split('T')[0], title: '', cost: '', description: '', technician: '', nextDate: '', notes: '' });
    setShowAddPumpMaint(false);
    setPumpMaintPumpId(null);
  };

  const handleSaveSolarMaint = () => {
    if (!solarMaintForm.title || !solarMaintForm.date) { alert('أدخل العنوان والتاريخ'); return; }
    if (editSolarMaintId) {
      saveSolarMaint(solarMaintenance.map(r => r.id === editSolarMaintId ? { ...r, ...solarMaintForm, cost: parseFloat(solarMaintForm.cost) || 0 } : r));
      setEditSolarMaintId(null);
    } else {
      saveSolarMaint([...solarMaintenance, { id: `sm_${Date.now()}`, ...solarMaintForm, cost: parseFloat(solarMaintForm.cost) || 0 }]);
    }
    setSolarMaintForm({ date: new Date().toISOString().split('T')[0], title: '', cost: '', description: '', technician: '', nextDate: '', notes: '', system: 'battery' });
    setShowAddSolarMaint(false);
  };

  const handleSaveFarmMaint = () => {
    if (!farmMaintForm.title || !farmMaintForm.date) { alert('أدخل العنوان والتاريخ'); return; }
    if (editFarmMaintId) {
      saveFarmMaint(farmMaintenance.map(r => r.id === editFarmMaintId ? { ...r, ...farmMaintForm, cost: parseFloat(farmMaintForm.cost) || 0 } : r));
      setEditFarmMaintId(null);
    } else {
      saveFarmMaint([...farmMaintenance, { id: `fm_${Date.now()}`, ...farmMaintForm, cost: parseFloat(farmMaintForm.cost) || 0 }]);
    }
    setFarmMaintForm({ date: new Date().toISOString().split('T')[0], title: '', cost: '', description: '', technician: '', nextDate: '', notes: '', area: '' });
    setShowAddFarmMaint(false);
  };

  // مكوّن عرض سجل الصيانة (مشترك)
  const MaintRecord = ({ rec, onDelete, onEdit }) => {
    const d = daysUntilMaint(rec.nextDate);
    const isUrgent = d !== null && d <= 7;
    return (
      <div style={{ background: isUrgent ? '#fff8f0' : 'white', border: `1px solid ${isUrgent ? '#e67e22' : '#eee'}`, borderRadius: '8px', padding: '10px 13px', marginBottom: '6px', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '8px', flexWrap: 'wrap' }}>
        <div style={{ flex: 1 }}>
          <div style={{ fontWeight: 'bold', fontSize: '13px', color: '#1a1a1a', display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
            🔧 {rec.title}
            {isUrgent && <span style={{ background: '#e67e22', color: 'white', fontSize: '10px', padding: '1px 6px', borderRadius: '4px' }}>صيانة قريبة!</span>}
          </div>
          <div style={{ fontSize: '11px', color: '#888', marginTop: '3px', display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
            <span>📅 {new Date(rec.date).toLocaleDateString('en-GB')}</span>
            {rec.technician && <span>👨‍🔧 {rec.technician}</span>}
            {rec.area && <span>📍 {rec.area}</span>}
            {rec.system && <span>⚙️ {rec.system === 'battery' ? 'بطارية' : rec.system === 'inverter' ? 'إنفرتر' : 'ألواح'}</span>}
            {rec.nextDate && <span style={{ color: isUrgent ? '#e67e22' : '#27ae60', fontWeight: 'bold' }}>🔄 القادمة: {new Date(rec.nextDate).toLocaleDateString('en-GB')}{d !== null ? ` (${d === 0 ? 'اليوم!' : `${d} يوم`})` : ''}</span>}
          </div>
          {rec.description && <div style={{ fontSize: '11px', color: '#666', marginTop: '3px', background: '#f9f9f9', padding: '4px 8px', borderRadius: '5px' }}>{rec.description}</div>}
          {rec.notes && <div style={{ fontSize: '11px', color: '#aaa', marginTop: '2px' }}>📝 {rec.notes}</div>}
        </div>
        <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
          {rec.cost > 0 && <span style={{ fontWeight: 'bold', color: '#e74c3c', fontSize: '13px' }}>{rec.cost.toLocaleString()} ر</span>}
          {onEdit && <button onClick={onEdit} style={{ background: '#f5f6fa', border: '1px solid #555', color: '#555', borderRadius: '5px', padding: '3px 7px', cursor: 'pointer', fontSize: '11px' }}>✏️</button>}
          <button onClick={onDelete} style={{ background: '#fff0f0', border: '1px solid #e74c3c', color: '#e74c3c', borderRadius: '5px', padding: '3px 7px', cursor: 'pointer', fontSize: '11px' }}>🗑️</button>
        </div>
      </div>
    );
  };
  const pumpRemainingDays = (purchaseDate, lifespan) => {
    if (!purchaseDate) return null;
    const elapsed = Math.floor((new Date() - new Date(purchaseDate)) / (1000 * 60 * 60 * 24));
    return Math.max(0, lifespan - elapsed);
  };

  // حساب متى آخر تغيير زيت وكم باقي
  const oilStatus = (pump) => {
    const history = pump.oilChangeHistory || [];
    if (history.length === 0) return { lastDate: null, daysAgo: null, daysLeft: null, due: false };
    const sorted = [...history].sort((a, b) => new Date(b.date) - new Date(a.date));
    const lastDate = sorted[0].date;
    const daysAgo = Math.floor((new Date() - new Date(lastDate)) / (1000 * 60 * 60 * 24));
    const interval = parseInt(pump.oilInterval) || 14;
    const daysLeft = interval - daysAgo;
    return { lastDate, daysAgo, daysLeft, due: daysLeft <= 3 };
  };

  // حساب كمية الزيت المطلوبة
  const oilRequired = (pump) => {
    const capacity = parseFloat(pump.oilCapacity) || 0;
    if (!capacity) return null;
    const interval = parseInt(pump.oilInterval) || 14;
    return { capacity, perChange: capacity, weeksInterval: (interval / 7).toFixed(1) };
  };

  const handleSavePump = () => {
    if (!pumpForm.name) { alert('أدخل اسم الماطور'); return; }
    let updated;
    const pumpData = {
      ...pumpForm,
      lifespan: parseInt(pumpForm.lifespan) || 730,
      oilInterval: parseInt(pumpForm.oilInterval) || 14,
    };
    if (editPumpId) {
      updated = pumps.map(p => p.id === editPumpId ? { ...p, ...pumpData } : p);
    } else {
      updated = [...pumps, { id: `pump_${Date.now()}`, ...pumpData, oilChangeHistory: [], sparkHistory: [] }];
    }
    savePumps(updated);
    setPumpForm({ name: '', brand: '', purchaseDate: '', lifespan: 730, purchaseValue: '', status: 'active', notes: '', oilType: '', oilCapacity: '', oilInterval: 14, oilChangeHistory: [], sparkHistory: [] });
    setEditPumpId(null);
    setShowAddPump(false);
  };

  const handleSaveOilChange = () => {
    if (!oilChangeForm.date) { alert('أدخل التاريخ'); return; }
    const pumpId = editOilPumpId || selectedPumpId;
    const pump = pumps.find(p => p.id === pumpId);
    if (!pump) return;
    const history = pump.oilChangeHistory || [];
    if (editOilId) {
      const updated = pumps.map(p => p.id === pumpId ? { ...p, oilChangeHistory: history.map(r => r.id === editOilId ? { ...r, ...oilChangeForm, boxes: parseFloat(oilChangeForm.boxes)||1, cost: parseFloat(oilChangeForm.cost)||0 } : r) } : p);
      savePumps(updated);
      setEditOilId(null); setEditOilPumpId(null);
    } else {
      const updated = pumps.map(p => p.id === pumpId ? { ...p, oilChangeHistory: [...history, { id: `oil_${Date.now()}`, ...oilChangeForm, boxes: parseFloat(oilChangeForm.boxes)||1, cost: parseFloat(oilChangeForm.cost)||0 }] } : p);
      savePumps(updated);
    }
    setOilChangeForm({ date: new Date().toISOString().split('T')[0], boxes: 1, cost: '', notes: '' });
    setShowAddOilChange(false);
  };

  const handleSaveSpark = () => {
    if (!sparkForm.date) { alert('أدخل التاريخ'); return; }
    const pumpId = editSparkPumpId || selectedPumpId;
    const pump = pumps.find(p => p.id === pumpId);
    if (!pump) return;
    const history = pump.sparkHistory || [];
    if (editSparkId) {
      const updated = pumps.map(p => p.id === pumpId ? { ...p, sparkHistory: history.map(r => r.id === editSparkId ? { ...r, ...sparkForm, cost: parseFloat(sparkForm.cost)||0 } : r) } : p);
      savePumps(updated);
      setEditSparkId(null); setEditSparkPumpId(null);
    } else {
      const updated = pumps.map(p => p.id === pumpId ? { ...p, sparkHistory: [...history, { id: `spark_${Date.now()}`, ...sparkForm, cost: parseFloat(sparkForm.cost)||0 }] } : p);
      savePumps(updated);
    }
    setSparkForm({ date: new Date().toISOString().split('T')[0], brand: '', cost: '', notes: '' });
    setShowAddSpark(false);
  };

  // ===== دوال الأعلاف =====
  const saveFeeds = useCallback((updated) => {
    setFeeds(updated);
    localStorage.setItem('feedData', JSON.stringify(updated));
    if (user) set(ref(database, `users/${user.id}/feeds`), updated).catch(() => {});
  }, [user]);

  const saveFeedPurchases = useCallback((updated) => {
    setFeedPurchases(updated);
    localStorage.setItem('feedPurchases', JSON.stringify(updated));
    if (user) set(ref(database, `users/${user.id}/feedPurchases`), updated).catch(() => {});
  }, [user]);

  const saveFeedConsumption = useCallback((updated) => {
    setFeedConsumption(updated);
    localStorage.setItem('feedConsumption', JSON.stringify(updated));
    if (user) set(ref(database, `users/${user.id}/feedConsumption`), updated).catch(() => {});
  }, [user]);

  // تحميل بيانات الأعلاف من Firebase
  useEffect(() => {
    if (!user) return;
    onValue(ref(database, `users/${user.id}/feeds`), (snap) => { if (snap.exists()) setFeeds(snap.val()); });
    onValue(ref(database, `users/${user.id}/feedPurchases`), (snap) => { if (snap.exists()) setFeedPurchases(snap.val()); });
    onValue(ref(database, `users/${user.id}/feedConsumption`), (snap) => { if (snap.exists()) setFeedConsumption(snap.val()); });
  }, [user]);

  // حساب الاستهلاك اليومي الكلي لكل علف بناءً على عدد الحيوانات
  const dailyConsumptionPerFeed = useMemo(() => {
    const result = {};
    feeds.forEach(feed => { result[feed.name] = 0; });
    Object.entries(animals).forEach(([type, typeAnimals]) => {
      if (!typeAnimals) return;
      const activeCount = Object.values(typeAnimals).filter(a => a.status === 'active' || a.status === 'productive').length;
      if (activeCount === 0) return;
      const typeConsumption = feedConsumption[type] || {};
      feeds.forEach(feed => {
        const kgPerDay = parseFloat(typeConsumption[feed.name]) || 0;
        result[feed.name] = (result[feed.name] || 0) + (kgPerDay * activeCount);
      });
    });
    return result;
  }, [animals, feeds, feedConsumption]);

  // حساب عدد الحيوانات النشطة لكل نوع
  const activeCountByType = useMemo(() => {
    const result = {};
    Object.entries(animals).forEach(([type, typeAnimals]) => {
      if (!typeAnimals) return;
      result[type] = Object.values(typeAnimals).filter(a => a.status === 'active' || a.status === 'productive').length;
    });
    return result;
  }, [animals]);

  // حساب آخر سعر شراء لكل علف
  const lastPricePerFeed = useMemo(() => {
    const result = {};
    feedPurchases.forEach(p => {
      const existing = result[p.feedId];
      if (!existing || new Date(p.date) > new Date(existing.date)) {
        result[p.feedId] = { price: parseFloat(p.pricePerUnit) || 0, date: p.date };
      }
    });
    return result;
  }, [feedPurchases]);

  // التوقعات: كم يوم يكفي المخزون + تكاليف
  const feedForecast = useMemo(() => {
    return feeds.map(feed => {
      const dailyKg = dailyConsumptionPerFeed[feed.name] || 0;
      const stockKg = (parseFloat(feed.stock) || 0) * (parseFloat(feed.unitWeight) || 1);
      const daysLeft = dailyKg > 0 ? Math.floor(stockKg / dailyKg) : null;
      const lastPrice = lastPricePerFeed[feed.id];
      const pricePerKg = lastPrice && feed.unitWeight ? lastPrice.price / feed.unitWeight : 0;
      const dailyCost = dailyKg * pricePerKg;
      const weeklyCost = dailyCost * 7;
      const monthlyCost = dailyCost * 30;
      const yearlyCost = dailyCost * 365;
      const alert = daysLeft !== null && daysLeft <= (feed.minAlert * 7 || 21);
      return { ...feed, dailyKg, stockKg, daysLeft, pricePerKg, dailyCost, weeklyCost, monthlyCost, yearlyCost, alert, lastPrice };
    });
  }, [feeds, dailyConsumptionPerFeed, lastPricePerFeed]);

  // ===== الاستهلاك الذكي من سجل المشتريات =====
  const smartConsumption = useMemo(() => {
    return feeds.map(feed => {
      const purchases = [...feedPurchases.filter(p => p.feedId === feed.id)]
        .sort((a, b) => new Date(a.date) - new Date(b.date));

      if (purchases.length < 2) {
        return { ...feed, purchases, intervals: [], avgDailyBags: null, avgDailyKg: null, lastPurchaseDate: purchases[0]?.date || null, nextPurchaseEstimate: null, daysUntilNext: null, confidence: 'low', needsAlert: false, weeklyCost: null, monthlyCost: null, yearlyCost: null };
      }

      // احسب الاستهلاك من كل فجوة — مع الأخذ بالحسبان الكمية المتبقية
      const intervals = [];
      for (let i = 0; i < purchases.length - 1; i++) {
        const days = Math.floor((new Date(purchases[i+1].date) - new Date(purchases[i].date)) / 86400000);
        if (days > 0) {
          const prevQty = parseFloat(purchases[i].qty) || 0;
          const remainingAtNext = parseFloat(purchases[i+1].remainingFromPrev) || 0;
          const consumed = prevQty - remainingAtNext;
          const effectiveConsumed = consumed > 0 ? consumed : prevQty;
          intervals.push({
            from: purchases[i].date,
            to: purchases[i+1].date,
            qty: prevQty,
            remainingAtNext,
            consumed: effectiveConsumed,
            days,
            dailyBags: effectiveConsumed / days,
            dailyKg: (effectiveConsumed * (parseFloat(feed.unitWeight) || 1)) / days,
            hasRemaining: purchases[i+1].remainingFromPrev !== undefined && purchases[i+1].remainingFromPrev !== '',
          });
        }
      }

      if (intervals.length === 0) return { ...feed, purchases, intervals: [], avgDailyBags: null, avgDailyKg: null, lastPurchaseDate: null, nextPurchaseEstimate: null, daysUntilNext: null, confidence: 'low', needsAlert: false, weeklyCost: null, monthlyCost: null, yearlyCost: null };

      // متوسط مرجّح — الأحدث أكثر وزناً
      const totalWeight = intervals.reduce((s, _, i) => s + (i + 1), 0);
      const weightedAvgBags = intervals.reduce((s, iv, i) => s + iv.dailyBags * (i + 1), 0) / totalWeight;
      const weightedAvgKg = intervals.reduce((s, iv, i) => s + iv.dailyKg * (i + 1), 0) / totalWeight;

      // ===== آخر نقطة مرجعية: التحديث اليدوي أو آخر شراء =====
      const lastPurchase = purchases[purchases.length - 1];
      const lastPurchaseDate = lastPurchase.date;
      const lastPurchaseQty = parseFloat(lastPurchase.qty) || 0;
      const remainingFromLastPurchase = parseFloat(lastPurchase.remainingFromPrev) || 0;

      // ابحث عن آخر تحديث يدوي لهذا العلف بعد آخر شراء
      const relevantManual = [...manualStockUpdates]
        .filter(u => u.values && u.values[feed.id] !== undefined && u.values[feed.id] !== '' && u.date >= lastPurchaseDate)
        .sort((a, b) => new Date(b.date) - new Date(a.date));
      const latestManual = relevantManual[0];

      let anchorDate, anchorQty, anchorType;
      if (latestManual && latestManual.date > lastPurchaseDate) {
        // التحديث اليدوي أحدث — استخدمه كنقطة انطلاق
        anchorDate = latestManual.date;
        anchorQty = parseFloat(latestManual.values[feed.id]) || 0;
        anchorType = 'manual';
      } else {
        // آخر شراء هو المرجع — خصم ما استُهلك منذ الشراء حتى آخر تحديث يدوي (إن وجد في نفس اليوم)
        anchorDate = lastPurchaseDate;
        anchorQty = lastPurchaseQty - remainingFromLastPurchase;
        if (anchorQty <= 0) anchorQty = lastPurchaseQty;
        anchorType = 'purchase';
      }

      const daysFromAnchor = Math.floor((new Date() - new Date(anchorDate)) / 86400000);
      const estimatedConsumedSinceAnchor = weightedAvgBags * daysFromAnchor;
      const currentStock = Math.max(0, anchorQty - estimatedConsumedSinceAnchor);
      const daysUntilNext = weightedAvgBags > 0 ? Math.max(0, Math.round(currentStock / weightedAvgBags)) : null;

      const nextDate = new Date();
      if (daysUntilNext !== null) nextDate.setDate(nextDate.getDate() + daysUntilNext);
      const nextPurchaseEstimate = daysUntilNext !== null ? nextDate.toISOString().split('T')[0] : null;

      // مستوى الثقة
      const confidence = intervals.length >= 4 ? 'high' : intervals.length >= 2 ? 'medium' : 'low';

      // التكاليف
      const lastPrice = lastPricePerFeed[feed.id];
      const pricePerBag = lastPrice ? lastPrice.price : 0;
      const weeklyCost = pricePerBag > 0 ? weightedAvgBags * 7 * pricePerBag : null;
      const monthlyCost = pricePerBag > 0 ? weightedAvgBags * 30 * pricePerBag : null;
      const yearlyCost = pricePerBag > 0 ? weightedAvgBags * 365 * pricePerBag : null;

      // تنبيه إذا باقي أقل من 7 أيام
      const needsAlert = daysUntilNext !== null && daysUntilNext <= 7;

      return {
        ...feed,
        purchases,
        intervals,
        avgDailyBags: weightedAvgBags,
        avgDailyKg: weightedAvgKg,
        lastPurchaseDate,
        lastPurchaseQty,
        currentStock: Math.round(currentStock * 10) / 10,
        anchorDate,
        anchorQty,
        anchorType,
        daysFromAnchor,
        daysUntilNext,
        nextPurchaseEstimate,
        confidence,
        needsAlert,
        weeklyCost,
        monthlyCost,
        yearlyCost,
        lastPricePerBag: pricePerBag,
        latestManual,
      };
    });
  }, [feeds, feedPurchases, lastPricePerFeed, manualStockUpdates]);

  const handleSaveFeed = () => {
    if (!feedForm.name) { alert('أدخل اسم العلف'); return; }
    let updated;
    const feedData = { ...feedForm, unitWeight: parseFloat(feedForm.unitWeight) || 1, stock: parseFloat(feedForm.stock) || 0, minAlert: parseFloat(feedForm.minAlert) || 3 };
    if (editFeedId) {
      updated = feeds.map(f => f.id === editFeedId ? { ...f, ...feedData } : f);
    } else {
      updated = [...feeds, { id: `feed_${Date.now()}`, ...feedData }];
    }
    saveFeeds(updated);
    setFeedForm({ name: '', unit: 'كيس', unitWeight: 50, stock: 0, minAlert: 3 });
    setEditFeedId(null);
    setShowAddFeed(false);
  };

  const handleSavePurchase = () => {
    if (!purchaseForm.feedId || !purchaseForm.qty) { alert('اختر العلف وأدخل الكمية'); return; }
    const feed = feeds.find(f => f.id === purchaseForm.feedId);
    if (!feed) return;
    const qty = parseFloat(purchaseForm.qty) || 0;
    const remaining = parseFloat(purchaseForm.remainingFromPrev) || 0;

    if (editPurchaseId) {
      // تعديل — لا تغير المخزون
      const updated = feedPurchases.map(p => p.id === editPurchaseId ? {
        ...p, ...purchaseForm, qty, pricePerUnit: parseFloat(purchaseForm.pricePerUnit) || 0,
        totalCost: qty * (parseFloat(purchaseForm.pricePerUnit) || 0),
        feedName: feed.name, remainingFromPrev: remaining
      } : p);
      saveFeedPurchases(updated);
      setEditPurchaseId(null);
    } else {
      // إضافة جديدة — حدّث المخزون
      const updatedFeeds = feeds.map(f => f.id === purchaseForm.feedId ? { ...f, stock: (parseFloat(f.stock) || 0) + qty } : f);
      saveFeeds(updatedFeeds);
      const newPurchase = { id: `fp_${Date.now()}`, ...purchaseForm, qty, pricePerUnit: parseFloat(purchaseForm.pricePerUnit) || 0, totalCost: qty * (parseFloat(purchaseForm.pricePerUnit) || 0), feedName: feed.name, remainingFromPrev: remaining };
      saveFeedPurchases([...feedPurchases, newPurchase]);
      alert(`✓ تم تسجيل شراء ${qty} ${feed.unit} من ${feed.name}`);
    }
    setPurchaseForm({ feedId: '', date: new Date().toISOString().split('T')[0], qty: '', pricePerUnit: '', notes: '', remainingFromPrev: '' });
    setShowAddPurchase(false);
  };

  // ===== دوال الطاقة الشمسية =====
  const saveBatteries = useCallback((updated) => {
    setBatteries(updated);
    localStorage.setItem('solarBatteries', JSON.stringify(updated));
    if (user) set(ref(database, `users/${user.id}/solarBatteries`), updated).catch(() => {});
  }, [user]);

  const saveBatteryLocations = useCallback((updated) => {
    setBatteryLocations(updated);
    localStorage.setItem('batteryLocations', JSON.stringify(updated));
    if (user) set(ref(database, `users/${user.id}/batteryLocations`), updated).catch(() => {});
  }, [user]);

  // تحليل العمر الافتراضي الذكي
  const batteryLifespanAnalysis = useMemo(() => {
    // البطاريات المتقاعدة — لها عمر فعلي معروف
    const retired = batteries.filter(b => b.serviceStatus === 'retired' && b.purchaseDate);
    const active = batteries.filter(b => b.serviceStatus !== 'retired' && b.purchaseDate);

    // حساب العمر الفعلي لكل بطارية متقاعدة
    const retiredData = retired.map(b => {
      const daysInService = Math.floor((new Date() - new Date(b.purchaseDate)) / 86400000);
      return { ...b, actualDays: daysInService, actualYears: (daysInService / 365).toFixed(1) };
    });

    // متوسط العمر الفعلي من البطاريات المتقاعدة
    const avgActualDays = retiredData.length > 0
      ? retiredData.reduce((s, b) => s + b.actualDays, 0) / retiredData.length
      : null;

    // تحليل البطاريات النشطة
    const activeAnalysis = active.map(b => {
      const daysInService = Math.floor((new Date() - new Date(b.purchaseDate)) / 86400000);
      const expectedDays = b.lifespanYears * 365;
      const remaining = Math.max(0, expectedDays - daysInService);
      const pctUsed = Math.round((daysInService / expectedDays) * 100);

      // التوقع بناءً على متوسط البطاريات السابقة
      const smartExpectedDays = avgActualDays || expectedDays;
      const smartRemaining = Math.max(0, smartExpectedDays - daysInService);
      const smartEndDate = new Date(new Date(b.purchaseDate).getTime() + smartExpectedDays * 86400000);

      // درجة الخطر
      const riskLevel = pctUsed >= 90 ? 'critical' : pctUsed >= 75 ? 'high' : pctUsed >= 50 ? 'medium' : 'low';

      return { ...b, daysInService, remaining, pctUsed, smartRemaining, smartEndDate, riskLevel,
        smartExpectedYears: (smartExpectedDays / 365).toFixed(1) };
    });

    return { retiredData, activeAnalysis, avgActualDays, avgActualYears: avgActualDays ? (avgActualDays / 365).toFixed(1) : null };
  }, [batteries]);

  const savePanels = useCallback((updated) => {
    setPanels(updated);
    localStorage.setItem('solarPanels', JSON.stringify(updated));
    if (user) set(ref(database, `users/${user.id}/solarPanels`), updated).catch(() => {});
  }, [user]);

  const saveInverters = useCallback((updated) => {
    setInverters(updated);
    localStorage.setItem('solarInverters', JSON.stringify(updated));
    if (user) set(ref(database, `users/${user.id}/solarInverters`), updated).catch(() => {});
  }, [user]);

  // تحميل بيانات الطاقة من Firebase
  useEffect(() => {
    if (!user) return;
    onValue(ref(database, `users/${user.id}/solarBatteries`), (snap) => { if (snap.exists()) setBatteries(snap.val()); });
    onValue(ref(database, `users/${user.id}/batteryLocations`), (snap) => { if (snap.exists()) setBatteryLocations(snap.val()); });
    onValue(ref(database, `users/${user.id}/solarPanels`), (snap) => { if (snap.exists()) setPanels(snap.val()); });
    onValue(ref(database, `users/${user.id}/solarInverters`), (snap) => { if (snap.exists()) setInverters(snap.val()); });
  }, [user]);

  // حساب الأيام المتبقية من تاريخ بداية
  const daysRemaining = (startDate, totalDays) => {
    if (!startDate) return null;
    const elapsed = Math.floor((new Date() - new Date(startDate)) / 86400000);
    return Math.max(0, totalDays - elapsed);
  };

  // نسبة مئوية للعمر المتبقي
  const lifePct = (remaining, total) => remaining !== null ? Math.round((remaining / total) * 100) : null;

  // لون العداد
  const counterColor = (days, totalDays) => {
    if (days === null) return '#bbb';
    if (days === 0) return '#e74c3c';
    const pct = days / totalDays;
    if (pct <= 0.15) return '#e74c3c';
    if (pct <= 0.30) return '#e67e22';
    return '#27ae60';
  };

  const handleSaveBattery = () => {
    if (!batteryForm.name) { alert('أدخل اسم البطارية'); return; }
    const data = {
      ...batteryForm,
      capacity: parseFloat(batteryForm.capacity) || 0,
      voltage: parseFloat(batteryForm.voltage) || 0,
      purchasePrice: parseFloat(batteryForm.purchasePrice) || 0,
      warrantyYears: parseFloat(batteryForm.warrantyYears) || 1,
      lifespanYears: parseFloat(batteryForm.lifespanYears) || 2,
      serviceStatus: batteryForm.serviceStatus || 'active',
    };
    // أضف الموقع لقائمة المواقع إن لم يكن موجوداً
    if (batteryForm.location && !batteryLocations.includes(batteryForm.location)) {
      saveBatteryLocations([...batteryLocations, batteryForm.location]);
    }
    let updated;
    if (editBatteryId) {
      updated = batteries.map(b => b.id === editBatteryId ? { ...b, ...data } : b);
    } else {
      updated = [...batteries, { id: `bat_${Date.now()}`, ...data }];
    }
    saveBatteries(updated);
    setBatteryForm({ name: '', location: '', brand: '', country: '', capacity: '', voltage: '', purchaseDate: '', warrantyYears: 1, lifespanYears: 2, purchasePrice: '', serviceStatus: 'active', notes: '' });
    setEditBatteryId(null);
    setShowAddBattery(false);
  };

  const handleSavePanel = () => {
    if (!panelForm.name) { alert('أدخل اسم/رقم اللوح'); return; }
    const data = { ...panelForm, washIntervalDays: parseInt(panelForm.washIntervalDays) || 60 };
    let updated;
    if (editPanelId) {
      updated = panels.map(p => p.id === editPanelId ? { ...p, ...data } : p);
    } else {
      updated = [...panels, { id: `panel_${Date.now()}`, ...data }];
    }
    savePanels(updated);
    setPanelForm({ name: '', location: '', description: '', lastWash: '', washIntervalDays: 60, notes: '' });
    setEditPanelId(null);
    setShowAddPanel(false);
  };

  const handleSaveInverter = () => {
    if (!inverterForm.name) { alert('أدخل اسم الإنفرتر'); return; }
    const data = {
      ...inverterForm,
      capacity: parseFloat(inverterForm.capacity) || 0,
      purchasePrice: parseFloat(inverterForm.purchasePrice) || 0,
      warrantyYears: parseFloat(inverterForm.warrantyYears) || 2,
      serviceStatus: inverterForm.serviceStatus || 'active',
    };
    let updated;
    if (editInverterId) {
      updated = inverters.map(i => i.id === editInverterId ? { ...i, ...data } : i);
    } else {
      updated = [...inverters, { id: `inv_${Date.now()}`, ...data }];
    }
    saveInverters(updated);
    setInverterForm({ name: '', brand: '', capacity: '', purchaseDate: '', warrantyYears: 2, purchasePrice: '', serviceStatus: 'active', notes: '' });
    setEditInverterId(null);
    setShowAddInverter(false);
  };

  // إجماليات تكاليف الطاقة
  const solarCosts = useMemo(() => {
    const totalBatteryCost = batteries.reduce((s, b) => s + (parseFloat(b.purchasePrice) || 0), 0);
    const totalInverterCost = inverters.reduce((s, i) => s + (parseFloat(i.purchasePrice) || 0), 0);
    return { totalBatteryCost, totalInverterCost, grandTotal: totalBatteryCost + totalInverterCost };
  }, [batteries, inverters]);

  // ===== دوال الغاز =====
  const saveGasCylinders = useCallback((updated) => {
    setGasCylinders(updated);
    localStorage.setItem('gasCylinders', JSON.stringify(updated));
    if (user) set(ref(database, `users/${user.id}/gasCylinders`), updated).catch(() => {});
  }, [user]);

  useEffect(() => {
    if (!user) return;
    onValue(ref(database, `users/${user.id}/gasCylinders`), (snap) => { if (snap.exists()) setGasCylinders(snap.val()); });
  }, [user]);

  // حساب معدل الاستهلاك (أيام بين التعبئات)
  const gasStats = useMemo(() => {
    return gasCylinders.map(cyl => {
      const refills = [...(cyl.refills || [])].sort((a, b) => new Date(a.date) - new Date(b.date));
      if (refills.length === 0) return { ...cyl, avgDays: null, lastRefill: null, nextEstimate: null, totalSpent: 0, daysLeft: null };
      const lastRefill = refills[refills.length - 1];
      const totalSpent = refills.reduce((s, r) => s + (parseFloat(r.price) || 0), 0);

      // حساب المتوسط من الفجوات بين التعبئات
      let avgDays = null;
      if (refills.length >= 2) {
        const gaps = [];
        for (let i = 1; i < refills.length; i++) {
          const gap = Math.floor((new Date(refills[i].date) - new Date(refills[i-1].date)) / 86400000);
          if (gap > 0) gaps.push(gap);
        }
        if (gaps.length > 0) avgDays = Math.round(gaps.reduce((a, b) => a + b, 0) / gaps.length);
      }

      const daysSinceLast = Math.floor((new Date() - new Date(lastRefill.date)) / 86400000);
      const daysLeft = avgDays ? Math.max(0, avgDays - daysSinceLast) : null;
      const nextEstimate = avgDays ? new Date(new Date(lastRefill.date).getTime() + avgDays * 86400000).toISOString().split('T')[0] : null;
      const avgPrice = refills.length > 0 ? totalSpent / refills.length : 0;
      const monthlyEstimate = avgDays ? (avgPrice / avgDays) * 30 : null;
      const yearlyEstimate = avgDays ? (avgPrice / avgDays) * 365 : null;
      const alertDays = Math.round((avgDays || 30) * 0.2); // تنبيه عند 20% متبقي
      const needsAlert = daysLeft !== null && daysLeft <= alertDays;

      return { ...cyl, refills, avgDays, lastRefill, nextEstimate, totalSpent, daysLeft, daysSinceLast, avgPrice, monthlyEstimate, yearlyEstimate, needsAlert, alertDays };
    });
  }, [gasCylinders]);

  const gasTotalStats = useMemo(() => {
    const total = gasStats.reduce((s, c) => s + c.totalSpent, 0);
    const avgMonthly = gasStats.reduce((s, c) => s + (c.monthlyEstimate || 0), 0);
    const avgYearly = gasStats.reduce((s, c) => s + (c.yearlyEstimate || 0), 0);
    return { total, avgMonthly, avgYearly };
  }, [gasStats]);

  // ===== تحليل ذكي للغاز مع تنبيه التسريب =====
  const gasSmartAnalysis = useMemo(() => {
    return gasCylinders.map(cyl => {
      const refills = [...(cyl.refills || [])].sort((a, b) => new Date(a.date) - new Date(b.date));
      if (refills.length < 2) return { ...cyl, intervals: [], avgDays: null, smartDaysLeft: null, smartNextDate: null, leakAlert: false };

      const intervals = [];
      for (let i = 0; i < refills.length - 1; i++) {
        const days = Math.floor((new Date(refills[i+1].date) - new Date(refills[i].date)) / 86400000);
        if (days > 0) intervals.push({ from: refills[i].date, to: refills[i+1].date, days });
      }
      // متوسط مرجّح للأحدث
      const totalW = intervals.reduce((s, _, i) => s + (i + 1), 0);
      const avgDays = Math.round(intervals.reduce((s, iv, i) => s + iv.days * (i + 1), 0) / totalW);

      const lastRefill = refills[refills.length - 1];
      const daysSinceLast = Math.floor((new Date() - new Date(lastRefill.date)) / 86400000);
      const smartDaysLeft = Math.max(0, avgDays - daysSinceLast);
      const smartNextDate = new Date(new Date(lastRefill.date).getTime() + avgDays * 86400000).toISOString().split('T')[0];

      // تنبيه اسبوعين قبل
      const alertSoon = smartDaysLeft <= 14;
      // تنبيه تسريب: انتهى 30% قبل المعدل
      const leakThreshold = avgDays * 0.7;
      const leakAlert = daysSinceLast < leakThreshold && smartDaysLeft === 0;

      return { ...cyl, refills, intervals, avgDays, daysSinceLast, smartDaysLeft, smartNextDate, alertSoon, leakAlert, lastRefillDate: lastRefill.date };
    });
  }, [gasCylinders]);

  // ===== تنبيهات مركزية =====
  const allAlerts = useMemo(() => {
    const alerts = [];
    const today = new Date();
    const daysDiff = (dateStr) => dateStr ? Math.ceil((new Date(dateStr) - today) / 86400000) : null;

    // 🔋 البطاريات — ضمان وعمر (فقط داخل الخدمة)
    batteries.filter(bat => bat.serviceStatus !== 'retired').forEach(bat => {
      const wDays = daysRemaining(bat.purchaseDate, Math.round(bat.warrantyYears * 365));
      const lDays = daysRemaining(bat.purchaseDate, Math.round(bat.lifespanYears * 365));
      if (wDays !== null && wDays <= 30)
        alerts.push({ id: `bat-w-${bat.id}`, system: '🔋 الطاقة الشمسية', item: bat.name, msg: wDays === 0 ? 'انتهى الضمان!' : `ينتهي الضمان خلال ${wDays} يوم`, urgency: wDays === 0 ? 'critical' : wDays <= 7 ? 'high' : 'medium', action: () => { setShowAlertsCenter(false); setShowSolarSystem(true); setSolarTab('batteries'); } });
      if (lDays !== null && lDays <= 60)
        alerts.push({ id: `bat-l-${bat.id}`, system: '🔋 الطاقة الشمسية', item: bat.name, msg: lDays === 0 ? '⚠️ انتهى العمر الافتراضي — استبدل!' : `ينتهي العمر الافتراضي خلال ${lDays} يوم`, urgency: lDays === 0 ? 'critical' : lDays <= 14 ? 'high' : 'medium', action: () => { setShowAlertsCenter(false); setShowSolarSystem(true); setSolarTab('batteries'); } });
    });

    // ⚡ الإنفرتر — ضمان (فقط داخل الخدمة)
    inverters.filter(inv => inv.serviceStatus !== 'retired').forEach(inv => {
      const wDays = daysRemaining(inv.purchaseDate, Math.round(inv.warrantyYears * 365));
      if (wDays !== null && wDays <= 30)
        alerts.push({ id: `inv-${inv.id}`, system: '⚡ الإنفرتر', item: inv.name, msg: wDays === 0 ? 'انتهى الضمان!' : `ينتهي الضمان خلال ${wDays} يوم`, urgency: wDays === 0 ? 'critical' : 'medium', action: () => { setShowAlertsCenter(false); setShowSolarSystem(true); setSolarTab('inverter'); } });
    });

    // ☀️ الألواح — غسيل
    panels.forEach(panel => {
      const d = daysRemaining(panel.lastWash, panel.washIntervalDays);
      if (d !== null && d <= 7)
        alerts.push({ id: `panel-${panel.id}`, system: '☀️ الألواح الشمسية', item: panel.name, msg: d === 0 ? 'حان وقت الغسيل!' : `موعد الغسيل خلال ${d} يوم`, urgency: d === 0 ? 'high' : 'medium', action: () => { setShowAlertsCenter(false); setShowSolarSystem(true); setSolarTab('panels'); } });
    });

    // ⚙️ المواطير — عمر افتراضي
    pumps.forEach(pump => {
      const rem = pumpRemainingDays(pump.purchaseDate, pump.lifespan);
      if (rem !== null && rem <= 60)
        alerts.push({ id: `pump-life-${pump.id}`, system: '⚙️ المواطير', item: pump.name, msg: rem === 0 ? 'انتهى العمر الافتراضي!' : `ينتهي العمر الافتراضي خلال ${rem} يوم`, urgency: rem === 0 ? 'critical' : rem <= 14 ? 'high' : 'medium', action: () => { setShowAlertsCenter(false); setShowPumpSystem(true); setPumpTab('pumps'); } });
    });

    // 🛢️ زيت المواطير
    pumps.forEach(pump => {
      const oil = oilStatus(pump);
      if (oil.daysLeft !== null && oil.daysLeft <= 3)
        alerts.push({ id: `pump-oil-${pump.id}`, system: '🛢️ زيت المواطير', item: pump.name, msg: oil.daysLeft <= 0 ? `متأخر ${Math.abs(oil.daysLeft)} يوم عن تغيير الزيت!` : `موعد تغيير الزيت خلال ${oil.daysLeft} يوم`, urgency: oil.daysLeft <= 0 ? 'critical' : 'high', action: () => { setShowAlertsCenter(false); setShowPumpSystem(true); setPumpTab('oil'); setSelectedPumpId(pump.id); } });
    });

    // ⛽ بنزين المواطير — تنبيه عند 8 أيام
    petrolStats.forEach(pump => {
      if (pump.needsAlert || (pump.daysLeft !== null && pump.daysLeft <= 8))
        alerts.push({ id: `petrol-${pump.id}`, system: '⛽ بنزين المواطير', item: pump.name, msg: `يحتاج تعبئة بنزين — باقي تقريباً ${pump.daysLeft} يوم`, urgency: pump.daysLeft === 0 ? 'critical' : pump.daysLeft <= 3 ? 'high' : 'medium', action: () => { setShowAlertsCenter(false); setShowPumpSystem(true); setPumpTab('petrol'); } });
    });

    // 🌾 تنبيه نفاذ علف بناء على التوقع الذكي (7 أيام)
    smartConsumption.forEach(feed => {
      if (feed.daysUntilNext !== null && feed.daysUntilNext <= 7 && feed.avgDailyBags)
        alerts.push({ id: `smartfeed-${feed.id}`, system: '🌾 نفاذ علف — توقع ذكي', item: feed.name, msg: feed.daysUntilNext === 0 ? 'نفد العلف المتوقع — اشترِ الآن!' : `متوقع النفاد خلال ${feed.daysUntilNext} يوم`, urgency: feed.daysUntilNext === 0 ? 'critical' : feed.daysUntilNext <= 3 ? 'high' : 'medium', action: () => { setShowAlertsCenter(false); setShowFeedSystem(true); setFeedTab('smart'); } });
    });

    // 💊 مخزون الأدوية المنخفض
    vetInventory.forEach(drug => {
      if (drug.needsCritical)
        alerts.push({ id: `vetstock-crit-${drug.id}`, system: '💊 مخزون الأدوية', item: drug.name, msg: `مخزون حرج: ${drug.currentStock} ${drug.unit} فقط — اشترِ الآن`, urgency: 'critical', action: () => { setShowAlertsCenter(false); setShowVetLibrary(true); setVetTab('inventory'); } });
      else if (drug.needsAlert)
        alerts.push({ id: `vetstock-${drug.id}`, system: '💊 مخزون الأدوية', item: drug.name, msg: `مخزون منخفض: ${drug.currentStock} ${drug.unit} — قارب على النفاد`, urgency: 'high', action: () => { setShowAlertsCenter(false); setShowVetLibrary(true); setVetTab('inventory'); } });
    });

    // 💊 الأدوية — انتهاء صلاحية (بالدفعات)
    medicines.forEach(med => {
      const batches = med.batches || [];
      if (batches.length > 0) {
        batches.forEach((batch, bi) => {
          const d = daysUntilExpiry(batch.expiry);
          if (d !== null && d <= 90)
            alerts.push({ id: `med-${med.id}-${batch.id}`, system: '💊 المكتبة البيطرية', item: `${med.name} — دفعة ${bi + 1} (${batch.boxes} ${med.unit})`, msg: d <= 0 ? 'انتهت الصلاحية!' : `تنتهي الصلاحية خلال ${d} يوم`, urgency: d <= 0 ? 'critical' : d <= 30 ? 'high' : 'medium', action: () => { setShowAlertsCenter(false); setShowVetLibrary(true); setVetTab('inventory'); } });
        });
      } else {
        const d = daysUntilExpiry(med.expiry);
        if (d !== null && d <= 90)
          alerts.push({ id: `med-${med.id}`, system: '💊 المكتبة البيطرية', item: med.name, msg: d <= 0 ? 'انتهت الصلاحية!' : `تنتهي الصلاحية خلال ${d} يوم`, urgency: d <= 0 ? 'critical' : d <= 30 ? 'high' : 'medium', action: () => { setShowAlertsCenter(false); setShowVetLibrary(true); setVetTab('inventory'); } });
      }
    });

    // 🌾 الأعلاف — مخزون منخفض
    feedForecast.forEach(feed => {
      if (feed.alert)
        alerts.push({ id: `feed-${feed.id}`, system: '🌾 الأعلاف', item: feed.name, msg: feed.daysLeft !== null ? `يكفي ${feed.daysLeft} يوم فقط — المخزون منخفض` : 'المخزون صفر!', urgency: feed.daysLeft === 0 || feed.daysLeft === null ? 'critical' : feed.daysLeft <= 7 ? 'high' : 'medium', action: () => { setShowAlertsCenter(false); setShowFeedSystem(true); setFeedTab('forecast'); } });
    });

    // 🔵 الغاز — تنبيه نفاذ + توقع ذكي
    gasSmartAnalysis.forEach(cyl => {
      if (cyl.leakAlert)
        alerts.push({ id: `gas-leak-${cyl.id}`, system: '🔵 الغاز — تسريب محتمل!', item: cyl.name, msg: `⚠️ الغاز انتهى أبكر من المعدل بأكثر من 30% — تحقق من التسريبات`, urgency: 'critical', action: () => { setShowAlertsCenter(false); setShowGasSystem(true); setGasTab('smart'); } });
      else if (cyl.smartDaysLeft !== null && cyl.smartDaysLeft <= 10)
        alerts.push({ id: `gas-${cyl.id}`, system: '🔵 الغاز — توقع ذكي', item: cyl.name, msg: cyl.smartDaysLeft === 0 ? '⛽ حان وقت التعبئة الآن!' : `باقي تقريباً ${cyl.smartDaysLeft} يوم على النفاذ — التاريخ المتوقع: ${cyl.smartNextDate ? new Date(cyl.smartNextDate).toLocaleDateString('en-GB') : ''}`, urgency: cyl.smartDaysLeft <= 2 ? 'critical' : cyl.smartDaysLeft <= 5 ? 'high' : 'medium', action: () => { setShowAlertsCenter(false); setShowGasSystem(true); setGasTab('smart'); } });
      else if (!cyl.smartDaysLeft && cyl.lastRefillDate) {
        // أسطوانة عبّأناها مرة واحدة فقط — بلّغ إذا مضى على آخر تعبئة أكثر من 20 يوم
        const daysSince = Math.floor((new Date() - new Date(cyl.lastRefillDate)) / 86400000);
        if (daysSince >= 20)
          alerts.push({ id: `gas-old-${cyl.id}`, system: '🔵 الغاز', item: cyl.name, msg: `مضى ${daysSince} يوم على آخر تعبئة — تحقق من الكمية المتبقية`, urgency: daysSince >= 30 ? 'high' : 'medium', action: () => { setShowAlertsCenter(false); setShowGasSystem(true); setGasTab('cylinders'); } });
      }
    });

    // 🔧 صيانة المواطير القادمة
    pumpMaintenance.forEach(rec => {
      const d = daysDiff(rec.nextDate);
      if (d !== null && d <= 14 && d >= 0)
        alerts.push({ id: `pumaint-${rec.id}`, system: '🔧 صيانة المواطير', item: rec.title, msg: d === 0 ? 'موعد الصيانة اليوم!' : `موعد الصيانة خلال ${d} يوم`, urgency: d === 0 ? 'critical' : d <= 3 ? 'high' : 'medium', action: () => { setShowAlertsCenter(false); setShowPumpSystem(true); setPumpTab('pumpmaint'); } });
    });

    // 🔧 صيانة الطاقة الشمسية القادمة
    solarMaintenance.forEach(rec => {
      const d = daysDiff(rec.nextDate);
      if (d !== null && d <= 14 && d >= 0)
        alerts.push({ id: `solmaint-${rec.id}`, system: '🔧 صيانة الطاقة', item: rec.title, msg: d === 0 ? 'موعد الصيانة اليوم!' : `موعد الصيانة خلال ${d} يوم`, urgency: d === 0 ? 'critical' : d <= 3 ? 'high' : 'medium', action: () => { setShowAlertsCenter(false); setShowSolarSystem(true); setSolarTab('solarmaint'); } });
    });

    // 🏗️ صيانة المزرعة القادمة
    farmMaintenance.forEach(rec => {
      const d = daysDiff(rec.nextDate);
      if (d !== null && d <= 14 && d >= 0)
        alerts.push({ id: `farmmaint-${rec.id}`, system: '🏗️ صيانة المزرعة', item: rec.title, msg: d === 0 ? 'موعد الصيانة اليوم!' : `موعد الصيانة خلال ${d} يوم`, urgency: d === 0 ? 'critical' : d <= 3 ? 'high' : 'medium', action: () => { setShowAlertsCenter(false); setShowFarmMaintSystem(true); } });
    });

    // 📅 المهام والتذكيرات
    tasks.filter(tk => tk.active !== false && tk.due).forEach(tk => {
      const d = daysDiff(tk.due);
      if (d !== null && d <= 3)
        alerts.push({ id: `task-${tk.id}`, system: '📅 المهام والتذكيرات', item: tk.title, msg: d < 0 ? `متأخرة ${-d} يوم` : d === 0 ? 'موعدها اليوم' : `بعد ${d} يوم`, urgency: d <= 0 ? 'high' : 'medium', action: () => { setShowAlertsCenter(false); setActivePage('tasks'); } });
    });

    // 🕌 عيد الأضحى
    const eidDays = Math.round((eidDate.getTime() - todayStart().getTime()) / 86400000);
    if (eidDays >= 0 && eidDays <= 60) {
      let okN = 0; let noN = 0;
      flattenAnimals(animals).filter(isActiveAnimal).forEach(a => {
        const info = udhiyahInfo(a, eidDate, settings);
        if (info) { if (info.eligible) okN++; else noN++; }
      });
      alerts.push({ id: 'eid-soon', system: '🕌 عيد الأضحى', item: eidDays === 0 ? 'اليوم' : `بعد ${eidDays} يوم`, msg: `${okN} رأس يضحي يوم العيد، و ${noN} رأس لا يبلغ العمر المطلوب`, urgency: eidDays <= 14 ? 'high' : 'medium', action: () => { setShowAlertsCenter(false); setActivePage('udhiyah'); } });
    }

    // 🤰 الحوامل القريبة من الولادة والمتأخرة
    flattenAnimals(animals).filter(isActiveAnimal).forEach(a => {
      const pi = pregInfo(a);
      if (!pi || (!pi.near && !pi.overdue)) return;
      alerts.push({ id: `preg-${a.type}-${a.id}`, system: '🤰 الولادات', item: `${speciesShort(a.type)} رقم ${a.tagNo || a.number}`, msg: pi.overdue ? `تجاوزت موعد الولادة المتوقع بـ ${-pi.left} يوم` : pi.left === 0 ? 'موعد ولادتها المتوقع اليوم' : `ولادة متوقعة خلال ${pi.left} يوم (${fmtDate(pi.due)})`, urgency: pi.overdue || pi.left <= 2 ? 'high' : 'medium', action: () => { setShowAlertsCenter(false); setActivePage('smartherd'); } });
    });

    // ترتيب: critical أولاً ثم high ثم medium
    const order = { critical: 0, high: 1, medium: 2 };
    return alerts.sort((a, b) => order[a.urgency] - order[b.urgency]);
  }, [batteries, inverters, panels, pumps, petrolStats, vetInventory, medicines, feedForecast, smartConsumption, gasSmartAnalysis, pumpMaintenance, solarMaintenance, farmMaintenance, tasks, animals, settings, eidDate]);

  const handleSaveCylinder = () => {
    if (!cylinderForm.name) { alert('أدخل اسم الأسطوانة'); return; }
    const data = { name: cylinderForm.name, location: cylinderForm.location, description: cylinderForm.description, notes: cylinderForm.notes };
    let updated;
    if (editCylinderId) {
      updated = gasCylinders.map(c => c.id === editCylinderId ? { ...c, ...data } : c);
    } else {
      updated = [...gasCylinders, { id: `gas_${Date.now()}`, ...data, refills: [] }];
    }
    // حفظ الموقع في القائمة
    if (data.location && !gasLocations.includes(data.location)) {
      const newLocs = [...gasLocations, data.location];
      setGasLocations(newLocs);
      localStorage.setItem('gasLocations', JSON.stringify(newLocs));
      if (user) set(ref(database, `users/${user.id}/gasLocations`), newLocs).catch(() => {});
    }
    saveGasCylinders(updated);
    setCylinderForm({ name: '', description: '', location: '', notes: '' });
    setEditCylinderId(null);
    setShowAddCylinder(false);
  };

  const handleSaveRefill = () => {
    if (!refillForm.date) { alert('أدخل تاريخ التعبئة'); return; }
    const cyl = gasCylinders.find(c => c.id === refillCylinderId);
    if (!cyl) return;
    const refills = cyl.refills || [];
    if (editRefillId) {
      const updated = gasCylinders.map(c => c.id === refillCylinderId ? { ...c, refills: refills.map(r => r.id === editRefillId ? { ...r, ...refillForm, price: parseFloat(refillForm.price)||0 } : r) } : c);
      saveGasCylinders(updated);
      setEditRefillId(null);
    } else {
      const updated = gasCylinders.map(c => c.id === refillCylinderId ? { ...c, refills: [...refills, { id: `ref_${Date.now()}`, ...refillForm, price: parseFloat(refillForm.price)||0 }] } : c);
      saveGasCylinders(updated);
    }
    setRefillForm({ date: new Date().toISOString().split('T')[0], price: '', notes: '' });
    setShowAddRefill(false);
    setRefillCylinderId(null);
  };

  // ===== دوال العمال =====
  const saveWorkers = useCallback((updated) => {
    setWorkers(updated);
    localStorage.setItem('workersData', JSON.stringify(updated));
    if (user) set(ref(database, `users/${user.id}/workers`), updated).catch(() => {});
  }, [user]);

  useEffect(() => {
    if (!user) return;
    onValue(ref(database, `users/${user.id}/workers`), (snap) => { if (snap.exists()) setWorkers(snap.val()); });
  }, [user]);

  const handleSaveWorker = () => {
    if (!workerForm.name) { alert('أدخل اسم العامل'); return; }
    const data = { ...workerForm, salary: parseFloat(workerForm.salary) || 0 };
    let updated;
    if (editWorkerId) {
      updated = workers.map(w => w.id === editWorkerId ? { ...w, ...data } : w);
    } else {
      updated = [...workers, { id: `w_${Date.now()}`, ...data, costs: [] }];
    }
    saveWorkers(updated);
    setWorkerForm({ name: '', description: '', nationality: '', salary: '', startDate: '', status: 'active', statusDate: '', notes: '' });
    setEditWorkerId(null);
    setShowAddWorker(false);
  };

  const handleSaveWorkerCost = () => {
    if (!workerCostForm.amount || !workerCostForm.date) { alert('أدخل المبلغ والتاريخ'); return; }
    const worker = workers.find(w => w.id === workerCostWorkerId);
    if (!worker) return;
    const costs = worker.costs || [];
    const newCost = { id: `wc_${Date.now()}`, ...workerCostForm, amount: parseFloat(workerCostForm.amount) || 0 };
    const updated = workers.map(w => w.id === workerCostWorkerId ? { ...w, costs: [...costs, newCost] } : w);
    saveWorkers(updated);
    setWorkerCostForm({ date: new Date().toISOString().split('T')[0], type: 'residence', amount: '', description: '', notes: '' });
    setShowAddWorkerCost(false);
    setWorkerCostWorkerId(null);
  };

  // دوال الزاد
  const saveFoodRecords = useCallback((updated) => {
    setFoodRecords(updated);
    localStorage.setItem('workerFoodRecords', JSON.stringify(updated));
    if (user) set(ref(database, `users/${user.id}/workerFoodRecords`), updated).catch(() => {});
  }, [user]);

  useEffect(() => {
    if (!user) return;
    onValue(ref(database, `users/${user.id}/workerFoodRecords`), (snap) => { if (snap.exists()) setFoodRecords(snap.val()); });
  }, [user]);

  const saveManualStockUpdates = useCallback((updated) => {
    setManualStockUpdates(updated);
    localStorage.setItem('manualStockUpdates', JSON.stringify(updated));
    if (user) set(ref(database, `users/${user.id}/manualStockUpdates`), updated).catch(() => {});
  }, [user]);

  useEffect(() => {
    if (!user) return;
    onValue(ref(database, `users/${user.id}/manualStockUpdates`), (snap) => { if (snap.exists()) setManualStockUpdates(snap.val()); });
  }, [user]);

  const handleSaveManualUpdate = () => {
    if (!manualUpdateDate) { alert('أدخل التاريخ'); return; }
    const hasAny = Object.values(manualUpdateValues).some(v => v !== '' && v !== undefined);
    if (!hasAny) { alert('أدخل كمية لعلف واحد على الأقل'); return; }
    let updated;
    if (editManualUpdateId) {
      // تعديل سجل موجود
      updated = manualStockUpdates.map(u => u.id === editManualUpdateId
        ? { ...u, date: manualUpdateDate, values: { ...manualUpdateValues } }
        : u
      );
    } else {
      // إضافة جديدة — احذف أي تحديث بنفس التاريخ واستبدله
      const existing = manualStockUpdates.filter(u => u.date !== manualUpdateDate);
      updated = [...existing, { id: `msu_${Date.now()}`, date: manualUpdateDate, values: { ...manualUpdateValues } }];
    }
    saveManualStockUpdates(updated);
    setManualUpdateValues({});
    setEditManualUpdateId(null);
    setShowManualUpdate(false);
  };

  const handleSaveFood = () => {
    if (!foodForm.date || !foodForm.totalCost) { alert('أدخل التاريخ والتكلفة'); return; }
    const total = parseFloat(foodForm.totalCost) || 0;
    if (!total) { alert('أدخل تكلفة الزاد'); return; }
    let updated;
    if (editFoodId) {
      updated = foodRecords.map(r => r.id === editFoodId ? { ...r, ...foodForm, total } : r);
    } else {
      const rec = { id: `food_${Date.now()}`, ...foodForm, total };
      updated = [...foodRecords, rec];
    }
    saveFoodRecords(updated);
    setFoodForm({ date: new Date().toISOString().split('T')[0], type: 'weekly', totalCost: '', notes: '' });
    setEditFoodId(null);
    setShowAddFood(false);
  };

  // إحصائيات العمال
  const workersStats = useMemo(() => {
    const activeWorkers = workers.filter(w => w.status === 'active' || w.status === 'sick' || w.status === 'vacation');
    const totalMonthlySalary = activeWorkers.reduce((s, w) => s + (parseFloat(w.salary) || 0), 0);
    const totalAllCosts = workers.reduce((s, w) => s + (w.costs || []).reduce((x, c) => x + (parseFloat(c.amount) || 0), 0), 0);
    const byStatus = {
      active: workers.filter(w => w.status === 'active').length,
      travel: workers.filter(w => w.status === 'travel').length,
      sick: workers.filter(w => w.status === 'sick').length,
      vacation: workers.filter(w => w.status === 'vacation').length,
      terminated: workers.filter(w => w.status === 'terminated').length,
    };
    return { activeWorkers, totalMonthlySalary, totalYearlySalary: totalMonthlySalary * 12, totalAllCosts, grandTotal: totalMonthlySalary + totalAllCosts, byStatus };
  }, [workers]);

  const costTypeLabel = (type) => {
    const labels = { residence: '🪪 تجديد إقامة', ticket: '✈️ تذاكر سفر', medical: '🏥 علاج طبي', other: '📌 أخرى' };
    return labels[type] || type;
  };

  const durationText = (fromDate) => {
    if (!fromDate) return null;
    const totalDays = Math.floor((new Date() - new Date(fromDate)) / 86400000);
    if (totalDays < 0) return null;
    const years = Math.floor(totalDays / 365);
    const months = Math.floor((totalDays % 365) / 30);
    const days = totalDays % 30;
    const parts = [];
    if (years > 0) parts.push(`${years} سنة`);
    if (months > 0) parts.push(`${months} شهر`);
    if (days > 0 || parts.length === 0) parts.push(`${days} يوم`);
    return parts.join(' و');
  };

  const statusLabel = (status) => {
    const labels = { active: { text: '✅ نشط', color: '#27ae60', bg: '#d5f5e3' }, travel: { text: '✈️ مسافر', color: '#2471a3', bg: '#d6eaf8' }, sick: { text: '🤒 مريض', color: '#e67e22', bg: '#fdebd0' }, vacation: { text: '🌴 إجازة', color: '#8e44ad', bg: '#f5eef8' }, terminated: { text: '❌ منتهي', color: '#e74c3c', bg: '#fadbd8' } };
    return labels[status] || { text: status, color: '#888', bg: '#eee' };
  };

  // ===== دوال الفحول =====
  const saveStuds = useCallback((updated) => {
    setStuds(updated);
    localStorage.setItem('studAnimals', JSON.stringify(updated));
    if (user) set(ref(database, `users/${user.id}/studs`), updated).catch(() => {});
  }, [user]);

  useEffect(() => {
    if (!user) return;
    onValue(ref(database, `users/${user.id}/studs`), (snap) => { if (snap.exists()) setStuds(snap.val()); });
  }, [user]);

  // حساب العداد التنازلي للفحل
  const studCountdown = (stud) => {
    if (!stud.cycleStartDate) return null;
    const elapsed = Math.floor((new Date() - new Date(stud.cycleStartDate)) / 86400000);
    const targetDays = stud.status === 'isolated' ? stud.isolationDays : stud.freeDays;
    return Math.max(0, targetDays - elapsed);
  };

  // إجمالي الدورات
  const studCycleCount = (stud) => (stud.cycles || []).length;

  const studTypeLabel = (type) => {
    const m = { sheep: '🐑 ضان', goat: '🐐 ماعز', horse: '🐴 خيل', cattle: '🐄 بقر' };
    return m[type] || `🐄 ${type}`;
  };

  const handleSaveStud = () => {
    if (!studForm.number) { alert('أدخل رقم الفحل'); return; }
    const data = { ...studForm, isolationDays: parseInt(studForm.isolationDays) || 14, freeDays: parseInt(studForm.freeDays) || 7 };
    let updated;
    if (editStudId) {
      updated = studs.map(s => s.id === editStudId ? { ...s, ...data } : s);
    } else {
      updated = [...studs, { id: `stud_${Date.now()}`, ...data, cycles: [], notes: [] }];
    }
    saveStuds(updated);
    setStudForm({ number: '', animalType: 'sheep', breed: '', isolationDays: 14, freeDays: 7, status: 'free', cycleStartDate: '', vitamins: '', feedExtra: '', notes: '' });
    setEditStudId(null);
    setShowAddStud(false);
  };

  // تغيير حالة الفحل (عزل / تحرير)
  const handleToggleStudStatus = (stud) => {
    const today = new Date().toISOString().split('T')[0];
    const newStatus = stud.status === 'isolated' ? 'free' : 'isolated';
    const cycles = stud.cycles || [];
    // أضف الدورة المنتهية للسجل
    const newCycle = { id: `cyc_${Date.now()}`, type: stud.status, startDate: stud.cycleStartDate || today, endDate: today, days: stud.status === 'isolated' ? stud.isolationDays : stud.freeDays };
    const updated = studs.map(s => s.id === stud.id ? { ...s, status: newStatus, cycleStartDate: today, cycles: [...cycles, newCycle] } : s);
    saveStuds(updated);
  };

  const handleSaveStudNote = () => {
    if (!studNoteForm.observations) { alert('أدخل الملاحظات'); return; }
    const stud = studs.find(s => s.id === studNoteId);
    if (!stud) return;
    const notes = stud.notes || [];
    const newNote = { id: `sn_${Date.now()}`, ...studNoteForm };
    const updated = studs.map(s => s.id === studNoteId ? { ...s, notes: [...notes, newNote] } : s);
    saveStuds(updated);
    setStudNoteForm({ date: new Date().toISOString().split('T')[0], effective: 'yes', weight: '', behavior: '', observations: '', vitaminsGiven: '', feedGiven: '' });
    setShowAddStudNote(false);
    setStudNoteId(null);
  };

  const ageReportAnimals = useMemo(() => {
    const minTotalMonths = (ageReportFilter.minYears * 12) + parseInt(ageReportFilter.minMonths || 0);
    let result = [];
    const typesToSearch = ageReportFilter.type === 'all' ? Object.keys(animals) : [ageReportFilter.type];
    typesToSearch.forEach(type => {
      const typeAnimals = animals[type] || {};
      Object.entries(typeAnimals).forEach(([id, data]) => {
        if (data.status === 'active' || data.status === 'productive') {
          const age = calculateAge(data.birthDate);
          const totalMonths = (age.years * 12) + age.months;
          if (totalMonths >= minTotalMonths) {
            result.push({ id, type, ...data, ageYears: age.years, ageMonths: age.months, totalMonths });
          }
        }
      });
    });
    return result.sort((a, b) => b.totalMonths - a.totalMonths);
  }, [animals, ageReportFilter]);

  const handleSaveAnimal = (e) => {
    e.preventDefault();
    if (!animalForm.number) { alert('أدخل رقم الحيوان'); return; }
    const toSave = { ...animalForm };
    const defCol = defaultTagColorFor(settings.tagColors, selectedAnimalType);
    if (toSave.tagNo !== '' && toSave.tagNo !== undefined && !toSave.tagColor && defCol) toSave.tagColor = defCol.id;
    if (toSave.tagNo !== '' && toSave.tagNo !== undefined && toSave.tagColor && isActiveAnimal(toSave)) {
      const clash = flattenAnimals(animals).find(x => !(x.type === selectedAnimalType && x.id === editingId) && isActiveAnimal(x) && x.tagColor === toSave.tagColor && String(x.tagNo) === String(toSave.tagNo));
      if (clash) { alert(`رقم الوسم ${toSave.tagNo} مستخدم لدى الحيوان رقم ${clash.number}`); return; }
    }
    const animalId = editingId || `${selectedAnimalType}-${Date.now()}`;
    if (user && selectedAnimalType) {
      saveAnimalToFirebase(user.id, selectedAnimalType, animalId, toSave);
    }
    setShowModal(false);
    setAnimalForm(EMPTY_FORM);
    setEditingId(null);
    alert('✓ تم الحفظ بنجاح!');
  };

  const getTypeColor = (type) => {
    if (type === 'sheep') return '#fff8e6';
    if (type === 'goat') return '#f0f9f3';
    return '#f5f5f5';
  };

  const getTypeTextColor = (type) => {
    if (type === 'sheep') return '#9a6b00';
    if (type === 'goat') return '#228B22';
    return '#333';
  };

  const sortedAnimals = useMemo(() => {
    if (!selectedAnimalType || !animals[selectedAnimalType]) return [];
    return Object.entries(animals[selectedAnimalType])
      .map(([id, data]) => ({ id, ...data }))
      .sort((a, b) => parseInt(a.number) - parseInt(b.number));
  }, [animals, selectedAnimalType]);

  const typeCount = useMemo(() => {
    if (!selectedAnimalType || !animals[selectedAnimalType]) {
      return { total: 0, active: 0, sick: 0, sold: 0, freezer: 0 };
    }
    const typeAnimals = animals[selectedAnimalType] || {};
    return {
      total: Object.keys(typeAnimals).length,
      active: Object.values(typeAnimals).filter(a => a.status === 'active').length,
      sick: Object.values(typeAnimals).filter(a => a.healthStatus === 'sick').length,
      sold: Object.values(typeAnimals).filter(a => a.status === 'sold').length,
      freezer: Object.values(typeAnimals).filter(a => a.slaughterLocation === 'freezer').length,
    };
  }, [animals, selectedAnimalType]);

  // شاشة الدخول
  if (!user) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'linear-gradient(135deg, #1d4a3d 0%, #14352c 100%)' }}>
        <div style={{ background: 'white', padding: '40px', borderRadius: '12px', maxWidth: '500px', width: '90%' }}>
          <h1 style={{ color: '#14352c', textAlign: 'center', marginBottom: '30px' }}>🐑 FarmHub Pro</h1>
          <form onSubmit={handleLogin} style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
            <h2 style={{ color: '#14352c', marginBottom: '20px' }}>دخول</h2>
            {loginError && <div style={{ color: '#e74c3c', background: '#ffe8e8', padding: '10px', borderRadius: '6px', fontSize: '13px' }}>{loginError}</div>}
            <input type="email" placeholder="البريد الإلكتروني" value={loginData.email} onChange={(e) => setLoginData(p => ({ ...p, email: e.target.value }))} style={{ padding: '10px', border: '1px solid #ddd', borderRadius: '6px' }} />
            <input type="password" placeholder="الباسورد" value={loginData.password} onChange={(e) => setLoginData(p => ({ ...p, password: e.target.value }))} style={{ padding: '10px', border: '1px solid #ddd', borderRadius: '6px' }} />
            <button type="submit" style={{ background: '#2c7a65', color: 'white', border: 'none', padding: '10px', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold' }}>دخول</button>
            <p style={{ color: '#666', fontSize: '12px', textAlign: 'center' }}>لا تملك حساب؟ ادخل بريدك الجديد للتسجيل التلقائي</p>
          </form>
        </div>
      </div>
    );
  }

  // شاشة تحميل Firebase
  if (!firebaseReady) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'linear-gradient(135deg, #1d4a3d 0%, #14352c 100%)' }}>
        <div style={{ color: 'white', textAlign: 'center', fontSize: '18px' }}>
          <div style={{ fontSize: '40px', marginBottom: '20px' }}>🐑</div>
          <div>جاري تحميل البيانات...</div>
        </div>
      </div>
    );
  }

  // شاشة اختيار النوع
  if (!selectedAnimalType) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'linear-gradient(135deg, #1d4a3d 0%, #14352c 100%)' }}>
        <div style={{ background: 'white', padding: '40px', borderRadius: '12px', maxWidth: '600px', width: '90%', textAlign: 'center' }}>
          <h1 style={{ color: '#14352c', marginBottom: '30px' }}>🐑 اختر نوع الحيوان</h1>
          <div style={{ display: 'grid', gridTemplateColumns: animalTypes.length > 2 ? '1fr 1fr' : '1fr', gap: '15px', marginBottom: '30px' }}>
            {animalTypes.map(type => (
              <div key={type} style={{ position: 'relative' }}>
                {/* زر التعديل والحذف - يظهر فقط للأنواع غير الأساسية */}
                {type !== 'sheep' && type !== 'goat' && (
                  <div style={{ position: 'absolute', top: '5px', left: '5px', display: 'flex', gap: '4px', zIndex: 10 }}>
                    <button
                      onClick={(e) => { e.stopPropagation(); setEditingType(type); setEditTypeName(type); }}
                      style={{ background: '#e9b949', border: 'none', borderRadius: '4px', cursor: 'pointer', fontSize: '12px', padding: '3px 6px', fontWeight: 'bold' }}
                      title="تعديل الاسم"
                    >✏️</button>
                    <button
                      onClick={(e) => { e.stopPropagation(); handleDeleteType(type); }}
                      style={{ background: '#e74c3c', border: 'none', borderRadius: '4px', cursor: 'pointer', fontSize: '12px', padding: '3px 6px', color: 'white', fontWeight: 'bold' }}
                      title="حذف النوع"
                    >🗑️</button>
                  </div>
                )}
                <button onClick={() => handleSelectAnimalType(type)} style={{ width: '100%', padding: '30px 20px', background: getTypeColor(type), border: `3px solid ${getTypeTextColor(type)}`, borderRadius: '8px', cursor: 'pointer', fontSize: '16px', fontWeight: 'bold', color: getTypeTextColor(type) }}>
                  {type === 'sheep' ? '🐑 ضان' : type === 'goat' ? '🐐 ماعز' : `🐄 ${type}`}
                </button>
              </div>
            ))}
          </div>

          {/* Modal تعديل اسم النوع */}
          {editingType && (
            <div style={{ background: '#fff3cd', padding: '20px', borderRadius: '8px', marginBottom: '15px', border: '2px solid #e9b949' }}>
              <p style={{ fontWeight: 'bold', marginBottom: '10px', color: '#14352c' }}>✏️ تعديل اسم "{editingType}"</p>
              <input
                type="text"
                value={editTypeName}
                onChange={(e) => setEditTypeName(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleRenameType()}
                style={{ padding: '10px', border: '1px solid #ddd', borderRadius: '6px', width: '100%', marginBottom: '10px', fontSize: '14px' }}
              />
              <div style={{ display: 'flex', gap: '10px' }}>
                <button onClick={handleRenameType} style={{ flex: 1, background: '#2c7a65', color: 'white', border: 'none', padding: '10px', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold' }}>حفظ</button>
                <button onClick={() => { setEditingType(null); setEditTypeName(''); }} style={{ flex: 1, background: '#ddd', border: 'none', padding: '10px', borderRadius: '6px', cursor: 'pointer' }}>إلغاء</button>
              </div>
            </div>
          )}
          <button onClick={() => setShowAddType(true)} style={{ width: '100%', padding: '15px', background: '#e9b949', color: '#14352c', border: 'none', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold', marginBottom: '10px', fontSize: '14px' }}>
            ➕ إضافة نوع جديد
          </button>
          {showAddType && (
            <div style={{ background: '#f2f6f3', padding: '20px', borderRadius: '8px', marginBottom: '15px' }}>
              <input type="text" placeholder="مثال: بقر، طيور، إبل، خيل..." value={newTypeName} onChange={(e) => setNewTypeName(e.target.value)} onKeyPress={(e) => e.key === 'Enter' && handleAddType()} style={{ padding: '10px', border: '1px solid #ddd', borderRadius: '6px', width: '100%', marginBottom: '10px', fontSize: '14px' }} />
              <div style={{ display: 'flex', gap: '10px' }}>
                <button onClick={handleAddType} style={{ flex: 1, background: '#2c7a65', color: 'white', border: 'none', padding: '10px', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold' }}>إضافة</button>
                <button onClick={() => { setShowAddType(false); setNewTypeName(''); }} style={{ flex: 1, background: '#ddd', border: 'none', padding: '10px', borderRadius: '6px', cursor: 'pointer' }}>إلغاء</button>
              </div>
            </div>
          )}
          <button onClick={handleLogout} style={{ width: '100%', padding: '10px', color: '#e74c3c', background: 'transparent', border: '1px solid #e74c3c', cursor: 'pointer', borderRadius: '6px', fontSize: '13px', fontWeight: '600' }}>
            تسجيل الخروج
          </button>
        </div>
      </div>
    );
  }

  // ===== التنقل والقائمة الجانبية (v2) =====
  const handleNav = (key) => {
    setSidebarOpen(false);
    const modalKeys = {
      alerts: () => setShowAlertsCenter(true), age: () => setShowAgeReport(true), numbers: () => setShowNumbersReport(true),
      sales: () => setShowSalesReport(true), production: () => setShowProductionReport(true), studs: () => setShowStudSystem(true),
      feeds: () => setShowFeedSystem(true), vet: () => setShowVetLibrary(true), workers: () => setShowWorkersSystem(true),
      pumps: () => setShowPumpSystem(true), solar: () => setShowSolarSystem(true), gas: () => setShowGasSystem(true),
      farmmaint: () => setShowFarmMaintSystem(true), password: () => setShowChangePassword(true), admin: () => setShowAdminPanel(true)
    };
    if (key === 'dash') { setActivePage(''); setShowDashboard(true); return; }
    if (key === 'herd') { setActivePage(''); setShowDashboard(false); return; }
    if (key === 'switch') { setActivePage(''); setSelectedAnimalType(null); return; }
    if (modalKeys[key]) { setActivePage(''); modalKeys[key](); return; }
    setActivePage(key);
  };

  const openAddAnimal = () => {
    const col = defaultTagColorFor(settings.tagColors, selectedAnimalType);
    setAnimalForm({ ...EMPTY_FORM, birthDate: toISO(new Date()), tagColor: col ? col.id : '' });
    setEditingId(null);
    setShowModal(true);
  };

  const openBirth = (animal) => {
    setBirthForm(freshBirthForm());
    setBirthResult(null);
    setBirthAnimal({ id: animal.id, type: selectedAnimalType, number: animal.number });
    setShowBirthModal(true);
  };

  const closeBirth = () => {
    setShowBirthModal(false);
    setBirthResult(null);
    setBirthForm(freshBirthForm());
  };

  const updateLamb = (i, patch) => setBirthForm(p => {
    const arr = [...(p.lambs || [])];
    while (arr.length <= i) arr.push({});
    arr[i] = { ...arr[i], ...patch };
    return { ...p, lambs: arr };
  });

  const udhiyahBadge = (animal) => {
    if (!isActiveAnimal(animal)) return <span style={{ color: '#aaa' }}>-</span>;
    const info = udhiyahInfo({ ...animal, type: selectedAnimalType }, eidDate, settings);
    if (!info) return <span style={{ color: '#aaa' }}>-</span>;
    return (
      <span title={`عمره يوم العيد: ${ageText(info.ageAtEid)}`} style={{ display: 'inline-block', background: info.eligible ? '#e6f4ea' : '#fdecea', color: info.eligible ? '#1e7a46' : '#b3382f', fontWeight: 'bold', fontSize: '11px', padding: '3px 9px', borderRadius: '12px', lineHeight: 1.5 }}>
        {info.eligible ? '✓ يضحي' : '✗ لا يضحي'}
        <span style={{ display: 'block', fontSize: '10px', fontWeight: 'normal' }}>{ageText(info.ageAtEid)}</span>
      </span>
    );
  };

  const navGroups = [
    { title: 'الرئيسية', items: [
      { key: 'dash', icon: '🏠', label: 'لوحة القيادة', active: showDashboard && !activePage },
      { key: 'herd', icon: '🐑', label: 'سجل القطيع', active: !showDashboard && !activePage },
      { key: 'alerts', icon: '🚨', label: 'التنبيهات', badge: allAlerts.length },
      { key: 'tasks', icon: '📅', label: 'المهام والتذكيرات', active: activePage === 'tasks' }
    ] },
    { title: 'القطيع والتقارير', items: [
      { key: 'smartherd', icon: '🤰', label: 'لوحة القطيع الذكية', active: activePage === 'smartherd' },
      { key: 'tags', icon: '🏷️', label: 'سجل الأوسمة', active: activePage === 'tags' },
      { key: 'udhiyah', icon: '🕌', label: 'تقرير الأضاحي', active: activePage === 'udhiyah' },
      { key: 'reports', icon: '📑', label: 'مركز التقارير', active: activePage === 'reports' },
      { key: 'age', icon: '👴', label: 'تقرير العويد' },
      { key: 'numbers', icon: '🔢', label: 'تقرير الأرقام' },
      { key: 'production', icon: '📈', label: 'تقرير الإنتاج' },
      { key: 'studs', icon: '🐏', label: 'إدارة الفحول' },
      { key: 'sales', icon: '💰', label: 'المبيعات والأرباح' }
    ] },
    { title: 'المخزون والصحة', items: [
      { key: 'feeds', icon: '🌾', label: 'إدارة الأعلاف' },
      { key: 'vet', icon: '🩺', label: 'المكتبة البيطرية' },
      { key: 'feedcalc', icon: '🧮', label: 'حاسبة العليقة والتسمين', active: activePage === 'feedcalc' }
    ] },
    { title: 'المزرعة والمعدات', items: [
      { key: 'workers', icon: '👷', label: 'إدارة العمال' },
      { key: 'pumps', icon: '⚙️', label: 'مراقبة المواطير' },
      { key: 'solar', icon: '☀️', label: 'الطاقة الشمسية' },
      { key: 'gas', icon: '🔵', label: 'مراقبة الغاز' },
      { key: 'farmmaint', icon: '🏗️', label: 'صيانة المزرعة' }
    ] }
  ];

  const renderSidebar = () => (
    <div style={{ background: 'linear-gradient(180deg, #1d4a3d 0%, #14352c 100%)', padding: '18px 12px', width: isMobile ? '100%' : '260px', minWidth: isMobile ? 'unset' : '260px', overflowY: 'auto', position: isMobile ? 'relative' : 'fixed', height: isMobile ? 'auto' : '100vh', top: 0, left: 0, zIndex: 100, color: 'white' }}>
      {!isMobile && (
        <div style={{ textAlign: 'center', marginBottom: '14px' }}>
          <div style={{ fontSize: '26px', fontWeight: 800, color: T.gold, letterSpacing: '0.5px' }}>🐑 FarmHub Pro</div>
        </div>
      )}
      <div style={{ background: 'rgba(255,255,255,0.08)', borderRadius: '12px', padding: '10px 12px', marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '10px' }}>
        <div style={{ width: '38px', height: '38px', borderRadius: '50%', background: T.gold, color: T.dark, display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: '16px', flexShrink: 0 }}>{(user.name || '؟').charAt(0).toUpperCase()}</div>
        <div style={{ minWidth: 0 }}>
          <div style={{ fontWeight: 'bold', fontSize: '13px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{user.name}</div>
          <div style={{ fontSize: '11px', opacity: 0.75 }}>{user.role === 'admin' ? '👑 مشرف' : '👤 مستخدم'} · {selectedAnimalType === 'sheep' ? '🐑 ضان' : selectedAnimalType === 'goat' ? '🐐 ماعز' : selectedAnimalType}</div>
        </div>
      </div>
      {navGroups.map(g => (
        <div key={g.title} style={{ marginBottom: '10px' }}>
          <div style={{ fontSize: '10px', letterSpacing: '1px', opacity: 0.55, padding: '4px 10px' }}>{g.title}</div>
          {g.items.map(it => (
            <button key={it.key} className="fh-nav" onClick={() => handleNav(it.key)} style={{ width: '100%', display: 'flex', alignItems: 'center', gap: '10px', padding: '9px 10px', background: it.active ? 'rgba(255,255,255,0.16)' : 'transparent', color: 'white', border: 'none', borderRight: it.active ? `3px solid ${T.gold}` : '3px solid transparent', borderRadius: '10px', cursor: 'pointer', fontSize: '13px', fontWeight: it.active ? 800 : 500, textAlign: 'right', marginBottom: '2px' }}>
              <span style={{ fontSize: '16px', width: '22px', textAlign: 'center' }}>{it.icon}</span>
              <span style={{ flex: 1 }}>{it.label}</span>
              {it.badge > 0 && <span style={{ background: '#e74c3c', color: 'white', borderRadius: '10px', minWidth: '20px', height: '20px', padding: '0 6px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '11px', fontWeight: 'bold' }}>{it.badge}</span>}
            </button>
          ))}
        </div>
      ))}
      <div style={{ borderTop: '1px solid rgba(255,255,255,0.15)', paddingTop: '10px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '4px 10px', marginBottom: '6px' }}>
          <span style={{ fontSize: '12px', opacity: 0.8, flex: 1 }}>🔤 حجم الخط</span>
          <button onClick={() => changeFont(-0.05)} style={{ background: 'rgba(255,255,255,0.15)', border: 'none', color: 'white', borderRadius: '8px', width: '32px', height: '28px', cursor: 'pointer', fontWeight: 'bold' }}>A-</button>
          <button onClick={() => changeFont(0.05)} style={{ background: 'rgba(255,255,255,0.15)', border: 'none', color: 'white', borderRadius: '8px', width: '32px', height: '28px', cursor: 'pointer', fontWeight: 'bold' }}>A+</button>
        </div>
        <button className="fh-nav" onClick={() => handleNav('switch')} style={{ width: '100%', display: 'flex', gap: '10px', padding: '9px 10px', background: 'transparent', color: 'white', border: 'none', borderRadius: '10px', cursor: 'pointer', fontSize: '13px', textAlign: 'right' }}><span style={{ width: '22px', textAlign: 'center' }}>↩️</span>تغيير النوع</button>
        <button className="fh-nav" onClick={() => handleNav('password')} style={{ width: '100%', display: 'flex', gap: '10px', padding: '9px 10px', background: 'transparent', color: 'white', border: 'none', borderRadius: '10px', cursor: 'pointer', fontSize: '13px', textAlign: 'right' }}><span style={{ width: '22px', textAlign: 'center' }}>🔐</span>تغيير كلمة المرور</button>
        {user.role === 'admin' && (
          <button className="fh-nav" onClick={() => handleNav('admin')} style={{ width: '100%', display: 'flex', gap: '10px', padding: '9px 10px', background: 'transparent', color: 'white', border: 'none', borderRadius: '10px', cursor: 'pointer', fontSize: '13px', textAlign: 'right' }}><span style={{ width: '22px', textAlign: 'center' }}>👑</span>إدارة المستخدمين</button>
        )}
        <button onClick={handleLogout} style={{ width: '100%', marginTop: '8px', padding: '9px', color: '#ff9b93', background: 'transparent', border: '1px solid rgba(255,155,147,0.5)', cursor: 'pointer', borderRadius: '10px', fontSize: '13px', fontWeight: '600' }}>تسجيل الخروج</button>
      </div>
    </div>
  );

  // الصفحة الرئيسية
  return (
    <div style={{ minHeight: '100vh', background: T.bg }}>
      <style>{mobileCSS}</style>

      {/* شريط علوي للموبايل */}
      {isMobile && (
        <div style={{ background: `linear-gradient(90deg, ${T.mid}, ${T.dark})`, padding: '12px 15px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', position: 'sticky', top: 0, zIndex: 200 }}>
          <span style={{ color: T.gold, fontWeight: 800, fontSize: '17px' }}>🐑 FarmHub Pro</span>
          <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
            <button onClick={() => handleNav('alerts')} style={{ background: allAlerts.length > 0 ? '#c0392b' : 'rgba(255,255,255,0.15)', border: 'none', color: 'white', borderRadius: '10px', padding: '6px 10px', cursor: 'pointer', fontSize: '14px', fontWeight: 'bold' }}>🚨 {allAlerts.length}</button>
            <button onClick={() => setSidebarOpen(!sidebarOpen)} style={{ background: 'rgba(255,255,255,0.15)', border: 'none', color: 'white', borderRadius: '10px', padding: '6px 12px', cursor: 'pointer', fontSize: '18px' }}>{sidebarOpen ? '✕' : '☰'}</button>
          </div>
        </div>
      )}

      <div style={{ display: 'flex', minHeight: isMobile ? 'calc(100vh - 50px)' : '100vh' }}>

        {/* Sidebar */}
        {(!isMobile || sidebarOpen) && renderSidebar()}

        {/* المحتوى الرئيسي */}
        {(!isMobile || !sidebarOpen) && (
          <div style={{ flex: 1, overflowY: 'auto', background: T.bg, padding: isMobile ? '15px' : '30px', marginLeft: isMobile ? 0 : '260px', zoom: fontScale }}>
            {showDashboard ? (
              <HomeDashboard animals={animals} settings={settings} allAlerts={allAlerts} tasks={tasks} smartConsumption={smartConsumption} userName={user.name} onNav={handleNav} onAddAnimal={openAddAnimal} />
            ) : (
              <>
            <h1 style={{ marginBottom: '15px', color: '#14352c', fontSize: isMobile ? '18px' : '24px' }}>
              {selectedAnimalType === 'sheep' ? '🐑 إدارة الضان' : selectedAnimalType === 'goat' ? '🐐 إدارة الماعز' : `🐄 إدارة ${selectedAnimalType}`}
            </h1>

            {/* الإحصائيات */}
            <div style={{ background: 'white', padding: '12px 15px', borderRadius: '8px', marginBottom: '15px', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(90px, 1fr))', gap: '8px', textAlign: 'center' }}>
              {[
                { val: typeCount.total, label: 'الإجمالي', icon: '🐑', color: '#14352c' },
                { val: typeCount.active, label: 'النشطة', icon: '✓', color: '#27ae60' },
                { val: typeCount.sick, label: 'المريضة', icon: '⚠️', color: '#e74c3c' },
                { val: typeCount.sold, label: 'المباع', icon: '💰', color: '#3498db' },
                { val: typeCount.freezer, label: 'الثلاجة', icon: '❄️', color: '#2980b9' },
              ].map(s => (
                <div key={s.label} style={{ padding: '8px', background: '#f2f6f3', borderRadius: '6px' }}>
                  <div style={{ fontSize: '18px', fontWeight: 'bold', color: s.color }}>{s.val}</div>
                  <div style={{ fontSize: '11px', color: s.color }}>{s.icon} {s.label}</div>
                </div>
              ))}
            </div>

            <button
              onClick={openAddAnimal}
              style={{ marginBottom: '15px', background: '#2c7a65', color: 'white', border: 'none', padding: '12px 20px', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold', fontSize: '14px', width: isMobile ? '100%' : 'auto' }}
            >
              ➕ إضافة حيوان
            </button>

            {/* الجدول - موبايل يعرض كاردات، ديسكتوب يعرض جدول */}
            {isMobile ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {sortedAnimals.map(animal => {
                  const notes = animal.healthNotes || animal.notes || '-';
                  return (
                    <div key={animal.id} style={{ background: 'white', borderRadius: '10px', padding: '15px', border: `2px solid ${getTypeTextColor(selectedAnimalType)}20`, boxShadow: '0 1px 4px rgba(0,0,0,0.08)' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                        <span style={{ fontWeight: 'bold', fontSize: '16px', color: getTypeTextColor(selectedAnimalType) }}>#{animal.number}</span>
                        <div style={{ display: 'flex', gap: '8px' }}>
                          <button onClick={() => { setSelectedAnimal(animal); setShowDetailModal(true); }} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: '20px' }}>👁️</button>
                          <button onClick={() => handleEditAnimal(animal.id)} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: '20px' }}>✏️</button>
                          <button onClick={() => handleDeleteAnimal(animal.id)} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: '20px' }}>🗑️</button>
                          {animal.gender === 'female' && (
                            <button onClick={() => openBirth(animal)} style={{ background: '#27ae60', border: 'none', cursor: 'pointer', fontSize: '14px', borderRadius: '6px', padding: '2px 6px', color: 'white', fontWeight: 'bold' }}>🐣+</button>
                          )}
                        </div>
                      </div>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px', fontSize: '13px' }}>
                        <div><span style={{ color: '#999' }}>الجنس: </span>{animal.gender === 'male' ? '🐏 ذكر' : '🐑 أنثى'}</div>
                        <div><span style={{ color: '#999' }}>العمر: </span>{formatAge(animal.birthDate)}</div>
                        <div><span style={{ color: '#999' }}>الوسم: </span>{animal.tagNo ? <TagChip color={findTagColor(settings.tagColors, animal.tagColor)} no={animal.tagNo} size={26} /> : '-'}</div>
                        <div><span style={{ color: '#999' }}>الأضحية: </span>{udhiyahBadge(animal)}</div>
                        <div><span style={{ color: '#999' }}>الحالة: </span>
                          <span style={{ color: animal.status === 'active' ? '#27ae60' : '#e74c3c', fontWeight: 'bold' }}>
                            {statusText(animal.status)}
                          </span>
                        </div>
                        <div><span style={{ color: '#999' }}>الصحة: </span>
                          <span style={{ color: animal.healthStatus === 'healthy' ? '#27ae60' : '#e74c3c', fontWeight: 'bold' }}>
                            {animal.healthStatus === 'healthy' ? '✓ سليمة' : '⚠️ مريضة'}
                          </span>
                        </div>
                      </div>
                      {notes !== '-' && <div style={{ marginTop: '8px', fontSize: '12px', color: '#666', background: '#f2f6f3', padding: '6px', borderRadius: '4px' }}>{notes.length > 50 ? notes.substring(0, 50) + '...' : notes}</div>}
                    </div>
                  );
                })}
                {sortedAnimals.length === 0 && <div style={{ padding: '40px', textAlign: 'center', color: '#999', background: 'white', borderRadius: '8px' }}>لا توجد حيوانات مسجلة</div>}
              </div>
            ) : (
              <div style={{ overflowX: 'auto', background: 'white', borderRadius: '8px' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px' }}>
                  <thead>
                    <tr style={{ background: '#f0f0f0', borderBottom: '2px solid #ddd' }}>
                      {['الرقم', 'الوسم', 'الجنس', 'العمر', 'الأضحية', 'الحالة', 'الصحة', 'ملاحظات', 'الإجراءات'].map(h => (
                        <th key={h} style={{ padding: '12px', textAlign: 'right', fontWeight: 'bold' }}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {sortedAnimals.map(animal => {
                      const notes = animal.healthNotes || animal.notes || '-';
                      return (
                        <tr key={animal.id} style={{ borderBottom: '1px solid #eee', background: getTypeColor(selectedAnimalType) }}>
                          <td style={{ padding: '10px', fontWeight: 'bold', color: getTypeTextColor(selectedAnimalType) }}>{animal.number}</td>
                          <td style={{ padding: '10px' }}>{animal.tagNo ? <TagChip color={findTagColor(settings.tagColors, animal.tagColor)} no={animal.tagNo} size={28} /> : <span style={{ color: '#bbb' }}>-</span>}</td>
                          <td style={{ padding: '10px' }}>{animal.gender === 'male' ? '🐏 ذكر' : '🐑 أنثى'}</td>
                          <td style={{ padding: '10px' }}>{formatAge(animal.birthDate)}</td>
                          <td style={{ padding: '10px' }}>{udhiyahBadge(animal)}</td>
                          <td style={{ padding: '10px', color: animal.status === 'active' ? '#27ae60' : '#e74c3c', fontWeight: 'bold' }}>
                            {statusText(animal.status)}
                          </td>
                          <td style={{ padding: '10px', color: animal.healthStatus === 'healthy' ? '#27ae60' : '#e74c3c', fontWeight: 'bold' }}>
                            {animal.healthStatus === 'healthy' ? '✓ سليمة' : '⚠️ مريضة'}
                          </td>
                          <td style={{ padding: '10px', fontSize: '11px', maxWidth: '120px', overflow: 'hidden', textOverflow: 'ellipsis' }} title={notes}>
                            {notes.length > 20 ? notes.substring(0, 20) + '...' : notes}
                          </td>
                          <td style={{ padding: '10px', whiteSpace: 'nowrap' }}>
                            <button onClick={() => { setSelectedAnimal(animal); setShowDetailModal(true); }} style={{ marginRight: '5px', background: 'none', border: 'none', cursor: 'pointer', fontSize: '16px' }}>👁️</button>
                            <button onClick={() => handleEditAnimal(animal.id)} style={{ marginRight: '5px', background: 'none', border: 'none', cursor: 'pointer', fontSize: '16px' }}>✏️</button>
                            <button onClick={() => handleDeleteAnimal(animal.id)} style={{ marginRight: '5px', background: 'none', border: 'none', cursor: 'pointer', fontSize: '16px' }}>🗑️</button>
                            {animal.gender === 'female' && (
                              <button onClick={() => openBirth(animal)} style={{ background: '#27ae60', border: 'none', cursor: 'pointer', fontSize: '11px', borderRadius: '5px', padding: '3px 6px', color: 'white', fontWeight: 'bold' }}>🐣+</button>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
                {sortedAnimals.length === 0 && (
                  <div style={{ padding: '40px', textAlign: 'center', color: '#999' }}>لا توجد حيوانات مسجلة</div>
                )}
              </div>
            )}
              </>
            )}
          </div>
        )}
      </div>

      {/* Modal التسجيل */}
      {showModal && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1000, padding: '20px' }} onClick={() => setShowModal(false)}>
          <div style={{ background: 'white', padding: '30px', borderRadius: '12px', maxWidth: '700px', width: '100%', maxHeight: '90vh', overflowY: 'auto' }} onClick={e => e.stopPropagation()}>
            <h2 style={{ color: '#14352c', marginBottom: '20px' }}>{editingId ? 'تعديل حيوان' : 'تسجيل حيوان جديد'}</h2>
            <form onSubmit={handleSaveAnimal} style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px' }}>
                <div>
                  <label style={{ fontSize: '13px', fontWeight: 'bold', display: 'block', marginBottom: '5px' }}>الرقم *</label>
                  <input type="text" value={animalForm.number} onChange={(e) => handleAnimalChange('number', e.target.value)} style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px', width: '100%' }} required />
                </div>
                <div>
                  <label style={{ fontSize: '13px', fontWeight: 'bold', display: 'block', marginBottom: '5px' }}>الجنس</label>
                  <select value={animalForm.gender} onChange={(e) => handleAnimalChange('gender', e.target.value)} style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px', width: '100%' }}>
                    <option value="female">أنثى</option>
                    <option value="male">ذكر</option>
                  </select>
                </div>
              </div>
              <div>
                <label style={{ fontSize: '13px', fontWeight: 'bold', display: 'block', marginBottom: '5px' }}>تاريخ الميلاد *</label>
                <input type="date" value={animalForm.birthDate} onChange={(e) => handleAnimalChange('birthDate', e.target.value)} style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px', width: '100%' }} required />
              </div>
              {/* سعر الشراء وتاريخه */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px', background: '#f0f9f3', padding: '12px', borderRadius: '8px', border: '1px solid #c8e6c9' }}>
                <div>
                  <label style={{ fontSize: '13px', fontWeight: 'bold', display: 'block', marginBottom: '5px' }}>💰 سعر الشراء (ريال)</label>
                  <input type="number" min="0" placeholder="اختياري" value={animalForm.purchasePrice} onChange={(e) => handleAnimalChange('purchasePrice', e.target.value)} style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px', width: '100%' }} />
                </div>
                <div>
                  <label style={{ fontSize: '13px', fontWeight: 'bold', display: 'block', marginBottom: '5px' }}>📅 تاريخ الشراء</label>
                  <input type="date" value={animalForm.purchaseDate} onChange={(e) => handleAnimalChange('purchaseDate', e.target.value)} style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px', width: '100%' }} />
                </div>
              </div>
              {animalForm.gender === 'female' && (
                <div>
                  <label style={{ fontSize: '13px', fontWeight: 'bold', display: 'block', marginBottom: '5px' }}>عدد الأبناء</label>
                  <input type="number" min="0" value={animalForm.offspringCount} onChange={(e) => handleAnimalChange('offspringCount', parseInt(e.target.value) || 0)} style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px', width: '100%' }} />
                </div>
              )}
              <div>
                <label style={{ fontSize: '13px', fontWeight: 'bold', display: 'block', marginBottom: '5px' }}>الحالة الصحية</label>
                <select value={animalForm.healthStatus} onChange={(e) => handleAnimalChange('healthStatus', e.target.value)} style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px', width: '100%' }}>
                  <option value="healthy">سليمة</option>
                  <option value="sick">مريضة</option>
                </select>
              </div>
              {animalForm.healthStatus === 'sick' && (
                <div>
                  <label style={{ fontSize: '13px', fontWeight: 'bold', display: 'block', marginBottom: '5px' }}>وصف المشكلة الصحية</label>
                  <textarea value={animalForm.healthNotes} onChange={(e) => handleAnimalChange('healthNotes', e.target.value)} placeholder="مثال: إسهال، عرج، حمى..." style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px', width: '100%', minHeight: '80px', resize: 'vertical', fontFamily: 'inherit' }} />
                </div>
              )}
              <div style={{ background: '#eef5f1', borderRadius: '10px', padding: '12px' }}>
                <div style={{ fontWeight: 'bold', fontSize: '13px', marginBottom: '10px', color: T.dark }}>🏷️ الوسم المعلّق والحظيرة (اختياري)</div>
                <TagPicker colors={settings.tagColors} colorId={animalForm.tagColor || ''} no={animalForm.tagNo || ''} all={allAnimalsFlat} selfId={editingId} mark={animalForm.gender === 'male' ? '♂' : '♀'}
                  onChange={(patch) => setAnimalForm(p => ({ ...p, ...patch }))} />
                <div style={{ marginTop: '12px' }}>
                  <label style={{ fontSize: '12px', display: 'block', marginBottom: '4px' }}>الحظيرة</label>
                  <select value={animalForm.barn || ''} onChange={(e) => handleAnimalChange('barn', e.target.value)} style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px', width: '100%' }}>
                    <option value="">-</option>
                    {settings.barns.map(b => <option key={b} value={b}>{b}</option>)}
                  </select>
                </div>
                <div style={{ marginTop: '10px' }}>
                  <label style={{ fontSize: '12px', display: 'block', marginBottom: '4px' }}>رقم الأم (إن وُجد)</label>
                  <input type="text" value={animalForm.motherNumber || ''} onChange={(e) => handleAnimalChange('motherNumber', e.target.value)} style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px', width: '100%' }} />
                </div>
              </div>
              <div>
                <label style={{ fontSize: '13px', fontWeight: 'bold', display: 'block', marginBottom: '5px' }}>حالة الحيوان</label>
                <select value={animalForm.status} onChange={(e) => handleAnimalChange('status', e.target.value)} style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px', width: '100%' }}>
                  <option value="active">نشط</option>
                  <option value="sold">مباع</option>
                  <option value="slaughtered">مذبوح</option>
                  <option value="dead">نافق</option>
                </select>
              </div>
              {animalForm.status === 'sold' && (
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px' }}>
                  <div>
                    <label style={{ fontSize: '13px', fontWeight: 'bold', display: 'block', marginBottom: '5px' }}>تاريخ البيع</label>
                    <input type="date" value={animalForm.saleDate} onChange={(e) => handleAnimalChange('saleDate', e.target.value)} style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px', width: '100%' }} />
                  </div>
                  <div>
                    <label style={{ fontSize: '13px', fontWeight: 'bold', display: 'block', marginBottom: '5px' }}>السعر (ريال)</label>
                    <input type="number" value={animalForm.salePrice} onChange={(e) => handleAnimalChange('salePrice', e.target.value)} style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px', width: '100%' }} />
                  </div>
                </div>
              )}
              {animalForm.status === 'slaughtered' && (
                <>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px' }}>
                    <div>
                      <label style={{ fontSize: '13px', fontWeight: 'bold', display: 'block', marginBottom: '5px' }}>تاريخ الذبح</label>
                      <input type="date" value={animalForm.slaughterDate} onChange={(e) => handleAnimalChange('slaughterDate', e.target.value)} style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px', width: '100%' }} />
                    </div>
                    <div>
                      <label style={{ fontSize: '13px', fontWeight: 'bold', display: 'block', marginBottom: '5px' }}>نوع الذبح</label>
                      <select value={animalForm.slaughterType} onChange={(e) => handleAnimalChange('slaughterType', e.target.value)} style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px', width: '100%' }}>
                        <option value="regular">عادي</option>
                        <option value="charity">صدقة</option>
                        <option value="udhiyah">أضحية</option>
                        <option value="aqiqah">عقيقة</option>
                        <option value="gift">هدية</option>
                      </select>
                    </div>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px' }}>
                    <div>
                      <label style={{ fontSize: '13px', fontWeight: 'bold', display: 'block', marginBottom: '5px' }}>مكان الذبح</label>
                      <select value={animalForm.slaughterLocation} onChange={(e) => handleAnimalChange('slaughterLocation', e.target.value)} style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px', width: '100%' }}>
                        <option value="">اختر</option>
                        <option value="freezer">ثلاجة</option>
                        <option value="guest">ضيف</option>
                      </select>
                    </div>
                    <div>
                      <label style={{ fontSize: '13px', fontWeight: 'bold', display: 'block', marginBottom: '5px' }}>ملاحظات الذبح</label>
                      <input type="text" value={animalForm.slaughterNotes} onChange={(e) => handleAnimalChange('slaughterNotes', e.target.value)} style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px', width: '100%' }} />
                    </div>
                  </div>
                </>
              )}
              {animalForm.status === 'dead' && (
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px' }}>
                  <div>
                    <label style={{ fontSize: '13px', fontWeight: 'bold', display: 'block', marginBottom: '5px' }}>تاريخ النفوق</label>
                    <input type="date" value={animalForm.deathDate || ''} onChange={(e) => handleAnimalChange('deathDate', e.target.value)} style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px', width: '100%' }} />
                  </div>
                  <div>
                    <label style={{ fontSize: '13px', fontWeight: 'bold', display: 'block', marginBottom: '5px' }}>سبب النفوق</label>
                    <input type="text" value={animalForm.deathCause || ''} onChange={(e) => handleAnimalChange('deathCause', e.target.value)} placeholder="مثال: إسهال، ولادة متعسرة" style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px', width: '100%' }} />
                  </div>
                </div>
              )}
              <div>
                <label style={{ fontSize: '13px', fontWeight: 'bold', display: 'block', marginBottom: '5px' }}>ملاحظات عامة</label>
                <textarea value={animalForm.notes} onChange={(e) => handleAnimalChange('notes', e.target.value)} placeholder="أي ملاحظات إضافية..." style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px', width: '100%', minHeight: '80px', resize: 'vertical', fontFamily: 'inherit' }} />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px', marginTop: '20px' }}>
                <button type="submit" style={{ background: '#2c7a65', color: 'white', border: 'none', padding: '12px', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold', fontSize: '14px' }}>✓ حفظ</button>
                <button type="button" onClick={() => setShowModal(false)} style={{ background: '#ddd', color: '#333', border: 'none', padding: '12px', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold', fontSize: '14px' }}>إلغاء</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal التفاصيل */}
      {showDetailModal && selectedAnimal && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1000, padding: '20px' }} onClick={() => setShowDetailModal(false)}>
          <div style={{ background: 'white', padding: '30px', borderRadius: '12px', maxWidth: '500px', width: '100%', maxHeight: '90vh', overflowY: 'auto' }} onClick={e => e.stopPropagation()}>
            <h2 style={{ color: '#14352c', marginBottom: '20px' }}>📋 تفاصيل الحيوان #{selectedAnimal.number}</h2>
            {(() => {
              const info = udhiyahInfo({ ...selectedAnimal, type: selectedAnimalType }, eidDate, settings);
              const col = findTagColor(settings.tagColors, selectedAnimal.tagColor);
              return (
                <div style={{ background: '#eef5f1', borderRadius: '10px', padding: '12px', marginBottom: '15px', fontSize: '13px', lineHeight: 1.9 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                    {selectedAnimal.tagNo ? <TagChip color={col} no={selectedAnimal.tagNo} size={34} /> : <span style={{ color: '#999' }}>بدون وسم</span>}
                    {selectedAnimal.barn && <span>🏠 {selectedAnimal.barn}</span>}
                    {selectedAnimal.motherNumber && <span>👩 الأم #{selectedAnimal.motherNumber}</span>}
                  </div>
                  {info && isActiveAnimal(selectedAnimal) && (
                    <div>
                      🕌 الأضحية: <b style={{ color: info.eligible ? '#1e7a46' : '#b3382f' }}>{info.eligible ? 'يضحي يوم العيد' : 'لا يضحي'}</b>
                      <div style={{ fontSize: '12px', color: '#555' }}>عمره يوم العيد ({fmtDate(eidDate)}): {ageText(info.ageAtEid)}{!info.eligible ? ` · ينقصه ${info.shortDays} يوم (يتأهل ${fmtDate(info.eligibleDate)})` : ''}</div>
                    </div>
                  )}
                  {selectedAnimal.status === 'dead' && <div style={{ color: '#b3382f' }}>☠️ نافق {selectedAnimal.deathDate ? fmtDate(pd(selectedAnimal.deathDate)) : ''} {selectedAnimal.deathCause ? `· ${selectedAnimal.deathCause}` : ''}</div>}
                </div>
              );
            })()}
            {selectedAnimal.healthNotes && (
              <div style={{ background: '#ffe8e8', padding: '15px', borderRadius: '8px', marginBottom: '15px' }}>
                <h3 style={{ color: '#e74c3c', marginBottom: '10px', fontSize: '14px' }}>⚠️ المشاكل الصحية:</h3>
                <p style={{ whiteSpace: 'pre-wrap', color: '#333', fontSize: '13px', lineHeight: '1.6' }}>{selectedAnimal.healthNotes}</p>
              </div>
            )}
            {selectedAnimal.notes && (
              <div style={{ background: '#f0f9f3', padding: '15px', borderRadius: '8px', marginBottom: '15px' }}>
                <h3 style={{ color: '#228B22', marginBottom: '10px', fontSize: '14px' }}>📝 الملاحظات:</h3>
                <p style={{ whiteSpace: 'pre-wrap', color: '#333', fontSize: '13px', lineHeight: '1.6' }}>{selectedAnimal.notes}</p>
              </div>
            )}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px', padding: '15px 0', borderTop: '1px solid #ddd', marginBottom: '15px' }}>
              <div><span style={{ fontSize: '12px', color: '#999' }}>الجنس:</span><div style={{ fontSize: '14px', fontWeight: 'bold' }}>{selectedAnimal.gender === 'male' ? '🐏 ذكر' : '🐑 أنثى'}</div></div>
              <div><span style={{ fontSize: '12px', color: '#999' }}>العمر:</span><div style={{ fontSize: '14px', fontWeight: 'bold' }}>{formatAge(selectedAnimal.birthDate)}</div></div>
              <div><span style={{ fontSize: '12px', color: '#999' }}>الحالة:</span><div style={{ fontSize: '14px', fontWeight: 'bold', color: selectedAnimal.status === 'active' ? '#27ae60' : '#e74c3c' }}>{statusText(selectedAnimal.status)}</div></div>
              <div><span style={{ fontSize: '12px', color: '#999' }}>الصحة:</span><div style={{ fontSize: '14px', fontWeight: 'bold', color: selectedAnimal.healthStatus === 'healthy' ? '#27ae60' : '#e74c3c' }}>{selectedAnimal.healthStatus === 'healthy' ? '✓ سليمة' : '⚠️ مريضة'}</div></div>
            </div>
            <button onClick={() => setShowDetailModal(false)} style={{ width: '100%', background: '#2c7a65', color: 'white', border: 'none', padding: '12px', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold' }}>إغلاق</button>
          </div>
        </div>
      )}

      {/* Modal تغيير كلمة المرور */}
      {showChangePassword && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1000 }} onClick={() => setShowChangePassword(false)}>
          <div style={{ background: 'white', padding: '30px', borderRadius: '12px', maxWidth: '400px', width: '90%' }} onClick={e => e.stopPropagation()}>
            <h2 style={{ color: '#14352c', marginBottom: '20px' }}>🔐 تغيير كلمة المرور</h2>
            {passwordError && <div style={{ color: '#e74c3c', background: '#ffe8e8', padding: '12px', borderRadius: '6px', fontSize: '13px', marginBottom: '15px' }}>{passwordError}</div>}
            <form onSubmit={handleChangePassword} style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
              <div><label style={{ fontSize: '13px', fontWeight: 'bold', display: 'block', marginBottom: '5px' }}>كلمة المرور القديمة</label><input type="password" value={passwordData.old} onChange={(e) => setPasswordData(p => ({ ...p, old: e.target.value }))} style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px', width: '100%' }} required /></div>
              <div><label style={{ fontSize: '13px', fontWeight: 'bold', display: 'block', marginBottom: '5px' }}>كلمة المرور الجديدة</label><input type="password" value={passwordData.new} onChange={(e) => setPasswordData(p => ({ ...p, new: e.target.value }))} style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px', width: '100%' }} required /></div>
              <div><label style={{ fontSize: '13px', fontWeight: 'bold', display: 'block', marginBottom: '5px' }}>تأكيد كلمة المرور</label><input type="password" value={passwordData.confirm} onChange={(e) => setPasswordData(p => ({ ...p, confirm: e.target.value }))} style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px', width: '100%' }} required /></div>
              <button type="submit" style={{ background: '#2c7a65', color: 'white', border: 'none', padding: '10px', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold' }}>تحديث المرور</button>
            </form>
          </div>
        </div>
      )}

      {/* Modal إدارة المستخدمين */}
      {showAdminPanel && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1000, padding: '20px' }} onClick={() => setShowAdminPanel(false)}>
          <div style={{ background: 'white', padding: '30px', borderRadius: '12px', maxWidth: '500px', width: '100%' }} onClick={e => e.stopPropagation()}>
            <h2 style={{ color: '#14352c', marginBottom: '20px' }}>👑 إدارة المستخدمين</h2>
            {adminPanelError && <div style={{ color: adminPanelError.includes('✓') ? '#27ae60' : '#e74c3c', background: adminPanelError.includes('✓') ? '#e8f8f5' : '#ffe8e8', padding: '12px', borderRadius: '6px', fontSize: '13px', marginBottom: '15px', whiteSpace: 'pre-line' }}>{adminPanelError}</div>}
            <form onSubmit={handleAddAdmin} style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginBottom: '20px', padding: '15px', background: '#f2f6f3', borderRadius: '8px' }}>
              <h3 style={{ color: '#14352c', fontSize: '14px' }}>➕ إضافة مشرف جديد</h3>
              <input type="email" placeholder="البريد الإلكتروني" value={newAdminEmail} onChange={(e) => setNewAdminEmail(e.target.value)} style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px' }} required />
              <button type="submit" style={{ background: '#27ae60', color: 'white', border: 'none', padding: '10px', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold' }}>إضافة مشرف</button>
            </form>
            <button onClick={() => setShowAdminPanel(false)} style={{ width: '100%', background: '#2c7a65', color: 'white', border: 'none', padding: '10px', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold' }}>إغلاق</button>
          </div>
        </div>
      )}
      {/* Modal تسجيل ولادة */}
      {showBirthModal && birthAnimal && (() => {
        const bType = birthAnimal.type;
        const bDef = defaultTagColorFor(settings.tagColors, bType);
        const mother = animals[bType] ? animals[bType][birthAnimal.id] : null;
        const motherCol = mother ? findTagColor(settings.tagColors, mother.tagColor) : null;
        const cnt = Math.max(1, Math.min(parseInt(birthForm.count, 10) || 1, 8));
        const dead = parseInt(birthForm.deadCount, 10) || 0;
        const reg = birthForm.registerLambs !== false;
        const lambsEff = Array.from({ length: cnt }, (_, i) => {
          const l = (birthForm.lambs || [])[i] || {};
          return { gender: l.gender || 'female', tagColor: l.tagColor !== undefined ? l.tagColor : (bDef ? bDef.id : ''), tagNo: l.tagNo !== undefined && l.tagNo !== null ? String(l.tagNo) : '' };
        });
        const prevInfo = birthForm.date ? udhiyahInfo({ birthDate: birthForm.date, type: bType }, eidDate, settings) : null;
        const stepBtn = { width: '40px', height: '40px', borderRadius: '50%', border: '2px solid #cfdcd5', background: 'white', fontSize: '20px', fontWeight: 'bold', cursor: 'pointer', color: T.dark, lineHeight: 1 };
        const udhBox = (info) => info ? (
          <div style={{ background: info.eligible ? '#e6f4ea' : '#fdf1e3', border: `1px solid ${info.eligible ? '#b7dfc3' : '#f0cfa0'}`, borderRadius: '10px', padding: '9px 12px', fontSize: '12px', lineHeight: 1.8, color: info.eligible ? '#1e7a46' : '#9a5b12' }}>
            {info.eligible ? '✓ يضحّون' : '✗ لا يضحّون'} هذا العيد · عمرهم يوم العيد <b>{ageText(info.ageAtEid)}</b>
            {!info.eligible && <span> · ينقصهم {info.shortDays} يوماً (الحد {info.months} {info.months === 12 ? 'شهراً' : 'أشهر'})</span>}
          </div>
        ) : null;
        return (
          <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(10,30,24,0.65)', display: 'flex', justifyContent: 'center', alignItems: 'flex-start', zIndex: 1100, padding: '12px', overflowY: 'auto' }} onClick={closeBirth}>
            <div style={{ background: 'white', borderRadius: '16px', maxWidth: '460px', width: '100%', overflow: 'hidden', margin: 'auto' }} onClick={e => e.stopPropagation()}>
              <div style={{ background: `linear-gradient(135deg, ${T.mid}, ${T.primary})`, padding: '16px 18px', color: 'white', display: 'flex', alignItems: 'center', gap: '12px' }}>
                {mother && mother.tagNo && motherCol ? <EarTag color={motherCol} no={mother.tagNo} width={40} mark="♀" /> : <span style={{ fontSize: '30px' }}>🐣</span>}
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: '17px', fontWeight: 'bold' }}>{birthResult ? '✓ تم تسجيل الولادة' : 'تسجيل ولادة جديدة'}</div>
                  <div style={{ fontSize: '12px', opacity: 0.85 }}>الأم #{birthAnimal.number} · {typeLabel(bType)}</div>
                </div>
              </div>

              {birthResult ? (
                <div style={{ padding: '18px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
                  <div style={{ textAlign: 'center', fontSize: '13px', color: T.muted }}>
                    {birthResult.count} {birthResult.count === 1 ? 'مولود' : 'مواليد'}{birthResult.dead > 0 ? ` · ${birthResult.dead} نافق` : ''}{birthResult.reg ? ' سُجّلوا في القطيع' : ' (عدد فقط بدون تسجيل أفراد)'}
                  </div>
                  {birthResult.reg && (
                    <div style={{ display: 'flex', gap: '14px', flexWrap: 'wrap', justifyContent: 'center' }}>
                      {birthResult.lambs.map((l, i) => {
                        const c = findTagColor(settings.tagColors, l.tagColor);
                        return (
                          <div key={i} style={{ textAlign: 'center', width: '92px' }}>
                            <EarTag color={c} no={l.tagNo || '؟'} width={72} ghost={!c} mark={l.gender === 'male' ? '♂' : '♀'} />
                            <div style={{ fontSize: '12px', fontWeight: 'bold', color: T.dark, marginTop: '4px' }}>{l.gender === 'male' ? 'ذكر' : 'أنثى'}</div>
                            <div style={{ fontSize: '11px', color: T.muted }}>{c ? c.name : 'بدون وسم'}</div>
                            <div style={{ fontSize: '10px', color: '#9aa9a1' }}>{l.number}</div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                  {udhBox(birthResult.info)}
                  {birthResult.weanDate && <div style={{ fontSize: '12px', color: T.dark, background: T.soft, borderRadius: '10px', padding: '9px 12px' }}>🍼 موعد الفطام: <b>{fmtDate(pd(birthResult.weanDate))}</b></div>}
                  <button onClick={closeBirth} style={{ ...btnStyle(), padding: '12px', fontSize: '15px' }}>تم</button>
                </div>
              ) : (
                <div style={{ padding: '18px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: '14px', alignItems: 'end' }}>
                    <div>
                      <label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '5px', color: T.dark }}>📅 تاريخ الولادة</label>
                      <input type="date" value={birthForm.date} onChange={e => setBirthForm(p => ({ ...p, date: e.target.value }))} style={inputStyle} />
                    </div>
                    <div style={{ textAlign: 'center' }}>
                      <label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '5px', color: T.dark }}>عدد المواليد</label>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <button type="button" style={stepBtn} onClick={() => setBirthForm(p => ({ ...p, count: Math.max(1, (parseInt(p.count, 10) || 1) - 1) }))}>−</button>
                        <b style={{ fontSize: '20px', minWidth: '22px', color: T.dark }}>{cnt}</b>
                        <button type="button" style={stepBtn} onClick={() => setBirthForm(p => ({ ...p, count: Math.min(8, (parseInt(p.count, 10) || 1) + 1) }))}>+</button>
                      </div>
                    </div>
                  </div>

                  {udhBox(prevInfo)}

                  <label style={{ display: 'flex', alignItems: 'center', gap: '10px', background: T.soft, borderRadius: '10px', padding: '10px 12px', cursor: 'pointer', fontSize: '13px', fontWeight: 'bold', color: T.dark }}>
                    <input type="checkbox" checked={reg} onChange={e => setBirthForm(p => ({ ...p, registerLambs: e.target.checked }))} style={{ width: '18px', height: '18px' }} />
                    تسجيل كل مولود في القطيع بوسمه ورقمه
                  </label>

                  {reg && lambsEff.map((l, i) => {
                    const reserved = lambsEff.filter((x, j) => j !== i && x.tagColor === l.tagColor && x.tagNo).map(x => x.tagNo);
                    return (
                      <div key={i} style={{ border: '1px solid #dbe7e0', borderRadius: '14px', padding: '12px', background: '#fbfdfc' }}>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px' }}>
                          <b style={{ color: T.dark, fontSize: '14px' }}>مولود {i + 1}</b>
                          <div style={{ display: 'flex', gap: '6px' }}>
                            {[['male', '♂ ذكر'], ['female', '♀ أنثى']].map(([g, lab]) => (
                              <button type="button" key={g} onClick={() => updateLamb(i, { gender: g })} style={{ padding: '7px 16px', borderRadius: '20px', cursor: 'pointer', fontWeight: 'bold', fontSize: '13px', border: l.gender === g ? `2px solid ${T.primary}` : '2px solid #d6e2db', background: l.gender === g ? T.primary : 'white', color: l.gender === g ? 'white' : T.muted }}>{lab}</button>
                            ))}
                          </div>
                        </div>
                        <TagPicker colors={settings.tagColors} colorId={l.tagColor} no={l.tagNo} all={allAnimalsFlat} reserved={reserved} mark={l.gender === 'male' ? '♂' : '♀'} onChange={(patch) => updateLamb(i, patch)} />
                      </div>
                    );
                  })}

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                    <div>
                      <label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '5px', color: T.dark }}>🍼 الفطام بعد (يوم)</label>
                      <input type="number" inputMode="numeric" min="0" placeholder="مثال: 60" value={birthForm.weanDays} onChange={e => setBirthForm(p => ({ ...p, weanDays: e.target.value }))} style={inputStyle} />
                    </div>
                    <div>
                      <label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '5px', color: T.dark }}>☠️ عدد النافق</label>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <button type="button" style={stepBtn} onClick={() => setBirthForm(p => ({ ...p, deadCount: Math.max(0, (parseInt(p.deadCount, 10) || 0) - 1) }))}>−</button>
                        <b style={{ fontSize: '18px', minWidth: '20px', textAlign: 'center', color: dead ? T.red : T.dark }}>{dead}</b>
                        <button type="button" style={stepBtn} onClick={() => setBirthForm(p => ({ ...p, deadCount: Math.min(8, (parseInt(p.deadCount, 10) || 0) + 1) }))}>+</button>
                      </div>
                    </div>
                  </div>

                  <div>
                    <label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '5px', color: T.dark }}>📝 ملاحظات (اختياري)</label>
                    <input type="text" placeholder="مثال: توأم، صعوبة ولادة، مولود ضعيف..." value={birthForm.notes} onChange={e => setBirthForm(p => ({ ...p, notes: e.target.value }))} style={inputStyle} />
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '10px' }}>
                    <button onClick={handleSaveBirth} style={{ ...btnStyle(T.primary), padding: '13px', fontSize: '15px' }}>✓ تأكيد وحفظ</button>
                    <button onClick={closeBirth} style={{ ...btnStyle('#e5ebe8', '#33423b'), padding: '13px', fontSize: '14px' }}>إلغاء</button>
                  </div>
                </div>
              )}
            </div>
          </div>
        );
      })()}

      {/* Modal تقرير الإنتاج */}
      {showProductionReport && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.6)', display: 'flex', justifyContent: 'center', alignItems: 'flex-start', zIndex: 1000, padding: '20px', overflowY: 'auto' }} onClick={() => setShowProductionReport(false)}>
          <div style={{ background: 'white', borderRadius: '12px', maxWidth: '720px', width: '100%', marginTop: '20px', overflow: 'hidden' }} onClick={e => e.stopPropagation()}>

            {/* Header */}
            <div style={{ background: 'linear-gradient(135deg, #c0392b, #922b21)', padding: '20px 25px', color: 'white' }}>
              <h2 style={{ margin: 0, fontSize: '18px' }}>📈 تقرير الإنتاج</h2>
              <p style={{ margin: '5px 0 0', fontSize: '12px', opacity: 0.85 }}>الإناث مرتبة من الأعلى إنتاجاً — بناءً على عدد الولادات والمواليد وانتظام الإنتاج</p>
            </div>

            {/* التبويبات */}
            <div style={{ display: 'flex', borderBottom: '2px solid #eee', background: '#fdf2f2' }}>
              {[{ key: 'records', label: '📋 سجلات الإنتاج' }, { key: 'stats', label: '📊 إحصائية الإنتاج' }].map(tab => (
                <button key={tab.key} onClick={() => setProductionTab(tab.key)} style={{ flex: 1, padding: '11px', background: productionTab === tab.key ? 'white' : 'transparent', border: 'none', borderBottom: productionTab === tab.key ? '3px solid #c0392b' : '3px solid transparent', cursor: 'pointer', fontWeight: productionTab === tab.key ? 'bold' : 'normal', color: productionTab === tab.key ? '#c0392b' : '#888', fontSize: isMobile ? '12px' : '13px' }}>
                  {tab.label}
                </button>
              ))}
            </div>

            {/* فلتر النوع */}
            <div style={{ padding: '15px 20px', background: '#fdf2f2', borderBottom: '1px solid #f5c6c6', display: 'flex', alignItems: 'center', gap: '15px', flexWrap: 'wrap' }}>
              <label style={{ fontSize: '13px', fontWeight: 'bold', color: '#555' }}>نوع الحيوان:</label>
              <select value={productionReportType} onChange={e => setProductionReportType(e.target.value)} style={{ padding: '7px 12px', border: '1px solid #ddd', borderRadius: '6px', fontSize: '13px' }}>
                <option value="all">الكل</option>
                {animalTypes.map(t => <option key={t} value={t}>{t === 'sheep' ? '🐑 ضان' : t === 'goat' ? '🐐 ماعز' : `🐄 ${t}`}</option>)}
              </select>
              <span style={{ fontSize: '13px', color: '#c0392b', fontWeight: 'bold' }}>📊 إجمالي الإناث: {productionReportData.length}</span>
            </div>

            {/* القائمة — التبويبات */}
            <div style={{ maxHeight: '520px', overflowY: 'auto' }}>
            {/* تبويب السجلات */}
            {productionTab === 'records' && (
            <div style={{ padding: '15px 20px' }}>
              {productionReportData.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '50px', color: '#999' }}>
                  <div style={{ fontSize: '40px', marginBottom: '10px' }}>🐑</div>
                  <div>لا توجد إناث مسجلة بهذا النوع</div>
                </div>
              ) : productionReportData.map((animal, index) => (
                <div key={`${animal.type}-${animal.id}`} style={{ background: index === 0 ? '#fff5f5' : 'white', border: `2px solid ${index === 0 ? '#c0392b' : index < 3 ? '#f1948a' : '#eee'}`, borderRadius: '12px', padding: '16px', marginBottom: '12px' }}>

                  {/* رأس البطاقة */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '12px', flexWrap: 'wrap', gap: '8px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <div style={{ background: index === 0 ? '#c0392b' : index < 3 ? '#e74c3c' : '#bbb', color: 'white', borderRadius: '50%', width: '30px', height: '30px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold', fontSize: '13px', flexShrink: 0 }}>
                        {index + 1}
                      </div>
                      <div>
                        <div style={{ fontWeight: 'bold', fontSize: '16px', color: '#14352c' }}>
                          رقم {animal.number}
                          {index === 0 && <span style={{ marginRight: '6px', background: '#c0392b', color: 'white', fontSize: '11px', padding: '2px 7px', borderRadius: '4px' }}>🏆 الأفضل</span>}
                          {index === 1 && <span style={{ marginRight: '6px', background: '#e67e22', color: 'white', fontSize: '11px', padding: '2px 7px', borderRadius: '4px' }}>🥈 ثاني</span>}
                          {index === 2 && <span style={{ marginRight: '6px', background: '#f39c12', color: 'white', fontSize: '11px', padding: '2px 7px', borderRadius: '4px' }}>🥉 ثالث</span>}
                        </div>
                        <div style={{ fontSize: '12px', color: '#888', marginTop: '2px' }}>
                          {animal.type === 'sheep' ? '🐑 ضان' : animal.type === 'goat' ? '🐐 ماعز' : `🐄 ${animal.type}`}
                          {' · '}عمرها: {animal.age.years > 0 ? `${animal.age.years} سنة` : ''}{animal.age.months > 0 ? ` و${animal.age.months} شهر` : ''}
                          {' · '}دخلت المشروع: {new Date(animal.birthDate).toLocaleDateString('en-GB')}
                        </div>
                      </div>
                    </div>
                    {/* الشارات */}
                    <div style={{ display: 'flex', gap: '5px', flexWrap: 'wrap' }}>
                      {animal.healthStatus === 'sick' && <span style={{ background: '#fadbd8', color: '#c0392b', fontSize: '11px', padding: '3px 8px', borderRadius: '10px', fontWeight: 'bold' }}>⚠️ مريضة</span>}
                      {animal.status !== 'active' && animal.status !== 'productive' && <span style={{ background: '#fdebd0', color: '#e67e22', fontSize: '11px', padding: '3px 8px', borderRadius: '10px', fontWeight: 'bold' }}>غير نشطة</span>}
                      {animal.emptyYears.length > 0 && <span style={{ background: '#fef9e7', color: '#f39c12', fontSize: '11px', padding: '3px 8px', borderRadius: '10px', fontWeight: 'bold' }}>⚠️ سنوات فارغة</span>}
                      {animal.totalBirthEvents >= 3 && animal.emptyYears.length === 0 && <span style={{ background: '#d5f5e3', color: '#27ae60', fontSize: '11px', padding: '3px 8px', borderRadius: '10px', fontWeight: 'bold' }}>✅ منتظمة</span>}
                    </div>
                  </div>

                  {/* الإحصائيات */}
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(100px, 1fr))', gap: '8px', marginBottom: '12px' }}>
                    {[
                      { label: 'مرات الولادة', val: animal.totalBirthEvents, color: '#c0392b', icon: '🐣' },
                      { label: 'إجمالي المواليد', val: animal.totalBirths, color: '#8e44ad', icon: '🐑' },
                      { label: 'معدل/سنة', val: animal.avgPerYear, color: '#2471a3', icon: '📊' },
                      { label: 'سنوات فارغة', val: animal.emptyYears.length, color: animal.emptyYears.length > 0 ? '#e67e22' : '#27ae60', icon: '📅' },
                    ].map(s => (
                      <div key={s.label} style={{ background: '#f9f9f9', borderRadius: '8px', padding: '8px', textAlign: 'center' }}>
                        <div style={{ fontSize: '18px', fontWeight: 'bold', color: s.color }}>{s.val}</div>
                        <div style={{ fontSize: '11px', color: '#888' }}>{s.icon} {s.label}</div>
                      </div>
                    ))}
                  </div>

                  {/* سجل الولادات */}
                  {animal.birthsList.length > 0 ? (
                    <div style={{ background: '#f9f9f9', borderRadius: '8px', padding: '10px' }}>
                      <div style={{ fontSize: '12px', fontWeight: 'bold', color: '#555', marginBottom: '6px' }}>📋 سجل الولادات:</div>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                        {animal.birthsList.map((b, i) => (
                          <div key={b.id} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', padding: '4px 8px', background: 'white', borderRadius: '5px', border: '1px solid #eee' }}>
                            <span style={{ color: '#555' }}>#{i + 1} — {new Date(b.date).toLocaleDateString('en-GB')}</span>
                            <span style={{ color: '#27ae60', fontWeight: 'bold' }}>{b.count} {b.count === 1 ? 'مولود' : 'مواليد'} {b.gender === 'male' ? '(ذكور)' : b.gender === 'female' ? '(إناث)' : '(مختلط)'}</span>
                            {b.notes && <span style={{ color: '#888', maxWidth: '120px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{b.notes}</span>}
                          </div>
                        ))}
                      </div>
                      {animal.emptyYears.length > 0 && (
                        <div style={{ marginTop: '6px', fontSize: '11px', color: '#e67e22' }}>
                          ⚠️ سنوات لم تنتج فيها: {animal.emptyYears.join('، ')}
                        </div>
                      )}
                    </div>
                  ) : (
                    <div style={{ background: '#fef9e7', borderRadius: '8px', padding: '10px', fontSize: '12px', color: '#f39c12', textAlign: 'center' }}>
                      لم يُسجَّل لها ولادات بعد — اضغط 🐣+ في الجدول لإضافة ولادة
                    </div>
                  )}

                  {/* ملاحظات خاصة */}
                  {(animal.healthNotes || animal.notes) && (
                    <div style={{ marginTop: '8px', background: '#fff3cd', borderRadius: '6px', padding: '8px', fontSize: '12px', color: '#856404' }}>
                      📝 {animal.healthNotes || animal.notes}
                    </div>
                  )}
                </div>
              ))}
            </div>
            )}

            {/* تبويب إحصائية الإنتاج */}
            {productionTab === 'stats' && (
            <div style={{ padding: '15px 20px' }}>
              {(() => {
                const typesToSearch = productionReportType === 'all' ? Object.keys(animals) : [productionReportType];
                const rows = [];
                typesToSearch.forEach(type => {
                  const typeAnimals = animals[type] || {};
                  let produced = 0, notProduced = 0;
                  Object.entries(typeAnimals).forEach(([, animal]) => {
                    if (animal.gender !== 'female') return;
                    const hasBirths = (animal.birthHistory || []).length > 0;
                    if (hasBirths) produced++; else notProduced++;
                  });
                  if (produced + notProduced > 0) rows.push({ type, produced, notProduced, total: produced + notProduced });
                });
                const grandTotal = rows.reduce((s,r) => s + r.total, 0);
                const grandProduced = rows.reduce((s,r) => s + r.produced, 0);
                const grandNot = rows.reduce((s,r) => s + r.notProduced, 0);
                return (
                  <div>
                    {/* ملخص إجمالي */}
                    <div style={{ background: 'linear-gradient(135deg, #c0392b, #e74c3c)', borderRadius: '10px', padding: '15px', marginBottom: '15px', color: 'white' }}>
                      <div style={{ fontSize: '12px', opacity: 0.9, marginBottom: '10px' }}>📊 إجمالي الإناث ({productionReportType === 'all' ? 'كل الأنواع' : productionReportType})</div>
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: '10px', textAlign: 'center' }}>
                        <div style={{ background: 'rgba(255,255,255,0.2)', borderRadius: '8px', padding: '10px' }}>
                          <div style={{ fontWeight: 'bold', fontSize: '22px' }}>{grandTotal}</div>
                          <div style={{ fontSize: '11px', opacity: 0.85 }}>إجمالي الإناث</div>
                        </div>
                        <div style={{ background: 'rgba(255,255,255,0.2)', borderRadius: '8px', padding: '10px' }}>
                          <div style={{ fontWeight: 'bold', fontSize: '22px' }}>{grandProduced}</div>
                          <div style={{ fontSize: '11px', opacity: 0.85 }}>أنتجت ✅</div>
                        </div>
                        <div style={{ background: 'rgba(255,255,255,0.2)', borderRadius: '8px', padding: '10px' }}>
                          <div style={{ fontWeight: 'bold', fontSize: '22px' }}>{grandNot}</div>
                          <div style={{ fontSize: '11px', opacity: 0.85 }}>لم تنتج بعد</div>
                        </div>
                      </div>
                    </div>
                    {/* تفصيل حسب النوع */}
                    {rows.map(r => {
                      const pct = Math.round((r.produced / r.total) * 100);
                      return (
                        <div key={r.type} style={{ background: 'white', border: '1px solid #eee', borderRadius: '10px', padding: '13px 15px', marginBottom: '10px' }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px', flexWrap: 'wrap', gap: '6px' }}>
                            <div style={{ fontWeight: 'bold', fontSize: '14px', color: '#c0392b' }}>{r.type === 'sheep' ? '🐑 ضان' : r.type === 'goat' ? '🐐 ماعز' : `🐄 ${r.type}`}</div>
                            <div style={{ display: 'flex', gap: '10px', fontSize: '13px' }}>
                              <span style={{ color: '#27ae60', fontWeight: 'bold' }}>✅ {r.produced} أنتجت</span>
                              <span style={{ color: '#e74c3c', fontWeight: 'bold' }}>❌ {r.notProduced} لم تنتج</span>
                            </div>
                          </div>
                          <div style={{ height: '10px', background: '#eee', borderRadius: '5px', overflow: 'hidden' }}>
                            <div style={{ height: '100%', width: `${pct}%`, background: '#27ae60', borderRadius: '5px' }} />
                          </div>
                          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '4px', fontSize: '11px', color: '#888' }}>
                            <span>نسبة الإنتاج: {pct}%</span>
                            <span>الإجمالي: {r.total} أنثى</span>
                          </div>
                        </div>
                      );
                    })}
                    {rows.length === 0 && <div style={{ textAlign: 'center', padding: '30px', color: '#bbb' }}>لا توجد إناث مسجلة</div>}
                  </div>
                );
              })()}
            </div>
            )}
            </div>{/* end maxHeight wrapper */}

            <div style={{ padding: '15px 20px', borderTop: '1px solid #eee' }}>
              <button onClick={() => setShowProductionReport(false)} style={{ width: '100%', background: '#c0392b', color: 'white', border: 'none', padding: '12px', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold', fontSize: '14px' }}>إغلاق</button>
            </div>
          </div>
        </div>
      )}

      {/* ===== Modal إدارة الفحول ===== */}
      {showStudSystem && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.7)', display: 'flex', justifyContent: 'center', alignItems: 'flex-start', zIndex: 1000, padding: '15px', overflowY: 'auto' }} onClick={() => setShowStudSystem(false)}>
          <div style={{ background: 'white', borderRadius: '14px', maxWidth: '760px', width: '100%', marginTop: '15px', overflow: 'hidden', boxShadow: '0 10px 40px rgba(0,0,0,0.4)' }} onClick={e => e.stopPropagation()}>

            {/* Header */}
            <div style={{ background: 'linear-gradient(135deg, #3f7a6a, #4e342e)', padding: '18px 22px', color: 'white', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <h2 style={{ margin: 0, fontSize: '18px' }}>🐏 إدارة الفحول</h2>
                <p style={{ margin: '4px 0 0', fontSize: '12px', opacity: 0.85 }}>العزل للتسمين · العداد التنازلي · سجل الدورات · الملاحظات</p>
              </div>
              <div style={{ display: 'flex', gap: '8px' }}>
                <div style={{ textAlign: 'center', background: 'rgba(255,255,255,0.15)', borderRadius: '8px', padding: '6px 12px' }}>
                  <div style={{ fontWeight: 'bold', fontSize: '16px' }}>{studs.filter(s => s.status === 'isolated').length}</div>
                  <div style={{ fontSize: '10px', opacity: 0.8 }}>معزول</div>
                </div>
                <div style={{ textAlign: 'center', background: 'rgba(255,255,255,0.15)', borderRadius: '8px', padding: '6px 12px' }}>
                  <div style={{ fontWeight: 'bold', fontSize: '16px' }}>{studs.filter(s => s.status === 'free').length}</div>
                  <div style={{ fontSize: '10px', opacity: 0.8 }}>مفكوك</div>
                </div>
              </div>
            </div>

            {/* التبويبات */}
            <div style={{ display: 'flex', borderBottom: '2px solid #eee', background: '#fdf8f5' }}>
              {[
                { key: 'list', label: '🐏 الفحول' },
                { key: 'cycles', label: '🔄 سجل الدورات' },
                { key: 'notes', label: '📋 الملاحظات' },
              ].map(tab => (
                <button key={tab.key} onClick={() => setStudTab(tab.key)} style={{ flex: 1, padding: '11px 8px', background: studTab === tab.key ? 'white' : 'transparent', border: 'none', borderBottom: studTab === tab.key ? '3px solid #3f7a6a' : '3px solid transparent', cursor: 'pointer', fontWeight: studTab === tab.key ? 'bold' : 'normal', color: studTab === tab.key ? '#3f7a6a' : '#888', fontSize: isMobile ? '11px' : '13px' }}>
                  {tab.label}
                </button>
              ))}
            </div>

            <div style={{ maxHeight: '580px', overflowY: 'auto', padding: '15px 20px' }}>

              {/* ===== تبويب الفحول ===== */}
              {studTab === 'list' && (
                <div>
                  {studs.map(stud => {
                    const countdown = studCountdown(stud);
                    const isIsolated = stud.status === 'isolated';
                    const pct = countdown !== null ? Math.round((countdown / (isIsolated ? stud.isolationDays : stud.freeDays)) * 100) : null;
                    const barColor = countdown === 0 ? '#e74c3c' : !isIsolated ? '#27ae60' : pct > 50 ? '#2471a3' : pct > 25 ? '#e67e22' : '#e74c3c';
                    const lastNote = (stud.notes || []).slice(-1)[0];

                    return (
                      <div key={stud.id} style={{ background: isIsolated ? '#f0f4ff' : '#f9fff9', border: `2px solid ${isIsolated ? '#2471a3' : '#27ae60'}`, borderRadius: '12px', padding: '15px', marginBottom: '12px' }}>
                        {/* رأس البطاقة */}
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '8px', marginBottom: '12px' }}>
                          <div>
                            <div style={{ fontWeight: 'bold', fontSize: '16px', color: '#3d1a00', display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                              🐏 رقم {stud.number}
                              <span style={{ background: isIsolated ? '#d6eaf8' : '#d5f5e3', color: isIsolated ? '#2471a3' : '#27ae60', fontSize: '12px', padding: '3px 10px', borderRadius: '8px', fontWeight: 'bold' }}>
                                {isIsolated ? '🔒 معزول للتسمين' : '🔓 مفكوك'}
                              </span>
                              {countdown === 0 && <span style={{ background: '#e74c3c', color: 'white', fontSize: '11px', padding: '2px 8px', borderRadius: '6px', fontWeight: 'bold' }}>⏰ انتهت المدة!</span>}
                            </div>
                            <div style={{ fontSize: '12px', color: '#888', marginTop: '3px', display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
                              <span>{studTypeLabel(stud.animalType)}</span>
                              {stud.breed && <span>السلالة: {stud.breed}</span>}
                              <span>دورات مكتملة: <strong>{studCycleCount(stud)}</strong></span>
                            </div>
                          </div>
                          <div style={{ display: 'flex', gap: '5px', flexWrap: 'wrap' }}>
                            <button onClick={() => { setStudNoteId(stud.id); setShowAddStudNote(true); }} style={{ background: '#fdebd0', border: '1px solid #e67e22', color: '#e67e22', borderRadius: '5px', padding: '5px 8px', cursor: 'pointer', fontSize: '11px', fontWeight: 'bold' }}>📝 ملاحظة</button>
                            <button
                              onClick={() => { if (window.confirm(`${isIsolated ? 'تحرير' : 'عزل'} الفحل رقم ${stud.number}؟`)) handleToggleStudStatus(stud); }}
                              style={{ background: isIsolated ? '#d5f5e3' : '#d6eaf8', border: `1px solid ${isIsolated ? '#27ae60' : '#2471a3'}`, color: isIsolated ? '#27ae60' : '#2471a3', borderRadius: '5px', padding: '5px 8px', cursor: 'pointer', fontSize: '11px', fontWeight: 'bold' }}>
                              {isIsolated ? '🔓 تحرير' : '🔒 عزل'}
                            </button>
                            <button onClick={() => { setStudForm({ number: stud.number, animalType: stud.animalType, breed: stud.breed||'', isolationDays: stud.isolationDays, freeDays: stud.freeDays, status: stud.status, cycleStartDate: stud.cycleStartDate||'', vitamins: stud.vitamins||'', feedExtra: stud.feedExtra||'', notes: stud.notes||'' }); setEditStudId(stud.id); setShowAddStud(true); }} style={{ background: '#f0f9f6', border: '1px solid #3f7a6a', color: '#3f7a6a', borderRadius: '5px', padding: '5px 8px', cursor: 'pointer', fontSize: '13px' }}>✏️</button>
                            <button onClick={() => { if (window.confirm('حذف هذا الفحل؟')) saveStuds(studs.filter(s => s.id !== stud.id)); }} style={{ background: '#fff0f0', border: '1px solid #e74c3c', color: '#e74c3c', borderRadius: '5px', padding: '5px 8px', cursor: 'pointer', fontSize: '13px' }}>🗑️</button>
                          </div>
                        </div>

                        {/* العداد التنازلي */}
                        {stud.cycleStartDate && (
                          <div style={{ background: countdown === 0 ? '#fff0f0' : 'white', borderRadius: '10px', padding: '12px', border: `1.5px solid ${barColor}`, marginBottom: '10px' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                              <span style={{ fontSize: '12px', color: '#555', fontWeight: 'bold' }}>
                                {isIsolated ? `⏳ مدة العزل (${stud.isolationDays} يوم)` : `⏳ مدة التحرير (${stud.freeDays} يوم)`}
                              </span>
                              <span style={{ fontWeight: 'bold', fontSize: '18px', color: barColor }}>
                                {countdown === 0 ? '🔔 انتهت!' : `${countdown} يوم`}
                              </span>
                            </div>
                            {pct !== null && (
                              <div style={{ height: '10px', background: '#eee', borderRadius: '5px' }}>
                                <div style={{ height: '100%', width: `${pct}%`, background: barColor, borderRadius: '5px', transition: 'width 0.3s' }} />
                              </div>
                            )}
                            <div style={{ fontSize: '11px', color: '#aaa', marginTop: '4px', display: 'flex', justifyContent: 'space-between' }}>
                              <span>بدأ: {new Date(stud.cycleStartDate).toLocaleDateString('en-GB')}</span>
                              {pct !== null && <span style={{ color: barColor }}>{pct}% متبقي</span>}
                              <span>ينتهي: {new Date(new Date(stud.cycleStartDate).getTime() + (isIsolated ? stud.isolationDays : stud.freeDays) * 86400000).toLocaleDateString('en-GB')}</span>
                            </div>
                          </div>
                        )}

                        {/* العلف والفيتامينات */}
                        {(stud.vitamins || stud.feedExtra) && (
                          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '8px', fontSize: '12px' }}>
                            {stud.vitamins && <span style={{ background: '#e8f8f5', color: '#117a65', padding: '3px 8px', borderRadius: '6px' }}>💊 {stud.vitamins}</span>}
                            {stud.feedExtra && <span style={{ background: '#fef9e7', color: '#b7950b', padding: '3px 8px', borderRadius: '6px' }}>🌾 {stud.feedExtra}</span>}
                          </div>
                        )}

                        {/* آخر ملاحظة */}
                        {lastNote && (
                          <div style={{ background: '#fdf8f5', borderRadius: '8px', padding: '8px 12px', fontSize: '12px', border: '1px solid #cfe2d8' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '3px' }}>
                              <span style={{ fontWeight: 'bold', color: '#3f7a6a' }}>📋 آخر ملاحظة</span>
                              <span style={{ color: '#888' }}>{new Date(lastNote.date).toLocaleDateString('en-GB')}</span>
                            </div>
                            <div style={{ color: '#555' }}>{lastNote.observations}</div>
                            <div style={{ marginTop: '3px', display: 'flex', gap: '8px' }}>
                              <span style={{ color: lastNote.effective === 'yes' ? '#27ae60' : lastNote.effective === 'partial' ? '#e67e22' : '#e74c3c', fontWeight: 'bold' }}>
                                {lastNote.effective === 'yes' ? '✅ ناجح' : lastNote.effective === 'partial' ? '⚠️ جزئي' : '❌ لم ينجح'}
                              </span>
                              {lastNote.weight && <span style={{ color: '#888' }}>⚖️ {lastNote.weight} كجم</span>}
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}

                  {studs.length === 0 && !showAddStud && (
                    <div style={{ textAlign: 'center', padding: '30px', color: '#bbb' }}>
                      <div style={{ fontSize: '40px', marginBottom: '10px' }}>🐏</div>
                      <div>أضف الفحول لبدء متابعة دورات العزل</div>
                    </div>
                  )}

                  {/* نموذج إضافة فحل */}
                  {showAddStud ? (
                    <div style={{ background: '#fdf5ec', border: '2px solid #3f7a6a', borderRadius: '10px', padding: '15px', marginTop: '10px' }}>
                      <h4 style={{ color: '#3f7a6a', margin: '0 0 12px' }}>{editStudId ? '✏️ تعديل فحل' : '➕ إضافة فحل'}</h4>
                      <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr', gap: '10px' }}>
                        <div><label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '4px' }}>رقم الفحل *</label><input value={studForm.number} onChange={e => setStudForm(p => ({ ...p, number: e.target.value }))} placeholder="مثال: 1234" style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px', width: '100%', fontSize: '13px' }} /></div>
                        <div><label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '4px' }}>نوع الحيوان</label>
                          <select value={studForm.animalType} onChange={e => setStudForm(p => ({ ...p, animalType: e.target.value }))} style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px', width: '100%', fontSize: '13px' }}>
                            <option value="sheep">🐑 ضان</option>
                            <option value="goat">🐐 ماعز</option>
                            <option value="horse">🐴 خيل</option>
                            <option value="cattle">🐄 بقر</option>
                            {animalTypes.filter(t => !['sheep','goat','horse','cattle'].includes(t)).map(t => <option key={t} value={t}>{t}</option>)}
                          </select>
                        </div>
                        <div><label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '4px' }}>السلالة / الوصف</label><input value={studForm.breed} onChange={e => setStudForm(p => ({ ...p, breed: e.target.value }))} placeholder="مثال: نجدي، عربي، شامي" style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px', width: '100%', fontSize: '13px' }} /></div>
                        <div><label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '4px' }}>مدة العزل (يوم)</label><input type="number" min="1" max="60" value={studForm.isolationDays} onChange={e => setStudForm(p => ({ ...p, isolationDays: e.target.value }))} style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px', width: '100%', fontSize: '13px' }} /></div>
                        <div><label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '4px' }}>مدة التحرير (يوم)</label><input type="number" min="1" max="30" value={studForm.freeDays} onChange={e => setStudForm(p => ({ ...p, freeDays: e.target.value }))} style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px', width: '100%', fontSize: '13px' }} /></div>
                        <div><label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '4px' }}>الحالة الحالية</label>
                          <select value={studForm.status} onChange={e => setStudForm(p => ({ ...p, status: e.target.value }))} style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px', width: '100%', fontSize: '13px' }}>
                            <option value="free">🔓 مفكوك</option>
                            <option value="isolated">🔒 معزول</option>
                          </select>
                        </div>
                        <div><label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '4px' }}>📅 تاريخ بدء الحالة الحالية</label><input type="date" value={studForm.cycleStartDate} onChange={e => setStudForm(p => ({ ...p, cycleStartDate: e.target.value }))} style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px', width: '100%', fontSize: '13px' }} /></div>
                        <div><label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '4px' }}>💊 الفيتامينات المعطاة</label><input value={studForm.vitamins} onChange={e => setStudForm(p => ({ ...p, vitamins: e.target.value }))} placeholder="مثال: فيتامين E، سيلينيوم، بي كمبلكس" style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px', width: '100%', fontSize: '13px' }} /></div>
                        <div style={{ gridColumn: isMobile ? '1' : '1 / -1' }}><label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '4px' }}>🌾 العلف الإضافي</label><input value={studForm.feedExtra} onChange={e => setStudForm(p => ({ ...p, feedExtra: e.target.value }))} placeholder="مثال: شعير مضاعف، نخالة، تمر" style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px', width: '100%', fontSize: '13px' }} /></div>
                      </div>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginTop: '12px' }}>
                        <button onClick={handleSaveStud} style={{ background: '#3f7a6a', color: 'white', border: 'none', padding: '10px', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold' }}>✓ حفظ</button>
                        <button onClick={() => { setShowAddStud(false); setEditStudId(null); setStudForm({ number: '', animalType: 'sheep', breed: '', isolationDays: 14, freeDays: 7, status: 'free', cycleStartDate: '', vitamins: '', feedExtra: '', notes: '' }); }} style={{ background: '#ddd', border: 'none', padding: '10px', borderRadius: '6px', cursor: 'pointer' }}>إلغاء</button>
                      </div>
                    </div>
                  ) : (
                    <button onClick={() => setShowAddStud(true)} style={{ width: '100%', padding: '11px', background: '#3f7a6a', color: 'white', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold', fontSize: '13px', marginTop: '5px' }}>➕ إضافة فحل</button>
                  )}

                  {/* نصائح الفيتامينات */}
                  <div style={{ background: '#f0fdf5', borderRadius: '10px', padding: '14px', marginTop: '14px', border: '1px solid #a9dfbf' }}>
                    <div style={{ fontWeight: 'bold', color: '#1a6b3c', marginBottom: '8px', fontSize: '13px' }}>💡 فيتامينات تحسّن الهيجان والخصوبة:</div>
                    <div style={{ fontSize: '12px', color: '#555', lineHeight: '1.9' }}>
                      💊 <strong>فيتامين E + سيلينيوم</strong> — الأهم لتحسين الخصوبة وجودة الحيوانات المنوية<br/>
                      💊 <strong>فيتامين A</strong> — ضروري لنشاط الجهاز التناسلي<br/>
                      💊 <strong>زنك (Zinc)</strong> — يرفع مستوى التستوستيرون ويحسن الهيجان<br/>
                      💊 <strong>بي كمبلكس</strong> — يقوي الجهاز العصبي ويزيد النشاط العام<br/>
                      🌾 <strong>تمر + شعير مضاعف</strong> — طاقة عالية تزيد الحيوية في موسم التلقيح<br/>
                      🌾 <strong>نخالة القمح</strong> — غنية بالزنك والمعادن المفيدة
                    </div>
                  </div>

                  {/* Modal إضافة ملاحظة */}
                  {showAddStudNote && studNoteId && (
                    <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1200, padding: '20px' }} onClick={() => setShowAddStudNote(false)}>
                      <div style={{ background: 'white', borderRadius: '12px', maxWidth: '480px', width: '100%', overflow: 'hidden' }} onClick={e => e.stopPropagation()}>
                        <div style={{ background: 'linear-gradient(135deg, #3f7a6a, #4e342e)', padding: '14px 18px', color: 'white' }}>
                          <h3 style={{ margin: 0, fontSize: '15px' }}>📝 ملاحظة — فحل {studs.find(s => s.id === studNoteId)?.number}</h3>
                        </div>
                        <div style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: '11px' }}>
                          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                            <div><label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '4px' }}>📅 التاريخ</label><input type="date" value={studNoteForm.date} onChange={e => setStudNoteForm(p => ({ ...p, date: e.target.value }))} style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px', width: '100%', fontSize: '13px' }} /></div>
                            <div><label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '4px' }}>هل نجح العزل؟</label>
                              <select value={studNoteForm.effective} onChange={e => setStudNoteForm(p => ({ ...p, effective: e.target.value }))} style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px', width: '100%', fontSize: '13px' }}>
                                <option value="yes">✅ نعم نجح</option>
                                <option value="partial">⚠️ جزئياً</option>
                                <option value="no">❌ لم ينجح</option>
                              </select>
                            </div>
                            <div><label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '4px' }}>⚖️ الوزن (كجم)</label><input type="number" step="0.5" value={studNoteForm.weight} onChange={e => setStudNoteForm(p => ({ ...p, weight: e.target.value }))} placeholder="اختياري" style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px', width: '100%', fontSize: '13px' }} /></div>
                            <div><label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '4px' }}>السلوك والنشاط</label>
                              <select value={studNoteForm.behavior} onChange={e => setStudNoteForm(p => ({ ...p, behavior: e.target.value }))} style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px', width: '100%', fontSize: '13px' }}>
                                <option value="">— اختر —</option>
                                <option value="نشيط جداً">🔥 نشيط جداً</option>
                                <option value="نشيط">✅ نشيط</option>
                                <option value="متوسط">⚠️ متوسط</option>
                                <option value="خامل">❌ خامل</option>
                              </select>
                            </div>
                          </div>
                          <div><label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '4px' }}>💊 الفيتامينات المعطاة</label><input value={studNoteForm.vitaminsGiven} onChange={e => setStudNoteForm(p => ({ ...p, vitaminsGiven: e.target.value }))} placeholder="مثال: فيتامين E حقنة، زنك أقراص" style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px', width: '100%', fontSize: '13px' }} /></div>
                          <div><label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '4px' }}>🌾 العلف المعطى</label><input value={studNoteForm.feedGiven} onChange={e => setStudNoteForm(p => ({ ...p, feedGiven: e.target.value }))} placeholder="مثال: 1 كجم شعير + تمر" style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px', width: '100%', fontSize: '13px' }} /></div>
                          <div><label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '4px' }}>📝 الملاحظات والمرئيات *</label><textarea value={studNoteForm.observations} onChange={e => setStudNoteForm(p => ({ ...p, observations: e.target.value }))} placeholder="اكتب ملاحظاتك... مثلاً: الفحل أظهر هيجاناً واضحاً، تحسّن وزنه، لاحظت نشاطاً مضاعفاً..." rows={3} style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px', width: '100%', fontSize: '13px', fontFamily: 'inherit', resize: 'vertical' }} /></div>
                          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                            <button onClick={handleSaveStudNote} style={{ background: '#3f7a6a', color: 'white', border: 'none', padding: '10px', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold' }}>✓ حفظ</button>
                            <button onClick={() => setShowAddStudNote(false)} style={{ background: '#ddd', border: 'none', padding: '10px', borderRadius: '6px', cursor: 'pointer' }}>إلغاء</button>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* ===== تبويب سجل الدورات ===== */}
              {studTab === 'cycles' && (
                <div>
                  {studs.map(stud => {
                    const cycles = [...(stud.cycles || [])].sort((a, b) => new Date(b.startDate) - new Date(a.startDate));
                    if (cycles.length === 0) return null;
                    return (
                      <div key={stud.id} style={{ marginBottom: '15px' }}>
                        <div style={{ fontWeight: 'bold', color: '#3f7a6a', fontSize: '13px', marginBottom: '8px' }}>
                          🐏 رقم {stud.number} — {studTypeLabel(stud.animalType)} · {cycles.length} دورة مكتملة
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
                          {cycles.map((cyc, i) => (
                            <div key={cyc.id} style={{ background: cyc.type === 'isolated' ? '#f0f4ff' : '#f9fff9', border: `1px solid ${cyc.type === 'isolated' ? '#c5cae9' : '#a9dfbf'}`, borderRadius: '8px', padding: '9px 12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '6px' }}>
                              <div style={{ fontSize: '12px' }}>
                                <span style={{ fontWeight: 'bold', color: cyc.type === 'isolated' ? '#2471a3' : '#27ae60' }}>{cyc.type === 'isolated' ? '🔒 عزل' : '🔓 تحرير'}</span>
                                <span style={{ color: '#888', marginRight: '8px' }}>{new Date(cyc.startDate).toLocaleDateString('en-GB')} → {new Date(cyc.endDate).toLocaleDateString('en-GB')}</span>
                              </div>
                              <span style={{ fontWeight: 'bold', color: '#555', fontSize: '13px' }}>{cyc.days} يوم</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                  {studs.every(s => (s.cycles || []).length === 0) && <div style={{ textAlign: 'center', padding: '30px', color: '#bbb' }}><div style={{ fontSize: '36px', marginBottom: '8px' }}>🔄</div><div>لا توجد دورات مكتملة بعد</div></div>}
                </div>
              )}

              {/* ===== تبويب الملاحظات ===== */}
              {studTab === 'notes' && (
                <div>
                  {studs.map(stud => {
                    const notes = [...(stud.notes || [])].sort((a, b) => new Date(b.date) - new Date(a.date));
                    if (notes.length === 0) return null;
                    return (
                      <div key={stud.id} style={{ marginBottom: '15px' }}>
                        <div style={{ fontWeight: 'bold', color: '#3f7a6a', fontSize: '13px', marginBottom: '8px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <span>🐏 رقم {stud.number} — {studTypeLabel(stud.animalType)}</span>
                          <button onClick={() => { setStudNoteId(stud.id); setShowAddStudNote(true); }} style={{ background: '#fdebd0', border: '1px solid #e67e22', color: '#e67e22', borderRadius: '5px', padding: '3px 8px', cursor: 'pointer', fontSize: '11px', fontWeight: 'bold' }}>📝 إضافة</button>
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                          {notes.map(note => (
                            <div key={note.id} style={{ background: 'white', border: '1px solid #eee', borderRadius: '8px', padding: '10px 13px' }}>
                              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '5px', marginBottom: '5px' }}>
                                <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
                                  <span style={{ fontSize: '12px', color: '#888' }}>{new Date(note.date).toLocaleDateString('en-GB')}</span>
                                  <span style={{ fontWeight: 'bold', fontSize: '12px', color: note.effective === 'yes' ? '#27ae60' : note.effective === 'partial' ? '#e67e22' : '#e74c3c' }}>
                                    {note.effective === 'yes' ? '✅ ناجح' : note.effective === 'partial' ? '⚠️ جزئي' : '❌ لم ينجح'}
                                  </span>
                                  {note.behavior && <span style={{ fontSize: '11px', background: '#f0f0f0', padding: '1px 6px', borderRadius: '5px' }}>{note.behavior}</span>}
                                  {note.weight && <span style={{ fontSize: '11px', color: '#888' }}>⚖️ {note.weight} كجم</span>}
                                </div>
                                <button onClick={() => { if (window.confirm('حذف؟')) { const updated = studs.map(s => s.id === stud.id ? { ...s, notes: s.notes.filter(n => n.id !== note.id) } : s); saveStuds(updated); } }} style={{ background: '#fff0f0', border: '1px solid #e74c3c', color: '#e74c3c', borderRadius: '5px', padding: '2px 6px', cursor: 'pointer', fontSize: '11px' }}>🗑️</button>
                              </div>
                              <div style={{ fontSize: '12px', color: '#555', lineHeight: '1.6' }}>{note.observations}</div>
                              <div style={{ marginTop: '5px', display: 'flex', gap: '10px', flexWrap: 'wrap', fontSize: '11px' }}>
                                {note.vitaminsGiven && <span style={{ color: '#117a65' }}>💊 {note.vitaminsGiven}</span>}
                                {note.feedGiven && <span style={{ color: '#b7950b' }}>🌾 {note.feedGiven}</span>}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                  {studs.every(s => (s.notes || []).length === 0) && <div style={{ textAlign: 'center', padding: '30px', color: '#bbb' }}><div style={{ fontSize: '36px', marginBottom: '8px' }}>📋</div><div>لا توجد ملاحظات بعد</div></div>}
                </div>
              )}
            </div>

            <div style={{ padding: '13px 20px', borderTop: '1px solid #eee' }}>
              <button onClick={() => setShowStudSystem(false)} style={{ width: '100%', background: '#3f7a6a', color: 'white', border: 'none', padding: '11px', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold', fontSize: '14px' }}>إغلاق</button>
            </div>
          </div>
        </div>
      )}

      {/* ===== Modal التنبيهات المركزية ===== */}
      {showAlertsCenter && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.8)', display: 'flex', justifyContent: 'center', alignItems: 'flex-start', zIndex: 1100, padding: '12px', overflowY: 'auto' }} onClick={() => setShowAlertsCenter(false)}>
          <div style={{ background: '#f4f6f9', borderRadius: '16px', maxWidth: '740px', width: '100%', marginTop: '12px', overflow: 'hidden', boxShadow: '0 20px 60px rgba(0,0,0,0.5)' }} onClick={e => e.stopPropagation()}>

            {/* ===== Header ===== */}
            <div style={{ background: 'linear-gradient(135deg, #1a1a2e, #16213e)', padding: '20px 22px', color: 'white' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
                <div>
                  <h2 style={{ margin: 0, fontSize: '18px', letterSpacing: '0.5px' }}>🚨 لوحة التنبيهات</h2>
                  <p style={{ margin: '4px 0 0', fontSize: '12px', opacity: 0.7 }}>اضغط على أي تنبيه للانتقال مباشرة</p>
                </div>
                <div style={{ textAlign: 'center', background: allAlerts.length > 0 ? '#e74c3c' : '#27ae60', borderRadius: '12px', padding: '10px 18px' }}>
                  <div style={{ fontWeight: 'bold', fontSize: '24px', lineHeight: 1 }}>{allAlerts.length}</div>
                  <div style={{ fontSize: '10px', opacity: 0.9, marginTop: '2px' }}>تنبيه</div>
                </div>
              </div>

              {/* شريط الملخص السريع */}
              {allAlerts.length > 0 ? (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: '8px' }}>
                  {[
                    { label: 'حرجة', count: allAlerts.filter(a => a.urgency === 'critical').length, color: '#e74c3c', bg: 'rgba(231,76,60,0.25)', icon: '🔴' },
                    { label: 'عالية', count: allAlerts.filter(a => a.urgency === 'high').length, color: '#e67e22', bg: 'rgba(230,126,34,0.2)', icon: '🟠' },
                    { label: 'متوسطة', count: allAlerts.filter(a => a.urgency === 'medium').length, color: '#f1c40f', bg: 'rgba(241,196,15,0.15)', icon: '🟡' },
                  ].map(s => (
                    <div key={s.label} style={{ background: s.bg, border: `1px solid ${s.color}50`, borderRadius: '10px', padding: '10px', textAlign: 'center' }}>
                      <div style={{ fontSize: '22px', fontWeight: 'bold', color: s.color, lineHeight: 1 }}>{s.count}</div>
                      <div style={{ fontSize: '11px', color: 'rgba(255,255,255,0.75)', marginTop: '3px' }}>{s.icon} {s.label}</div>
                    </div>
                  ))}
                </div>
              ) : (
                <div style={{ background: 'rgba(39,174,96,0.2)', border: '1px solid rgba(39,174,96,0.4)', borderRadius: '10px', padding: '12px', textAlign: 'center' }}>
                  <span style={{ fontSize: '14px', color: '#2ecc71', fontWeight: 'bold' }}>✅ كل الأنظمة تعمل بشكل طبيعي</span>
                </div>
              )}
            </div>

            {/* ===== المحتوى ===== */}
            <div style={{ maxHeight: '62vh', overflowY: 'auto', padding: '14px' }}>
              {allAlerts.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '40px 20px' }}>
                  <div style={{ fontSize: '64px', marginBottom: '14px' }}>✅</div>
                  <div style={{ fontWeight: 'bold', fontSize: '18px', color: '#27ae60', marginBottom: '6px' }}>لا توجد تنبيهات</div>
                  <div style={{ color: '#999', fontSize: '13px' }}>كل شيء تحت السيطرة</div>
                </div>
              ) : (() => {
                // تجميع التنبيهات حسب النظام
                const grouped = {};
                allAlerts.forEach(alert => {
                  if (!grouped[alert.system]) grouped[alert.system] = [];
                  grouped[alert.system].push(alert);
                });

                // ترتيب المجموعات: الأشد خطورة أولاً
                const urgencyOrder = { critical: 0, high: 1, medium: 2 };
                const sortedGroups = Object.entries(grouped).sort(([, aAlerts], [, bAlerts]) => {
                  const aMin = Math.min(...aAlerts.map(a => urgencyOrder[a.urgency]));
                  const bMin = Math.min(...bAlerts.map(a => urgencyOrder[a.urgency]));
                  return aMin - bMin;
                });

                const urgencyConfig = {
                  critical: { border: '#e74c3c', bg: '#fff5f5', badge: '#e74c3c', badgeTxt: 'white', label: '🔴 حرج', btnBg: '#e74c3c' },
                  high:     { border: '#e67e22', bg: '#fffaf5', badge: '#e67e22', badgeTxt: 'white', label: '🟠 عالي', btnBg: '#e67e22' },
                  medium:   { border: '#f39c12', bg: '#fffdf0', badge: '#f39c12', badgeTxt: 'white', label: '🟡 متوسط', btnBg: '#b7950b' },
                };

                return sortedGroups.map(([system, sysAlerts]) => {
                  const topUrgency = sysAlerts.reduce((best, a) => urgencyOrder[a.urgency] < urgencyOrder[best] ? a.urgency : best, sysAlerts[0].urgency);
                  const cfg = urgencyConfig[topUrgency];
                  return (
                    <div key={system} style={{ marginBottom: '10px', background: 'white', borderRadius: '12px', overflow: 'hidden', boxShadow: '0 2px 8px rgba(0,0,0,0.06)', border: `1.5px solid ${cfg.border}30` }}>
                      {/* رأس النظام */}
                      <div style={{ background: `${cfg.border}12`, borderBottom: `1px solid ${cfg.border}25`, padding: '10px 14px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ fontWeight: 'bold', fontSize: '13px', color: '#1a1a1a' }}>{system}</span>
                        <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                          <span style={{ background: cfg.badge, color: cfg.badgeTxt, fontSize: '10px', fontWeight: 'bold', padding: '2px 8px', borderRadius: '10px' }}>{sysAlerts.length} تنبيه</span>
                        </div>
                      </div>
                      {/* تنبيهات النظام */}
                      <div style={{ padding: '6px 8px', display: 'flex', flexDirection: 'column', gap: '5px' }}>
                        {sysAlerts.map(alert => {
                          const c = urgencyConfig[alert.urgency];
                          return (
                            <div key={alert.id} onClick={alert.action} style={{ background: c.bg, border: `1px solid ${c.border}40`, borderRadius: '8px', padding: '10px 12px', cursor: 'pointer', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px', transition: 'all 0.15s' }}
                              onMouseEnter={e => { e.currentTarget.style.background = `${c.border}18`; e.currentTarget.style.borderColor = c.border; }}
                              onMouseLeave={e => { e.currentTarget.style.background = c.bg; e.currentTarget.style.borderColor = `${c.border}40`; }}>
                              <div style={{ flex: 1 }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '7px', marginBottom: '3px', flexWrap: 'wrap' }}>
                                  <span style={{ background: c.badge, color: c.badgeTxt, fontSize: '9px', fontWeight: 'bold', padding: '2px 6px', borderRadius: '6px' }}>{c.label}</span>
                                  <span style={{ fontWeight: 'bold', fontSize: '13px', color: '#1a1a1a' }}>{alert.item}</span>
                                </div>
                                <div style={{ fontSize: '12px', color: '#555', lineHeight: '1.4' }}>{alert.msg}</div>
                              </div>
                              <div style={{ background: c.btnBg, color: 'white', borderRadius: '7px', padding: '5px 11px', fontSize: '11px', fontWeight: 'bold', whiteSpace: 'nowrap', flexShrink: 0 }}>انتقل ←</div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                });
              })()}
            </div>

            {/* Footer */}
            <div style={{ padding: '12px 16px', borderTop: '1px solid #e0e0e0', background: 'white', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '11px', color: '#aaa' }}>📌 التنبيهات مرتبة حسب الأهمية ومجمّعة حسب النظام</span>
              <button onClick={() => setShowAlertsCenter(false)} style={{ background: '#2c3e50', color: 'white', border: 'none', padding: '9px 20px', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold', fontSize: '13px' }}>إغلاق</button>
            </div>
          </div>
        </div>
      )}

            {/* ===== Modal صيانة المزرعة ===== */}
      {showFarmMaintSystem && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.7)', display: 'flex', justifyContent: 'center', alignItems: 'flex-start', zIndex: 1000, padding: '15px', overflowY: 'auto' }} onClick={() => setShowFarmMaintSystem(false)}>
          <div style={{ background: 'white', borderRadius: '14px', maxWidth: '720px', width: '100%', marginTop: '15px', overflow: 'hidden', boxShadow: '0 10px 40px rgba(0,0,0,0.4)' }} onClick={e => e.stopPropagation()}>
            <div style={{ background: 'linear-gradient(135deg, #515a5a, #2e4057)', padding: '18px 22px', color: 'white', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <h2 style={{ margin: 0, fontSize: '18px' }}>🏗️ صيانة المزرعة والمرافق</h2>
                <p style={{ margin: '4px 0 0', fontSize: '12px', opacity: 0.85 }}>الحظيرة · السياج · الخزانات · الطرق · المرافق العامة</p>
              </div>
              {farmMaintenance.some(r => { const d = daysUntilMaint(r.nextDate); return d !== null && d <= 14; }) && (
                <div style={{ background: '#e74c3c', borderRadius: '8px', padding: '6px 12px', fontSize: '12px', fontWeight: 'bold' }}>⚠️ صيانة قريبة</div>
              )}
            </div>

            <div style={{ maxHeight: '580px', overflowY: 'auto', padding: '15px 20px' }}>
              {/* ملخص */}
              {farmMaintenance.length > 0 && (() => {
                const total = farmMaintenance.reduce((s, r) => s + (r.cost || 0), 0);
                const upcoming = farmMaintenance.filter(r => { const d = daysUntilMaint(r.nextDate); return d !== null && d <= 30; });
                return (
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: '8px', marginBottom: '14px' }}>
                    <div style={{ background: '#f5f6fa', borderRadius: '8px', padding: '10px', textAlign: 'center', border: '1px solid #ddd' }}><div style={{ fontWeight: 'bold', color: '#515a5a', fontSize: '15px' }}>{farmMaintenance.length}</div><div style={{ fontSize: '11px', color: '#888' }}>سجل صيانة</div></div>
                    <div style={{ background: '#fadbd8', borderRadius: '8px', padding: '10px', textAlign: 'center', border: '1px solid #f1948a' }}><div style={{ fontWeight: 'bold', color: '#c0392b', fontSize: '15px' }}>{total.toLocaleString()} ر</div><div style={{ fontSize: '11px', color: '#888' }}>إجمالي التكاليف</div></div>
                    <div style={{ background: upcoming.length > 0 ? '#fff3e0' : '#d5f5e3', borderRadius: '8px', padding: '10px', textAlign: 'center' }}><div style={{ fontWeight: 'bold', color: upcoming.length > 0 ? '#e67e22' : '#27ae60', fontSize: '15px' }}>{upcoming.length}</div><div style={{ fontSize: '11px', color: '#888' }}>قادمة خلال 30 يوم</div></div>
                  </div>
                );
              })()}

              {showAddFarmMaint ? (
                <div style={{ background: '#f5f6fa', border: '2px solid #515a5a', borderRadius: '10px', padding: '14px', marginBottom: '14px' }}>
                  <h4 style={{ color: '#515a5a', margin: '0 0 12px' }}>🔧 تسجيل صيانة</h4>
                  <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr', gap: '10px' }}>
                    <div><label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '4px' }}>📍 المنطقة / المرفق</label>
                      <select value={farmMaintForm.area} onChange={e => setFarmMaintForm(p => ({ ...p, area: e.target.value }))} style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px', width: '100%', fontSize: '13px' }}>
                        <option value="">— اختر —</option>
                        <option value="حظيرة الغنم">🐑 حظيرة الغنم</option>
                        <option value="حظيرة الماعز">🐐 حظيرة الماعز</option>
                        <option value="السياج">🚧 السياج</option>
                        <option value="خزان الماء">💧 خزان الماء</option>
                        <option value="الطرق الداخلية">🛤️ الطرق الداخلية</option>
                        <option value="غرفة الكهرباء">⚡ غرفة الكهرباء</option>
                        <option value="المستودع">🏠 المستودع</option>
                        <option value="أخرى">📌 أخرى</option>
                      </select>
                    </div>
                    <div><label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '4px' }}>عنوان الصيانة *</label><input value={farmMaintForm.title} onChange={e => setFarmMaintForm(p => ({ ...p, title: e.target.value }))} placeholder="مثال: إصلاح سياج، دهان حظيرة" style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px', width: '100%', fontSize: '13px' }} /></div>
                    <div><label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '4px' }}>📅 تاريخ الصيانة *</label><input type="date" value={farmMaintForm.date} onChange={e => setFarmMaintForm(p => ({ ...p, date: e.target.value }))} style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px', width: '100%', fontSize: '13px' }} /></div>
                    <div><label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '4px' }}>💰 التكلفة (ريال)</label><input type="number" min="0" value={farmMaintForm.cost} onChange={e => setFarmMaintForm(p => ({ ...p, cost: e.target.value }))} placeholder="0" style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px', width: '100%', fontSize: '13px' }} /></div>
                    <div><label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '4px' }}>👨‍🔧 المقاول / الفني</label><input value={farmMaintForm.technician} onChange={e => setFarmMaintForm(p => ({ ...p, technician: e.target.value }))} placeholder="اختياري" style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px', width: '100%', fontSize: '13px' }} /></div>
                    <div><label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '4px' }}>🔄 الصيانة القادمة</label><input type="date" value={farmMaintForm.nextDate} onChange={e => setFarmMaintForm(p => ({ ...p, nextDate: e.target.value }))} style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px', width: '100%', fontSize: '13px' }} /></div>
                    <div style={{ gridColumn: isMobile ? '1' : '1 / -1' }}><label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '4px' }}>📝 وصف العمل</label><textarea value={farmMaintForm.description} onChange={e => setFarmMaintForm(p => ({ ...p, description: e.target.value }))} placeholder="ما الذي تم عمله بالتفصيل..." rows={2} style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px', width: '100%', fontSize: '13px', fontFamily: 'inherit', resize: 'vertical' }} /></div>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginTop: '12px' }}>
                    <button onClick={handleSaveFarmMaint} style={{ background: '#515a5a', color: 'white', border: 'none', padding: '10px', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold' }}>✓ حفظ</button>
                    <button onClick={() => setShowAddFarmMaint(false)} style={{ background: '#ddd', border: 'none', padding: '10px', borderRadius: '6px', cursor: 'pointer' }}>إلغاء</button>
                  </div>
                </div>
              ) : (
                <button onClick={() => setShowAddFarmMaint(true)} style={{ width: '100%', padding: '11px', background: '#515a5a', color: 'white', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold', fontSize: '13px', marginBottom: '14px' }}>🔧 تسجيل صيانة جديدة</button>
              )}

              {/* السجل مجمّع حسب المنطقة */}
              {[...new Set(farmMaintenance.map(r => r.area || 'أخرى'))].map(area => {
                const recs = farmMaintenance.filter(r => (r.area || 'أخرى') === area).sort((a,b) => new Date(b.date)-new Date(a.date));
                const areaTotal = recs.reduce((s, r) => s + (r.cost || 0), 0);
                return (
                  <div key={area} style={{ marginBottom: '14px' }}>
                    <div style={{ fontWeight: 'bold', color: '#515a5a', fontSize: '13px', marginBottom: '6px', display: 'flex', justifyContent: 'space-between' }}>
                      <span>{area}</span>
                      {areaTotal > 0 && <span style={{ color: '#e74c3c', fontSize: '12px' }}>{areaTotal.toLocaleString()} ر</span>}
                    </div>
                    {recs.map(rec => <MaintRecord key={rec.id} rec={rec} onEdit={() => { setFarmMaintForm({ date: rec.date, title: rec.title, cost: rec.cost||'', description: rec.description||'', technician: rec.technician||'', nextDate: rec.nextDate||'', notes: rec.notes||'', area: rec.area||'' }); setEditFarmMaintId(rec.id); setShowAddFarmMaint(true); }} onDelete={() => { if (window.confirm('حذف؟')) saveFarmMaint(farmMaintenance.filter(r => r.id !== rec.id)); }} />)}
                  </div>
                );
              })}
              {farmMaintenance.length === 0 && <div style={{ textAlign: 'center', padding: '30px', color: '#bbb' }}><div style={{ fontSize: '36px', marginBottom: '8px' }}>🏗️</div><div>لا توجد سجلات صيانة بعد</div></div>}
            </div>

            <div style={{ padding: '13px 20px', borderTop: '1px solid #eee' }}>
              <button onClick={() => setShowFarmMaintSystem(false)} style={{ width: '100%', background: '#515a5a', color: 'white', border: 'none', padding: '11px', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold', fontSize: '14px' }}>إغلاق</button>
            </div>
          </div>
        </div>
      )}

      {/* ===== Modal إدارة العمال ===== */}
      {showWorkersSystem && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.7)', display: 'flex', justifyContent: 'center', alignItems: 'flex-start', zIndex: 1000, padding: '15px', overflowY: 'auto' }} onClick={() => setShowWorkersSystem(false)}>
          <div style={{ background: 'white', borderRadius: '14px', maxWidth: '780px', width: '100%', marginTop: '15px', overflow: 'hidden', boxShadow: '0 10px 40px rgba(0,0,0,0.4)' }} onClick={e => e.stopPropagation()}>

            {/* Header */}
            <div style={{ background: 'linear-gradient(135deg, #35705f, #5d3310)', padding: '18px 22px', color: 'white', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <h2 style={{ margin: 0, fontSize: '18px' }}>👷 إدارة العمال والرواتب</h2>
                <p style={{ margin: '4px 0 0', fontSize: '12px', opacity: 0.85 }}>الرواتب · التكاليف الإضافية · ملخص المصروفات</p>
              </div>
              <div style={{ textAlign: 'center', background: 'rgba(255,255,255,0.15)', borderRadius: '8px', padding: '8px 14px' }}>
                <div style={{ fontWeight: 'bold', fontSize: '16px' }}>{workers.filter(w => w.status === 'active').length} / {workers.length}</div>
                <div style={{ fontSize: '10px', opacity: 0.85 }}>نشط / الكل</div>
              </div>
            </div>

            {/* التبويبات */}
            <div style={{ display: 'flex', borderBottom: '2px solid #eee', background: '#fdf8f3' }}>
              {[
                { key: 'list', label: '👷 العمال' },
                { key: 'costs', label: '💸 التكاليف الإضافية' },
                { key: 'food', label: '🍽️ الزاد' },
                { key: 'summary', label: '📊 ملخص المصروفات' },
              ].map(tab => (
                <button key={tab.key} onClick={() => setWorkersTab(tab.key)} style={{ flex: 1, padding: '11px 8px', background: workersTab === tab.key ? 'white' : 'transparent', border: 'none', borderBottom: workersTab === tab.key ? '3px solid #35705f' : '3px solid transparent', cursor: 'pointer', fontWeight: workersTab === tab.key ? 'bold' : 'normal', color: workersTab === tab.key ? '#35705f' : '#888', fontSize: isMobile ? '11px' : '13px' }}>
                  {tab.label}
                </button>
              ))}
            </div>

            <div style={{ maxHeight: '580px', overflowY: 'auto', padding: '15px 20px' }}>

              {/* ===== تبويب العمال ===== */}
              {workersTab === 'list' && (
                <div>
                  {/* ملخص سريع */}
                  {workers.length > 0 && (
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(110px,1fr))', gap: '8px', marginBottom: '15px' }}>
                      {[
                        { label: '✅ نشط', val: workersStats.byStatus.active, color: '#27ae60', bg: '#d5f5e3' },
                        { label: '✈️ مسافر', val: workersStats.byStatus.travel, color: '#2471a3', bg: '#d6eaf8' },
                        { label: '🤒 مريض', val: workersStats.byStatus.sick, color: '#e67e22', bg: '#fdebd0' },
                        { label: '🌴 إجازة', val: workersStats.byStatus.vacation, color: '#8e44ad', bg: '#f5eef8' },
                        { label: '❌ منتهي', val: workersStats.byStatus.terminated, color: '#e74c3c', bg: '#fadbd8' },
                      ].map(s => (
                        <div key={s.label} style={{ background: s.bg, borderRadius: '8px', padding: '8px', textAlign: 'center', border: `1px solid ${s.color}30` }}>
                          <div style={{ fontSize: '18px', fontWeight: 'bold', color: s.color }}>{s.val}</div>
                          <div style={{ fontSize: '11px', color: s.color }}>{s.label}</div>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* قائمة العمال */}
                  {workers.map(worker => {
                    const st = statusLabel(worker.status);
                    const workerCosts = (worker.costs || []).reduce((s, c) => s + (parseFloat(c.amount) || 0), 0);
                    const monthsWorked = worker.startDate ? Math.floor((new Date() - new Date(worker.startDate)) / (1000*60*60*24*30)) : null;
                    const isActive = worker.status !== 'travel' && worker.status !== 'terminated';
                    return (
                      <div key={worker.id} style={{ background: worker.status === 'terminated' ? '#fdf2f2' : worker.status === 'travel' ? '#f0f6ff' : '#fdfaf6', border: `1.5px solid ${st.color}40`, borderRadius: '12px', padding: '14px', marginBottom: '10px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '8px', marginBottom: '8px' }}>
                          <div style={{ flex: 1 }}>
                            <div style={{ fontWeight: 'bold', fontSize: '15px', color: '#3d2000', display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                              👷 {worker.name}
                              <span style={{ background: st.bg, color: st.color, fontSize: '11px', padding: '2px 8px', borderRadius: '8px', fontWeight: 'bold' }}>{st.text}</span>
                              {worker.status === 'travel' && <span style={{ fontSize: '11px', color: '#2471a3' }}>⏸ الراتب موقوف</span>}
                              {(worker.status === 'travel' || worker.status === 'vacation') && worker.statusDate && (
                                <span style={{ background: worker.status === 'travel' ? '#d6eaf8' : '#f5eef8', color: worker.status === 'travel' ? '#2471a3' : '#8e44ad', fontSize: '11px', padding: '2px 8px', borderRadius: '6px', fontWeight: 'bold' }}>
                                  ⏱️ {durationText(worker.statusDate)}
                                </span>
                              )}
                            </div>
                            {worker.description && <div style={{ fontSize: '12px', color: '#666', marginTop: '3px' }}>💼 {worker.description}</div>}
                            <div style={{ fontSize: '12px', color: '#888', marginTop: '3px', display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
                              {worker.nationality && <span>🌍 {worker.nationality}</span>}
                              {worker.startDate && <span>📅 منذ: {new Date(worker.startDate).toLocaleDateString('en-GB')}</span>}
                              {monthsWorked !== null && <span>⏱️ {monthsWorked} شهر</span>}
                            </div>
                          </div>
                          <div style={{ display: 'flex', gap: '5px', flexWrap: 'wrap' }}>
                            <button onClick={() => { setWorkerCostWorkerId(worker.id); setShowAddWorkerCost(true); }} style={{ background: '#fdebd0', border: '1px solid #e67e22', color: '#e67e22', borderRadius: '5px', padding: '4px 7px', cursor: 'pointer', fontSize: '11px', fontWeight: 'bold' }}>💸 تكلفة</button>
                            <button onClick={() => { setWorkerForm({ name: worker.name, description: worker.description||'', nationality: worker.nationality||'', salary: worker.salary, startDate: worker.startDate||'', status: worker.status, statusDate: worker.statusDate||'', notes: worker.notes||'' }); setEditWorkerId(worker.id); setShowAddWorker(true); }} style={{ background: '#f0f9f6', border: '1px solid #35705f', color: '#35705f', borderRadius: '5px', padding: '4px 7px', cursor: 'pointer', fontSize: '13px' }}>✏️</button>
                            <button onClick={() => { if (window.confirm(`حذف "${worker.name}"؟`)) saveWorkers(workers.filter(w => w.id !== worker.id)); }} style={{ background: '#fff0f0', border: '1px solid #e74c3c', color: '#e74c3c', borderRadius: '5px', padding: '4px 7px', cursor: 'pointer', fontSize: '13px' }}>🗑️</button>
                          </div>
                        </div>

                        {/* الراتب والتكاليف */}
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(110px,1fr))', gap: '7px' }}>
                          <div style={{ background: isActive ? '#d5f5e3' : '#eee', borderRadius: '7px', padding: '8px', textAlign: 'center' }}>
                            <div style={{ fontWeight: 'bold', color: isActive ? '#27ae60' : '#999', fontSize: '15px' }}>{isActive ? parseFloat(worker.salary||0).toLocaleString() : '—'} ر</div>
                            <div style={{ fontSize: '10px', color: '#888' }}>الراتب الشهري</div>
                          </div>
                          <div style={{ background: '#fef9e7', borderRadius: '7px', padding: '8px', textAlign: 'center' }}>
                            <div style={{ fontWeight: 'bold', color: '#b7950b', fontSize: '15px' }}>{isActive ? (parseFloat(worker.salary||0)*12).toLocaleString() : '—'} ر</div>
                            <div style={{ fontSize: '10px', color: '#888' }}>الراتب السنوي</div>
                          </div>
                          <div style={{ background: '#fdebd0', borderRadius: '7px', padding: '8px', textAlign: 'center' }}>
                            <div style={{ fontWeight: 'bold', color: '#e67e22', fontSize: '15px' }}>{workerCosts.toLocaleString()} ر</div>
                            <div style={{ fontSize: '10px', color: '#888' }}>تكاليف إضافية</div>
                          </div>
                          <div style={{ background: '#fadbd8', borderRadius: '7px', padding: '8px', textAlign: 'center' }}>
                            <div style={{ fontWeight: 'bold', color: '#c0392b', fontSize: '15px' }}>{(isActive ? parseFloat(worker.salary||0)*12 + workerCosts : workerCosts).toLocaleString()} ر</div>
                            <div style={{ fontSize: '10px', color: '#888' }}>الإجمالي سنوياً</div>
                          </div>
                        </div>

                        {/* ملاحظات */}
                        {worker.notes && <div style={{ marginTop: '8px', fontSize: '12px', color: '#888', background: '#f9f9f9', padding: '6px 10px', borderRadius: '6px' }}>📝 {worker.notes}</div>}
                      </div>
                    );
                  })}

                  {workers.length === 0 && !showAddWorker && (
                    <div style={{ textAlign: 'center', padding: '30px', color: '#bbb' }}>
                      <div style={{ fontSize: '40px', marginBottom: '10px' }}>👷</div>
                      <div>أضف العمال لبدء متابعة الرواتب والتكاليف</div>
                    </div>
                  )}

                  {/* نموذج إضافة/تعديل عامل */}
                  {showAddWorker ? (
                    <div style={{ background: '#fdf5ec', border: '2px solid #35705f', borderRadius: '10px', padding: '15px', marginTop: '10px' }}>
                      <h4 style={{ color: '#35705f', margin: '0 0 12px' }}>{editWorkerId ? '✏️ تعديل عامل' : '➕ إضافة عامل'}</h4>
                      <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr', gap: '10px' }}>
                        <div><label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '4px' }}>اسم العامل *</label><input value={workerForm.name} onChange={e => setWorkerForm(p => ({ ...p, name: e.target.value }))} placeholder="الاسم الكامل" style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px', width: '100%', fontSize: '13px' }} /></div>
                        <div><label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '4px' }}>💼 وصف العمل</label><input value={workerForm.description} onChange={e => setWorkerForm(p => ({ ...p, description: e.target.value }))} placeholder="مثال: راعي الغنم، سائق، عامل نظافة" style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px', width: '100%', fontSize: '13px' }} /></div>
                        <div><label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '4px' }}>🌍 الجنسية</label><input value={workerForm.nationality} onChange={e => setWorkerForm(p => ({ ...p, nationality: e.target.value }))} placeholder="مثال: باكستاني، يمني، سوداني" style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px', width: '100%', fontSize: '13px' }} /></div>
                        <div><label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '4px' }}>💰 الراتب الشهري (ريال)</label><input type="number" min="0" value={workerForm.salary} onChange={e => setWorkerForm(p => ({ ...p, salary: e.target.value }))} placeholder="مثال: 1200" style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px', width: '100%', fontSize: '13px' }} /></div>
                        <div><label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '4px' }}>📅 تاريخ الالتحاق</label><input type="date" value={workerForm.startDate} onChange={e => setWorkerForm(p => ({ ...p, startDate: e.target.value }))} style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px', width: '100%', fontSize: '13px' }} /></div>
                        {(workerForm.status === 'travel' || workerForm.status === 'vacation') && (
                          <div><label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '4px' }}>📅 تاريخ بدء {workerForm.status === 'travel' ? 'السفر' : 'الإجازة'}</label><input type="date" value={workerForm.statusDate} onChange={e => setWorkerForm(p => ({ ...p, statusDate: e.target.value }))} style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px', width: '100%', fontSize: '13px' }} /></div>
                        )}
                        <div><label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '4px' }}>الحالة</label>
                          <select value={workerForm.status} onChange={e => setWorkerForm(p => ({ ...p, status: e.target.value }))} style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px', width: '100%', fontSize: '13px' }}>
                            <option value="active">✅ نشط</option>
                            <option value="travel">✈️ مسافر (الراتب موقوف)</option>
                            <option value="sick">🤒 مريض</option>
                            <option value="vacation">🌴 إجازة</option>
                            <option value="terminated">❌ منتهي الخدمة</option>
                          </select>
                        </div>
                        <div style={{ gridColumn: isMobile ? '1' : '1 / -1' }}><label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '4px' }}>📝 ملاحظات</label><input value={workerForm.notes} onChange={e => setWorkerForm(p => ({ ...p, notes: e.target.value }))} placeholder="أي معلومات إضافية" style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px', width: '100%', fontSize: '13px' }} /></div>
                      </div>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginTop: '12px' }}>
                        <button onClick={handleSaveWorker} style={{ background: '#35705f', color: 'white', border: 'none', padding: '10px', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold' }}>✓ حفظ</button>
                        <button onClick={() => { setShowAddWorker(false); setEditWorkerId(null); setWorkerForm({ name: '', description: '', nationality: '', salary: '', startDate: '', status: 'active', statusDate: '', notes: '' }); }} style={{ background: '#ddd', border: 'none', padding: '10px', borderRadius: '6px', cursor: 'pointer' }}>إلغاء</button>
                      </div>
                    </div>
                  ) : (
                    <button onClick={() => setShowAddWorker(true)} style={{ width: '100%', padding: '11px', background: '#35705f', color: 'white', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold', fontSize: '13px', marginTop: '5px' }}>➕ إضافة عامل</button>
                  )}
                </div>
              )}

              {/* ===== تبويب التكاليف الإضافية ===== */}
              {workersTab === 'costs' && (
                <div>
                  {workers.map(worker => {
                    const costs = [...(worker.costs || [])].sort((a, b) => new Date(b.date) - new Date(a.date));
                    const total = costs.reduce((s, c) => s + (parseFloat(c.amount) || 0), 0);
                    return (
                      <div key={worker.id} style={{ marginBottom: '16px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px', flexWrap: 'wrap', gap: '6px' }}>
                          <div style={{ fontWeight: 'bold', color: '#35705f', fontSize: '13px' }}>
                            👷 {worker.name}
                            <span style={{ marginRight: '6px', fontSize: '11px', color: '#888', fontWeight: 'normal' }}>{worker.description}</span>
                          </div>
                          <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                            {total > 0 && <span style={{ fontWeight: 'bold', color: '#e67e22', fontSize: '12px' }}>إجمالي: {total.toLocaleString()} ر</span>}
                            <button onClick={() => { setWorkerCostWorkerId(worker.id); setShowAddWorkerCost(true); }} style={{ background: '#fdebd0', border: '1px solid #e67e22', color: '#e67e22', borderRadius: '6px', padding: '4px 8px', cursor: 'pointer', fontSize: '11px', fontWeight: 'bold' }}>💸 إضافة تكلفة</button>
                          </div>
                        </div>
                        {costs.length === 0 ? (
                          <div style={{ background: '#f9f9f9', borderRadius: '8px', padding: '10px', color: '#bbb', fontSize: '12px', textAlign: 'center' }}>لا توجد تكاليف إضافية</div>
                        ) : (
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
                            {costs.map(cost => (
                              <div key={cost.id} style={{ background: 'white', border: '1px solid #eee', borderRadius: '8px', padding: '9px 12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '6px' }}>
                                <div>
                                  <div style={{ fontWeight: 'bold', fontSize: '13px', color: '#333' }}>{costTypeLabel(cost.type)}</div>
                                  <div style={{ fontSize: '11px', color: '#888', marginTop: '2px', display: 'flex', gap: '10px' }}>
                                    <span>📅 {new Date(cost.date).toLocaleDateString('en-GB')}</span>
                                    {cost.description && <span>📝 {cost.description}</span>}
                                  </div>
                                </div>
                                <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                                  <span style={{ fontWeight: 'bold', color: '#e74c3c', fontSize: '14px' }}>{parseFloat(cost.amount).toLocaleString()} ر</span>
                                  <button onClick={() => { if (window.confirm('حذف هذه التكلفة؟')) { const updated = workers.map(w => w.id === worker.id ? { ...w, costs: w.costs.filter(c => c.id !== cost.id) } : w); saveWorkers(updated); } }} style={{ background: '#fff0f0', border: '1px solid #e74c3c', color: '#e74c3c', borderRadius: '5px', padding: '3px 6px', cursor: 'pointer', fontSize: '11px' }}>🗑️</button>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                  {workers.length === 0 && <div style={{ textAlign: 'center', padding: '30px', color: '#bbb' }}>أضف عمالاً أولاً من تبويب العمال</div>}

                  {/* Modal إضافة تكلفة */}
                  {showAddWorkerCost && workerCostWorkerId && (
                    <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1200, padding: '20px' }} onClick={() => setShowAddWorkerCost(false)}>
                      <div style={{ background: 'white', borderRadius: '12px', maxWidth: '420px', width: '100%', overflow: 'hidden' }} onClick={e => e.stopPropagation()}>
                        <div style={{ background: 'linear-gradient(135deg, #35705f, #5d3310)', padding: '14px 18px', color: 'white' }}>
                          <h3 style={{ margin: 0, fontSize: '15px' }}>💸 إضافة تكلفة — {workers.find(w => w.id === workerCostWorkerId)?.name}</h3>
                        </div>
                        <div style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: '11px' }}>
                          <div><label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '4px' }}>نوع التكلفة</label>
                            <select value={workerCostForm.type} onChange={e => setWorkerCostForm(p => ({ ...p, type: e.target.value }))} style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px', width: '100%', fontSize: '13px' }}>
                              <option value="residence">🪪 تجديد إقامة</option>
                              <option value="ticket">✈️ تذاكر سفر</option>
                              <option value="medical">🏥 علاج طبي</option>
                              <option value="other">📌 أخرى</option>
                            </select>
                          </div>
                          <div><label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '4px' }}>📅 التاريخ</label><input type="date" value={workerCostForm.date} onChange={e => setWorkerCostForm(p => ({ ...p, date: e.target.value }))} style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px', width: '100%', fontSize: '13px' }} /></div>
                          <div><label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '4px' }}>💰 المبلغ (ريال) *</label><input type="number" min="0" value={workerCostForm.amount} onChange={e => setWorkerCostForm(p => ({ ...p, amount: e.target.value }))} placeholder="مثال: 500" style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px', width: '100%', fontSize: '13px' }} /></div>
                          <div><label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '4px' }}>وصف التكلفة</label><input value={workerCostForm.description} onChange={e => setWorkerCostForm(p => ({ ...p, description: e.target.value }))} placeholder="مثال: تجديد إقامة سنوية، تذكرة إجازة" style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px', width: '100%', fontSize: '13px' }} /></div>
                          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginTop: '4px' }}>
                            <button onClick={handleSaveWorkerCost} style={{ background: '#35705f', color: 'white', border: 'none', padding: '10px', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold' }}>✓ حفظ</button>
                            <button onClick={() => setShowAddWorkerCost(false)} style={{ background: '#ddd', border: 'none', padding: '10px', borderRadius: '6px', cursor: 'pointer' }}>إلغاء</button>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* ===== تبويب ملخص المصروفات ===== */}
              {/* ===== تبويب الزاد ===== */}
              {workersTab === 'food' && (
                <div>
                  {/* العمال على رأس العمل */}
                  {(() => {
                    const onSite = workers.filter(w => w.status === 'active' || w.status === 'sick');
                    const totalFoodCost = foodRecords.reduce((s, r) => s + (r.total || 0), 0);
                    const monthlyFoodCost = foodRecords.filter(r => {
                      const d = new Date(r.date); const now = new Date();
                      return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
                    }).reduce((s, r) => s + (r.total || 0), 0);
                    return (
                      <>
                        <div style={{ background: '#fdf8f5', borderRadius: '10px', padding: '12px 15px', marginBottom: '14px', border: '1px solid #cfe2d8' }}>
                          <div style={{ fontWeight: 'bold', color: '#35705f', fontSize: '13px', marginBottom: '6px' }}>👷 العمال على رأس العمل الآن</div>
                          {onSite.length === 0 ? <div style={{ color: '#bbb', fontSize: '12px' }}>لا يوجد عمال نشطون</div> : (
                            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                              {onSite.map(w => <span key={w.id} style={{ background: '#d5f5e3', color: '#27ae60', fontSize: '12px', padding: '3px 10px', borderRadius: '8px', fontWeight: 'bold' }}>👷 {w.name}</span>)}
                              <span style={{ background: '#35705f', color: 'white', fontSize: '12px', padding: '3px 10px', borderRadius: '8px', fontWeight: 'bold' }}>{onSite.length} شخص</span>
                            </div>
                          )}
                        </div>
                        {foodRecords.length > 0 && (
                          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: '8px', marginBottom: '14px' }}>
                            {[
                              { label: 'إجمالي الزاد', val: totalFoodCost.toLocaleString() + ' ر', color: '#35705f' },
                              { label: 'هذا الشهر', val: monthlyFoodCost.toLocaleString() + ' ر', color: '#e67e22' },
                              { label: 'عدد البكجات', val: foodRecords.length, color: '#2471a3' },
                            ].map(s => (
                              <div key={s.label} style={{ background: '#fdf8f5', borderRadius: '8px', padding: '10px', textAlign: 'center', border: '1px solid #cfe2d8' }}>
                                <div style={{ fontWeight: 'bold', color: s.color, fontSize: '15px' }}>{s.val}</div>
                                <div style={{ fontSize: '11px', color: '#888', marginTop: '2px' }}>{s.label}</div>
                              </div>
                            ))}
                          </div>
                        )}
                      </>
                    );
                  })()}

                  {/* نموذج إضافة/تعديل زاد */}
                  {showAddFood ? (
                    <div style={{ background: '#fdf8f5', border: '2px solid #35705f', borderRadius: '10px', padding: '14px', marginBottom: '14px' }}>
                      <h4 style={{ color: '#35705f', margin: '0 0 10px' }}>{editFoodId ? '✏️ تعديل بكج الزاد' : '🛒 تسجيل بكج زاد جديد'}</h4>
                      <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr', gap: '10px' }}>
                        <div><label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '4px' }}>📅 تاريخ الشراء</label><input type="date" value={foodForm.date} onChange={e => setFoodForm(p => ({ ...p, date: e.target.value }))} style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px', width: '100%', fontSize: '13px' }} /></div>
                        <div><label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '4px' }}>نوع الزاد</label>
                          <select value={foodForm.type} onChange={e => setFoodForm(p => ({ ...p, type: e.target.value }))} style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px', width: '100%', fontSize: '13px' }}>
                            <option value="weekly">📅 أسبوعي</option>
                            <option value="biweekly">📅 نصف شهري</option>
                            <option value="monthly">🗓️ شهري</option>
                            <option value="special">🎉 مناسبة خاصة</option>
                            <option value="other">📌 أخرى</option>
                          </select>
                        </div>
                        <div style={{ gridColumn: isMobile ? '1' : '1 / -1' }}>
                          <label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '4px' }}>💰 تكلفة الزاد المشتراة (ريال) *</label>
                          <input type="number" min="0" step="0.5" value={foodForm.totalCost} onChange={e => setFoodForm(p => ({ ...p, totalCost: e.target.value }))} placeholder="المبلغ الكلي للزاد المشترى" style={{ padding: '9px', border: '2px solid #35705f', borderRadius: '6px', width: '100%', fontSize: '14px', fontWeight: 'bold' }} />
                        </div>
                        <div style={{ gridColumn: isMobile ? '1' : '1 / -1' }}><label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '4px' }}>📝 ملاحظات</label><input value={foodForm.notes} onChange={e => setFoodForm(p => ({ ...p, notes: e.target.value }))} placeholder="مثال: دجاج + أرز + خضار، شيّة خاصة..." style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px', width: '100%', fontSize: '13px' }} /></div>
                      </div>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginTop: '12px' }}>
                        <button onClick={handleSaveFood} style={{ background: '#35705f', color: 'white', border: 'none', padding: '10px', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold' }}>✓ حفظ</button>
                        <button onClick={() => { setShowAddFood(false); setEditFoodId(null); setFoodForm({ date: new Date().toISOString().split('T')[0], type: 'weekly', totalCost: '', notes: '' }); }} style={{ background: '#ddd', border: 'none', padding: '10px', borderRadius: '6px', cursor: 'pointer' }}>إلغاء</button>
                      </div>
                    </div>
                  ) : (
                    <button onClick={() => setShowAddFood(true)} style={{ width: '100%', padding: '11px', background: '#35705f', color: 'white', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold', fontSize: '13px', marginBottom: '14px' }}>🛒 تسجيل بكج زاد جديد</button>
                  )}

                  {/* سجل الزاد */}
                  {foodRecords.length === 0 ? (
                    <div style={{ textAlign: 'center', padding: '30px', color: '#bbb' }}><div style={{ fontSize: '36px', marginBottom: '8px' }}>🛒</div><div>لا توجد سجلات زاد بعد</div></div>
                  ) : (
                    <>
                      {/* تجميع حسب الشهر */}
                      {(() => {
                        const sorted = [...foodRecords].sort((a,b) => new Date(b.date)-new Date(a.date));
                        const byMonth = {};
                        sorted.forEach(rec => {
                          const d = new Date(rec.date);
                          const key = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`;
                          if (!byMonth[key]) byMonth[key] = [];
                          byMonth[key].push(rec);
                        });
                        return Object.entries(byMonth).map(([monthKey, recs]) => {
                          const monthTotal = recs.reduce((s, r) => s + (r.total||0), 0);
                          const [year, month] = monthKey.split('-');
                          const monthName = new Date(parseInt(year), parseInt(month)-1, 1).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });
                          const typeLabels = { weekly: '📅 أسبوعي', biweekly: '📅 نصف شهري', monthly: '🗓️ شهري', special: '🎉 مناسبة', other: '📌 أخرى' };
                          return (
                            <div key={monthKey} style={{ marginBottom: '14px' }}>
                              {/* رأس الشهر */}
                              <div style={{ background: '#35705f', color: 'white', borderRadius: '8px 8px 0 0', padding: '8px 13px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                <span style={{ fontWeight: 'bold', fontSize: '13px' }}>📅 {monthName}</span>
                                <span style={{ fontSize: '12px', opacity: 0.9 }}>{recs.length} بكج</span>
                              </div>
                              {/* بنود الشهر */}
                              <div style={{ border: '1px solid #cfe2d8', borderTop: 'none', borderRadius: '0 0 8px 8px', overflow: 'hidden' }}>
                                {recs.map((rec, idx) => (
                                  <div key={rec.id} style={{ background: idx % 2 === 0 ? 'white' : '#fdf8f5', padding: '9px 13px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '6px', borderTop: idx > 0 ? '1px solid #f0e8dc' : 'none' }}>
                                    <div style={{ fontSize: '13px' }}>
                                      <span style={{ fontWeight: 'bold', color: '#35705f' }}>{typeLabels[rec.type] || typeLabels[rec.mealType] || '🛒 زاد'}</span>
                                      <span style={{ color: '#888', marginRight: '8px', fontSize: '12px' }}>📅 {new Date(rec.date).toLocaleDateString('en-GB')}</span>
                                      {rec.notes && <span style={{ color: '#aaa', fontSize: '11px', marginRight: '6px' }}>— {rec.notes}</span>}
                                    </div>
                                    <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                                      <span style={{ fontWeight: 'bold', color: '#27ae60', fontSize: '13px' }}>{rec.total.toLocaleString()} ر</span>
                                      <button onClick={() => { setFoodForm({ date: rec.date, type: rec.type || rec.mealType || 'weekly', totalCost: String(rec.total), notes: rec.notes || '' }); setEditFoodId(rec.id); setShowAddFood(true); }} style={{ background: '#f0f9f6', border: '1px solid #35705f', color: '#35705f', borderRadius: '5px', padding: '3px 7px', cursor: 'pointer', fontSize: '11px' }}>✏️</button>
                                      <button onClick={() => { if (window.confirm('حذف؟')) saveFoodRecords(foodRecords.filter(f => f.id !== rec.id)); }} style={{ background: '#fff0f0', border: '1px solid #e74c3c', color: '#e74c3c', borderRadius: '5px', padding: '3px 7px', cursor: 'pointer', fontSize: '11px' }}>🗑️</button>
                                    </div>
                                  </div>
                                ))}
                                {/* مجموع الشهر */}
                                <div style={{ background: '#fdf0e0', padding: '9px 13px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid #cfe2d8' }}>
                                  <span style={{ fontSize: '12px', color: '#35705f', fontWeight: 'bold' }}>🗓️ مجموع {monthName}</span>
                                  <span style={{ fontWeight: 'bold', color: '#35705f', fontSize: '15px' }}>{monthTotal.toLocaleString()} ريال</span>
                                </div>
                              </div>
                            </div>
                          );
                        });
                      })()}
                    </>
                  )}
                </div>
              )}

              {workersTab === 'summary' && (
                <div>
                  {/* البطاقة الرئيسية */}
                  <div style={{ background: 'linear-gradient(135deg, #35705f, #5d3310)', borderRadius: '12px', padding: '18px', marginBottom: '15px', color: 'white' }}>
                    <div style={{ fontSize: '13px', opacity: 0.85, marginBottom: '10px' }}>💰 إجمالي تكاليف العمالة</div>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(130px,1fr))', gap: '10px' }}>
                      {[
                        { label: 'رواتب شهرية', val: workersStats.totalMonthlySalary.toLocaleString() + ' ر' },
                        { label: 'رواتب سنوية', val: workersStats.totalYearlySalary.toLocaleString() + ' ر' },
                        { label: 'تكاليف إضافية', val: workersStats.totalAllCosts.toLocaleString() + ' ر' },
                        { label: 'الإجمالي الكلي', val: (workersStats.totalYearlySalary + workersStats.totalAllCosts).toLocaleString() + ' ر' },
                      ].map(s => (
                        <div key={s.label} style={{ background: 'rgba(255,255,255,0.15)', borderRadius: '8px', padding: '10px', textAlign: 'center' }}>
                          <div style={{ fontWeight: 'bold', fontSize: '15px' }}>{s.val}</div>
                          <div style={{ fontSize: '10px', opacity: 0.8, marginTop: '2px' }}>{s.label}</div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* تفصيل حسب كل عامل */}
                  {workers.map(worker => {
                    const isActive = worker.status !== 'travel' && worker.status !== 'terminated';
                    const monthlySalary = isActive ? parseFloat(worker.salary || 0) : 0;
                    const yearlySalary = monthlySalary * 12;
                    const extraCosts = (worker.costs || []).reduce((s, c) => s + (parseFloat(c.amount) || 0), 0);
                    const total = yearlySalary + extraCosts;
                    const st = statusLabel(worker.status);
                    const costsByType = {};
                    (worker.costs || []).forEach(c => { costsByType[c.type] = (costsByType[c.type] || 0) + parseFloat(c.amount || 0); });
                    return (
                      <div key={worker.id} style={{ background: 'white', border: '1px solid #cfe2d8', borderRadius: '10px', padding: '14px', marginBottom: '10px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '10px', flexWrap: 'wrap', gap: '6px' }}>
                          <div>
                            <div style={{ fontWeight: 'bold', fontSize: '14px', color: '#35705f' }}>👷 {worker.name}</div>
                            <div style={{ fontSize: '12px', color: '#888', marginTop: '2px', display: 'flex', gap: '10px' }}>
                              {worker.description && <span>{worker.description}</span>}
                              <span style={{ background: st.bg, color: st.color, padding: '1px 6px', borderRadius: '5px', fontSize: '11px' }}>{st.text}</span>
                            </div>
                          </div>
                          <div style={{ textAlign: 'center', background: '#fdf5ec', borderRadius: '8px', padding: '6px 12px', border: '1px solid #cfe2d8' }}>
                            <div style={{ fontWeight: 'bold', color: '#35705f', fontSize: '15px' }}>{total.toLocaleString()} ر</div>
                            <div style={{ fontSize: '10px', color: '#888' }}>إجمالي سنوي</div>
                          </div>
                        </div>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(100px,1fr))', gap: '6px', fontSize: '12px' }}>
                          <div style={{ background: '#d5f5e3', borderRadius: '6px', padding: '7px', textAlign: 'center' }}>
                            <div style={{ fontWeight: 'bold', color: '#27ae60' }}>{monthlySalary.toLocaleString()} ر</div>
                            <div style={{ color: '#555', fontSize: '10px' }}>شهري</div>
                          </div>
                          <div style={{ background: '#fef9e7', borderRadius: '6px', padding: '7px', textAlign: 'center' }}>
                            <div style={{ fontWeight: 'bold', color: '#b7950b' }}>{yearlySalary.toLocaleString()} ر</div>
                            <div style={{ color: '#555', fontSize: '10px' }}>سنوي (راتب)</div>
                          </div>
                          {Object.entries(costsByType).map(([type, amount]) => (
                            <div key={type} style={{ background: '#fdebd0', borderRadius: '6px', padding: '7px', textAlign: 'center' }}>
                              <div style={{ fontWeight: 'bold', color: '#e67e22' }}>{amount.toLocaleString()} ر</div>
                              <div style={{ color: '#555', fontSize: '10px' }}>{costTypeLabel(type)}</div>
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  })}

                  {/* اقتراحات */}
                  <div style={{ background: '#f0f4ff', borderRadius: '10px', padding: '14px', border: '1px solid #c5cae9', marginTop: '5px' }}>
                    <div style={{ fontWeight: 'bold', color: '#2471a3', marginBottom: '8px', fontSize: '13px' }}>💡 اقتراحات لتحسين إدارة العمال:</div>
                    <div style={{ fontSize: '12px', color: '#555', lineHeight: '2' }}>
                      ✅ <strong>جدول الإجازات:</strong> خطط للإجازات مسبقاً لتجنب تعطل العمل<br/>
                      ✅ <strong>تجديد الإقامة:</strong> راقب تواريخ انتهاء الإقامات وجددها مبكراً لتجنب الغرامات<br/>
                      ✅ <strong>التأمين الصحي:</strong> يُقلل تكاليف العلاج على المدى البعيد<br/>
                      ✅ <strong>تقييم الأداء:</strong> ربط الزيادة بالإنتاجية يحفز العمال ويضبط التكلفة<br/>
                      ✅ <strong>العمال المسافرون:</strong> سجّل تواريخ السفر والعودة لحساب الراتب بدقة
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div style={{ padding: '13px 20px', borderTop: '1px solid #eee' }}>
              <button onClick={() => setShowWorkersSystem(false)} style={{ width: '100%', background: '#35705f', color: 'white', border: 'none', padding: '11px', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold', fontSize: '14px' }}>إغلاق</button>
            </div>
          </div>
        </div>
      )}

      {/* ===== Modal مراقبة الغاز ===== */}
      {showGasSystem && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.7)', display: 'flex', justifyContent: 'center', alignItems: 'flex-start', zIndex: 1000, padding: '15px', overflowY: 'auto' }} onClick={() => setShowGasSystem(false)}>
          <div style={{ background: 'white', borderRadius: '14px', maxWidth: '760px', width: '100%', marginTop: '15px', overflow: 'hidden', boxShadow: '0 10px 40px rgba(0,0,0,0.4)' }} onClick={e => e.stopPropagation()}>

            {/* Header */}
            <div style={{ background: 'linear-gradient(135deg, #2e4057, #1a2a3a)', padding: '18px 22px', color: 'white', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <h2 style={{ margin: 0, fontSize: '18px' }}>🔵 مراقبة غاز الطبخ</h2>
                <p style={{ margin: '4px 0 0', fontSize: '12px', opacity: 0.85 }}>الأسطوانات · سجل التعبئة · معدل الاستهلاك والتكاليف</p>
              </div>
              {gasStats.some(c => c.needsAlert) && (
                <div style={{ background: '#e74c3c', borderRadius: '8px', padding: '6px 12px', fontSize: '12px', fontWeight: 'bold' }}>
                  ⚠️ {gasStats.filter(c => c.needsAlert).length} أسطوانة تحتاج تعبئة قريباً
                </div>
              )}
            </div>

            {/* التبويبات */}
            <div style={{ display: 'flex', overflowX: 'auto', borderBottom: '2px solid #eee', background: '#f5f7fa' }}>
              {[
                { key: 'cylinders', label: '🔵 الأسطوانات' },
                { key: 'refills', label: '📋 سجل التعبئة' },
                { key: 'stats', label: '📊 الإحصائيات' },
                { key: 'smart', label: '🧠 التوقع الذكي' },
              ].map(tab => (
                <button key={tab.key} onClick={() => setGasTab(tab.key)} style={{ flex: '0 0 auto', padding: '11px 14px', background: gasTab === tab.key ? 'white' : 'transparent', border: 'none', borderBottom: gasTab === tab.key ? '3px solid #2e4057' : '3px solid transparent', cursor: 'pointer', fontWeight: gasTab === tab.key ? 'bold' : 'normal', color: gasTab === tab.key ? '#2e4057' : '#888', fontSize: isMobile ? '11px' : '13px', whiteSpace: 'nowrap' }}>
                  {tab.label}
                </button>
              ))}
            </div>

            <div style={{ maxHeight: '580px', overflowY: 'auto', padding: '15px 20px' }}>

              {/* ===== تبويب الأسطوانات ===== */}
              {gasTab === 'cylinders' && (
                <div>
                  {/* ملخص سريع */}
                  {gasCylinders.length > 0 && (
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(130px,1fr))', gap: '8px', marginBottom: '15px' }}>
                      {[
                        { label: 'عدد الأسطوانات', val: gasCylinders.length, color: '#2e4057', icon: '🔵' },
                        { label: 'تحتاج تعبئة', val: gasStats.filter(c => c.needsAlert).length, color: gasStats.some(c => c.needsAlert) ? '#e74c3c' : '#27ae60', icon: '⚠️' },
                        { label: 'إجمالي الإنفاق', val: gasTotalStats.total.toLocaleString() + ' ر', color: '#27ae60', icon: '💰' },
                        { label: 'تكلفة شهرية متوقعة', val: gasTotalStats.avgMonthly.toFixed(0) + ' ر', color: '#e67e22', icon: '📅' },
                      ].map(s => (
                        <div key={s.label} style={{ background: '#f5f7fa', borderRadius: '8px', padding: '10px', textAlign: 'center', border: '1px solid #dde' }}>
                          <div style={{ fontSize: '15px', fontWeight: 'bold', color: s.color }}>{s.icon} {s.val}</div>
                          <div style={{ fontSize: '11px', color: '#888', marginTop: '2px' }}>{s.label}</div>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* بطاقات الأسطوانات */}
                  {gasStats.map(cyl => {
                    const pct = cyl.avgDays && cyl.daysLeft !== null ? Math.round((cyl.daysLeft / cyl.avgDays) * 100) : null;
                    const barColor = pct === null ? '#bbb' : pct > 40 ? '#27ae60' : pct > 20 ? '#e67e22' : '#e74c3c';
                    return (
                      <div key={cyl.id} style={{ background: cyl.needsAlert ? '#fff3f3' : '#f9fbff', border: `2px solid ${cyl.needsAlert ? '#e74c3c' : '#c5cae9'}`, borderRadius: '12px', padding: '14px', marginBottom: '12px' }}>
                        {/* رأس */}
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '8px', marginBottom: '10px' }}>
                          <div style={{ flex: 1 }}>
                            <div style={{ fontWeight: 'bold', fontSize: '15px', color: '#1a2a3a', display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                              🔵 {cyl.name}
                              <span style={{ fontSize: '11px', background: '#e8eaf6', color: '#2e4057', padding: '2px 7px', borderRadius: '6px' }}>{cyl.sizeKg} كجم</span>
                              {cyl.needsAlert && <span style={{ fontSize: '11px', background: '#e74c3c', color: 'white', padding: '2px 7px', borderRadius: '6px', fontWeight: 'bold' }}>🔴 تعبئة قريباً!</span>}
                            </div>
                            {cyl.location && <div style={{ fontSize: '12px', color: '#888', marginTop: '3px' }}>📍 {cyl.location}</div>}
                            {cyl.description && <div style={{ fontSize: '12px', color: '#666', marginTop: '2px' }}>📝 {cyl.description}</div>}
                          </div>
                          <div style={{ display: 'flex', gap: '6px' }}>
                            <button onClick={() => { setRefillCylinderId(cyl.id); setShowAddRefill(true); }} style={{ background: '#e8f5e9', border: '1px solid #27ae60', color: '#27ae60', borderRadius: '6px', padding: '5px 8px', cursor: 'pointer', fontSize: '11px', fontWeight: 'bold' }}>⛽ تعبئة</button>
                            <button onClick={() => { setCylinderForm({ name: cyl.name, description: cyl.description||'', location: cyl.location||'', sizeKg: cyl.sizeKg, notes: cyl.notes||'' }); setEditCylinderId(cyl.id); setShowAddCylinder(true); }} style={{ background: '#f0f9f6', border: '1px solid #2e4057', color: '#2e4057', borderRadius: '6px', padding: '5px 8px', cursor: 'pointer', fontSize: '13px' }}>✏️</button>
                            <button onClick={() => { if (window.confirm(`حذف "${cyl.name}"؟`)) saveGasCylinders(gasCylinders.filter(c => c.id !== cyl.id)); }} style={{ background: '#fff0f0', border: '1px solid #e74c3c', color: '#e74c3c', borderRadius: '6px', padding: '5px 8px', cursor: 'pointer', fontSize: '13px' }}>🗑️</button>
                          </div>
                        </div>

                        {/* إحصائيات الاستهلاك */}
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(110px,1fr))', gap: '8px', marginBottom: '10px' }}>
                          <div style={{ background: 'white', borderRadius: '8px', padding: '8px', textAlign: 'center', border: '1px solid #eee' }}>
                            <div style={{ fontWeight: 'bold', color: '#2e4057', fontSize: '15px' }}>{cyl.refills?.length || 0}</div>
                            <div style={{ fontSize: '10px', color: '#888' }}>عدد التعبئات</div>
                          </div>
                          <div style={{ background: 'white', borderRadius: '8px', padding: '8px', textAlign: 'center', border: '1px solid #eee' }}>
                            <div style={{ fontWeight: 'bold', color: '#e67e22', fontSize: '15px' }}>{cyl.avgDays ? `${cyl.avgDays} يوم` : '—'}</div>
                            <div style={{ fontSize: '10px', color: '#888' }}>متوسط الاستهلاك</div>
                          </div>
                          <div style={{ background: 'white', borderRadius: '8px', padding: '8px', textAlign: 'center', border: '1px solid #eee' }}>
                            <div style={{ fontWeight: 'bold', color: '#27ae60', fontSize: '15px' }}>{cyl.avgPrice ? `${cyl.avgPrice.toFixed(0)} ر` : '—'}</div>
                            <div style={{ fontSize: '10px', color: '#888' }}>متوسط التعبئة</div>
                          </div>
                          <div style={{ background: cyl.needsAlert ? '#fff3f3' : 'white', borderRadius: '8px', padding: '8px', textAlign: 'center', border: `1px solid ${barColor}` }}>
                            <div style={{ fontWeight: 'bold', color: barColor, fontSize: '15px' }}>{cyl.daysLeft !== null ? `${cyl.daysLeft} يوم` : '—'}</div>
                            <div style={{ fontSize: '10px', color: '#888' }}>متبقي تقريباً</div>
                          </div>
                        </div>

                        {/* شريط المتبقي */}
                        {pct !== null && (
                          <div style={{ marginBottom: '8px' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: '#888', marginBottom: '3px' }}>
                              <span>المتبقي التقريبي</span>
                              <span style={{ color: barColor, fontWeight: 'bold' }}>{pct}%</span>
                            </div>
                            <div style={{ height: '8px', background: '#eee', borderRadius: '4px' }}>
                              <div style={{ height: '100%', width: `${pct}%`, background: barColor, borderRadius: '4px', transition: 'width 0.3s' }} />
                            </div>
                          </div>
                        )}

                        {/* آخر تعبئة والقادمة */}
                        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', fontSize: '12px', color: '#666' }}>
                          {cyl.lastRefill && <span>⛽ آخر تعبئة: <strong>{new Date(cyl.lastRefill.date).toLocaleDateString('en-GB')}</strong> ({cyl.daysSinceLast} يوم)</span>}
                          {cyl.nextEstimate && <span style={{ color: cyl.needsAlert ? '#e74c3c' : '#2e4057' }}>📅 المتوقع القادم: <strong>{new Date(cyl.nextEstimate).toLocaleDateString('en-GB')}</strong></span>}
                          {cyl.lastRefill?.price > 0 && <span>💰 آخر سعر: <strong>{cyl.lastRefill.price} ر</strong></span>}
                        </div>
                      </div>
                    );
                  })}

                  {gasCylinders.length === 0 && !showAddCylinder && (
                    <div style={{ textAlign: 'center', padding: '30px', color: '#bbb' }}>
                      <div style={{ fontSize: '40px', marginBottom: '10px' }}>🔵</div>
                      <div>أضف أسطوانات الغاز لبدء المراقبة</div>
                    </div>
                  )}

                  {/* نموذج إضافة أسطوانة */}
                  {showAddCylinder ? (
                    <div style={{ background: '#f0f4ff', border: '2px solid #2e4057', borderRadius: '10px', padding: '15px', marginTop: '10px' }}>
                      <h4 style={{ color: '#2e4057', margin: '0 0 12px' }}>{editCylinderId ? '✏️ تعديل أسطوانة' : '➕ إضافة أسطوانة'}</h4>
                      <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr', gap: '10px' }}>
                        <div><label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '4px' }}>اسم الأسطوانة *</label><input value={cylinderForm.name} onChange={e => setCylinderForm(p => ({ ...p, name: e.target.value }))} placeholder="مثال: غاز المطبخ الرئيسي" style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px', width: '100%', fontSize: '13px' }} /></div>
                        <div>
                          <label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '4px' }}>📍 الموقع</label>
                          <select value={cylinderForm.location} onChange={e => setCylinderForm(p => ({ ...p, location: e.target.value }))} style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px', width: '100%', fontSize: '13px' }}>
                            <option value="">— اختر موقعاً —</option>
                            {gasLocations.map(loc => <option key={loc} value={loc}>{loc}</option>)}
                            <option value="__new__">✏️ موقع جديد...</option>
                          </select>
                          {cylinderForm.location === '__new__' && (
                            <input autoFocus value={newGasLocationInput} onChange={e => setNewGasLocationInput(e.target.value)} onBlur={() => { if (newGasLocationInput.trim()) { setCylinderForm(p => ({ ...p, location: newGasLocationInput.trim() })); setNewGasLocationInput(''); } else setCylinderForm(p => ({ ...p, location: '' })); }} placeholder="اكتب اسم الموقع..." style={{ padding: '7px', border: '1px solid #2e4057', borderRadius: '6px', width: '100%', fontSize: '13px', marginTop: '5px' }} />
                          )}
                          {/* إدارة المواقع */}
                          {gasLocations.length > 0 && (
                            <div style={{ marginTop: '6px', display: 'flex', gap: '4px', flexWrap: 'wrap' }}>
                              {gasLocations.map(loc => (
                                <span key={loc} style={{ background: '#e8eaf6', color: '#2e4057', fontSize: '10px', padding: '2px 6px', borderRadius: '5px', display: 'flex', alignItems: 'center', gap: '3px' }}>
                                  {loc} <button onClick={() => setGasLocations(gasLocations.filter(l => l !== loc))} style={{ background: 'none', border: 'none', color: '#e74c3c', cursor: 'pointer', fontSize: '11px', padding: 0 }}>×</button>
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                        <div style={{ gridColumn: isMobile ? '1' : '1 / -1' }}><label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '4px' }}>وصف / مميزات</label><input value={cylinderForm.description} onChange={e => setCylinderForm(p => ({ ...p, description: e.target.value }))} placeholder="مثال: للأفران، للمدفأة..." style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px', width: '100%', fontSize: '13px' }} /></div>
                        <div style={{ gridColumn: isMobile ? '1' : '1 / -1' }}><label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '4px' }}>📝 ملاحظات</label><input value={cylinderForm.notes} onChange={e => setCylinderForm(p => ({ ...p, notes: e.target.value }))} placeholder="اختياري" style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px', width: '100%', fontSize: '13px' }} /></div>
                      </div>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginTop: '12px' }}>
                        <button onClick={handleSaveCylinder} style={{ background: '#2e4057', color: 'white', border: 'none', padding: '10px', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold' }}>✓ حفظ</button>
                        <button onClick={() => { setShowAddCylinder(false); setEditCylinderId(null); setCylinderForm({ name: '', description: '', location: '', notes: '' }); setNewGasLocationInput(''); }} style={{ background: '#ddd', border: 'none', padding: '10px', borderRadius: '6px', cursor: 'pointer' }}>إلغاء</button>
                      </div>
                    </div>
                  ) : (
                    <button onClick={() => setShowAddCylinder(true)} style={{ width: '100%', padding: '11px', background: '#2e4057', color: 'white', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold', fontSize: '13px', marginTop: '5px' }}>➕ إضافة أسطوانة</button>
                  )}

                  {/* Modal تعبئة */}
                  {showAddRefill && refillCylinderId && (
                    <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1200, padding: '20px' }} onClick={() => setShowAddRefill(false)}>
                      <div style={{ background: 'white', borderRadius: '12px', maxWidth: '400px', width: '100%', padding: '20px' }} onClick={e => e.stopPropagation()}>
                        <h3 style={{ color: '#2e4057', margin: '0 0 15px' }}>{editRefillId ? '✏️ تعديل تعبئة' : '⛽ تسجيل تعبئة'} — {gasCylinders.find(c => c.id === refillCylinderId)?.name}</h3>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                          <div><label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '4px' }}>📅 تاريخ التعبئة *</label><input type="date" value={refillForm.date} onChange={e => setRefillForm(p => ({ ...p, date: e.target.value }))} style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px', width: '100%', fontSize: '13px' }} /></div>
                          <div><label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '4px' }}>💰 سعر التعبئة (ريال)</label><input type="number" min="0" step="0.5" value={refillForm.price} onChange={e => setRefillForm(p => ({ ...p, price: e.target.value }))} placeholder="مثال: 85" style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px', width: '100%', fontSize: '13px' }} /></div>
                          <div><label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '4px' }}>📝 ملاحظات</label><input value={refillForm.notes} onChange={e => setRefillForm(p => ({ ...p, notes: e.target.value }))} placeholder="اختياري" style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px', width: '100%', fontSize: '13px' }} /></div>
                        </div>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginTop: '15px' }}>
                          <button onClick={handleSaveRefill} style={{ background: '#27ae60', color: 'white', border: 'none', padding: '10px', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold' }}>✓ حفظ</button>
                          <button onClick={() => { setShowAddRefill(false); setEditRefillId(null); setRefillForm({ date: new Date().toISOString().split('T')[0], price: '', notes: '' }); }} style={{ background: '#ddd', border: 'none', padding: '10px', borderRadius: '6px', cursor: 'pointer' }}>إلغاء</button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* ===== تبويب سجل التعبئة ===== */}
              {gasTab === 'refills' && (
                <div>
                  {gasCylinders.map(cyl => {
                    const refills = [...(cyl.refills || [])].sort((a, b) => new Date(b.date) - new Date(a.date));
                    if (refills.length === 0) return (
                      <div key={cyl.id} style={{ background: '#f9f9f9', borderRadius: '10px', padding: '12px', marginBottom: '10px', color: '#bbb', textAlign: 'center', fontSize: '12px' }}>
                        🔵 {cyl.name} — لا توجد تعبئات مسجلة
                      </div>
                    );
                    return (
                      <div key={cyl.id} style={{ marginBottom: '15px' }}>
                        <div style={{ fontWeight: 'bold', color: '#2e4057', fontSize: '13px', marginBottom: '8px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <span>🔵 {cyl.name} ({cyl.sizeKg} كجم)</span>
                          <button onClick={() => { setRefillCylinderId(cyl.id); setShowAddRefill(true); }} style={{ background: '#e8f5e9', border: '1px solid #27ae60', color: '#27ae60', borderRadius: '6px', padding: '4px 8px', cursor: 'pointer', fontSize: '11px', fontWeight: 'bold' }}>⛽ تعبئة جديدة</button>
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                          {refills.map((r, i) => (
                            <div key={r.id} style={{ background: i === 0 ? '#f0f4ff' : 'white', border: `1px solid ${i === 0 ? '#c5cae9' : '#eee'}`, borderRadius: '8px', padding: '10px 13px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '6px' }}>
                              <div style={{ fontSize: '13px' }}>
                                <span style={{ fontWeight: 'bold' }}>{new Date(r.date).toLocaleDateString('en-GB')}</span>
                                {i === 0 && <span style={{ marginRight: '6px', fontSize: '10px', background: '#2e4057', color: 'white', padding: '1px 5px', borderRadius: '4px' }}>آخر تعبئة</span>}
                                {r.notes && <span style={{ fontSize: '11px', color: '#888', marginRight: '8px' }}>— {r.notes}</span>}
                              </div>
                              <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                                {r.price > 0 && <span style={{ fontWeight: 'bold', color: '#27ae60', fontSize: '13px' }}>💰 {r.price} ر</span>}
                                <button onClick={() => { setRefillForm({ date: r.date, price: r.price||'', notes: r.notes||'' }); setRefillCylinderId(cyl.id); setEditRefillId(r.id); setShowAddRefill(true); }} style={{ background: '#f0f4ff', border: '1px solid #2e4057', color: '#2e4057', borderRadius: '5px', padding: '3px 7px', cursor: 'pointer', fontSize: '11px' }}>✏️</button>
                                <button onClick={() => {
                                  if (!window.confirm('حذف هذه التعبئة؟')) return;
                                  const updated = gasCylinders.map(c => c.id === cyl.id ? { ...c, refills: c.refills.filter(x => x.id !== r.id) } : c);
                                  saveGasCylinders(updated);
                                }} style={{ background: '#fff0f0', border: '1px solid #e74c3c', color: '#e74c3c', borderRadius: '5px', padding: '3px 7px', cursor: 'pointer', fontSize: '11px' }}>🗑️</button>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                  {gasCylinders.length === 0 && <div style={{ textAlign: 'center', padding: '40px', color: '#bbb' }}>أضف أسطوانات أولاً من تبويب الأسطوانات</div>}
                </div>
              )}

              {/* ===== تبويب الإحصائيات والتكاليف ===== */}
              {gasTab === 'stats' && (
                <div>
                  {/* الإجمالي الكلي */}
                  <div style={{ background: 'linear-gradient(135deg, #2e4057, #4a6fa5)', borderRadius: '12px', padding: '18px', marginBottom: '15px', color: 'white' }}>
                    <div style={{ fontSize: '13px', opacity: 0.85, marginBottom: '8px' }}>💰 إجمالي إنفاق الغاز</div>
                    <div style={{ fontSize: '28px', fontWeight: 'bold', marginBottom: '12px' }}>{gasTotalStats.total.toLocaleString()} ريال</div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                      <div style={{ background: 'rgba(255,255,255,0.15)', borderRadius: '8px', padding: '8px', textAlign: 'center' }}>
                        <div style={{ fontWeight: 'bold', fontSize: '16px' }}>{gasTotalStats.avgMonthly.toFixed(0)} ر</div>
                        <div style={{ fontSize: '11px', opacity: 0.8 }}>شهري متوقع</div>
                      </div>
                      <div style={{ background: 'rgba(255,255,255,0.15)', borderRadius: '8px', padding: '8px', textAlign: 'center' }}>
                        <div style={{ fontWeight: 'bold', fontSize: '16px' }}>{gasTotalStats.avgYearly.toFixed(0)} ر</div>
                        <div style={{ fontSize: '11px', opacity: 0.8 }}>سنوي متوقع</div>
                      </div>
                    </div>
                  </div>

                  {/* تفصيل لكل أسطوانة */}
                  {gasStats.map(cyl => {
                    if (!cyl.refills || cyl.refills.length === 0) return null;
                    const prices = cyl.refills.map(r => parseFloat(r.price) || 0).filter(p => p > 0);
                    const minPrice = prices.length > 0 ? Math.min(...prices) : 0;
                    const maxPrice = prices.length > 0 ? Math.max(...prices) : 0;
                    return (
                      <div key={cyl.id} style={{ background: 'white', border: '1px solid #e0e4ef', borderRadius: '10px', padding: '14px', marginBottom: '10px' }}>
                        <div style={{ fontWeight: 'bold', fontSize: '14px', color: '#2e4057', marginBottom: '10px' }}>🔵 {cyl.name} <span style={{ fontSize: '12px', color: '#888', fontWeight: 'normal' }}>({cyl.sizeKg} كجم)</span></div>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(100px,1fr))', gap: '7px', fontSize: '12px' }}>
                          <div style={{ background: '#f0f4ff', borderRadius: '7px', padding: '8px', textAlign: 'center' }}><div style={{ fontWeight: 'bold', color: '#2e4057' }}>{cyl.refills.length}</div><div style={{ color: '#888', fontSize: '10px' }}>تعبئة</div></div>
                          <div style={{ background: '#f0f4ff', borderRadius: '7px', padding: '8px', textAlign: 'center' }}><div style={{ fontWeight: 'bold', color: '#e67e22' }}>{cyl.avgDays || '—'} يوم</div><div style={{ color: '#888', fontSize: '10px' }}>متوسط دورة</div></div>
                          <div style={{ background: '#f0f4ff', borderRadius: '7px', padding: '8px', textAlign: 'center' }}><div style={{ fontWeight: 'bold', color: '#27ae60' }}>{cyl.avgPrice?.toFixed(0) || '—'} ر</div><div style={{ color: '#888', fontSize: '10px' }}>متوسط سعر</div></div>
                          {minPrice > 0 && <div style={{ background: '#e8f5e9', borderRadius: '7px', padding: '8px', textAlign: 'center' }}><div style={{ fontWeight: 'bold', color: '#27ae60' }}>{minPrice} ر</div><div style={{ color: '#888', fontSize: '10px' }}>أدنى سعر</div></div>}
                          {maxPrice > 0 && <div style={{ background: '#fff3e0', borderRadius: '7px', padding: '8px', textAlign: 'center' }}><div style={{ fontWeight: 'bold', color: '#e67e22' }}>{maxPrice} ر</div><div style={{ color: '#888', fontSize: '10px' }}>أعلى سعر</div></div>}
                          {cyl.monthlyEstimate && <div style={{ background: '#fce4ec', borderRadius: '7px', padding: '8px', textAlign: 'center' }}><div style={{ fontWeight: 'bold', color: '#c62828' }}>{cyl.monthlyEstimate.toFixed(0)} ر</div><div style={{ color: '#888', fontSize: '10px' }}>شهري</div></div>}
                          {cyl.yearlyEstimate && <div style={{ background: '#fce4ec', borderRadius: '7px', padding: '8px', textAlign: 'center' }}><div style={{ fontWeight: 'bold', color: '#c62828' }}>{cyl.yearlyEstimate.toFixed(0)} ر</div><div style={{ color: '#888', fontSize: '10px' }}>سنوي</div></div>}
                          <div style={{ background: '#f3e5f5', borderRadius: '7px', padding: '8px', textAlign: 'center' }}><div style={{ fontWeight: 'bold', color: '#7b1fa2' }}>{cyl.totalSpent.toLocaleString()} ر</div><div style={{ color: '#888', fontSize: '10px' }}>إجمالي الإنفاق</div></div>
                        </div>

                        {/* رسم بياني بسيط للأسعار */}
                        {prices.length >= 2 && (
                          <div style={{ marginTop: '10px' }}>
                            <div style={{ fontSize: '11px', color: '#888', marginBottom: '5px' }}>📈 تطور الأسعار:</div>
                            <div style={{ display: 'flex', gap: '3px', alignItems: 'flex-end', height: '40px' }}>
                              {[...cyl.refills].sort((a,b) => new Date(a.date)-new Date(b.date)).filter(r => r.price > 0).slice(-10).map((r, i, arr) => {
                                const barH = Math.round((r.price / maxPrice) * 100);
                                const isLast = i === arr.length - 1;
                                return (
                                  <div key={r.id} title={`${new Date(r.date).toLocaleDateString('en-GB')}: ${r.price} ر`} style={{ flex: 1, height: `${barH}%`, background: isLast ? '#2e4057' : '#c5cae9', borderRadius: '3px 3px 0 0', minHeight: '4px', cursor: 'pointer' }} />
                                );
                              })}
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}

                  {/* اقتراحات */}
                  <div style={{ background: '#f0f4ff', borderRadius: '10px', padding: '14px', border: '1px solid #c5cae9', fontSize: '12px', color: '#2e4057', marginTop: '5px' }}>
                    <div style={{ fontWeight: 'bold', marginBottom: '6px', fontSize: '13px' }}>💡 نصائح لتوفير الغاز:</div>
                    <div style={{ lineHeight: '2', color: '#555' }}>
                      ✅ اشتر في أوقات انخفاض الأسعار وخزّن أسطوانة احتياطية<br/>
                      ✅ تحقق من التسريبات بالماء والصابون دورياً<br/>
                      ✅ أغلق الأسطوانة عند عدم الاستخدام الطويل<br/>
                      ✅ قارن أسعار الموردين قبل التعبئة<br/>
                      ✅ سجّل كل تعبئة فور حدوثها للحصول على معدل دقيق
                    </div>
                  </div>
                </div>
              )}

              {/* ===== تبويب التوقع الذكي للغاز ===== */}
              {gasTab === 'smart' && (
                <div>
                  <div style={{ background: '#f0f4ff', borderRadius: '10px', padding: '12px 15px', marginBottom: '15px', border: '1px solid #c5cae9', fontSize: '12px', color: '#2471a3' }}>
                    <div style={{ fontWeight: 'bold', marginBottom: '4px', fontSize: '13px' }}>🧠 كيف يعمل التوقع الذكي؟</div>
                    <div style={{ color: '#555', lineHeight: '1.7' }}>
                      يحسب متوسط عدد الأيام بين التعبئات تاريخياً ويتوقع التعبئة القادمة.<br/>
                      تنبيه مبكر قبل أسبوعين · تنبيه تسريب إذا انتهى الغاز أبكر من المعدل بـ 30%+
                    </div>
                  </div>

                  {gasSmartAnalysis.map(cyl => {
                    if (!cyl.avgDays) return (
                      <div key={cyl.id} style={{ background: '#f9f9f9', borderRadius: '10px', padding: '12px', marginBottom: '10px', border: '1px solid #eee' }}>
                        <div style={{ fontWeight: 'bold', color: '#2e4057' }}>🔵 {cyl.name}</div>
                        <div style={{ fontSize: '12px', color: '#bbb', marginTop: '5px' }}>يحتاج تعبئتين على الأقل لحساب التوقع</div>
                      </div>
                    );
                    const pct = cyl.avgDays ? Math.max(0, Math.round(((cyl.avgDays - cyl.daysSinceLast) / cyl.avgDays) * 100)) : null;
                    const barColor = cyl.leakAlert ? '#e74c3c' : cyl.alertSoon ? (cyl.smartDaysLeft <= 3 ? '#e74c3c' : '#e67e22') : '#27ae60';
                    return (
                      <div key={cyl.id} style={{ background: cyl.leakAlert ? '#fff0f0' : cyl.alertSoon ? '#fff8f0' : '#f9fbff', border: `2px solid ${barColor}`, borderRadius: '12px', padding: '14px', marginBottom: '12px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '6px', marginBottom: '10px' }}>
                          <div>
                            <div style={{ fontWeight: 'bold', fontSize: '14px', color: '#1a2a3a', display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                              🔵 {cyl.name}
                              {cyl.leakAlert && <span style={{ background: '#e74c3c', color: 'white', fontSize: '11px', padding: '2px 8px', borderRadius: '6px', fontWeight: 'bold' }}>⚠️ تسريب محتمل!</span>}
                              {cyl.alertSoon && !cyl.leakAlert && <span style={{ background: barColor, color: 'white', fontSize: '11px', padding: '2px 8px', borderRadius: '6px' }}>{cyl.smartDaysLeft === 0 ? 'حان التعبئة!' : `تعبئة قريباً`}</span>}
                            </div>
                            {cyl.location && <div style={{ fontSize: '12px', color: '#888', marginTop: '2px' }}>📍 {cyl.location}</div>}
                          </div>
                          <div style={{ textAlign: 'center', background: 'white', borderRadius: '8px', padding: '6px 12px', border: `1px solid ${barColor}` }}>
                            <div style={{ fontWeight: 'bold', color: barColor, fontSize: '18px' }}>{cyl.smartDaysLeft} يوم</div>
                            <div style={{ fontSize: '10px', color: '#888' }}>متبقي</div>
                          </div>
                        </div>

                        {/* شريط المتبقي */}
                        {pct !== null && (
                          <div style={{ marginBottom: '10px' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: '#888', marginBottom: '3px' }}>
                              <span>المتبقي من الدورة الحالية</span>
                              <span style={{ color: barColor, fontWeight: 'bold' }}>{pct}%</span>
                            </div>
                            <div style={{ height: '8px', background: '#eee', borderRadius: '4px' }}>
                              <div style={{ height: '100%', width: `${pct}%`, background: barColor, borderRadius: '4px' }} />
                            </div>
                          </div>
                        )}

                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(100px,1fr))', gap: '7px', fontSize: '12px' }}>
                          <div style={{ background: 'white', borderRadius: '7px', padding: '7px', textAlign: 'center', border: '1px solid #eee' }}><div style={{ fontWeight: 'bold', color: '#2e4057' }}>{cyl.avgDays} يوم</div><div style={{ color: '#888', fontSize: '10px' }}>متوسط الدورة</div></div>
                          <div style={{ background: 'white', borderRadius: '7px', padding: '7px', textAlign: 'center', border: '1px solid #eee' }}><div style={{ fontWeight: 'bold', color: '#555' }}>{cyl.daysSinceLast} يوم</div><div style={{ color: '#888', fontSize: '10px' }}>منذ آخر تعبئة</div></div>
                          <div style={{ background: 'white', borderRadius: '7px', padding: '7px', textAlign: 'center', border: '1px solid #eee' }}><div style={{ fontWeight: 'bold', color: '#e67e22', fontSize: '10px' }}>{cyl.smartNextDate}</div><div style={{ color: '#888', fontSize: '10px' }}>التعبئة المتوقعة</div></div>
                          <div style={{ background: 'white', borderRadius: '7px', padding: '7px', textAlign: 'center', border: '1px solid #eee' }}><div style={{ fontWeight: 'bold', color: '#27ae60' }}>{cyl.intervals?.length || 0}</div><div style={{ color: '#888', fontSize: '10px' }}>فترات محسوبة</div></div>
                        </div>

                        {cyl.leakAlert && (
                          <div style={{ marginTop: '10px', background: '#fff0f0', borderRadius: '8px', padding: '8px 12px', fontSize: '12px', color: '#e74c3c', fontWeight: 'bold' }}>
                            ⚠️ تحذير: انتهى الغاز أبكر بكثير من المعدل — تحقق من التسريبات فوراً!
                          </div>
                        )}

                        {/* سجل الفترات */}
                        {cyl.intervals && cyl.intervals.length > 0 && (
                          <div style={{ marginTop: '10px', background: '#f5f7fa', borderRadius: '8px', padding: '8px' }}>
                            <div style={{ fontSize: '11px', color: '#888', fontWeight: 'bold', marginBottom: '5px' }}>📋 الفترات السابقة:</div>
                            {cyl.intervals.map((iv, i) => (
                              <div key={i} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: '#666', padding: '3px 0', borderBottom: i < cyl.intervals.length-1 ? '1px solid #eee' : 'none' }}>
                                <span>{iv.from} → {iv.to}</span>
                                <span style={{ fontWeight: 'bold', color: '#2e4057' }}>{iv.days} يوم</span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                  {gasSmartAnalysis.length === 0 && <div style={{ textAlign: 'center', padding: '30px', color: '#bbb' }}><div style={{ fontSize: '36px', marginBottom: '8px' }}>🔵</div><div>أضف أسطوانات وسجل تعبئاتها للحصول على التوقع</div></div>}
                </div>
              )}
            </div>

            <div style={{ padding: '13px 20px', borderTop: '1px solid #eee' }}>
              <button onClick={() => setShowGasSystem(false)} style={{ width: '100%', background: '#2e4057', color: 'white', border: 'none', padding: '11px', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold', fontSize: '14px' }}>إغلاق</button>
            </div>
          </div>
        </div>
      )}

      {/* ===== Modal الطاقة الشمسية ===== */}
      {showSolarSystem && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.7)', display: 'flex', justifyContent: 'center', alignItems: 'flex-start', zIndex: 1000, padding: '15px', overflowY: 'auto' }} onClick={() => setShowSolarSystem(false)}>
          <div style={{ background: 'white', borderRadius: '14px', maxWidth: '780px', width: '100%', marginTop: '15px', overflow: 'hidden', boxShadow: '0 10px 40px rgba(0,0,0,0.4)' }} onClick={e => e.stopPropagation()}>

            {/* Header */}
            <div style={{ background: 'linear-gradient(135deg, #1a6b3c, #f39c12)', padding: '18px 22px', color: 'white', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <h2 style={{ margin: 0, fontSize: '18px' }}>☀️ نظام الطاقة الشمسية</h2>
                <p style={{ margin: '4px 0 0', fontSize: '12px', opacity: 0.9 }}>البطاريات · الألواح · الإنفرتر · التكاليف</p>
              </div>
              {/* تنبيه عام */}
              {(() => {
                const alerts = [
                  ...batteries.filter(b => { const d = daysRemaining(b.purchaseDate, b.warrantyYears * 365); return d !== null && d === 0; }),
                  ...panels.filter(p => { const d = daysRemaining(p.lastWash, p.washIntervalDays); return d !== null && d === 0; }),
                ].length;
                return alerts > 0 ? <div style={{ background: '#e74c3c', borderRadius: '8px', padding: '6px 12px', fontSize: '12px', fontWeight: 'bold' }}>⚠️ {alerts} تنبيه عاجل</div> : null;
              })()}
            </div>

            {/* التبويبات */}
            <div style={{ display: 'flex', borderBottom: '2px solid #eee', background: '#f9fdf5', overflowX: 'auto' }}>
              {[
                { key: 'batteries', label: '🔋 البطاريات' },
                { key: 'panels', label: '☀️ الألواح' },
                { key: 'inverter', label: '⚡ الإنفرتر' },
                { key: 'costs', label: '💰 التكاليف' },
                { key: 'solarmaint', label: '🔧 الصيانة' },
                { key: 'lifespan', label: '🧠 التوقع الذكي' },
              ].map(tab => (
                <button key={tab.key} onClick={() => setSolarTab(tab.key)} style={{ flex: '0 0 auto', padding: '11px 16px', background: solarTab === tab.key ? 'white' : 'transparent', border: 'none', borderBottom: solarTab === tab.key ? '3px solid #1a6b3c' : '3px solid transparent', cursor: 'pointer', fontWeight: solarTab === tab.key ? 'bold' : 'normal', color: solarTab === tab.key ? '#1a6b3c' : '#888', fontSize: isMobile ? '11px' : '13px', whiteSpace: 'nowrap' }}>
                  {tab.label}
                </button>
              ))}
            </div>

            <div style={{ maxHeight: '580px', overflowY: 'auto', padding: '15px 20px' }}>

              {/* ===== تبويب البطاريات ===== */}
              {solarTab === 'batteries' && (
                <div>
                  {/* ملخص */}
                  {batteries.length > 0 && (
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(130px,1fr))', gap: '8px', marginBottom: '15px' }}>
                      {[
                        { label: 'عدد البطاريات', val: batteries.length, color: '#1a6b3c', icon: '🔋' },
                        { label: 'إجمالي الطاقة', val: batteries.reduce((s, b) => s + (parseFloat(b.capacity) || 0), 0) + ' Ah', color: '#f39c12', icon: '⚡' },
                        { label: 'إجمالي التكلفة', val: solarCosts.totalBatteryCost.toLocaleString() + ' ر', color: '#27ae60', icon: '💰' },
                        { label: 'ضمان منتهي', val: batteries.filter(b => daysRemaining(b.purchaseDate, b.warrantyYears * 365) === 0).length, color: '#e74c3c', icon: '⚠️' },
                      ].map(s => (
                        <div key={s.label} style={{ background: '#f9fdf5', borderRadius: '8px', padding: '10px', textAlign: 'center', border: '1px solid #d5f5e3' }}>
                          <div style={{ fontSize: '16px', fontWeight: 'bold', color: s.color }}>{s.icon} {s.val}</div>
                          <div style={{ fontSize: '11px', color: '#888', marginTop: '2px' }}>{s.label}</div>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* بطاقات البطاريات */}
                  {batteries.map(bat => {
                    const warrantyDays = Math.round(bat.warrantyYears * 365);
                    const lifespanDays = Math.round(bat.lifespanYears * 365);
                    const warrantyLeft = daysRemaining(bat.purchaseDate, warrantyDays);
                    const lifespanLeft = daysRemaining(bat.purchaseDate, lifespanDays);
                    const wPct = lifePct(warrantyLeft, warrantyDays);
                    const lPct = lifePct(lifespanLeft, lifespanDays);
                    const wColor = counterColor(warrantyLeft, warrantyDays);
                    const lColor = counterColor(lifespanLeft, lifespanDays);
                    const isWarrantyExpired = warrantyLeft === 0;
                    const isLifeExpired = lifespanLeft === 0;

                    return (
                      <div key={bat.id} style={{ background: isLifeExpired ? '#fff0f0' : isWarrantyExpired ? '#fff8f0' : '#f9fdf5', border: `2px solid ${isLifeExpired ? '#e74c3c' : isWarrantyExpired ? '#e67e22' : '#a9dfbf'}`, borderRadius: '12px', padding: '15px', marginBottom: '12px' }}>
                        {/* رأس البطارية */}
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '12px', flexWrap: 'wrap', gap: '8px' }}>
                          <div>
                            <div style={{ fontWeight: 'bold', fontSize: '15px', color: '#1a3a2a', display: 'flex', alignItems: 'center', gap: '8px' }}>
                              🔋 {bat.name}
                              {isLifeExpired && <span style={{ background: '#e74c3c', color: 'white', fontSize: '10px', padding: '2px 7px', borderRadius: '4px', animation: 'pulse 1s infinite' }}>انتهى العمر!</span>}
                              {isWarrantyExpired && !isLifeExpired && <span style={{ background: '#e67e22', color: 'white', fontSize: '10px', padding: '2px 7px', borderRadius: '4px' }}>انتهى الضمان</span>}
                            </div>
                            <div style={{ fontSize: '12px', color: '#666', marginTop: '3px', display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
                              {bat.location && <span>📍 {bat.location}</span>}
                              {bat.brand && <span>🏷️ {bat.brand}</span>}
                              {bat.country && <span>🌍 {bat.country}</span>}
                              {bat.capacity && <span>⚡ {bat.capacity} Ah</span>}
                              {bat.voltage && <span>🔌 {bat.voltage}V</span>}
                            </div>
                            {bat.purchaseDate && <div style={{ fontSize: '12px', color: '#888', marginTop: '2px' }}>📅 تاريخ الشراء: {new Date(bat.purchaseDate).toLocaleDateString('en-GB')}</div>}
                          </div>
                          <div style={{ display: 'flex', gap: '6px' }}>
                            <button onClick={() => { saveBatteries(batteries.map(b => b.id === bat.id ? { ...b, serviceStatus: b.serviceStatus === 'retired' ? 'active' : 'retired' } : b)); }} style={{ background: bat.serviceStatus === 'retired' ? '#d5f5e3' : '#fdebd0', border: `1px solid ${bat.serviceStatus === 'retired' ? '#27ae60' : '#e67e22'}`, color: bat.serviceStatus === 'retired' ? '#27ae60' : '#e67e22', borderRadius: '6px', padding: '5px 8px', cursor: 'pointer', fontSize: '11px', fontWeight: 'bold' }}>{bat.serviceStatus === 'retired' ? '▶ تفعيل' : '⏹ تقاعد'}</button>
                            <button onClick={() => { setBatteryForm({ name: bat.name, location: bat.location||'', brand: bat.brand||'', country: bat.country||'', capacity: bat.capacity||'', voltage: bat.voltage||'', purchaseDate: bat.purchaseDate||'', warrantyYears: bat.warrantyYears, lifespanYears: bat.lifespanYears, purchasePrice: bat.purchasePrice||'', serviceStatus: bat.serviceStatus||'active', notes: bat.notes||'' }); setEditBatteryId(bat.id); setShowAddBattery(true); }} style={{ background: '#f0f9f6', border: '1px solid #1a6b3c', color: '#1a6b3c', borderRadius: '6px', padding: '5px 8px', cursor: 'pointer', fontSize: '13px' }}>✏️</button>
                            <button onClick={() => { if (window.confirm(`حذف "${bat.name}"؟`)) saveBatteries(batteries.filter(b => b.id !== bat.id)); }} style={{ background: '#fff0f0', border: '1px solid #e74c3c', color: '#e74c3c', borderRadius: '6px', padding: '5px 8px', cursor: 'pointer', fontSize: '13px' }}>🗑️</button>
                          </div>
                        </div>

                        {/* العدادات التنازلية */}
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                          {/* عداد الضمان */}
                          <div style={{ background: isWarrantyExpired ? '#fff0f0' : 'white', borderRadius: '10px', padding: '10px', border: `1.5px solid ${wColor}` }}>
                            <div style={{ fontSize: '11px', fontWeight: 'bold', color: '#555', marginBottom: '5px' }}>🛡️ الضمان ({bat.warrantyYears} سنة)</div>
                            <div style={{ fontSize: '20px', fontWeight: 'bold', color: wColor, textAlign: 'center', padding: '5px 0' }}>
                              {warrantyLeft === 0 ? '⚠️ منتهي' : warrantyLeft === null ? '—' : `${warrantyLeft} يوم`}
                            </div>
                            {wPct !== null && warrantyLeft > 0 && (
                              <div style={{ height: '6px', background: '#eee', borderRadius: '3px', marginTop: '5px' }}>
                                <div style={{ height: '100%', width: `${wPct}%`, background: wColor, borderRadius: '3px' }} />
                              </div>
                            )}
                            {warrantyLeft !== null && warrantyLeft > 0 && <div style={{ fontSize: '10px', color: '#aaa', marginTop: '3px', textAlign: 'center' }}>{wPct}% متبقي</div>}
                          </div>
                          {/* عداد العمر الافتراضي */}
                          <div style={{ background: isLifeExpired ? '#fff0f0' : 'white', borderRadius: '10px', padding: '10px', border: `1.5px solid ${lColor}` }}>
                            <div style={{ fontSize: '11px', fontWeight: 'bold', color: '#555', marginBottom: '5px' }}>⏳ العمر الافتراضي ({bat.lifespanYears} سنة)</div>
                            <div style={{ fontSize: '20px', fontWeight: 'bold', color: lColor, textAlign: 'center', padding: '5px 0' }}>
                              {lifespanLeft === 0 ? '🔴 استبدل!' : lifespanLeft === null ? '—' : `${lifespanLeft} يوم`}
                            </div>
                            {lPct !== null && lifespanLeft > 0 && (
                              <div style={{ height: '6px', background: '#eee', borderRadius: '3px', marginTop: '5px' }}>
                                <div style={{ height: '100%', width: `${lPct}%`, background: lColor, borderRadius: '3px' }} />
                              </div>
                            )}
                            {lifespanLeft !== null && lifespanLeft > 0 && <div style={{ fontSize: '10px', color: '#aaa', marginTop: '3px', textAlign: 'center' }}>{lPct}% متبقي</div>}
                          </div>
                        </div>

                        {/* السعر والملاحظات */}
                        <div style={{ marginTop: '8px', display: 'flex', gap: '10px', flexWrap: 'wrap', fontSize: '12px' }}>
                          {bat.purchasePrice > 0 && <span style={{ background: '#d5f5e3', color: '#1a6b3c', padding: '3px 8px', borderRadius: '6px', fontWeight: 'bold' }}>💰 {parseFloat(bat.purchasePrice).toLocaleString()} ريال</span>}
                          {bat.notes && <span style={{ color: '#888' }}>📝 {bat.notes}</span>}
                        </div>
                      </div>
                    );
                  })}

                  {batteries.length === 0 && !showAddBattery && (
                    <div style={{ textAlign: 'center', padding: '30px', color: '#bbb' }}>
                      <div style={{ fontSize: '40px', marginBottom: '10px' }}>🔋</div>
                      <div>أضف بطاريات المشروع</div>
                    </div>
                  )}

                  {/* نموذج إضافة بطارية */}
                  {showAddBattery ? (
                    <div style={{ background: '#f0fdf5', border: '2px solid #1a6b3c', borderRadius: '10px', padding: '15px', marginTop: '10px' }}>
                      <h4 style={{ color: '#1a6b3c', margin: '0 0 12px' }}>{editBatteryId ? '✏️ تعديل بطارية' : '➕ إضافة بطارية'}</h4>
                      <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr', gap: '10px' }}>
                        <div><label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '4px' }}>اسم/رقم البطارية *</label><input value={batteryForm.name} onChange={e => setBatteryForm(p => ({ ...p, name: e.target.value }))} placeholder="مثال: بطارية 1" style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px', width: '100%', fontSize: '13px' }} /></div>
                        <div>
                          <label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '4px' }}>📍 الموقع</label>
                          <div style={{ display: 'flex', gap: '5px' }}>
                            <select value={batteryForm.location} onChange={e => setBatteryForm(p => ({ ...p, location: e.target.value }))} style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px', flex: 1, fontSize: '13px' }}>
                              <option value="">— اختر موقعاً —</option>
                              {batteryLocations.map(loc => <option key={loc} value={loc}>{loc}</option>)}
                              <option value="__new__">✏️ موقع جديد...</option>
                            </select>
                          </div>
                          {batteryForm.location === '__new__' && (
                            <input autoFocus value={newLocationInput} onChange={e => setNewLocationInput(e.target.value)} onBlur={() => { if (newLocationInput.trim()) { setBatteryForm(p => ({ ...p, location: newLocationInput.trim() })); setNewLocationInput(''); } else { setBatteryForm(p => ({ ...p, location: '' })); } }} placeholder="اكتب اسم الموقع الجديد..." style={{ padding: '7px', border: '1px solid #1a6b3c', borderRadius: '6px', width: '100%', fontSize: '13px', marginTop: '5px' }} />
                          )}
                        </div>
                        <div><label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '4px' }}>🏷️ الماركة</label><input value={batteryForm.brand} onChange={e => setBatteryForm(p => ({ ...p, brand: e.target.value }))} placeholder="مثال: Trojan, Narada" style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px', width: '100%', fontSize: '13px' }} /></div>
                        <div><label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '4px' }}>🌍 دولة الصنع</label><input value={batteryForm.country} onChange={e => setBatteryForm(p => ({ ...p, country: e.target.value }))} placeholder="مثال: الصين، أمريكا" style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px', width: '100%', fontSize: '13px' }} /></div>
                        <div><label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '4px' }}>⚡ السعة (Ah)</label><input type="number" min="0" value={batteryForm.capacity} onChange={e => setBatteryForm(p => ({ ...p, capacity: e.target.value }))} placeholder="مثال: 200" style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px', width: '100%', fontSize: '13px' }} /></div>
                        <div><label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '4px' }}>🔌 الجهد (V)</label><input type="number" min="0" value={batteryForm.voltage} onChange={e => setBatteryForm(p => ({ ...p, voltage: e.target.value }))} placeholder="مثال: 12" style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px', width: '100%', fontSize: '13px' }} /></div>
                        <div><label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '4px' }}>📅 تاريخ الشراء</label><input type="date" value={batteryForm.purchaseDate} onChange={e => setBatteryForm(p => ({ ...p, purchaseDate: e.target.value }))} style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px', width: '100%', fontSize: '13px' }} /></div>
                        <div><label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '4px' }}>💰 سعر الشراء (ريال)</label><input type="number" min="0" value={batteryForm.purchasePrice} onChange={e => setBatteryForm(p => ({ ...p, purchasePrice: e.target.value }))} placeholder="مثال: 800" style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px', width: '100%', fontSize: '13px' }} /></div>
                        <div><label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '4px' }}>🛡️ مدة الضمان (سنوات)</label>
                          <select value={batteryForm.warrantyYears} onChange={e => setBatteryForm(p => ({ ...p, warrantyYears: parseFloat(e.target.value) }))} style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px', width: '100%', fontSize: '13px' }}>
                            {[0.5,1,1.5,2,3,5].map(y => <option key={y} value={y}>{y} سنة</option>)}
                          </select>
                        </div>
                        <div><label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '4px' }}>⏳ العمر الافتراضي (سنوات)</label>
                          <select value={batteryForm.lifespanYears} onChange={e => setBatteryForm(p => ({ ...p, lifespanYears: parseFloat(e.target.value) }))} style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px', width: '100%', fontSize: '13px' }}>
                            {[1,1.5,2,3,4,5,7,10].map(y => <option key={y} value={y}>{y} سنة</option>)}
                          </select>
                        </div>
                        <div><label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '4px' }}>حالة الخدمة</label>
                          <select value={batteryForm.serviceStatus} onChange={e => setBatteryForm(p => ({ ...p, serviceStatus: e.target.value }))} style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px', width: '100%', fontSize: '13px' }}>
                            <option value="active">✅ داخل الخدمة</option>
                            <option value="retired">⬛ خارج الخدمة</option>
                          </select>
                        </div>
                        <div style={{ gridColumn: isMobile ? '1' : '1 / -1' }}><label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '4px' }}>📝 ملاحظات</label><input value={batteryForm.notes} onChange={e => setBatteryForm(p => ({ ...p, notes: e.target.value }))} placeholder="اختياري" style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px', width: '100%', fontSize: '13px' }} /></div>
                      </div>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginTop: '12px' }}>
                        <button onClick={handleSaveBattery} style={{ background: '#1a6b3c', color: 'white', border: 'none', padding: '10px', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold' }}>✓ حفظ</button>
                        <button onClick={() => { setShowAddBattery(false); setEditBatteryId(null); setBatteryForm({ name: '', location: '', brand: '', country: '', capacity: '', voltage: '', purchaseDate: '', warrantyYears: 1, lifespanYears: 2, purchasePrice: '', serviceStatus: 'active', notes: '' }); setNewLocationInput(''); }} style={{ background: '#ddd', border: 'none', padding: '10px', borderRadius: '6px', cursor: 'pointer' }}>إلغاء</button>
                      </div>
                      {/* إدارة المواقع */}
                      {batteryLocations.length > 0 && (
                        <div style={{ marginTop: '12px', background: '#f9f9f9', borderRadius: '8px', padding: '10px' }}>
                          <div style={{ fontWeight: 'bold', fontSize: '12px', color: '#555', marginBottom: '7px' }}>📍 إدارة المواقع المحفوظة:</div>
                          <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                            {batteryLocations.map(loc => (
                              <span key={loc} style={{ background: '#e8f5e9', color: '#1a6b3c', fontSize: '11px', padding: '3px 8px', borderRadius: '6px', display: 'flex', alignItems: 'center', gap: '5px' }}>
                                {loc}
                                <button onClick={() => saveBatteryLocations(batteryLocations.filter(l => l !== loc))} style={{ background: 'none', border: 'none', color: '#e74c3c', cursor: 'pointer', fontSize: '12px', padding: '0', lineHeight: 1 }}>×</button>
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  ) : (
                    <button onClick={() => setShowAddBattery(true)} style={{ width: '100%', padding: '11px', background: '#1a6b3c', color: 'white', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold', fontSize: '13px', marginTop: '5px' }}>➕ إضافة بطارية</button>
                  )}
                </div>
              )}

              {/* ===== تبويب الألواح الشمسية ===== */}
              {solarTab === 'panels' && (
                <div>
                  {panels.map(panel => {
                    const washLeft = daysRemaining(panel.lastWash, panel.washIntervalDays);
                    const wColor = counterColor(washLeft, panel.washIntervalDays);
                    const isDue = washLeft === 0;
                    const wPct = lifePct(washLeft, panel.washIntervalDays);
                    return (
                      <div key={panel.id} style={{ background: isDue ? '#fff0f0' : '#f9fdf5', border: `2px solid ${isDue ? '#e74c3c' : '#a9dfbf'}`, borderRadius: '12px', padding: '14px', marginBottom: '10px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '8px' }}>
                          <div style={{ flex: 1 }}>
                            <div style={{ fontWeight: 'bold', fontSize: '14px', color: '#1a3a2a', display: 'flex', alignItems: 'center', gap: '8px' }}>
                              ☀️ {panel.name}
                              {isDue && <span style={{ background: '#e74c3c', color: 'white', fontSize: '10px', padding: '2px 7px', borderRadius: '4px', fontWeight: 'bold' }}>🧼 يحتاج غسيل!</span>}
                            </div>
                            {panel.location && <div style={{ fontSize: '12px', color: '#888', marginTop: '2px' }}>📍 {panel.location}</div>}
                            {panel.description && <div style={{ fontSize: '12px', color: '#888', marginTop: '2px' }}>📝 {panel.description}</div>}
                          </div>
                          <div style={{ display: 'flex', gap: '6px' }}>
                            <button onClick={() => {
                              // تسجيل غسيل الآن
                              const today = new Date().toISOString().split('T')[0];
                              savePanels(panels.map(p => p.id === panel.id ? { ...p, lastWash: today } : p));
                            }} style={{ background: '#d6eaf8', border: '1px solid #2471a3', color: '#2471a3', borderRadius: '6px', padding: '5px 8px', cursor: 'pointer', fontSize: '11px', fontWeight: 'bold' }}>🧼 تم الغسيل</button>
                            <button onClick={() => { setPanelForm({ name: panel.name, location: panel.location||'', description: panel.description||'', lastWash: panel.lastWash||'', washIntervalDays: panel.washIntervalDays, notes: panel.notes||'' }); setEditPanelId(panel.id); setShowAddPanel(true); }} style={{ background: '#f0f9f6', border: '1px solid #1a6b3c', color: '#1a6b3c', borderRadius: '6px', padding: '5px 8px', cursor: 'pointer', fontSize: '13px' }}>✏️</button>
                            <button onClick={() => { if (window.confirm(`حذف "${panel.name}"؟`)) savePanels(panels.filter(p => p.id !== panel.id)); }} style={{ background: '#fff0f0', border: '1px solid #e74c3c', color: '#e74c3c', borderRadius: '6px', padding: '5px 8px', cursor: 'pointer', fontSize: '13px' }}>🗑️</button>
                          </div>
                        </div>

                        {/* عداد الغسيل */}
                        <div style={{ marginTop: '10px', background: isDue ? '#fff0f0' : 'white', borderRadius: '8px', padding: '10px', border: `1px solid ${wColor}` }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '5px' }}>
                            <span style={{ fontSize: '12px', color: '#555' }}>🧼 الغسيل القادم (كل {panel.washIntervalDays} يوم)</span>
                            <span style={{ fontWeight: 'bold', color: wColor, fontSize: '14px' }}>
                              {washLeft === null ? 'لم يُسجَّل غسيل بعد' : washLeft === 0 ? '⚠️ حان وقت الغسيل!' : `${washLeft} يوم`}
                            </span>
                          </div>
                          {wPct !== null && washLeft > 0 && (
                            <div style={{ height: '6px', background: '#eee', borderRadius: '3px' }}>
                              <div style={{ height: '100%', width: `${wPct}%`, background: wColor, borderRadius: '3px' }} />
                            </div>
                          )}
                          {panel.lastWash && <div style={{ fontSize: '11px', color: '#aaa', marginTop: '3px' }}>آخر غسيل: {new Date(panel.lastWash).toLocaleDateString('en-GB')}</div>}
                        </div>
                      </div>
                    );
                  })}

                  {panels.length === 0 && !showAddPanel && (
                    <div style={{ textAlign: 'center', padding: '30px', color: '#bbb' }}>
                      <div style={{ fontSize: '40px', marginBottom: '10px' }}>☀️</div>
                      <div>أضف الألواح الشمسية لمتابعة جدول الغسيل</div>
                    </div>
                  )}

                  {showAddPanel ? (
                    <div style={{ background: '#f0fdf5', border: '2px solid #1a6b3c', borderRadius: '10px', padding: '15px', marginTop: '10px' }}>
                      <h4 style={{ color: '#1a6b3c', margin: '0 0 12px' }}>{editPanelId ? '✏️ تعديل لوح' : '➕ إضافة لوح شمسي'}</h4>
                      <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr', gap: '10px' }}>
                        <div><label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '4px' }}>اسم/رقم اللوح *</label><input value={panelForm.name} onChange={e => setPanelForm(p => ({ ...p, name: e.target.value }))} placeholder="مثال: لوح 1 - السطح الشمالي" style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px', width: '100%', fontSize: '13px' }} /></div>
                        <div><label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '4px' }}>📍 الموقع</label><input value={panelForm.location} onChange={e => setPanelForm(p => ({ ...p, location: e.target.value }))} placeholder="مثال: سطح المبنى الشرقي" style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px', width: '100%', fontSize: '13px' }} /></div>
                        <div><label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '4px' }}>وصف اللوح</label><input value={panelForm.description} onChange={e => setPanelForm(p => ({ ...p, description: e.target.value }))} placeholder="مثال: 400W - ماركة كانادا" style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px', width: '100%', fontSize: '13px' }} /></div>
                        <div><label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '4px' }}>📅 تاريخ آخر غسيل</label><input type="date" value={panelForm.lastWash} onChange={e => setPanelForm(p => ({ ...p, lastWash: e.target.value }))} style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px', width: '100%', fontSize: '13px' }} /></div>
                        <div><label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '4px' }}>🔄 فترة الغسيل (يوم)</label>
                          <select value={panelForm.washIntervalDays} onChange={e => setPanelForm(p => ({ ...p, washIntervalDays: parseInt(e.target.value) }))} style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px', width: '100%', fontSize: '13px' }}>
                            <option value={15}>كل 15 يوم</option>
                            <option value={30}>كل شهر</option>
                            <option value={45}>كل 45 يوم</option>
                            <option value={60}>كل شهرين</option>
                            <option value={90}>كل 3 أشهر</option>
                          </select>
                        </div>
                        <div><label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '4px' }}>📝 ملاحظات</label><input value={panelForm.notes} onChange={e => setPanelForm(p => ({ ...p, notes: e.target.value }))} placeholder="اختياري" style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px', width: '100%', fontSize: '13px' }} /></div>
                      </div>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginTop: '12px' }}>
                        <button onClick={handleSavePanel} style={{ background: '#1a6b3c', color: 'white', border: 'none', padding: '10px', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold' }}>✓ حفظ</button>
                        <button onClick={() => { setShowAddPanel(false); setEditPanelId(null); setPanelForm({ name: '', location: '', description: '', lastWash: '', washIntervalDays: 60, notes: '' }); }} style={{ background: '#ddd', border: 'none', padding: '10px', borderRadius: '6px', cursor: 'pointer' }}>إلغاء</button>
                      </div>
                    </div>
                  ) : (
                    <button onClick={() => setShowAddPanel(true)} style={{ width: '100%', padding: '11px', background: '#1a6b3c', color: 'white', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold', fontSize: '13px', marginTop: '5px' }}>➕ إضافة لوح شمسي</button>
                  )}
                </div>
              )}

              {/* ===== تبويب الإنفرتر ===== */}
              {solarTab === 'inverter' && (
                <div>
                  {inverters.map(inv => {
                    const warrantyDays = Math.round(inv.warrantyYears * 365);
                    const wLeft = daysRemaining(inv.purchaseDate, warrantyDays);
                    const wColor = counterColor(wLeft, warrantyDays);
                    const wPct = lifePct(wLeft, warrantyDays);
                    return (
                      <div key={inv.id} style={{ background: wLeft === 0 ? '#fff8f0' : '#f9fdf5', border: `2px solid ${wColor}`, borderRadius: '12px', padding: '14px', marginBottom: '10px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '8px', marginBottom: '10px' }}>
                          <div>
                            <div style={{ fontWeight: 'bold', fontSize: '15px', color: '#1a3a2a' }}>⚡ {inv.name}</div>
                            <div style={{ fontSize: '12px', color: '#666', marginTop: '3px', display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
                              {inv.brand && <span>🏷️ {inv.brand}</span>}
                              {inv.capacity && <span>⚡ {inv.capacity} KW</span>}
                              {inv.purchaseDate && <span>📅 {new Date(inv.purchaseDate).toLocaleDateString('en-GB')}</span>}
                            </div>
                          </div>
                          <div style={{ display: 'flex', gap: '6px' }}>
                            <button onClick={() => { saveInverters(inverters.map(i => i.id === inv.id ? { ...i, serviceStatus: i.serviceStatus === 'retired' ? 'active' : 'retired' } : i)); }} style={{ background: inv.serviceStatus === 'retired' ? '#d5f5e3' : '#fdebd0', border: `1px solid ${inv.serviceStatus === 'retired' ? '#27ae60' : '#e67e22'}`, color: inv.serviceStatus === 'retired' ? '#27ae60' : '#e67e22', borderRadius: '6px', padding: '5px 8px', cursor: 'pointer', fontSize: '11px', fontWeight: 'bold' }}>{inv.serviceStatus === 'retired' ? '▶ تفعيل' : '⏹ تقاعد'}</button>
                            <button onClick={() => { setInverterForm({ name: inv.name, brand: inv.brand||'', capacity: inv.capacity||'', purchaseDate: inv.purchaseDate||'', warrantyYears: inv.warrantyYears, purchasePrice: inv.purchasePrice||'', serviceStatus: inv.serviceStatus||'active', notes: inv.notes||'' }); setEditInverterId(inv.id); setShowAddInverter(true); }} style={{ background: '#f0f9f6', border: '1px solid #1a6b3c', color: '#1a6b3c', borderRadius: '6px', padding: '5px 8px', cursor: 'pointer', fontSize: '13px' }}>✏️</button>
                            <button onClick={() => { if (window.confirm(`حذف "${inv.name}"؟`)) saveInverters(inverters.filter(i => i.id !== inv.id)); }} style={{ background: '#fff0f0', border: '1px solid #e74c3c', color: '#e74c3c', borderRadius: '6px', padding: '5px 8px', cursor: 'pointer', fontSize: '13px' }}>🗑️</button>
                          </div>
                        </div>
                        {/* عداد الضمان */}
                        <div style={{ background: wLeft === 0 ? '#fff0f0' : 'white', borderRadius: '8px', padding: '10px', border: `1px solid ${wColor}` }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '5px' }}>
                            <span style={{ fontSize: '12px', color: '#555' }}>🛡️ الضمان ({inv.warrantyYears} سنة)</span>
                            <span style={{ fontWeight: 'bold', color: wColor }}>{wLeft === null ? '—' : wLeft === 0 ? '⚠️ منتهي' : `${wLeft} يوم`}</span>
                          </div>
                          {wPct !== null && wLeft > 0 && <div style={{ height: '6px', background: '#eee', borderRadius: '3px' }}><div style={{ height: '100%', width: `${wPct}%`, background: wColor, borderRadius: '3px' }} /></div>}
                        </div>
                        {inv.purchasePrice > 0 && <div style={{ marginTop: '8px', fontSize: '12px' }}><span style={{ background: '#d5f5e3', color: '#1a6b3c', padding: '3px 8px', borderRadius: '6px', fontWeight: 'bold' }}>💰 {parseFloat(inv.purchasePrice).toLocaleString()} ريال</span></div>}
                        {inv.notes && <div style={{ marginTop: '6px', fontSize: '12px', color: '#888' }}>📝 {inv.notes}</div>}
                      </div>
                    );
                  })}

                  {inverters.length === 0 && !showAddInverter && (
                    <div style={{ textAlign: 'center', padding: '30px', color: '#bbb' }}>
                      <div style={{ fontSize: '40px', marginBottom: '10px' }}>⚡</div>
                      <div>أضف الإنفرتر لمتابعة ضمانه</div>
                    </div>
                  )}

                  {showAddInverter ? (
                    <div style={{ background: '#f0fdf5', border: '2px solid #1a6b3c', borderRadius: '10px', padding: '15px', marginTop: '10px' }}>
                      <h4 style={{ color: '#1a6b3c', margin: '0 0 12px' }}>{editInverterId ? '✏️ تعديل إنفرتر' : '➕ إضافة إنفرتر'}</h4>
                      <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr', gap: '10px' }}>
                        <div><label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '4px' }}>اسم الإنفرتر *</label><input value={inverterForm.name} onChange={e => setInverterForm(p => ({ ...p, name: e.target.value }))} placeholder="مثال: إنفرتر رئيسي" style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px', width: '100%', fontSize: '13px' }} /></div>
                        <div><label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '4px' }}>الماركة</label><input value={inverterForm.brand} onChange={e => setInverterForm(p => ({ ...p, brand: e.target.value }))} placeholder="مثال: Growatt, Huawei" style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px', width: '100%', fontSize: '13px' }} /></div>
                        <div><label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '4px' }}>⚡ الطاقة (KW)</label><input type="number" min="0" step="0.1" value={inverterForm.capacity} onChange={e => setInverterForm(p => ({ ...p, capacity: e.target.value }))} placeholder="مثال: 5" style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px', width: '100%', fontSize: '13px' }} /></div>
                        <div><label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '4px' }}>📅 تاريخ الشراء</label><input type="date" value={inverterForm.purchaseDate} onChange={e => setInverterForm(p => ({ ...p, purchaseDate: e.target.value }))} style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px', width: '100%', fontSize: '13px' }} /></div>
                        <div><label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '4px' }}>🛡️ الضمان (سنوات)</label>
                          <select value={inverterForm.warrantyYears} onChange={e => setInverterForm(p => ({ ...p, warrantyYears: parseFloat(e.target.value) }))} style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px', width: '100%', fontSize: '13px' }}>
                            {[1,2,3,5,7,10].map(y => <option key={y} value={y}>{y} سنة</option>)}
                          </select>
                        </div>
                        <div><label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '4px' }}>💰 سعر الشراء (ريال)</label><input type="number" min="0" value={inverterForm.purchasePrice} onChange={e => setInverterForm(p => ({ ...p, purchasePrice: e.target.value }))} placeholder="مثال: 3000" style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px', width: '100%', fontSize: '13px' }} /></div>
                        <div><label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '4px' }}>حالة الخدمة</label>
                          <select value={inverterForm.serviceStatus} onChange={e => setInverterForm(p => ({ ...p, serviceStatus: e.target.value }))} style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px', width: '100%', fontSize: '13px' }}>
                            <option value="active">✅ داخل الخدمة</option>
                            <option value="retired">⬛ خارج الخدمة</option>
                          </select>
                        </div>
                        <div style={{ gridColumn: isMobile ? '1' : '1 / -1' }}><label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '4px' }}>📝 ملاحظات</label><input value={inverterForm.notes} onChange={e => setInverterForm(p => ({ ...p, notes: e.target.value }))} placeholder="اختياري" style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px', width: '100%', fontSize: '13px' }} /></div>
                      </div>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginTop: '12px' }}>
                        <button onClick={handleSaveInverter} style={{ background: '#1a6b3c', color: 'white', border: 'none', padding: '10px', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold' }}>✓ حفظ</button>
                        <button onClick={() => { setShowAddInverter(false); setEditInverterId(null); setInverterForm({ name: '', brand: '', capacity: '', purchaseDate: '', warrantyYears: 2, purchasePrice: '', serviceStatus: 'active', notes: '' }); }} style={{ background: '#ddd', border: 'none', padding: '10px', borderRadius: '6px', cursor: 'pointer' }}>إلغاء</button>
                      </div>
                    </div>
                  ) : (
                    <button onClick={() => setShowAddInverter(true)} style={{ width: '100%', padding: '11px', background: '#1a6b3c', color: 'white', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold', fontSize: '13px', marginTop: '5px' }}>➕ إضافة إنفرتر</button>
                  )}
                </div>
              )}

              {/* ===== تبويب التكاليف ===== */}
              {solarTab === 'costs' && (
                <div>
                  {/* الإجمالي الكلي */}
                  <div style={{ background: 'linear-gradient(135deg, #1a6b3c, #f39c12)', borderRadius: '12px', padding: '18px', marginBottom: '20px', color: 'white', textAlign: 'center' }}>
                    <div style={{ fontSize: '13px', opacity: 0.9, marginBottom: '6px' }}>💰 إجمالي تكاليف الطاقة الشمسية</div>
                    <div style={{ fontSize: '32px', fontWeight: 'bold' }}>{solarCosts.grandTotal.toLocaleString()} ريال</div>
                  </div>

                  {/* تفصيل حسب الفئة */}
                  <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr', gap: '12px', marginBottom: '20px' }}>
                    <div style={{ background: '#f0fdf5', borderRadius: '10px', padding: '14px', border: '1px solid #a9dfbf' }}>
                      <div style={{ fontWeight: 'bold', color: '#1a6b3c', marginBottom: '10px', fontSize: '13px' }}>🔋 البطاريات ({batteries.length})</div>
                      {batteries.length === 0 ? <div style={{ color: '#bbb', fontSize: '12px' }}>لا توجد بطاريات</div> : batteries.map(b => (
                        <div key={b.id} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', padding: '4px 0', borderBottom: '1px solid #eee' }}>
                          <span>{b.name}</span>
                          <span style={{ fontWeight: 'bold', color: '#1a6b3c' }}>{parseFloat(b.purchasePrice || 0).toLocaleString()} ر</span>
                        </div>
                      ))}
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', fontWeight: 'bold', marginTop: '8px', color: '#1a6b3c' }}>
                        <span>الإجمالي</span><span>{solarCosts.totalBatteryCost.toLocaleString()} ريال</span>
                      </div>
                    </div>

                    <div style={{ background: '#fef9e7', borderRadius: '10px', padding: '14px', border: '1px solid #f0e68c' }}>
                      <div style={{ fontWeight: 'bold', color: '#b7950b', marginBottom: '10px', fontSize: '13px' }}>⚡ الإنفرتر ({inverters.length})</div>
                      {inverters.length === 0 ? <div style={{ color: '#bbb', fontSize: '12px' }}>لا يوجد إنفرتر</div> : inverters.map(i => (
                        <div key={i.id} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', padding: '4px 0', borderBottom: '1px solid #eee' }}>
                          <span>{i.name}</span>
                          <span style={{ fontWeight: 'bold', color: '#b7950b' }}>{parseFloat(i.purchasePrice || 0).toLocaleString()} ر</span>
                        </div>
                      ))}
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', fontWeight: 'bold', marginTop: '8px', color: '#b7950b' }}>
                        <span>الإجمالي</span><span>{solarCosts.totalInverterCost.toLocaleString()} ريال</span>
                      </div>
                    </div>
                  </div>

                  {/* ملاحظة اقتراح */}
                  <div style={{ background: '#f0f4ff', borderRadius: '10px', padding: '14px', border: '1px solid #d6eaf8', fontSize: '13px', color: '#2471a3' }}>
                    <div style={{ fontWeight: 'bold', marginBottom: '6px' }}>💡 اقتراح لتحسين إدارة الطاقة:</div>
                    <div style={{ lineHeight: '1.8', color: '#555', fontSize: '12px' }}>
                      ✅ تحقق من مستوى الشحن للبطاريات أسبوعياً<br/>
                      ✅ نظّف الألواح الشمسية في الصباح الباكر أو بعد الغروب<br/>
                      ✅ تجنب الشحن الزائد والتفريغ الكامل للإطالة عمر البطاريات<br/>
                      ✅ راقب درجة حرارة البطاريات في الصيف — الحرارة تسرّع التلف<br/>
                      ✅ سجّل قراءة الفولت دورياً كمؤشر على صحة البطاريات
                    </div>
                  </div>
                </div>
              )}

              {/* ===== تبويب صيانة الطاقة الشمسية ===== */}
              {solarTab === 'solarmaint' && (
                <div>
                  {solarMaintenance.length > 0 && (() => {
                    const total = solarMaintenance.reduce((s, r) => s + (r.cost || 0), 0);
                    const upcoming = solarMaintenance.filter(r => { const d = daysUntilMaint(r.nextDate); return d !== null && d <= 30; });
                    return (
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: '8px', marginBottom: '14px' }}>
                        <div style={{ background: '#f0fdf5', borderRadius: '8px', padding: '10px', textAlign: 'center', border: '1px solid #a9dfbf' }}><div style={{ fontWeight: 'bold', color: '#1a6b3c', fontSize: '15px' }}>{solarMaintenance.length}</div><div style={{ fontSize: '11px', color: '#888' }}>سجل صيانة</div></div>
                        <div style={{ background: '#fadbd8', borderRadius: '8px', padding: '10px', textAlign: 'center', border: '1px solid #f1948a' }}><div style={{ fontWeight: 'bold', color: '#c0392b', fontSize: '15px' }}>{total.toLocaleString()} ر</div><div style={{ fontSize: '11px', color: '#888' }}>إجمالي التكاليف</div></div>
                        <div style={{ background: upcoming.length > 0 ? '#fff3e0' : '#d5f5e3', borderRadius: '8px', padding: '10px', textAlign: 'center', border: `1px solid ${upcoming.length > 0 ? '#e67e22' : '#a9dfbf'}` }}><div style={{ fontWeight: 'bold', color: upcoming.length > 0 ? '#e67e22' : '#27ae60', fontSize: '15px' }}>{upcoming.length}</div><div style={{ fontSize: '11px', color: '#888' }}>قادمة خلال 30 يوم</div></div>
                      </div>
                    );
                  })()}

                  {showAddSolarMaint ? (
                    <div style={{ background: '#f0fdf5', border: '2px solid #1a6b3c', borderRadius: '10px', padding: '14px', marginBottom: '14px' }}>
                      <h4 style={{ color: '#1a6b3c', margin: '0 0 12px' }}>🔧 تسجيل صيانة طاقة شمسية</h4>
                      <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr', gap: '10px' }}>
                        <div><label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '4px' }}>النظام</label>
                          <select value={solarMaintForm.system} onChange={e => setSolarMaintForm(p => ({ ...p, system: e.target.value }))} style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px', width: '100%', fontSize: '13px' }}>
                            <option value="battery">🔋 بطارية</option>
                            <option value="inverter">⚡ إنفرتر</option>
                            <option value="panels">☀️ ألواح</option>
                            <option value="wiring">🔌 أسلاك وتوصيلات</option>
                            <option value="general">⚙️ عام</option>
                          </select>
                        </div>
                        <div><label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '4px' }}>عنوان الصيانة *</label><input value={solarMaintForm.title} onChange={e => setSolarMaintForm(p => ({ ...p, title: e.target.value }))} placeholder="مثال: تبديل خلية، إصلاح إنفرتر" style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px', width: '100%', fontSize: '13px' }} /></div>
                        <div><label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '4px' }}>📅 تاريخ الصيانة *</label><input type="date" value={solarMaintForm.date} onChange={e => setSolarMaintForm(p => ({ ...p, date: e.target.value }))} style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px', width: '100%', fontSize: '13px' }} /></div>
                        <div><label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '4px' }}>💰 التكلفة (ريال)</label><input type="number" min="0" value={solarMaintForm.cost} onChange={e => setSolarMaintForm(p => ({ ...p, cost: e.target.value }))} placeholder="0" style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px', width: '100%', fontSize: '13px' }} /></div>
                        <div><label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '4px' }}>👨‍🔧 الفني</label><input value={solarMaintForm.technician} onChange={e => setSolarMaintForm(p => ({ ...p, technician: e.target.value }))} placeholder="اختياري" style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px', width: '100%', fontSize: '13px' }} /></div>
                        <div><label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '4px' }}>🔄 الصيانة القادمة</label><input type="date" value={solarMaintForm.nextDate} onChange={e => setSolarMaintForm(p => ({ ...p, nextDate: e.target.value }))} style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px', width: '100%', fontSize: '13px' }} /></div>
                        <div style={{ gridColumn: isMobile ? '1' : '1 / -1' }}><label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '4px' }}>📝 وصف العمل</label><textarea value={solarMaintForm.description} onChange={e => setSolarMaintForm(p => ({ ...p, description: e.target.value }))} placeholder="ما الذي تم عمله..." rows={2} style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px', width: '100%', fontSize: '13px', fontFamily: 'inherit', resize: 'vertical' }} /></div>
                      </div>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginTop: '12px' }}>
                        <button onClick={handleSaveSolarMaint} style={{ background: '#1a6b3c', color: 'white', border: 'none', padding: '10px', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold' }}>✓ حفظ</button>
                        <button onClick={() => setShowAddSolarMaint(false)} style={{ background: '#ddd', border: 'none', padding: '10px', borderRadius: '6px', cursor: 'pointer' }}>إلغاء</button>
                      </div>
                    </div>
                  ) : (
                    <button onClick={() => setShowAddSolarMaint(true)} style={{ width: '100%', padding: '11px', background: '#1a6b3c', color: 'white', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold', fontSize: '13px', marginBottom: '14px' }}>🔧 تسجيل صيانة جديدة</button>
                  )}

                  {[...solarMaintenance].sort((a,b) => new Date(b.date)-new Date(a.date)).map(rec =>
                    <MaintRecord key={rec.id} rec={rec} onEdit={() => { setSolarMaintForm({ date: rec.date, title: rec.title, cost: rec.cost||'', description: rec.description||'', technician: rec.technician||'', nextDate: rec.nextDate||'', notes: rec.notes||'', system: rec.system||'battery' }); setEditSolarMaintId(rec.id); setShowAddSolarMaint(true); }} onDelete={() => { if (window.confirm('حذف؟')) saveSolarMaint(solarMaintenance.filter(r => r.id !== rec.id)); }} />
                  )}
                  {solarMaintenance.length === 0 && <div style={{ textAlign: 'center', padding: '30px', color: '#bbb' }}><div style={{ fontSize: '36px', marginBottom: '8px' }}>🔧</div><div>لا توجد سجلات صيانة بعد</div></div>}
                </div>
              )}

              {/* ===== تبويب التوقع الذكي ===== */}
              {solarTab === 'lifespan' && (
                <div>
                  <div style={{ background: '#f0f4ff', borderRadius: '10px', padding: '12px 15px', marginBottom: '15px', border: '1px solid #c5cae9', fontSize: '12px', color: '#2471a3' }}>
                    <div style={{ fontWeight: 'bold', marginBottom: '4px', fontSize: '13px' }}>🧠 كيف يعمل التوقع الذكي؟</div>
                    <div style={{ color: '#555', lineHeight: '1.7' }}>
                      يقارن عمر البطاريات الحالية بالبطاريات المتقاعدة السابقة لتقدير متى ستحتاج استبداله.
                      كلما زادت البطاريات المتقاعدة، زادت دقة التوقع.
                    </div>
                  </div>

                  {/* متوسط العمر الفعلي */}
                  {batteryLifespanAnalysis.avgActualYears && (
                    <div style={{ background: 'linear-gradient(135deg, #1a6b3c, #f39c12)', borderRadius: '10px', padding: '14px', marginBottom: '15px', color: 'white', textAlign: 'center' }}>
                      <div style={{ fontSize: '12px', opacity: 0.9, marginBottom: '5px' }}>📊 متوسط العمر الفعلي (من {batteryLifespanAnalysis.retiredData.length} بطارية متقاعدة)</div>
                      <div style={{ fontSize: '28px', fontWeight: 'bold' }}>{batteryLifespanAnalysis.avgActualYears} سنة</div>
                      <div style={{ fontSize: '11px', opacity: 0.8, marginTop: '4px' }}>هذا هو العمر المتوقع الأدق بناءً على تجربتك الفعلية</div>
                    </div>
                  )}

                  {/* البطاريات النشطة */}
                  {batteryLifespanAnalysis.activeAnalysis.length > 0 && (
                    <div style={{ marginBottom: '15px' }}>
                      <div style={{ fontWeight: 'bold', fontSize: '13px', color: '#1a6b3c', marginBottom: '10px' }}>🔋 توقع عمر البطاريات النشطة</div>
                      {batteryLifespanAnalysis.activeAnalysis.map(bat => {
                        const riskColors = { critical: '#e74c3c', high: '#e67e22', medium: '#f39c12', low: '#27ae60' };
                        const riskBg = { critical: '#fff0f0', high: '#fff8f0', medium: '#fffbf0', low: '#f0fdf5' };
                        const riskLabel = { critical: '🔴 خطر مرتفع', high: '🟠 مراقبة مكثفة', medium: '🟡 تابع', low: '🟢 بخير' };
                        return (
                          <div key={bat.id} style={{ background: riskBg[bat.riskLevel], border: `1.5px solid ${riskColors[bat.riskLevel]}40`, borderRadius: '10px', padding: '13px', marginBottom: '10px' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '8px', marginBottom: '10px' }}>
                              <div>
                                <div style={{ fontWeight: 'bold', fontSize: '14px', color: '#1a3a2a' }}>🔋 {bat.name}</div>
                                <div style={{ fontSize: '12px', color: '#888', marginTop: '2px', display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                                  {bat.brand && <span>🏷️ {bat.brand}</span>}
                                  {bat.location && <span>📍 {bat.location}</span>}
                                  <span>في الخدمة: {(bat.daysInService / 365).toFixed(1)} سنة ({bat.daysInService} يوم)</span>
                                </div>
                              </div>
                              <span style={{ background: riskColors[bat.riskLevel], color: 'white', fontSize: '11px', padding: '3px 9px', borderRadius: '8px', fontWeight: 'bold' }}>
                                {riskLabel[bat.riskLevel]}
                              </span>
                            </div>

                            {/* شريط الاستخدام */}
                            <div style={{ marginBottom: '10px' }}>
                              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: '#888', marginBottom: '3px' }}>
                                <span>نسبة العمر المستخدم</span>
                                <span style={{ color: riskColors[bat.riskLevel], fontWeight: 'bold' }}>{bat.pctUsed}%</span>
                              </div>
                              <div style={{ height: '10px', background: '#eee', borderRadius: '5px' }}>
                                <div style={{ height: '100%', width: `${Math.min(bat.pctUsed, 100)}%`, background: riskColors[bat.riskLevel], borderRadius: '5px' }} />
                              </div>
                            </div>

                            {/* توقعات */}
                            <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr 1fr' : 'repeat(4,1fr)', gap: '7px', fontSize: '11px' }}>
                              <div style={{ background: 'white', borderRadius: '7px', padding: '7px', textAlign: 'center', border: '1px solid #eee' }}>
                                <div style={{ fontWeight: 'bold', color: '#2471a3' }}>{(bat.daysInService / 365).toFixed(1)} سنة</div>
                                <div style={{ color: '#888' }}>العمر الحالي</div>
                              </div>
                              <div style={{ background: 'white', borderRadius: '7px', padding: '7px', textAlign: 'center', border: '1px solid #eee' }}>
                                <div style={{ fontWeight: 'bold', color: '#1a6b3c' }}>{bat.lifespanYears} سنة</div>
                                <div style={{ color: '#888' }}>المقدّر عند الشراء</div>
                              </div>
                              {batteryLifespanAnalysis.avgActualYears && (
                                <div style={{ background: 'white', borderRadius: '7px', padding: '7px', textAlign: 'center', border: `1px solid ${riskColors[bat.riskLevel]}` }}>
                                  <div style={{ fontWeight: 'bold', color: riskColors[bat.riskLevel] }}>{(bat.smartRemaining / 365).toFixed(1)} سنة</div>
                                  <div style={{ color: '#888' }}>متبقي (ذكي)</div>
                                </div>
                              )}
                              {batteryLifespanAnalysis.avgActualYears && (
                                <div style={{ background: 'white', borderRadius: '7px', padding: '7px', textAlign: 'center', border: '1px solid #eee' }}>
                                  <div style={{ fontWeight: 'bold', color: '#e67e22', fontSize: '10px' }}>{bat.smartEndDate.toLocaleDateString('en-GB')}</div>
                                  <div style={{ color: '#888' }}>تاريخ الاستبدال المتوقع</div>
                                </div>
                              )}
                            </div>

                            {!batteryLifespanAnalysis.avgActualYears && (
                              <div style={{ marginTop: '8px', fontSize: '11px', color: '#aaa', textAlign: 'center' }}>
                                أضف بطاريات متقاعدة للحصول على توقع ذكي أدق
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* البطاريات المتقاعدة */}
                  {batteryLifespanAnalysis.retiredData.length > 0 && (
                    <div>
                      <div style={{ fontWeight: 'bold', fontSize: '13px', color: '#888', marginBottom: '8px' }}>⬛ البطاريات المتقاعدة (مرجع للتوقع)</div>
                      {batteryLifespanAnalysis.retiredData.map(bat => (
                        <div key={bat.id} style={{ background: '#f5f5f5', border: '1px solid #ddd', borderRadius: '8px', padding: '10px 13px', marginBottom: '6px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '6px', opacity: 0.8 }}>
                          <div>
                            <div style={{ fontWeight: 'bold', fontSize: '13px', color: '#555' }}>⬛ {bat.name}</div>
                            <div style={{ fontSize: '11px', color: '#aaa', marginTop: '2px' }}>
                              {bat.brand && `🏷️ ${bat.brand} · `}عاشت {bat.actualYears} سنة ({bat.actualDays} يوم)
                            </div>
                          </div>
                          <span style={{ background: '#555', color: 'white', fontSize: '12px', padding: '3px 10px', borderRadius: '6px', fontWeight: 'bold' }}>{bat.actualYears} سنة</span>
                        </div>
                      ))}
                    </div>
                  )}

                  {batteryLifespanAnalysis.activeAnalysis.length === 0 && batteryLifespanAnalysis.retiredData.length === 0 && (
                    <div style={{ textAlign: 'center', padding: '40px', color: '#bbb' }}>
                      <div style={{ fontSize: '40px', marginBottom: '10px' }}>🔋</div>
                      <div>أضف بطاريات لبدء التحليل الذكي</div>
                    </div>
                  )}
                </div>
              )}
            </div>

            <div style={{ padding: '13px 20px', borderTop: '1px solid #eee' }}>
              <button onClick={() => setShowSolarSystem(false)} style={{ width: '100%', background: '#1a6b3c', color: 'white', border: 'none', padding: '11px', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold', fontSize: '14px' }}>إغلاق</button>
            </div>
          </div>
        </div>
      )}

      {/* ===== Modal إدارة الأعلاف ===== */}
      {showFeedSystem && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.7)', display: 'flex', justifyContent: 'center', alignItems: 'flex-start', zIndex: 1000, padding: '15px', overflowY: 'auto' }} onClick={() => setShowFeedSystem(false)}>
          <div style={{ background: 'white', borderRadius: '14px', maxWidth: '780px', width: '100%', marginTop: '15px', overflow: 'hidden', boxShadow: '0 10px 40px rgba(0,0,0,0.4)' }} onClick={e => e.stopPropagation()}>

            {/* Header */}
            <div style={{ background: 'linear-gradient(135deg, #2a6b58, #14352c)', padding: '18px 22px', color: 'white', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <h2 style={{ margin: 0, fontSize: '18px' }}>🌾 إدارة الأعلاف</h2>
                <p style={{ margin: '4px 0 0', fontSize: '12px', opacity: 0.85 }}>المخزون · المشتريات · الاستهلاك · التوقعات والتنبيهات</p>
              </div>
              {feedForecast.some(f => f.alert) && (
                <div style={{ background: '#e74c3c', borderRadius: '8px', padding: '6px 12px', fontSize: '12px', fontWeight: 'bold' }}>
                  ⚠️ {feedForecast.filter(f => f.alert).length} علف ينفد قريباً
                </div>
              )}
            </div>

            {/* التبويبات */}
            <div style={{ display: 'flex', borderBottom: '2px solid #eee', background: '#faf8f5', overflowX: 'auto' }}>
              {[
                { key: 'stock', label: '📦 المخزون' },
                { key: 'purchases', label: '🛒 المشتريات' },
                { key: 'consumption', label: '⚙️ معدلات الاستهلاك' },
                { key: 'forecast', label: '📊 التوقعات والتكاليف' },
                { key: 'smart', label: '🧠 الاستهلاك الذكي' },
                { key: 'stockupdate', label: '📋 تحديث المخزون' },
              ].map(tab => (
                <button key={tab.key} onClick={() => setFeedTab(tab.key)} style={{ flex: '0 0 auto', padding: '11px 14px', background: feedTab === tab.key ? 'white' : 'transparent', border: 'none', borderBottom: feedTab === tab.key ? '3px solid #2a6b58' : '3px solid transparent', cursor: 'pointer', fontWeight: feedTab === tab.key ? 'bold' : 'normal', color: feedTab === tab.key ? '#2a6b58' : '#888', fontSize: isMobile ? '11px' : '12px', whiteSpace: 'nowrap' }}>
                  {tab.label}
                </button>
              ))}
            </div>

            <div style={{ maxHeight: '580px', overflowY: 'auto', padding: '15px 20px' }}>

              {/* ===== تبويب المخزون ===== */}
              {feedTab === 'stock' && (
                <div>
                  {/* ملخص سريع */}
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(130px,1fr))', gap: '8px', marginBottom: '15px' }}>
                    <div style={{ background: '#eef5f1', borderRadius: '8px', padding: '10px', textAlign: 'center', border: '1px solid #cfe2d8' }}>
                      <div style={{ fontSize: '18px', fontWeight: 'bold', color: '#2a6b58' }}>{feeds.length}</div>
                      <div style={{ fontSize: '11px', color: '#888' }}>🌾 أنواع الأعلاف</div>
                    </div>
                    <div style={{ background: '#fef9e7', borderRadius: '8px', padding: '10px', textAlign: 'center', border: '1px solid #f0e68c' }}>
                      <div style={{ fontSize: '18px', fontWeight: 'bold', color: '#d4ac0d' }}>{feedForecast.filter(f => f.alert).length}</div>
                      <div style={{ fontSize: '11px', color: '#888' }}>⚠️ تنبيهات المخزون</div>
                    </div>
                    <div style={{ background: '#f0f9f6', borderRadius: '8px', padding: '10px', textAlign: 'center', border: '1px solid #a9dfbf' }}>
                      <div style={{ fontSize: '18px', fontWeight: 'bold', color: '#27ae60' }}>{feedPurchases.reduce((s, p) => s + p.totalCost, 0).toLocaleString()} ر</div>
                      <div style={{ fontSize: '11px', color: '#888' }}>💰 إجمالي المشتريات</div>
                    </div>
                  </div>

                  {/* قائمة الأعلاف */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '15px' }}>
                    {feeds.map(feed => {
                      const fc = feedForecast.find(f => f.id === feed.id);
                      const isAlert = fc?.alert;
                      const lastP = lastPricePerFeed[feed.id];
                      return (
                        <div key={feed.id} style={{ background: isAlert ? '#fff8f0' : 'white', border: `1.5px solid ${isAlert ? '#e67e22' : '#eee'}`, borderRadius: '10px', padding: '12px 15px' }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '8px' }}>
                            <div style={{ flex: 1 }}>
                              <div style={{ fontWeight: 'bold', fontSize: '14px', color: '#14352c', display: 'flex', alignItems: 'center', gap: '8px' }}>
                                🌾 {feed.name}
                                {isAlert && <span style={{ background: '#e67e22', color: 'white', fontSize: '10px', padding: '2px 6px', borderRadius: '4px' }}>⚠️ ينفد قريباً</span>}
                              </div>
                              <div style={{ display: 'flex', gap: '14px', marginTop: '6px', flexWrap: 'wrap', fontSize: '12px', color: '#666' }}>
                                <span>📦 المخزون: <strong>{feed.stock} {feed.unit}</strong> ({(parseFloat(feed.stock) * parseFloat(feed.unitWeight)).toFixed(0)} كجم)</span>
                                <span>⚖️ وزن الوحدة: <strong>{feed.unitWeight} كجم</strong></span>
                                {fc?.dailyKg > 0 && <span>🔥 استهلاك يومي: <strong>{fc.dailyKg.toFixed(1)} كجم</strong></span>}
                                {fc?.daysLeft !== null && <span style={{ color: fc.daysLeft <= 7 ? '#e74c3c' : fc.daysLeft <= 21 ? '#e67e22' : '#27ae60', fontWeight: 'bold' }}>⏳ يكفي: <strong>{fc.daysLeft} يوم</strong></span>}
                                {lastP && <span>💰 آخر سعر: <strong>{lastP.price} ر/{feed.unit}</strong></span>}
                              </div>
                            </div>
                            <div style={{ display: 'flex', gap: '6px' }}>
                              <button onClick={() => { setFeedForm({ name: feed.name, unit: feed.unit, unitWeight: feed.unitWeight, stock: feed.stock, minAlert: feed.minAlert }); setEditFeedId(feed.id); setShowAddFeed(true); }} style={{ background: '#f0f9f6', border: '1px solid #117a65', color: '#117a65', borderRadius: '6px', padding: '5px 8px', cursor: 'pointer', fontSize: '13px' }}>✏️</button>
                              <button onClick={() => { if (window.confirm(`حذف "${feed.name}"؟`)) saveFeeds(feeds.filter(f => f.id !== feed.id)); }} style={{ background: '#fff0f0', border: '1px solid #e74c3c', color: '#e74c3c', borderRadius: '6px', padding: '5px 8px', cursor: 'pointer', fontSize: '13px' }}>🗑️</button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* نموذج إضافة/تعديل علف */}
                  {showAddFeed ? (
                    <div style={{ background: '#eef5f1', border: '2px solid #2a6b58', borderRadius: '10px', padding: '15px' }}>
                      <h4 style={{ color: '#2a6b58', margin: '0 0 12px' }}>{editFeedId ? '✏️ تعديل علف' : '➕ إضافة علف جديد'}</h4>
                      <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr', gap: '10px' }}>
                        <div><label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '4px' }}>اسم العلف *</label><input value={feedForm.name} onChange={e => setFeedForm(p => ({ ...p, name: e.target.value }))} placeholder="مثال: ذرة صفراء" style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px', width: '100%', fontSize: '13px' }} /></div>
                        <div><label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '4px' }}>وحدة القياس</label>
                          <select value={feedForm.unit} onChange={e => setFeedForm(p => ({ ...p, unit: e.target.value }))} style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px', width: '100%', fontSize: '13px' }}>
                            <option>كيس</option><option>ربطة</option><option>طن</option><option>كرتون</option><option>بالة</option>
                          </select>
                        </div>
                        <div><label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '4px' }}>وزن الوحدة (كجم)</label><input type="number" min="0.1" step="0.1" value={feedForm.unitWeight} onChange={e => setFeedForm(p => ({ ...p, unitWeight: e.target.value }))} style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px', width: '100%', fontSize: '13px' }} /></div>
                        <div><label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '4px' }}>المخزون الحالي ({feedForm.unit})</label><input type="number" min="0" value={feedForm.stock} onChange={e => setFeedForm(p => ({ ...p, stock: e.target.value }))} style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px', width: '100%', fontSize: '13px' }} /></div>
                        <div><label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '4px' }}>حد التنبيه المبكر ({feedForm.unit})</label><input type="number" min="1" value={feedForm.minAlert} onChange={e => setFeedForm(p => ({ ...p, minAlert: e.target.value }))} style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px', width: '100%', fontSize: '13px' }} /></div>
                      </div>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginTop: '12px' }}>
                        <button onClick={handleSaveFeed} style={{ background: '#2a6b58', color: 'white', border: 'none', padding: '10px', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold' }}>✓ حفظ</button>
                        <button onClick={() => { setShowAddFeed(false); setEditFeedId(null); setFeedForm({ name: '', unit: 'كيس', unitWeight: 50, stock: 0, minAlert: 3 }); }} style={{ background: '#ddd', border: 'none', padding: '10px', borderRadius: '6px', cursor: 'pointer' }}>إلغاء</button>
                      </div>
                    </div>
                  ) : (
                    <button onClick={() => setShowAddFeed(true)} style={{ width: '100%', padding: '11px', background: '#2a6b58', color: 'white', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold', fontSize: '13px' }}>➕ إضافة علف جديد</button>
                  )}
                </div>
              )}

              {/* ===== تبويب المشتريات ===== */}
              {feedTab === 'purchases' && (
                <div>
                  {showAddPurchase ? (
                    <div style={{ background: '#f0f9f6', border: '2px solid #27ae60', borderRadius: '10px', padding: '15px', marginBottom: '15px' }}>
                      <h4 style={{ color: '#27ae60', margin: '0 0 12px' }}>{editPurchaseId ? '✏️ تعديل شراء' : '🛒 تسجيل شراء علف'}</h4>
                      <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr', gap: '10px' }}>
                        <div><label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '4px' }}>نوع العلف *</label>
                          <select value={purchaseForm.feedId} onChange={e => setPurchaseForm(p => ({ ...p, feedId: e.target.value }))} style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px', width: '100%', fontSize: '13px' }}>
                            <option value="">— اختر —</option>
                            {feeds.map(f => <option key={f.id} value={f.id}>{f.name} ({f.unit})</option>)}
                          </select>
                        </div>
                        <div><label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '4px' }}>📅 تاريخ الشراء</label><input type="date" value={purchaseForm.date} onChange={e => setPurchaseForm(p => ({ ...p, date: e.target.value }))} style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px', width: '100%', fontSize: '13px' }} /></div>
                        <div><label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '4px' }}>الكمية المشتراة ({purchaseForm.feedId ? feeds.find(f => f.id === purchaseForm.feedId)?.unit : 'وحدة'})</label><input type="number" min="0" step="0.5" value={purchaseForm.qty} onChange={e => setPurchaseForm(p => ({ ...p, qty: e.target.value }))} placeholder="مثال: 10" style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px', width: '100%', fontSize: '13px' }} /></div>
                        <div><label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '4px' }}>💰 سعر الوحدة (ريال)</label><input type="number" min="0" step="0.5" value={purchaseForm.pricePerUnit} onChange={e => setPurchaseForm(p => ({ ...p, pricePerUnit: e.target.value }))} placeholder="مثال: 45" style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px', width: '100%', fontSize: '13px' }} /></div>
                        <div style={{ gridColumn: isMobile ? '1' : '1 / -1', background: '#fef9e7', borderRadius: '8px', padding: '10px', border: '1px solid #f0e68c' }}>
                          <label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '4px', color: '#b7950b' }}>📦 المتبقي من الشراء السابق ({purchaseForm.feedId ? feeds.find(f => f.id === purchaseForm.feedId)?.unit : 'وحدة'})</label>
                          <input type="number" min="0" step="0.5" value={purchaseForm.remainingFromPrev} onChange={e => setPurchaseForm(p => ({ ...p, remainingFromPrev: e.target.value }))} placeholder="كم كيس / وحدة كانت متبقية عند شراء هذه الدفعة؟ (0 = لا شيء)" style={{ padding: '8px', border: '1px solid #f0e68c', borderRadius: '6px', width: '100%', fontSize: '13px' }} />
                          <div style={{ fontSize: '11px', color: '#888', marginTop: '4px' }}>💡 يُستخدم في الحساب الذكي لتحديد الاستهلاك الفعلي</div>
                        </div>
                        {purchaseForm.qty && purchaseForm.pricePerUnit && (
                          <div style={{ gridColumn: isMobile ? '1' : '1 / -1', background: '#d5f5e3', borderRadius: '6px', padding: '8px', textAlign: 'center', fontSize: '13px', fontWeight: 'bold', color: '#27ae60' }}>
                            💵 الإجمالي: {(parseFloat(purchaseForm.qty) * parseFloat(purchaseForm.pricePerUnit)).toLocaleString()} ريال
                          </div>
                        )}
                        <div style={{ gridColumn: isMobile ? '1' : '1 / -1' }}><label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '4px' }}>ملاحظات</label><input value={purchaseForm.notes} onChange={e => setPurchaseForm(p => ({ ...p, notes: e.target.value }))} placeholder="اختياري" style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px', width: '100%', fontSize: '13px' }} /></div>
                      </div>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginTop: '12px' }}>
                        <button onClick={handleSavePurchase} style={{ background: '#27ae60', color: 'white', border: 'none', padding: '10px', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold' }}>{editPurchaseId ? '✓ حفظ التعديل' : '✓ حفظ وتحديث المخزون'}</button>
                        <button onClick={() => { setShowAddPurchase(false); setEditPurchaseId(null); setPurchaseForm({ feedId: '', date: new Date().toISOString().split('T')[0], qty: '', pricePerUnit: '', notes: '', remainingFromPrev: '' }); }} style={{ background: '#ddd', border: 'none', padding: '10px', borderRadius: '6px', cursor: 'pointer' }}>إلغاء</button>
                      </div>
                    </div>
                  ) : (
                    <button onClick={() => setShowAddPurchase(true)} style={{ width: '100%', padding: '11px', background: '#27ae60', color: 'white', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold', fontSize: '13px', marginBottom: '15px' }}>🛒 تسجيل شراء جديد</button>
                  )}

                  {/* سجل المشتريات */}
                  {feedPurchases.length === 0 ? (
                    <div style={{ textAlign: 'center', padding: '30px', color: '#bbb' }}>لا توجد مشتريات مسجلة بعد</div>
                  ) : (
                    <>
                      {/* ملخص حسب كل علف */}
                      <div style={{ background: '#eef5f1', borderRadius: '10px', padding: '12px', marginBottom: '15px', border: '1px solid #cfe2d8' }}>
                        <div style={{ fontWeight: 'bold', fontSize: '13px', color: '#2a6b58', marginBottom: '8px' }}>📊 إجمالي المشتريات حسب النوع</div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
                          {feeds.map(feed => {
                            const feedBuys = feedPurchases.filter(p => p.feedId === feed.id);
                            const totalQty = feedBuys.reduce((s, p) => s + p.qty, 0);
                            const totalCost = feedBuys.reduce((s, p) => s + p.totalCost, 0);
                            if (feedBuys.length === 0) return null;
                            return (
                              <div key={feed.id} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', padding: '4px 8px', background: 'white', borderRadius: '6px' }}>
                                <span style={{ fontWeight: 'bold', color: '#14352c' }}>🌾 {feed.name}</span>
                                <span style={{ color: '#666' }}>{totalQty} {feed.unit} ({feedBuys.length} مرة)</span>
                                <span style={{ fontWeight: 'bold', color: '#27ae60' }}>{totalCost.toLocaleString()} ريال</span>
                              </div>
                            );
                          })}
                          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', padding: '6px 8px', background: '#2a6b58', borderRadius: '6px', color: 'white', fontWeight: 'bold', marginTop: '4px' }}>
                            <span>الإجمالي الكلي</span>
                            <span>{feedPurchases.reduce((s, p) => s + p.totalCost, 0).toLocaleString()} ريال</span>
                          </div>
                        </div>
                      </div>

                      {/* قائمة المشتريات مجمّعة حسب التاريخ */}
                      {(() => {
                        const sorted = [...feedPurchases].sort((a, b) => new Date(b.date) - new Date(a.date));
                        const byDate = {};
                        sorted.forEach(p => { if (!byDate[p.date]) byDate[p.date] = []; byDate[p.date].push(p); });
                        return Object.entries(byDate).map(([date, items]) => {
                          const dayTotal = items.reduce((s, p) => s + p.totalCost, 0);
                          return (
                            <div key={date} style={{ marginBottom: '12px' }}>
                              {/* رأس اليوم */}
                              <div style={{ background: '#2a6b58', color: 'white', borderRadius: '8px 8px 0 0', padding: '8px 13px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                <span style={{ fontWeight: 'bold', fontSize: '13px' }}>📅 {new Date(date).toLocaleDateString('en-GB')}</span>
                                <span style={{ fontSize: '12px', opacity: 0.9 }}>{items.length} صنف</span>
                              </div>
                              {/* بنود اليوم */}
                              <div style={{ border: '1px solid #cfe2d8', borderTop: 'none', borderRadius: '0 0 8px 8px', overflow: 'hidden' }}>
                                {items.map((p, idx) => (
                                  <div key={p.id} style={{ background: idx % 2 === 0 ? 'white' : '#fdf8f5', padding: '9px 13px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '6px', borderTop: idx > 0 ? '1px solid #f0e8dc' : 'none' }}>
                                    <div style={{ flex: 1 }}>
                                      <span style={{ fontWeight: 'bold', fontSize: '13px', color: '#14352c' }}>🌾 {p.feedName}</span>
                                      <div style={{ fontSize: '11px', color: '#888', marginTop: '2px', display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                                        <span>📦 {p.qty} {feeds.find(f => f.id === p.feedId)?.unit || ''}</span>
                                        <span>💰 {p.pricePerUnit} ر/وحدة</span>
                                        {p.remainingFromPrev > 0 && <span style={{ color: '#b7950b' }}>متبقي: {p.remainingFromPrev}</span>}
                                        {p.notes && <span>📝 {p.notes}</span>}
                                      </div>
                                    </div>
                                    <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                                      <span style={{ fontWeight: 'bold', color: '#27ae60', fontSize: '13px' }}>{p.totalCost.toLocaleString()} ر</span>
                                      <button onClick={() => { setPurchaseForm({ feedId: p.feedId, date: p.date, qty: String(p.qty), pricePerUnit: String(p.pricePerUnit), notes: p.notes||'', remainingFromPrev: String(p.remainingFromPrev||'') }); setEditPurchaseId(p.id); setShowAddPurchase(true); }} style={{ background: '#f0f9f6', border: '1px solid #27ae60', color: '#27ae60', borderRadius: '5px', padding: '3px 7px', cursor: 'pointer', fontSize: '11px' }}>✏️</button>
                                      <button onClick={() => { if (window.confirm('حذف؟')) { const feed = feeds.find(f => f.id === p.feedId); if (feed) saveFeeds(feeds.map(f => f.id === p.feedId ? { ...f, stock: Math.max(0, (parseFloat(f.stock)||0) - p.qty) } : f)); saveFeedPurchases(feedPurchases.filter(x => x.id !== p.id)); } }} style={{ background: '#fff0f0', border: '1px solid #e74c3c', color: '#e74c3c', borderRadius: '5px', padding: '3px 7px', cursor: 'pointer', fontSize: '11px' }}>🗑️</button>
                                    </div>
                                  </div>
                                ))}
                                {/* مجموع اليوم */}
                                <div style={{ background: '#eef5f1', padding: '8px 13px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid #cfe2d8' }}>
                                  <span style={{ fontSize: '12px', color: '#2a6b58', fontWeight: 'bold' }}>مجموع يوم {new Date(date).toLocaleDateString('en-GB')}</span>
                                  <span style={{ fontWeight: 'bold', color: '#2a6b58', fontSize: '14px' }}>{dayTotal.toLocaleString()} ريال</span>
                                </div>
                              </div>
                            </div>
                          );
                        });
                      })()}
                    </>
                  )}
                </div>
              )}

              {/* ===== تبويب معدلات الاستهلاك ===== */}
              {feedTab === 'consumption' && (
                <div>
                  <div style={{ background: '#fef9e7', borderRadius: '10px', padding: '12px', marginBottom: '15px', border: '1px solid #f0e68c', fontSize: '13px', color: '#856404' }}>
                    💡 حدد كم كجم يأكل الحيوان الواحد يومياً من كل نوع علف. الكمية صفر تعني أن هذا الحيوان لا يأكل هذا العلف.
                  </div>

                  {/* إجمالي الحيوانات النشطة */}
                  <div style={{ background: '#f0f4ff', borderRadius: '8px', padding: '10px 14px', marginBottom: '15px', fontSize: '12px', color: '#2471a3', display: 'flex', gap: '15px', flexWrap: 'wrap' }}>
                    <strong>🐑 الحيوانات النشطة:</strong>
                    {Object.entries(activeCountByType).map(([type, count]) => count > 0 && (
                      <span key={type}>{type === 'sheep' ? '🐑 ضان' : type === 'goat' ? '🐐 ماعز' : `🐄 ${type}`}: <strong>{count}</strong></span>
                    ))}
                  </div>

                  {Object.keys(animals).map(type => {
                    const typeName = type === 'sheep' ? '🐑 ضان' : type === 'goat' ? '🐐 ماعز' : `🐄 ${type}`;
                    const typeConsumption = feedConsumption[type] || {};
                    return (
                      <div key={type} style={{ background: 'white', border: '1px solid #eee', borderRadius: '10px', padding: '14px', marginBottom: '12px' }}>
                        <div style={{ fontWeight: 'bold', fontSize: '14px', color: '#14352c', marginBottom: '10px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          {typeName}
                          <span style={{ fontSize: '12px', color: '#888', fontWeight: 'normal' }}>الحيوانات النشطة: {activeCountByType[type] || 0}</span>
                        </div>
                        <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr 1fr' : 'repeat(3,1fr)', gap: '8px' }}>
                          {feeds.map(feed => {
                            const val = typeConsumption[feed.name] !== undefined ? typeConsumption[feed.name] : 0;
                            const dailyTotal = val * (activeCountByType[type] || 0);
                            return (
                              <div key={feed.id} style={{ background: '#eef5f1', borderRadius: '8px', padding: '8px' }}>
                                <div style={{ fontSize: '11px', fontWeight: 'bold', color: '#2a6b58', marginBottom: '5px' }}>🌾 {feed.name}</div>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '5px', marginBottom: '4px' }}>
                                  <input type="number" min="0" step="0.1" value={val} onChange={e => {
                                    const newVal = parseFloat(e.target.value) || 0;
                                    const updated = { ...feedConsumption, [type]: { ...(feedConsumption[type] || {}), [feed.name]: newVal } };
                                    saveFeedConsumption(updated);
                                  }} style={{ width: '70px', padding: '5px', border: '1px solid #ddd', borderRadius: '5px', fontSize: '13px', fontWeight: 'bold' }} />
                                  <span style={{ fontSize: '11px', color: '#888' }}>كجم/يوم</span>
                                </div>
                                {dailyTotal > 0 && <div style={{ fontSize: '10px', color: '#e67e22' }}>الإجمالي: {dailyTotal.toFixed(1)} كجم/يوم</div>}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* ===== تبويب التوقعات والتكاليف ===== */}
              {feedTab === 'forecast' && (
                <div>
                  {/* الاستهلاك الكلي اليومي */}
                  <div style={{ background: 'linear-gradient(135deg, #2a6b58, #14352c)', borderRadius: '10px', padding: '14px', marginBottom: '15px', color: 'white' }}>
                    <div style={{ fontWeight: 'bold', fontSize: '13px', marginBottom: '10px', opacity: 0.9 }}>📊 الاستهلاك اليومي الكلي للمشروع</div>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(100px,1fr))', gap: '8px' }}>
                      {feedForecast.filter(f => f.dailyKg > 0).map(f => (
                        <div key={f.id} style={{ background: 'rgba(255,255,255,0.15)', borderRadius: '8px', padding: '8px', textAlign: 'center' }}>
                          <div style={{ fontWeight: 'bold', fontSize: '14px' }}>{f.dailyKg.toFixed(1)} كجم</div>
                          <div style={{ fontSize: '11px', opacity: 0.8 }}>🌾 {f.name}</div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* تنبيهات الأعلاف التي ستنفد */}
                  {feedForecast.some(f => f.alert) && (
                    <div style={{ background: '#fff3f3', border: '2px solid #e74c3c', borderRadius: '10px', padding: '12px', marginBottom: '15px' }}>
                      <div style={{ fontWeight: 'bold', color: '#e74c3c', marginBottom: '8px', fontSize: '13px' }}>⚠️ تنبيه — أعلاف ستنفد قريباً</div>
                      {feedForecast.filter(f => f.alert).map(f => (
                        <div key={f.id} style={{ background: 'white', borderRadius: '6px', padding: '7px 10px', marginBottom: '5px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '12px' }}>
                          <span style={{ fontWeight: 'bold', color: '#14352c' }}>🌾 {f.name}</span>
                          <span style={{ color: f.daysLeft <= 7 ? '#e74c3c' : '#e67e22', fontWeight: 'bold' }}>
                            {f.daysLeft !== null ? `باقي ${f.daysLeft} يوم` : 'لا يوجد مخزون'}
                          </span>
                          <span style={{ color: '#888' }}>المخزون: {f.stock} {f.unit}</span>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* تكاليف كل علف */}
                  <div style={{ fontWeight: 'bold', fontSize: '13px', color: '#14352c', marginBottom: '10px' }}>💰 تحليل تكاليف الأعلاف</div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '15px' }}>
                    {feedForecast.map(f => {
                      if (!f.dailyCost && !f.lastPrice) return null;
                      return (
                        <div key={f.id} style={{ background: 'white', border: '1px solid #eee', borderRadius: '10px', padding: '12px 15px' }}>
                          <div style={{ fontWeight: 'bold', fontSize: '14px', color: '#14352c', marginBottom: '8px' }}>🌾 {f.name}</div>
                          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(100px,1fr))', gap: '6px', fontSize: '12px' }}>
                            {f.dailyCost > 0 && <>
                              <div style={{ background: '#eef5f1', borderRadius: '6px', padding: '7px', textAlign: 'center' }}><div style={{ fontWeight: 'bold', color: '#2a6b58' }}>{f.dailyCost.toFixed(1)} ر</div><div style={{ color: '#888', fontSize: '10px' }}>يومي</div></div>
                              <div style={{ background: '#eef5f1', borderRadius: '6px', padding: '7px', textAlign: 'center' }}><div style={{ fontWeight: 'bold', color: '#e67e22' }}>{f.weeklyCost.toFixed(0)} ر</div><div style={{ color: '#888', fontSize: '10px' }}>أسبوعي</div></div>
                              <div style={{ background: '#eef5f1', borderRadius: '6px', padding: '7px', textAlign: 'center' }}><div style={{ fontWeight: 'bold', color: '#e74c3c' }}>{f.monthlyCost.toFixed(0)} ر</div><div style={{ color: '#888', fontSize: '10px' }}>شهري</div></div>
                              <div style={{ background: '#eef5f1', borderRadius: '6px', padding: '7px', textAlign: 'center' }}><div style={{ fontWeight: 'bold', color: '#922b21' }}>{f.yearlyCost.toFixed(0)} ر</div><div style={{ color: '#888', fontSize: '10px' }}>سنوي</div></div>
                            </>}
                            {f.daysLeft !== null && <div style={{ background: f.daysLeft <= 7 ? '#fadbd8' : f.daysLeft <= 21 ? '#fdebd0' : '#d5f5e3', borderRadius: '6px', padding: '7px', textAlign: 'center' }}><div style={{ fontWeight: 'bold', color: f.daysLeft <= 7 ? '#e74c3c' : f.daysLeft <= 21 ? '#e67e22' : '#27ae60' }}>{f.daysLeft} يوم</div><div style={{ color: '#888', fontSize: '10px' }}>يكفي المخزون</div></div>}
                          </div>
                          {f.lastPrice && <div style={{ fontSize: '11px', color: '#888', marginTop: '6px' }}>آخر سعر: {f.lastPrice.price} ر/{f.unit} بتاريخ {new Date(f.lastPrice.date).toLocaleDateString('en-GB')}</div>}
                        </div>
                      );
                    })}
                  </div>

                  {/* إجمالي تكاليف الأعلاف */}
                  {feedForecast.some(f => f.dailyCost > 0) && (
                    <div style={{ background: 'linear-gradient(135deg, #27ae60, #1e8449)', borderRadius: '10px', padding: '14px', color: 'white' }}>
                      <div style={{ fontWeight: 'bold', fontSize: '13px', marginBottom: '10px', opacity: 0.9 }}>💵 إجمالي تكاليف الأعلاف الكلية</div>
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: '8px' }}>
                        {[
                          { label: 'يومي', val: feedForecast.reduce((s, f) => s + f.dailyCost, 0).toFixed(1) },
                          { label: 'أسبوعي', val: feedForecast.reduce((s, f) => s + f.weeklyCost, 0).toFixed(0) },
                          { label: 'شهري', val: feedForecast.reduce((s, f) => s + f.monthlyCost, 0).toFixed(0) },
                          { label: 'سنوي', val: feedForecast.reduce((s, f) => s + f.yearlyCost, 0).toFixed(0) },
                        ].map(s => (
                          <div key={s.label} style={{ background: 'rgba(255,255,255,0.2)', borderRadius: '8px', padding: '10px', textAlign: 'center' }}>
                            <div style={{ fontWeight: 'bold', fontSize: '15px' }}>{parseFloat(s.val).toLocaleString()} ر</div>
                            <div style={{ fontSize: '11px', opacity: 0.8 }}>{s.label}</div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* ===== تبويب الاستهلاك الذكي ===== */}
              {feedTab === 'smart' && (
                <div>
                  {/* شرح الطريقة */}
                  <div style={{ background: '#f0f4ff', borderRadius: '10px', padding: '12px 15px', marginBottom: '15px', border: '1px solid #c5cae9', fontSize: '12px', color: '#2471a3' }}>
                    <div style={{ fontWeight: 'bold', marginBottom: '5px', fontSize: '13px' }}>🧠 كيف يعمل الحساب الذكي؟</div>
                    <div style={{ lineHeight: '1.8', color: '#555' }}>
                      يحسب الاستهلاك الفعلي من سجل مشترياتك — <strong>كمية الشراء السابقة ÷ عدد الأيام حتى الشراء التالي</strong><br/>
                      المتوسط مرجّح للأحدث أكثر دقة · يحتاج عمليتي شراء على الأقل لكل نوع علف
                    </div>
                  </div>

                  {/* تنبيهات */}
                  {smartConsumption.some(f => f.needsAlert) && (
                    <div style={{ background: '#fff3f3', border: '2px solid #e74c3c', borderRadius: '10px', padding: '12px 15px', marginBottom: '15px' }}>
                      <div style={{ fontWeight: 'bold', color: '#e74c3c', fontSize: '13px', marginBottom: '6px' }}>⚠️ أعلاف تحتاج شراء قريباً</div>
                      {smartConsumption.filter(f => f.needsAlert).map(f => (
                        <div key={f.id} style={{ fontSize: '12px', color: '#555', marginBottom: '3px' }}>
                          🌾 <strong>{f.name}</strong> — باقي تقريباً <strong style={{ color: '#e74c3c' }}>{f.daysUntilNext} يوم</strong>
                          {f.nextPurchaseEstimate && <span style={{ color: '#888', marginRight: '8px' }}>(الشراء المتوقع: {new Date(f.nextPurchaseEstimate).toLocaleDateString('en-GB')})</span>}
                        </div>
                      ))}
                    </div>
                  )}

                  {/* بطاقة لكل علف */}
                  {smartConsumption.map(feed => {
                    const hasEnoughData = feed.intervals && feed.intervals.length >= 1;
                    const confidenceColor = feed.confidence === 'high' ? '#27ae60' : feed.confidence === 'medium' ? '#e67e22' : '#bbb';
                    const confidenceLabel = feed.confidence === 'high' ? '✅ دقة عالية' : feed.confidence === 'medium' ? '⚠️ دقة متوسطة' : '❓ بيانات غير كافية';
                    const pct = hasEnoughData && feed.estimatedDaysTotal > 0
                      ? Math.max(0, Math.round(((feed.estimatedDaysTotal - feed.daysFromLastPurchase) / feed.estimatedDaysTotal) * 100))
                      : null;
                    const barColor = pct === null ? '#bbb' : pct > 40 ? '#27ae60' : pct > 20 ? '#e67e22' : '#e74c3c';

                    return (
                      <div key={feed.id} style={{ background: feed.needsAlert ? '#fff8f0' : 'white', border: `1.5px solid ${feed.needsAlert ? '#e67e22' : '#eee'}`, borderRadius: '12px', padding: '14px', marginBottom: '12px' }}>
                        {/* رأس */}
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '10px', flexWrap: 'wrap', gap: '6px' }}>
                          <div>
                            <div style={{ fontWeight: 'bold', fontSize: '15px', color: '#14352c', display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                              🌾 {feed.name}
                              <span style={{ background: '#f5f5f5', color: confidenceColor, fontSize: '11px', padding: '2px 8px', borderRadius: '6px', fontWeight: 'bold', border: `1px solid ${confidenceColor}` }}>{confidenceLabel}</span>
                              {feed.needsAlert && <span style={{ background: '#e67e22', color: 'white', fontSize: '11px', padding: '2px 7px', borderRadius: '6px', fontWeight: 'bold' }}>⚠️ اشتري قريباً!</span>}
                            </div>
                            <div style={{ fontSize: '12px', color: '#888', marginTop: '3px' }}>
                              {feed.purchases.length} عملية شراء · {feed.intervals.length} فترة محسوبة
                            </div>
                          </div>
                          {hasEnoughData && feed.avgDailyBags && (
                            <div style={{ textAlign: 'center', background: '#eef5f1', borderRadius: '8px', padding: '6px 12px', border: '1px solid #cfe2d8' }}>
                              <div style={{ fontWeight: 'bold', color: '#2a6b58', fontSize: '16px' }}>{feed.avgDailyBags.toFixed(2)}</div>
                              <div style={{ fontSize: '10px', color: '#888' }}>{feed.unit}/يوم</div>
                            </div>
                          )}
                        </div>

                        {!hasEnoughData ? (
                          <div style={{ background: '#f9f9f9', borderRadius: '8px', padding: '10px', textAlign: 'center', color: '#aaa', fontSize: '12px' }}>
                            يحتاج عمليتي شراء على الأقل لحساب الاستهلاك الفعلي
                          </div>
                        ) : (
                          <>
                            {/* نقطة الارتكاز */}
                            <div style={{ background: feed.anchorType === 'manual' ? '#f0f4ff' : '#fef9e7', borderRadius: '8px', padding: '8px 12px', marginBottom: '10px', border: `1px solid ${feed.anchorType === 'manual' ? '#c5cae9' : '#f0e68c'}`, fontSize: '12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '5px' }}>
                              <span style={{ color: '#555' }}>
                                {feed.anchorType === 'manual' ? '📍 نقطة بداية: تحديث يدوي' : '🛒 نقطة بداية: آخر شراء'}
                                <span style={{ color: '#888', marginRight: '6px', fontSize: '11px' }}>{new Date(feed.anchorDate).toLocaleDateString('en-GB')}</span>
                              </span>
                              <span style={{ fontWeight: 'bold', color: feed.anchorType === 'manual' ? '#2471a3' : '#b7950b' }}>
                                {feed.anchorQty?.toFixed(1)} {feed.unit} → المخزون الحالي المقدّر: <strong style={{ color: feed.currentStock <= 3 ? '#e74c3c' : '#27ae60' }}>{feed.currentStock} {feed.unit}</strong>
                              </span>
                            </div>

                            {/* مقارنة المخزون الفعلي */}
                            <div style={{ background: '#f0f4ff', borderRadius: '8px', padding: '10px 13px', marginBottom: '10px', border: '1px solid #c5cae9', display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                              <span style={{ fontSize: '12px', color: '#2471a3', fontWeight: 'bold', whiteSpace: 'nowrap' }}>📦 المتبقي الفعلي الآن:</span>
                              <input
                                type="number" min="0" step="0.5"
                                placeholder={`أدخل العدد الفعلي (${feed.unit})`}
                                id={`actual-stock-${feed.id}`}
                                style={{ flex: 1, minWidth: '120px', padding: '7px 10px', border: '2px solid #c5cae9', borderRadius: '6px', fontSize: '13px', fontWeight: 'bold', textAlign: 'center' }}
                                onChange={e => {
                                  const val = parseFloat(e.target.value);
                                  const diff = val - feed.currentStock;
                                  const el = document.getElementById(`stock-diff-${feed.id}`);
                                  if (el && !isNaN(val)) {
                                    el.textContent = diff > 0 ? `+${diff.toFixed(1)} أكثر من المتوقع` : diff < 0 ? `${diff.toFixed(1)} أقل من المتوقع` : 'مطابق للتوقع ✅';
                                    el.style.color = diff > 0 ? '#27ae60' : diff < 0 ? '#e74c3c' : '#27ae60';
                                  }
                                }}
                              />
                              <span style={{ fontSize: '12px', color: '#888' }}>{feed.unit}</span>
                              <span id={`stock-diff-${feed.id}`} style={{ fontSize: '12px', fontWeight: 'bold', minWidth: '140px' }}></span>
                            </div>

                            {/* إحصائيات */}
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(100px,1fr))', gap: '7px', marginBottom: '10px' }}>
                              <div style={{ background: '#eef5f1', borderRadius: '7px', padding: '8px', textAlign: 'center' }}>
                                <div style={{ fontWeight: 'bold', color: '#2a6b58', fontSize: '14px' }}>{feed.avgDailyBags?.toFixed(2)}</div>
                                <div style={{ fontSize: '10px', color: '#888' }}>{feed.unit}/يوم</div>
                              </div>
                              <div style={{ background: '#eef5f1', borderRadius: '7px', padding: '8px', textAlign: 'center' }}>
                                <div style={{ fontWeight: 'bold', color: '#e67e22', fontSize: '14px' }}>{feed.avgDailyKg?.toFixed(2)}</div>
                                <div style={{ fontSize: '10px', color: '#888' }}>كجم/يوم</div>
                              </div>
                              {feed.daysUntilNext !== null && (
                                <div style={{ background: feed.needsAlert ? '#fff3e0' : '#d5f5e3', borderRadius: '7px', padding: '8px', textAlign: 'center', border: `1px solid ${barColor}` }}>
                                  <div style={{ fontWeight: 'bold', color: barColor, fontSize: '14px' }}>{feed.daysUntilNext} يوم</div>
                                  <div style={{ fontSize: '10px', color: '#888' }}>المتبقي</div>
                                </div>
                              )}
                              {feed.weeklyCost && <div style={{ background: '#eef5f1', borderRadius: '7px', padding: '8px', textAlign: 'center' }}><div style={{ fontWeight: 'bold', color: '#c0392b', fontSize: '14px' }}>{feed.weeklyCost.toFixed(0)} ر</div><div style={{ fontSize: '10px', color: '#888' }}>أسبوعي</div></div>}
                              {feed.monthlyCost && <div style={{ background: '#eef5f1', borderRadius: '7px', padding: '8px', textAlign: 'center' }}><div style={{ fontWeight: 'bold', color: '#c0392b', fontSize: '14px' }}>{feed.monthlyCost.toFixed(0)} ر</div><div style={{ fontSize: '10px', color: '#888' }}>شهري</div></div>}
                              {feed.yearlyCost && <div style={{ background: '#eef5f1', borderRadius: '7px', padding: '8px', textAlign: 'center' }}><div style={{ fontWeight: 'bold', color: '#c0392b', fontSize: '14px' }}>{feed.yearlyCost.toFixed(0)} ر</div><div style={{ fontSize: '10px', color: '#888' }}>سنوي</div></div>}
                            </div>

                            {/* شريط المتبقي */}
                            {pct !== null && (
                              <div style={{ marginBottom: '10px' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: '#888', marginBottom: '3px' }}>
                                  <span>المتبقي من الدورة الحالية</span>
                                  <span style={{ color: barColor, fontWeight: 'bold' }}>{pct}%</span>
                                </div>
                                <div style={{ height: '8px', background: '#eee', borderRadius: '4px' }}>
                                  <div style={{ height: '100%', width: `${pct}%`, background: barColor, borderRadius: '4px', transition: 'width 0.3s' }} />
                                </div>
                              </div>
                            )}

                            {/* التوقع القادم */}
                            {feed.nextPurchaseEstimate && (
                              <div style={{ background: feed.needsAlert ? '#fff3e0' : '#f0f9f6', borderRadius: '8px', padding: '9px 12px', marginBottom: '10px', border: `1px solid ${feed.needsAlert ? '#e67e22' : '#a9dfbf'}`, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '6px' }}>
                                <span style={{ fontSize: '12px', color: '#555' }}>📅 الشراء القادم المتوقع:</span>
                                <span style={{ fontWeight: 'bold', color: feed.needsAlert ? '#e67e22' : '#27ae60', fontSize: '13px' }}>
                                  {new Date(feed.nextPurchaseEstimate).toLocaleDateString('en-GB')}
                                  <span style={{ fontSize: '11px', color: '#888', marginRight: '6px' }}>({feed.daysUntilNext} يوم)</span>
                                </span>
                              </div>
                            )}

                            {/* جدول الفترات المحسوبة */}
                            <div style={{ borderRadius: '8px', overflow: 'hidden', border: '1px solid #eee' }}>
                              <div style={{ background: '#f9f3e8', padding: '7px 12px', fontSize: '11px', fontWeight: 'bold', color: '#2a6b58' }}>📋 تفاصيل الفترات المحسوبة</div>
                              {feed.intervals.map((iv, i) => (
                                <div key={i} style={{ padding: '7px 12px', borderBottom: '1px solid #f5f5f5', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '4px', background: i % 2 === 0 ? 'white' : '#faf8f5', fontSize: '12px' }}>
                                  <span style={{ color: '#888' }}>{new Date(iv.from).toLocaleDateString('en-GB')} ← {new Date(iv.to).toLocaleDateString('en-GB')}</span>
                                  <div style={{ display: 'flex', gap: '12px' }}>
                                    <span>{iv.qty} {feed.unit} / {iv.days} يوم</span>
                                    <span style={{ fontWeight: 'bold', color: '#2a6b58' }}>{iv.dailyBags.toFixed(2)} {feed.unit}/يوم</span>
                                  </div>
                                </div>
                              ))}
                              {/* آخر شراء */}
                              <div style={{ padding: '7px 12px', background: '#fef9e7', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '4px', fontSize: '12px', borderTop: '1px solid #f0e68c' }}>
                                <span style={{ color: '#b7950b', fontWeight: 'bold' }}>⛽ آخر شراء: {new Date(feed.lastPurchaseDate).toLocaleDateString('en-GB')}</span>
                                <span style={{ color: '#888' }}>{feed.lastPurchaseQty} {feed.unit} — مضى {feed.daysFromLastPurchase} يوم</span>
                              </div>
                            </div>
                          </>
                        )}
                      </div>
                    );
                  })}

                  {/* ملخص تكاليف ذكي */}
                  {smartConsumption.some(f => f.monthlyCost) && (
                    <div style={{ background: 'linear-gradient(135deg, #2a6b58, #14352c)', borderRadius: '10px', padding: '14px', color: 'white', marginTop: '5px' }}>
                      <div style={{ fontSize: '13px', opacity: 0.9, marginBottom: '10px', fontWeight: 'bold' }}>💰 إجمالي تكاليف الأعلاف (حساب ذكي)</div>
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: '8px' }}>
                        {[
                          { label: 'أسبوعي', val: smartConsumption.reduce((s, f) => s + (f.weeklyCost || 0), 0) },
                          { label: 'شهري', val: smartConsumption.reduce((s, f) => s + (f.monthlyCost || 0), 0) },
                          { label: 'سنوي', val: smartConsumption.reduce((s, f) => s + (f.yearlyCost || 0), 0) },
                        ].map(s => (
                          <div key={s.label} style={{ background: 'rgba(255,255,255,0.15)', borderRadius: '8px', padding: '8px', textAlign: 'center' }}>
                            <div style={{ fontWeight: 'bold', fontSize: '15px' }}>{s.val.toFixed(0)} ر</div>
                            <div style={{ fontSize: '10px', opacity: 0.8 }}>{s.label}</div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* ===== تبويب تحديث المخزون ===== */}
              {feedTab === 'stockupdate' && (
                <div>
                  {/* قسم 1: تحديث يدوي بتاريخ زيارة */}
                  <div style={{ background: '#f0f4ff', borderRadius: '10px', padding: '14px', marginBottom: '15px', border: '1px solid #c5cae9' }}>
                    <div style={{ fontWeight: 'bold', color: '#2471a3', fontSize: '13px', marginBottom: '8px' }}>📍 تحديث المخزون عند الزيارة</div>
                    <div style={{ fontSize: '12px', color: '#555', marginBottom: '10px', lineHeight: 1.7 }}>
                      زرت المزرعة وعددت الأكياس؟ سجّل هنا الكمية الفعلية لكل علف — الحساب الذكي سيستخدمه كنقطة بداية أدق.
                    </div>

                    {showManualUpdate ? (
                      <div style={{ background: 'white', borderRadius: '8px', padding: '12px', border: '1px solid #c5cae9' }}>
                        <div style={{ fontSize: '13px', fontWeight: 'bold', color: '#2471a3', marginBottom: '10px' }}>
                          {editManualUpdateId ? '✏️ تعديل التحديث' : '📍 تسجيل مخزون جديد'}
                        </div>
                        <div style={{ marginBottom: '10px' }}>
                          <label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '4px', color: '#2471a3' }}>📅 تاريخ الزيارة</label>
                          <input type="date" value={manualUpdateDate} onChange={e => setManualUpdateDate(e.target.value)} style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px', width: '100%', fontSize: '13px' }} />
                        </div>
                        <div style={{ fontSize: '12px', fontWeight: 'bold', color: '#555', marginBottom: '8px' }}>أدخل الكمية الموجودة فعلياً (الأكياس/الوحدات):</div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '7px', marginBottom: '12px' }}>
                          {feeds.map(feed => (
                            <div key={feed.id} style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                              <span style={{ flex: 1, fontSize: '13px', color: '#333', fontWeight: 'bold' }}>🌾 {feed.name}</span>
                              <input
                                type="number" min="0" step="0.5"
                                placeholder={`${feed.unit}`}
                                value={manualUpdateValues[feed.id] ?? ''}
                                onChange={e => setManualUpdateValues(p => ({ ...p, [feed.id]: e.target.value }))}
                                style={{ width: '90px', padding: '7px', border: '1px solid #ddd', borderRadius: '6px', fontSize: '13px', textAlign: 'center' }}
                              />
                              <span style={{ fontSize: '11px', color: '#888', width: '40px' }}>{feed.unit}</span>
                            </div>
                          ))}
                        </div>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                          <button onClick={handleSaveManualUpdate} style={{ background: '#2471a3', color: 'white', border: 'none', padding: '9px', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold', fontSize: '13px' }}>✓ حفظ</button>
                          <button onClick={() => { setShowManualUpdate(false); setManualUpdateValues({}); setEditManualUpdateId(null); }} style={{ background: '#ddd', border: 'none', padding: '9px', borderRadius: '6px', cursor: 'pointer' }}>إلغاء</button>
                        </div>
                      </div>
                    ) : (
                      <button onClick={() => { setShowManualUpdate(true); setManualUpdateDate(new Date().toISOString().split('T')[0]); setEditManualUpdateId(null); setManualUpdateValues({}); }} style={{ width: '100%', padding: '10px', background: '#2471a3', color: 'white', border: 'none', borderRadius: '7px', cursor: 'pointer', fontWeight: 'bold', fontSize: '13px' }}>
                        📍 تسجيل مخزون الزيارة الحالية
                      </button>
                    )}

                    {/* سجل التحديثات اليدوية */}
                    {manualStockUpdates.length > 0 && (
                      <div style={{ marginTop: '12px' }}>
                        <div style={{ fontSize: '12px', fontWeight: 'bold', color: '#555', marginBottom: '6px' }}>📋 آخر التحديثات اليدوية:</div>
                        {[...manualStockUpdates].sort((a,b) => new Date(b.date)-new Date(a.date)).slice(0,5).map(upd => (
                          <div key={upd.id} style={{ background: 'white', borderRadius: '7px', padding: '7px 10px', marginBottom: '5px', border: '1px solid #e0e0e0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '5px' }}>
                            <div style={{ flex: 1 }}>
                              <span style={{ fontWeight: 'bold', fontSize: '12px', color: '#2471a3' }}>📅 {new Date(upd.date).toLocaleDateString('en-GB')}</span>
                              <span style={{ fontSize: '11px', color: '#888', marginRight: '8px' }}>
                                {Object.entries(upd.values || {}).filter(([,v]) => v !== '').map(([fid, qty]) => {
                                  const f = feeds.find(x => x.id === fid);
                                  return f ? `${f.name}: ${qty} ${f.unit}` : '';
                                }).filter(Boolean).join(' · ')}
                              </span>
                            </div>
                            <div style={{ display: 'flex', gap: '5px' }}>
                              <button onClick={() => {
                                setManualUpdateDate(upd.date);
                                setManualUpdateValues({ ...upd.values });
                                setEditManualUpdateId(upd.id);
                                setShowManualUpdate(true);
                              }} style={{ background: '#f0f4ff', border: '1px solid #2471a3', color: '#2471a3', borderRadius: '4px', padding: '2px 7px', cursor: 'pointer', fontSize: '11px' }}>✏️</button>
                              <button onClick={() => { if (window.confirm('حذف هذا التحديث؟')) saveManualStockUpdates(manualStockUpdates.filter(u => u.id !== upd.id)); }} style={{ background: '#fff0f0', border: '1px solid #e74c3c', color: '#e74c3c', borderRadius: '4px', padding: '2px 7px', cursor: 'pointer', fontSize: '11px' }}>🗑️</button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* قسم 2: ربط المتبقي بالمشتريات */}
                  <div style={{ background: '#fef9e7', borderRadius: '10px', padding: '13px 15px', border: '1px solid #f0e68c' }}>
                    <div style={{ fontWeight: 'bold', color: '#b7950b', fontSize: '13px', marginBottom: '8px' }}>🛒 متبقي الشراء السابق عند شراء جديد</div>
                    <div style={{ fontSize: '12px', color: '#555', marginBottom: '10px', lineHeight: 1.7 }}>
                      اشتريت قبل النفاد؟ سجّل كم كان متبقياً من الشراء السابق يوم الشراء الجديد.
                    </div>
                    {feeds.map(feed => {
                      const purchases = [...feedPurchases.filter(p => p.feedId === feed.id)].sort((a,b) => new Date(b.date)-new Date(a.date));
                      const lastPurchase = purchases[0];
                      if (!lastPurchase) return null;
                      const hasRemaining = lastPurchase.remainingFromPrev !== undefined && lastPurchase.remainingFromPrev !== '';
                      return (
                        <div key={feed.id} style={{ background: 'white', border: `1.5px solid ${hasRemaining ? '#27ae60' : '#f0e68c'}`, borderRadius: '8px', padding: '10px 12px', marginBottom: '8px' }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '5px', marginBottom: '7px' }}>
                            <div>
                              <span style={{ fontWeight: 'bold', fontSize: '13px', color: '#14352c' }}>🌾 {feed.name}</span>
                              <span style={{ fontSize: '11px', color: '#888', marginRight: '8px' }}>آخر شراء: {new Date(lastPurchase.date).toLocaleDateString('en-GB')} — {lastPurchase.qty} {feed.unit}</span>
                            </div>
                            {hasRemaining
                              ? <span style={{ background: '#d5f5e3', color: '#27ae60', fontSize: '11px', padding: '2px 7px', borderRadius: '5px', fontWeight: 'bold' }}>✅ {lastPurchase.remainingFromPrev} {feed.unit}</span>
                              : <span style={{ background: '#fef9e7', color: '#b7950b', fontSize: '11px', padding: '2px 7px', borderRadius: '5px' }}>⏳ لم يُحدَّث</span>
                            }
                          </div>
                          <div style={{ display: 'flex', gap: '7px' }}>
                            <input type="number" min="0" step="0.5" defaultValue={hasRemaining ? lastPurchase.remainingFromPrev : ''} placeholder="0 أو اكتب الكمية المتبقية..." style={{ padding: '7px', border: '1px solid #f0e68c', borderRadius: '5px', flex: 1, fontSize: '13px' }} id={`remaining-${feed.id}`} />
                            <button onClick={() => {
                              const val = document.getElementById(`remaining-${feed.id}`)?.value;
                              if (val === '' || val === undefined) { alert('أدخل القيمة'); return; }
                              const updated = feedPurchases.map(p => p.id === lastPurchase.id ? { ...p, remainingFromPrev: parseFloat(val) } : p);
                              saveFeedPurchases(updated);
                            }} style={{ background: '#b7950b', color: 'white', border: 'none', padding: '7px 12px', borderRadius: '5px', cursor: 'pointer', fontWeight: 'bold', fontSize: '12px', whiteSpace: 'nowrap' }}>✓ حفظ</button>
                          </div>
                        </div>
                      );
                    })}
                    {feeds.length === 0 && <div style={{ textAlign: 'center', padding: '20px', color: '#bbb', fontSize: '12px' }}>أضف أنواع علف أولاً</div>}
                    {feeds.length > 0 && feedPurchases.length === 0 && <div style={{ textAlign: 'center', padding: '20px', color: '#bbb', fontSize: '12px' }}>سجّل مشتريات أولاً لتظهر هنا</div>}
                  </div>
                </div>
              )}
            </div>

            <div style={{ padding: '13px 20px', borderTop: '1px solid #eee' }}>
              <button onClick={() => setShowFeedSystem(false)} style={{ width: '100%', background: '#2a6b58', color: 'white', border: 'none', padding: '11px', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold', fontSize: '14px' }}>إغلاق</button>
            </div>
          </div>
        </div>
      )}

      {/* ===== Modal مراقبة المواطير ===== */}
      {showPumpSystem && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.7)', display: 'flex', justifyContent: 'center', alignItems: 'flex-start', zIndex: 1000, padding: '15px', overflowY: 'auto' }} onClick={() => setShowPumpSystem(false)}>
          <div style={{ background: 'white', borderRadius: '14px', maxWidth: '760px', width: '100%', marginTop: '15px', overflow: 'hidden', boxShadow: '0 10px 40px rgba(0,0,0,0.4)' }} onClick={e => e.stopPropagation()}>

            {/* Header */}
            <div style={{ background: 'linear-gradient(135deg, #1c2833, #2c3e50)', padding: '18px 22px', color: 'white', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <h2 style={{ margin: 0, fontSize: '18px' }}>⚙️ مراقبة المواطير المائية</h2>
                <p style={{ margin: '4px 0 0', fontSize: '12px', opacity: 0.8 }}>صيانة الزيت · البواجي · العمر الافتراضي · تقييم الماركات</p>
              </div>
              {pumps.some(p => { const r = pumpRemainingDays(p.purchaseDate, p.lifespan); return r !== null && r <= 180; }) && (
                <div style={{ background: '#e74c3c', borderRadius: '8px', padding: '6px 12px', fontSize: '12px', fontWeight: 'bold' }}>⚠️ ماطور يقترب من نهايته</div>
              )}
            </div>

            {/* التبويبات */}
            <div style={{ display: 'flex', borderBottom: '2px solid #eee', background: '#f5f6fa' }}>
              {[
                { key: 'pumps', label: '⚙️ المواطير' },
                { key: 'oil', label: '🛢️ الزيت والصيانة' },
                { key: 'spark', label: '⚡ البواجي' },
                { key: 'brands', label: '⭐ تقييم الماركات' },
                { key: 'petrol', label: '⛽ البنزين' },
                { key: 'pumpmaint', label: '🔧 الصيانة' },
              ].map(tab => (
                <button key={tab.key} onClick={() => setPumpTab(tab.key)} style={{ flex: 1, padding: '10px 4px', background: pumpTab === tab.key ? 'white' : 'transparent', border: 'none', borderBottom: pumpTab === tab.key ? '3px solid #2c3e50' : '3px solid transparent', cursor: 'pointer', fontWeight: pumpTab === tab.key ? 'bold' : 'normal', color: pumpTab === tab.key ? '#1c2833' : '#888', fontSize: isMobile ? '10px' : '12px' }}>
                  {tab.label}
                </button>
              ))}
            </div>

            <div style={{ maxHeight: '560px', overflowY: 'auto', padding: '15px 20px' }}>

              {/* ===== تبويب المواطير ===== */}
              {pumpTab === 'pumps' && (
                <div>
                  {/* إجمالي تكاليف كل المواطير */}
                  {pumps.length > 0 && (() => {
                    const totalPumpValue = pumps.reduce((s, p) => s + (parseFloat(p.purchaseValue) || 0), 0);
                    const totalOil = pumps.reduce((s, p) => s + (p.oilChangeHistory || []).reduce((x, h) => x + (parseFloat(h.cost) || 0), 0), 0);
                    const totalSpark = pumps.reduce((s, p) => s + (p.sparkHistory || []).reduce((x, h) => x + (parseFloat(h.cost) || 0), 0), 0);
                    const grandTotal = totalPumpValue + totalOil + totalSpark;
                    if (grandTotal === 0) return null;
                    return (
                      <div style={{ background: 'linear-gradient(135deg, #1c2833, #2c3e50)', borderRadius: '10px', padding: '14px', marginBottom: '15px', color: 'white' }}>
                        <div style={{ fontWeight: 'bold', fontSize: '13px', marginBottom: '10px', opacity: 0.9 }}>💵 إجمالي تكاليف المواطير</div>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(110px,1fr))', gap: '8px' }}>
                          {totalPumpValue > 0 && <div style={{ background: 'rgba(255,255,255,0.1)', borderRadius: '8px', padding: '8px', textAlign: 'center' }}><div style={{ fontWeight: 'bold', fontSize: '15px' }}>{totalPumpValue.toLocaleString()}</div><div style={{ fontSize: '11px', opacity: 0.7 }}>ريال — قيمة الشراء</div></div>}
                          {totalOil > 0 && <div style={{ background: 'rgba(255,255,255,0.1)', borderRadius: '8px', padding: '8px', textAlign: 'center' }}><div style={{ fontWeight: 'bold', fontSize: '15px', color: '#f39c12' }}>{totalOil.toLocaleString()}</div><div style={{ fontSize: '11px', opacity: 0.7 }}>ريال — الزيت</div></div>}
                          {totalSpark > 0 && <div style={{ background: 'rgba(255,255,255,0.1)', borderRadius: '8px', padding: '8px', textAlign: 'center' }}><div style={{ fontWeight: 'bold', fontSize: '15px', color: '#f1c40f' }}>{totalSpark.toLocaleString()}</div><div style={{ fontSize: '11px', opacity: 0.7 }}>ريال — البواجي</div></div>}
                          <div style={{ background: 'rgba(255,255,255,0.2)', borderRadius: '8px', padding: '8px', textAlign: 'center', border: '1px solid rgba(255,255,255,0.3)' }}><div style={{ fontWeight: 'bold', fontSize: '16px', color: '#2ecc71' }}>{grandTotal.toLocaleString()}</div><div style={{ fontSize: '11px', opacity: 0.8 }}>ريال — الإجمالي الكلي</div></div>
                        </div>
                      </div>
                    );
                  })()}
                  {pumps.length === 0 && !showAddPump && (
                    <div style={{ textAlign: 'center', padding: '30px', color: '#bbb' }}>
                      <div style={{ fontSize: '40px', marginBottom: '10px' }}>⚙️</div>
                      <div>لا يوجد مواطير مسجلة — أضف ماطورك الأول</div>
                    </div>
                  )}

                  {/* بطاقة كل ماطور */}
                  {pumps.map(pump => {
                    const remaining = pumpRemainingDays(pump.purchaseDate, pump.lifespan);
                    const oil = oilStatus(pump);
                    const pct = remaining !== null ? Math.round((remaining / pump.lifespan) * 100) : null;
                    const lifeColor = pct === null ? '#bbb' : pct > 50 ? '#27ae60' : pct > 25 ? '#e67e22' : '#e74c3c';
                    const elapsed = pump.purchaseDate ? Math.floor((new Date() - new Date(pump.purchaseDate)) / (1000 * 60 * 60 * 24)) : 0;
                    const years = Math.floor(elapsed / 365);
                    const months = Math.floor((elapsed % 365) / 30);
                    const oilReq = oilRequired(pump);

                    return (
                      <div key={pump.id} style={{ background: pump.status === 'backup' ? '#f0f4ff' : '#f9fff9', border: `2px solid ${pump.status === 'active' ? '#27ae60' : pump.status === 'backup' ? '#2471a3' : '#e74c3c'}`, borderRadius: '12px', padding: '15px', marginBottom: '15px' }}>
                        {/* رأس البطاقة */}
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '12px', flexWrap: 'wrap', gap: '8px' }}>
                          <div>
                            <div style={{ fontWeight: 'bold', fontSize: '16px', color: '#1c2833', display: 'flex', alignItems: 'center', gap: '8px' }}>
                              ⚙️ {pump.name}
                              <span style={{ fontSize: '11px', padding: '2px 8px', borderRadius: '8px', fontWeight: 'bold', background: pump.status === 'active' ? '#d5f5e3' : pump.status === 'backup' ? '#d6eaf8' : '#fadbd8', color: pump.status === 'active' ? '#27ae60' : pump.status === 'backup' ? '#2471a3' : '#e74c3c' }}>
                                {pump.status === 'active' ? '✅ رئيسي' : pump.status === 'backup' ? '🔵 احتياطي' : '🔴 متوقف'}
                              </span>
                            </div>
                            {pump.brand && <div style={{ fontSize: '12px', color: '#888', marginTop: '3px' }}>الماركة: {pump.brand}</div>}
                          </div>
                          <div style={{ display: 'flex', gap: '6px' }}>
                            <button onClick={() => { setSelectedPumpId(pump.id); setPumpTab('oil'); }} style={{ background: '#fff3e0', border: '1px solid #e67e22', color: '#e67e22', borderRadius: '6px', padding: '5px 8px', cursor: 'pointer', fontSize: '11px', fontWeight: 'bold' }}>🛢️ زيت</button>
                            <button onClick={() => { setSelectedPumpId(pump.id); setPumpTab('spark'); }} style={{ background: '#fff9e6', border: '1px solid #d4ac0d', color: '#b7950b', borderRadius: '6px', padding: '5px 8px', cursor: 'pointer', fontSize: '11px', fontWeight: 'bold' }}>⚡ بوجي</button>
                            <button onClick={() => { setPumpForm({ name: pump.name, brand: pump.brand || '', purchaseDate: pump.purchaseDate || '', lifespan: pump.lifespan, purchaseValue: pump.purchaseValue || '', status: pump.status, notes: pump.notes || '', oilType: pump.oilType || '', oilCapacity: pump.oilCapacity || '', oilInterval: pump.oilInterval || 14 }); setEditPumpId(pump.id); setShowAddPump(true); }} style={{ background: '#f0f9f6', border: '1px solid #117a65', color: '#117a65', borderRadius: '6px', padding: '5px 8px', cursor: 'pointer', fontSize: '13px' }}>✏️</button>
                            <button onClick={() => { if (window.confirm(`حذف ماطور "${pump.name}"؟`)) savePumps(pumps.filter(p => p.id !== pump.id)); }} style={{ background: '#fff0f0', border: '1px solid #e74c3c', color: '#e74c3c', borderRadius: '6px', padding: '5px 8px', cursor: 'pointer', fontSize: '13px' }}>🗑️</button>
                          </div>
                        </div>

                        {/* العمر الافتراضي */}
                        {pump.purchaseDate && (
                          <div style={{ marginBottom: '12px' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', marginBottom: '5px' }}>
                              <span style={{ color: '#666' }}>⏳ العمر الافتراضي ({(pump.lifespan / 365).toFixed(1)} سنة)</span>
                              <span style={{ fontWeight: 'bold', color: lifeColor }}>
                                {remaining === 0 ? '⚠️ انتهى العمر الافتراضي!' : `باقي ${remaining} يوم (${Math.floor(remaining/30)} شهر)`}
                              </span>
                            </div>
                            <div style={{ height: '10px', background: '#eee', borderRadius: '5px', overflow: 'hidden' }}>
                              <div style={{ height: '100%', width: `${pct}%`, background: lifeColor, borderRadius: '5px', transition: 'width 0.3s' }} />
                            </div>
                            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: '#aaa', marginTop: '3px' }}>
                              <span>اشتري: {new Date(pump.purchaseDate).toLocaleDateString('en-GB')}</span>
                              <span>عمره الحالي: {years > 0 ? `${years} سنة ` : ''}{months > 0 ? `${months} شهر` : ''}</span>
                              <span>ينتهي: {new Date(new Date(pump.purchaseDate).getTime() + pump.lifespan * 86400000).toLocaleDateString('en-GB')}</span>
                            </div>
                          </div>
                        )}

                        {/* حالة الزيت */}
                        <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr', gap: '8px', fontSize: '12px' }}>
                          <div style={{ background: oil.due ? '#fff3e0' : '#f9f9f9', borderRadius: '8px', padding: '8px 10px', border: oil.due ? '1px solid #e67e22' : '1px solid #eee' }}>
                            <div style={{ fontWeight: 'bold', color: '#555', marginBottom: '4px' }}>🛢️ حالة الزيت</div>
                            {oil.lastDate ? (
                              <>
                                <div>آخر تغيير: {new Date(oil.lastDate).toLocaleDateString('en-GB')} ({oil.daysAgo} يوم)</div>
                                <div style={{ color: oil.daysLeft <= 0 ? '#e74c3c' : oil.daysLeft <= 3 ? '#e67e22' : '#27ae60', fontWeight: 'bold' }}>
                                  {oil.daysLeft <= 0 ? `⚠️ متأخر ${Math.abs(oil.daysLeft)} يوم!` : `باقي ${oil.daysLeft} يوم للتغيير`}
                                </div>
                              </>
                            ) : <div style={{ color: '#bbb' }}>لم يُسجَّل تغيير زيت بعد</div>}
                            {pump.oilType && <div style={{ color: '#888', marginTop: '3px' }}>النوع: {pump.oilType}</div>}
                          </div>
                          {oilReq && (
                            <div style={{ background: '#f0f4ff', borderRadius: '8px', padding: '8px 10px', border: '1px solid #d6eaf8' }}>
                              <div style={{ fontWeight: 'bold', color: '#2471a3', marginBottom: '4px' }}>🧮 احتساب الزيت</div>
                              <div>السعة: {oilReq.capacity} لتر</div>
                              <div>كل تغيير: {oilReq.capacity} لتر ({oilReq.weeksInterval} أسبوع)</div>
                              <div style={{ color: '#2471a3' }}>علبة 2L → تكفي {(2 / oilReq.capacity).toFixed(1)} مرة</div>
                            </div>
                          )}
                        </div>

                        {/* آخر بوجي */}
                        {(pump.sparkHistory || []).length > 0 && (
                          <div style={{ marginTop: '8px', background: '#fffbf0', borderRadius: '8px', padding: '8px 10px', fontSize: '12px', border: '1px solid #f0e68c' }}>
                            ⚡ آخر تغيير بوجي: {new Date([...pump.sparkHistory].sort((a, b) => new Date(b.date) - new Date(a.date))[0].date).toLocaleDateString('en-GB')}
                            {' · '}الماركة: {[...pump.sparkHistory].sort((a, b) => new Date(b.date) - new Date(a.date))[0].brand || 'غير محدد'}
                          </div>
                        )}

                        {pump.notes && <div style={{ marginTop: '8px', fontSize: '12px', color: '#888', background: '#f9f9f9', padding: '6px 10px', borderRadius: '6px' }}>📝 {pump.notes}</div>}

                        {/* ملخص التكاليف */}
                        {(() => {
                          const oilCost = (pump.oilChangeHistory || []).reduce((s, h) => s + (parseFloat(h.cost) || 0), 0);
                          const sparkCost = (pump.sparkHistory || []).reduce((s, h) => s + (parseFloat(h.cost) || 0), 0);
                          const pumpValue = parseFloat(pump.purchaseValue) || 0;
                          const total = pumpValue + oilCost + sparkCost;
                          if (total === 0) return null;
                          return (
                            <div style={{ marginTop: '10px', background: '#f0f4ff', borderRadius: '8px', padding: '10px 13px', border: '1px solid #d6eaf8' }}>
                              <div style={{ fontWeight: 'bold', fontSize: '12px', color: '#2471a3', marginBottom: '7px' }}>💵 ملخص تكاليف {pump.name}</div>
                              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(110px,1fr))', gap: '6px', fontSize: '12px' }}>
                                {pumpValue > 0 && <div style={{ background: 'white', borderRadius: '6px', padding: '6px', textAlign: 'center' }}><div style={{ fontWeight: 'bold', color: '#1c2833' }}>{pumpValue.toLocaleString()} ر</div><div style={{ color: '#888', fontSize: '11px' }}>قيمة الشراء</div></div>}
                                {oilCost > 0 && <div style={{ background: 'white', borderRadius: '6px', padding: '6px', textAlign: 'center' }}><div style={{ fontWeight: 'bold', color: '#e67e22' }}>{oilCost.toLocaleString()} ر</div><div style={{ color: '#888', fontSize: '11px' }}>تكلفة الزيت</div></div>}
                                {sparkCost > 0 && <div style={{ background: 'white', borderRadius: '6px', padding: '6px', textAlign: 'center' }}><div style={{ fontWeight: 'bold', color: '#d4ac0d' }}>{sparkCost.toLocaleString()} ر</div><div style={{ color: '#888', fontSize: '11px' }}>تكلفة البواجي</div></div>}
                                <div style={{ background: '#2471a3', borderRadius: '6px', padding: '6px', textAlign: 'center' }}><div style={{ fontWeight: 'bold', color: 'white' }}>{total.toLocaleString()} ر</div><div style={{ color: '#d6eaf8', fontSize: '11px' }}>الإجمالي</div></div>
                              </div>
                            </div>
                          );
                        })()}
                      </div>
                    );
                  })}

                  {/* نموذج إضافة ماطور */}
                  {showAddPump ? (
                    <div style={{ background: '#f5f6fa', border: '2px solid #2c3e50', borderRadius: '10px', padding: '15px' }}>
                      <h4 style={{ color: '#1c2833', margin: '0 0 12px' }}>{editPumpId ? '✏️ تعديل ماطور' : '➕ إضافة ماطور'}</h4>
                      <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr', gap: '10px' }}>
                        <div><label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '4px' }}>اسم/رقم الماطور *</label><input value={pumpForm.name} onChange={e => setPumpForm(p => ({ ...p, name: e.target.value }))} placeholder="مثال: الماطور الرئيسي" style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px', width: '100%', fontSize: '13px' }} /></div>
                        <div><label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '4px' }}>الماركة</label><input value={pumpForm.brand} onChange={e => setPumpForm(p => ({ ...p, brand: e.target.value }))} placeholder="مثال: Honda, Yamaha" style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px', width: '100%', fontSize: '13px' }} /></div>
                        <div><label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '4px' }}>📅 تاريخ الشراء</label><input type="date" value={pumpForm.purchaseDate} onChange={e => setPumpForm(p => ({ ...p, purchaseDate: e.target.value }))} style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px', width: '100%', fontSize: '13px' }} /></div>
                        <div><label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '4px' }}>💰 قيمة شراء الماطور (ريال)</label><input type="number" min="0" value={pumpForm.purchaseValue} onChange={e => setPumpForm(p => ({ ...p, purchaseValue: e.target.value }))} placeholder="مثال: 1500" style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px', width: '100%', fontSize: '13px' }} /></div>
                        <div><label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '4px' }}>العمر الافتراضي (يوم)</label>
                          <select value={pumpForm.lifespan} onChange={e => setPumpForm(p => ({ ...p, lifespan: parseInt(e.target.value) }))} style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px', width: '100%', fontSize: '13px' }}>
                            <option value={365}>سنة (365 يوم)</option>
                            <option value={730}>سنتان (730 يوم)</option>
                            <option value={1095}>3 سنوات</option>
                            <option value={1460}>4 سنوات</option>
                            <option value={1825}>5 سنوات</option>
                          </select>
                        </div>
                        <div><label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '4px' }}>الحالة</label>
                          <select value={pumpForm.status} onChange={e => setPumpForm(p => ({ ...p, status: e.target.value }))} style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px', width: '100%', fontSize: '13px' }}>
                            <option value="active">✅ رئيسي (يعمل)</option>
                            <option value="backup">🔵 احتياطي</option>
                            <option value="stopped">🔴 متوقف</option>
                          </select>
                        </div>
                        <div><label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '4px' }}>نوع الزيت</label><input value={pumpForm.oilType} onChange={e => setPumpForm(p => ({ ...p, oilType: e.target.value }))} placeholder="مثال: 10W-40, SAE 30" style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px', width: '100%', fontSize: '13px' }} /></div>
                        <div><label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '4px' }}>سعة الزيت (لتر)</label><input type="number" min="0" step="0.1" value={pumpForm.oilCapacity} onChange={e => setPumpForm(p => ({ ...p, oilCapacity: e.target.value }))} placeholder="مثال: 0.3" style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px', width: '100%', fontSize: '13px' }} /></div>
                        <div><label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '4px' }}>فترة تغيير الزيت (يوم)</label>
                          <select value={pumpForm.oilInterval} onChange={e => setPumpForm(p => ({ ...p, oilInterval: parseInt(e.target.value) }))} style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px', width: '100%', fontSize: '13px' }}>
                            <option value={7}>كل أسبوع</option>
                            <option value={14}>كل أسبوعين</option>
                            <option value={21}>كل 3 أسابيع</option>
                            <option value={30}>كل شهر</option>
                            <option value={60}>كل شهرين</option>
                          </select>
                        </div>
                        <div style={{ gridColumn: isMobile ? '1' : '1 / -1' }}><label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '4px' }}>📝 ملاحظات</label><input value={pumpForm.notes} onChange={e => setPumpForm(p => ({ ...p, notes: e.target.value }))} placeholder="أي ملاحظات..." style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px', width: '100%', fontSize: '13px' }} /></div>
                      </div>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginTop: '12px' }}>
                        <button onClick={handleSavePump} style={{ background: '#1c2833', color: 'white', border: 'none', padding: '10px', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold' }}>✓ حفظ</button>
                        <button onClick={() => { setShowAddPump(false); setEditPumpId(null); }} style={{ background: '#ddd', border: 'none', padding: '10px', borderRadius: '6px', cursor: 'pointer' }}>إلغاء</button>
                      </div>
                    </div>
                  ) : (
                    <button onClick={() => setShowAddPump(true)} style={{ width: '100%', padding: '11px', background: '#2c3e50', color: 'white', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold', fontSize: '13px', marginTop: '10px' }}>➕ إضافة ماطور</button>
                  )}
                </div>
              )}

              {/* ===== تبويب الزيت والصيانة ===== */}
              {pumpTab === 'oil' && (
                <div>
                  {/* اختيار الماطور */}
                  <div style={{ marginBottom: '15px' }}>
                    <label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '5px' }}>اختر الماطور:</label>
                    <select value={selectedPumpId || ''} onChange={e => setSelectedPumpId(e.target.value)} style={{ padding: '9px', border: '1px solid #ddd', borderRadius: '6px', width: '100%', fontSize: '13px' }}>
                      <option value="">— اختر —</option>
                      {pumps.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                    </select>
                  </div>

                  {selectedPumpId && (() => {
                    const pump = pumps.find(p => p.id === selectedPumpId);
                    if (!pump) return null;
                    const history = [...(pump.oilChangeHistory || [])].sort((a, b) => new Date(b.date) - new Date(a.date));
                    const oil = oilStatus(pump);
                    const oilReq = oilRequired(pump);
                    return (
                      <div>
                        {/* معلومات الزيت */}
                        {oilReq && (
                          <div style={{ background: '#fff8e1', border: '1px solid #f0e68c', borderRadius: '10px', padding: '12px', marginBottom: '15px' }}>
                            <div style={{ fontWeight: 'bold', color: '#b7950b', marginBottom: '8px' }}>🧮 حسابات الزيت — {pump.name}</div>
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px,1fr))', gap: '8px', fontSize: '12px' }}>
                              <div style={{ background: 'white', borderRadius: '6px', padding: '8px', textAlign: 'center' }}><div style={{ fontWeight: 'bold', color: '#e67e22' }}>{oilReq.capacity} L</div><div style={{ color: '#888' }}>سعة الزيت</div></div>
                              <div style={{ background: 'white', borderRadius: '6px', padding: '8px', textAlign: 'center' }}><div style={{ fontWeight: 'bold', color: '#2471a3' }}>كل {pump.oilInterval} يوم</div><div style={{ color: '#888' }}>فترة التغيير</div></div>
                              <div style={{ background: 'white', borderRadius: '6px', padding: '8px', textAlign: 'center' }}><div style={{ fontWeight: 'bold', color: '#117a65' }}>{(2 / oilReq.capacity).toFixed(1)}x</div><div style={{ color: '#888' }}>علبة 2L تكفي</div></div>
                              <div style={{ background: oil.due ? '#ffe8e8' : '#e8f8f0', borderRadius: '6px', padding: '8px', textAlign: 'center' }}><div style={{ fontWeight: 'bold', color: oil.due ? '#e74c3c' : '#27ae60' }}>{oil.daysLeft !== null ? (oil.daysLeft <= 0 ? 'متأخر!' : `${oil.daysLeft} يوم`) : '—'}</div><div style={{ color: '#888' }}>باقي للتغيير</div></div>
                            </div>
                          </div>
                        )}

                        {/* إضافة تغيير زيت */}
                        {showAddOilChange ? (
                          <div style={{ background: '#fff3e0', border: '2px solid #e67e22', borderRadius: '10px', padding: '14px', marginBottom: '15px' }}>
                            <h4 style={{ color: '#e67e22', margin: '0 0 10px' }}>🛢️ تسجيل تغيير زيت</h4>
                            <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr', gap: '10px' }}>
                              <div><label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '4px' }}>📅 التاريخ</label><input type="date" value={oilChangeForm.date} onChange={e => setOilChangeForm(p => ({ ...p, date: e.target.value }))} style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px', width: '100%', fontSize: '13px' }} /></div>
                              <div><label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '4px' }}>عدد العلب/اللترات</label><input type="number" min="0" step="0.1" value={oilChangeForm.boxes} onChange={e => setOilChangeForm(p => ({ ...p, boxes: e.target.value }))} style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px', width: '100%', fontSize: '13px' }} /></div>
                              <div><label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '4px' }}>التكلفة (ريال)</label><input type="number" min="0" value={oilChangeForm.cost} onChange={e => setOilChangeForm(p => ({ ...p, cost: e.target.value }))} style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px', width: '100%', fontSize: '13px' }} /></div>
                              <div><label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '4px' }}>ملاحظات</label><input value={oilChangeForm.notes} onChange={e => setOilChangeForm(p => ({ ...p, notes: e.target.value }))} placeholder="اختياري" style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px', width: '100%', fontSize: '13px' }} /></div>
                            </div>
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginTop: '10px' }}>
                              <button onClick={handleSaveOilChange} style={{ background: '#e67e22', color: 'white', border: 'none', padding: '10px', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold' }}>✓ حفظ</button>
                              <button onClick={() => { setShowAddOilChange(false); setEditOilId(null); setEditOilPumpId(null); setOilChangeForm({ date: new Date().toISOString().split('T')[0], boxes: 1, cost: '', notes: '' }); }} style={{ background: '#ddd', border: 'none', padding: '10px', borderRadius: '6px', cursor: 'pointer' }}>إلغاء</button>
                            </div>
                          </div>
                        ) : (
                          <button onClick={() => setShowAddOilChange(true)} style={{ width: '100%', padding: '10px', background: '#e67e22', color: 'white', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold', fontSize: '13px', marginBottom: '15px' }}>🛢️ تسجيل تغيير زيت</button>
                        )}

                        {/* سجل تغييرات الزيت */}
                        <div style={{ fontWeight: 'bold', fontSize: '13px', color: '#555', marginBottom: '8px' }}>📋 سجل تغييرات الزيت ({history.length})</div>
                        {history.length === 0 ? <div style={{ color: '#bbb', textAlign: 'center', padding: '20px' }}>لا يوجد سجلات بعد</div> : history.map((h, i) => (
                          <div key={h.id} style={{ background: i === 0 ? '#fff8e1' : 'white', border: '1px solid #eee', borderRadius: '8px', padding: '10px 13px', marginBottom: '6px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '6px' }}>
                            <div style={{ fontSize: '13px' }}>
                              <span style={{ fontWeight: 'bold' }}>{new Date(h.date).toLocaleDateString('en-GB')}</span>
                              {i === 0 && <span style={{ marginRight: '6px', fontSize: '11px', background: '#e67e22', color: 'white', padding: '1px 5px', borderRadius: '4px' }}>آخر تغيير</span>}
                              <span style={{ color: '#888', fontSize: '12px', marginRight: '8px' }}>{h.boxes} {pump.oilCapacity ? 'لتر' : 'علبة'}</span>
                              {h.cost > 0 && <span style={{ color: '#27ae60', fontSize: '12px' }}>💰 {h.cost} ر</span>}
                              {h.notes && <div style={{ fontSize: '11px', color: '#aaa', marginTop: '2px' }}>{h.notes}</div>}
                            </div>
                            <div style={{ display: 'flex', gap: '5px' }}>
                              <button onClick={() => { setOilChangeForm({ date: h.date, boxes: h.boxes, cost: h.cost||'', notes: h.notes||'' }); setEditOilId(h.id); setEditOilPumpId(selectedPumpId); setShowAddOilChange(true); }} style={{ background: '#fff8e1', border: '1px solid #e67e22', color: '#e67e22', borderRadius: '5px', padding: '3px 7px', cursor: 'pointer', fontSize: '12px' }}>✏️</button>
                              <button onClick={() => { if (window.confirm('حذف هذا السجل؟')) { const updated = pumps.map(p => p.id === selectedPumpId ? { ...p, oilChangeHistory: p.oilChangeHistory.filter(x => x.id !== h.id) } : p); savePumps(updated); } }} style={{ background: '#fff0f0', border: '1px solid #e74c3c', color: '#e74c3c', borderRadius: '5px', padding: '3px 7px', cursor: 'pointer', fontSize: '12px' }}>🗑️</button>
                            </div>
                          </div>
                        ))}
                      </div>
                    );
                  })()}
                </div>
              )}

              {/* ===== تبويب البواجي ===== */}
              {pumpTab === 'spark' && (
                <div>
                  <div style={{ marginBottom: '15px' }}>
                    <label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '5px' }}>اختر الماطور:</label>
                    <select value={selectedPumpId || ''} onChange={e => setSelectedPumpId(e.target.value)} style={{ padding: '9px', border: '1px solid #ddd', borderRadius: '6px', width: '100%', fontSize: '13px' }}>
                      <option value="">— اختر —</option>
                      {pumps.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                    </select>
                  </div>

                  {selectedPumpId && (() => {
                    const pump = pumps.find(p => p.id === selectedPumpId);
                    if (!pump) return null;
                    const history = [...(pump.sparkHistory || [])].sort((a, b) => new Date(b.date) - new Date(a.date));
                    const last = history[0];
                    const daysSince = last ? Math.floor((new Date() - new Date(last.date)) / (1000 * 60 * 60 * 24)) : null;
                    return (
                      <div>
                        {last && (
                          <div style={{ background: '#fffbf0', border: '1px solid #f0e68c', borderRadius: '10px', padding: '12px', marginBottom: '15px' }}>
                            <div style={{ fontWeight: 'bold', color: '#b7950b', marginBottom: '6px' }}>⚡ حالة البوجي — {pump.name}</div>
                            <div style={{ fontSize: '13px', color: '#555' }}>
                              آخر تغيير: <strong>{new Date(last.date).toLocaleDateString('en-GB')}</strong> ({daysSince} يوم)
                              {last.brand && <> · الماركة: <strong>{last.brand}</strong></>}
                              {last.cost > 0 && <> · التكلفة: <strong style={{ color: '#27ae60' }}>{last.cost} ر</strong></>}
                            </div>
                          </div>
                        )}

                        {showAddSpark ? (
                          <div style={{ background: '#fffbf0', border: '2px solid #d4ac0d', borderRadius: '10px', padding: '14px', marginBottom: '15px' }}>
                            <h4 style={{ color: '#b7950b', margin: '0 0 10px' }}>⚡ تسجيل تغيير بوجي</h4>
                            <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr', gap: '10px' }}>
                              <div><label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '4px' }}>📅 التاريخ</label><input type="date" value={sparkForm.date} onChange={e => setSparkForm(p => ({ ...p, date: e.target.value }))} style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px', width: '100%', fontSize: '13px' }} /></div>
                              <div><label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '4px' }}>ماركة البوجي</label><input value={sparkForm.brand} onChange={e => setSparkForm(p => ({ ...p, brand: e.target.value }))} placeholder="مثال: NGK, Bosch" style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px', width: '100%', fontSize: '13px' }} /></div>
                              <div><label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '4px' }}>التكلفة (ريال)</label><input type="number" min="0" value={sparkForm.cost} onChange={e => setSparkForm(p => ({ ...p, cost: e.target.value }))} style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px', width: '100%', fontSize: '13px' }} /></div>
                              <div><label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '4px' }}>ملاحظات</label><input value={sparkForm.notes} onChange={e => setSparkForm(p => ({ ...p, notes: e.target.value }))} placeholder="اختياري" style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px', width: '100%', fontSize: '13px' }} /></div>
                            </div>
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginTop: '10px' }}>
                              <button onClick={handleSaveSpark} style={{ background: '#d4ac0d', color: 'white', border: 'none', padding: '10px', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold' }}>✓ حفظ</button>
                              <button onClick={() => setShowAddSpark(false)} style={{ background: '#ddd', border: 'none', padding: '10px', borderRadius: '6px', cursor: 'pointer' }}>إلغاء</button>
                            </div>
                          </div>
                        ) : (
                          <button onClick={() => setShowAddSpark(true)} style={{ width: '100%', padding: '10px', background: '#d4ac0d', color: 'white', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold', fontSize: '13px', marginBottom: '15px' }}>⚡ تسجيل تغيير بوجي</button>
                        )}

                        <div style={{ fontWeight: 'bold', fontSize: '13px', color: '#555', marginBottom: '8px' }}>📋 سجل البواجي ({history.length})</div>
                        {history.length === 0 ? <div style={{ color: '#bbb', textAlign: 'center', padding: '20px' }}>لا يوجد سجلات بعد</div> : history.map((h, i) => (
                          <div key={h.id} style={{ background: i === 0 ? '#fffbf0' : 'white', border: '1px solid #eee', borderRadius: '8px', padding: '10px 13px', marginBottom: '6px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '6px' }}>
                            <div style={{ fontSize: '13px' }}>
                              <span style={{ fontWeight: 'bold' }}>{new Date(h.date).toLocaleDateString('en-GB')}</span>
                              {i === 0 && <span style={{ marginRight: '6px', fontSize: '11px', background: '#d4ac0d', color: 'white', padding: '1px 5px', borderRadius: '4px' }}>آخر تغيير</span>}
                              {h.brand && <span style={{ color: '#888', fontSize: '12px', marginRight: '8px' }}>⚡ {h.brand}</span>}
                              {h.cost > 0 && <span style={{ color: '#27ae60', fontSize: '12px' }}>💰 {h.cost} ر</span>}
                              {h.notes && <div style={{ fontSize: '11px', color: '#aaa', marginTop: '2px' }}>{h.notes}</div>}
                            </div>
                            <div style={{ display: 'flex', gap: '5px' }}>
                              <button onClick={() => { setSparkForm({ date: h.date, brand: h.brand||'', cost: h.cost||'', notes: h.notes||'' }); setEditSparkId(h.id); setEditSparkPumpId(selectedPumpId); setShowAddSpark(true); }} style={{ background: '#fffbf0', border: '1px solid #f0e68c', color: '#b7950b', borderRadius: '5px', padding: '3px 7px', cursor: 'pointer', fontSize: '12px' }}>✏️</button>
                              <button onClick={() => { if (window.confirm('حذف؟')) { const updated = pumps.map(p => p.id === selectedPumpId ? { ...p, sparkHistory: p.sparkHistory.filter(x => x.id !== h.id) } : p); savePumps(updated); } }} style={{ background: '#fff0f0', border: '1px solid #e74c3c', color: '#e74c3c', borderRadius: '5px', padding: '3px 7px', cursor: 'pointer', fontSize: '12px' }}>🗑️</button>
                            </div>
                          </div>
                        ))}
                      </div>
                    );
                  })()}
                </div>
              )}

              {/* ===== تبويب تقييم الماركات ===== */}
              {pumpTab === 'brands' && (
                <div>
                  {showAddBrand ? (
                    <div style={{ background: '#f5f6fa', border: '2px solid #2c3e50', borderRadius: '10px', padding: '15px', marginBottom: '15px' }}>
                      <h4 style={{ color: '#1c2833', margin: '0 0 12px' }}>➕ إضافة ماركة ماطور</h4>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                        <div><label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '4px' }}>اسم الماركة *</label><input value={brandForm.name} onChange={e => setBrandForm(p => ({ ...p, name: e.target.value }))} placeholder="مثال: Honda, Yamaha, ريد, كرياتور" style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px', width: '100%', fontSize: '13px' }} /></div>
                        <div><label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '4px' }}>التقييم</label>
                          <select value={brandForm.rating} onChange={e => setBrandForm(p => ({ ...p, rating: e.target.value }))} style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px', width: '100%', fontSize: '13px' }}>
                            <option value="excellent">⭐⭐⭐⭐⭐ ممتاز</option>
                            <option value="good">⭐⭐⭐⭐ جيد</option>
                            <option value="average">⭐⭐⭐ متوسط</option>
                            <option value="poor">⭐⭐ ضعيف</option>
                            <option value="bad">⭐ سيء</option>
                          </select>
                        </div>
                        <div><label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '4px' }}>السعر التقريبي (ريال)</label><input type="number" value={brandForm.price} onChange={e => setBrandForm(p => ({ ...p, price: e.target.value }))} placeholder="اختياري" style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px', width: '100%', fontSize: '13px' }} /></div>
                        <div><label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '4px' }}>📝 رأيك من التجربة</label><textarea value={brandForm.review} onChange={e => setBrandForm(p => ({ ...p, review: e.target.value }))} placeholder="اكتب تجربتك مع هذه الماركة — إيجابيات وسلبيات..." rows={3} style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px', width: '100%', fontSize: '13px', fontFamily: 'inherit', resize: 'vertical' }} /></div>
                      </div>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginTop: '12px' }}>
                        <button onClick={() => { if (!brandForm.name) { alert('أدخل اسم الماركة'); return; } if (editBrandId) { savePumpBrands(pumpBrands.map(b => b.id === editBrandId ? { ...b, ...brandForm, price: parseFloat(brandForm.price)||0 } : b)); setEditBrandId(null); } else { savePumpBrands([...pumpBrands, { id: `br_${Date.now()}`, ...brandForm, price: parseFloat(brandForm.price) || 0 }]); } setBrandForm({ name: '', rating: 'good', review: '', price: '' }); setShowAddBrand(false); }} style={{ background: '#2c3e50', color: 'white', border: 'none', padding: '10px', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold' }}>✓ حفظ</button>
                        <button onClick={() => setShowAddBrand(false)} style={{ background: '#ddd', border: 'none', padding: '10px', borderRadius: '6px', cursor: 'pointer' }}>إلغاء</button>
                      </div>
                    </div>
                  ) : (
                    <button onClick={() => setShowAddBrand(true)} style={{ width: '100%', padding: '11px', background: '#2c3e50', color: 'white', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold', fontSize: '13px', marginBottom: '15px' }}>➕ إضافة ماركة وتقييمها</button>
                  )}

                  {pumpBrands.length === 0 ? (
                    <div style={{ textAlign: 'center', padding: '30px', color: '#bbb' }}>
                      <div style={{ fontSize: '36px', marginBottom: '8px' }}>⭐</div>
                      <div>أضف تقييماتك للماركات من تجربتك الشخصية</div>
                    </div>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                      {[...pumpBrands].sort((a, b) => { const order = { excellent: 0, good: 1, average: 2, poor: 3, bad: 4 }; return order[a.rating] - order[b.rating]; }).map(brand => {
                        const stars = { excellent: '⭐⭐⭐⭐⭐', good: '⭐⭐⭐⭐', average: '⭐⭐⭐', poor: '⭐⭐', bad: '⭐' };
                        const ratingColors = { excellent: '#27ae60', good: '#2471a3', average: '#e67e22', poor: '#e74c3c', bad: '#922b21' };
                        const ratingBg = { excellent: '#d5f5e3', good: '#d6eaf8', average: '#fdebd0', poor: '#fadbd8', bad: '#f5b7b1' };
                        return (
                          <div key={brand.id} style={{ background: 'white', border: `1.5px solid ${ratingColors[brand.rating]}40`, borderRadius: '10px', padding: '14px', boxShadow: '0 1px 4px rgba(0,0,0,0.05)' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '8px' }}>
                              <div>
                                <div style={{ fontWeight: 'bold', fontSize: '15px', color: '#1c2833' }}>⚙️ {brand.name}</div>
                                {brand.price > 0 && <div style={{ fontSize: '12px', color: '#888', marginTop: '2px' }}>السعر: ~{brand.price} ريال</div>}
                              </div>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                <span style={{ background: ratingBg[brand.rating], color: ratingColors[brand.rating], fontSize: '12px', padding: '3px 8px', borderRadius: '8px', fontWeight: 'bold' }}>{stars[brand.rating]}</span>
                                <button onClick={() => { setBrandForm({ name: brand.name, rating: brand.rating, review: brand.review||'', price: brand.price||'' }); setEditBrandId(brand.id); setShowAddBrand(true); }} style={{ background: '#f5f6fa', border: '1px solid #2c3e50', color: '#2c3e50', borderRadius: '5px', padding: '3px 7px', cursor: 'pointer', fontSize: '12px' }}>✏️</button>
                                <button onClick={() => { if (window.confirm('حذف؟')) savePumpBrands(pumpBrands.filter(b => b.id !== brand.id)); }} style={{ background: '#fff0f0', border: '1px solid #e74c3c', color: '#e74c3c', borderRadius: '5px', padding: '3px 7px', cursor: 'pointer', fontSize: '12px' }}>🗑️</button>
                              </div>
                            </div>
                            {brand.review && <div style={{ fontSize: '13px', color: '#555', background: '#f9f9f9', borderRadius: '6px', padding: '8px 10px', lineHeight: '1.6' }}>{brand.review}</div>}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* ===== تبويب البنزين ===== */}
              {pumpTab === 'petrol' && (
                <div>
                  {/* تنبيهات */}
                  {petrolStats.some(p => p.needsAlert) && (
                    <div style={{ background: '#fff3f3', border: '2px solid #e74c3c', borderRadius: '10px', padding: '10px 14px', marginBottom: '12px' }}>
                      <div style={{ fontWeight: 'bold', color: '#e74c3c', fontSize: '13px', marginBottom: '5px' }}>⚠️ مواطير تحتاج تعبئة بنزين قريباً</div>
                      {petrolStats.filter(p => p.needsAlert).map(p => (
                        <div key={p.id} style={{ fontSize: '12px', color: '#555', marginBottom: '3px' }}>
                          ⚙️ {p.name} — باقي تقريباً <strong style={{ color: '#e74c3c' }}>{p.daysLeft} يوم</strong>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* ملخص كلي */}
                  {petrolRecords.length > 0 && (
                    <div style={{ background: 'linear-gradient(135deg, #f39c12, #e67e22)', borderRadius: '10px', padding: '14px', marginBottom: '14px', color: 'white' }}>
                      <div style={{ fontSize: '12px', opacity: 0.9, marginBottom: '8px' }}>⛽ إجمالي تكلفة البنزين — بنزين 95</div>
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: '8px' }}>
                        {[
                          { label: 'إجمالي الإنفاق', val: petrolTotalStats.total.toLocaleString() + ' ر' },
                          { label: 'شهري متوقع', val: petrolTotalStats.monthly.toFixed(0) + ' ر' },
                          { label: 'سنوي متوقع', val: petrolTotalStats.yearly.toFixed(0) + ' ر' },
                        ].map(s => (
                          <div key={s.label} style={{ background: 'rgba(255,255,255,0.2)', borderRadius: '8px', padding: '8px', textAlign: 'center' }}>
                            <div style={{ fontWeight: 'bold', fontSize: '15px' }}>{s.val}</div>
                            <div style={{ fontSize: '10px', opacity: 0.85 }}>{s.label}</div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* بطاقة لكل ماطور */}
                  {petrolStats.map(pump => {
                    const barColor = pump.pct === null ? '#bbb' : pump.pct > 40 ? '#27ae60' : pump.pct > 20 ? '#e67e22' : '#e74c3c';
                    const recentRecords = [...pump.records].sort((a,b) => new Date(b.date)-new Date(a.date)).slice(0,5);
                    const prices = pump.records.map(r => parseFloat(r.price)||0).filter(p=>p>0);
                    return (
                      <div key={pump.id} style={{ background: pump.needsAlert ? '#fff8f0' : 'white', border: `1.5px solid ${pump.needsAlert ? '#e67e22' : '#eee'}`, borderRadius: '12px', padding: '14px', marginBottom: '12px' }}>
                        {/* رأس */}
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '10px', flexWrap: 'wrap', gap: '8px' }}>
                          <div>
                            <div style={{ fontWeight: 'bold', fontSize: '14px', color: '#1c2833', display: 'flex', alignItems: 'center', gap: '8px' }}>
                              ⚙️ {pump.name}
                              <span style={{ fontSize: '11px', background: '#fdebd0', color: '#e67e22', padding: '2px 6px', borderRadius: '5px' }}>⛽ بنزين 95</span>
                              {pump.needsAlert && <span style={{ fontSize: '11px', background: '#e74c3c', color: 'white', padding: '2px 6px', borderRadius: '5px', fontWeight: 'bold' }}>تعبئة قريباً!</span>}
                            </div>
                            {pump.lastFill && (
                              <div style={{ fontSize: '12px', color: '#888', marginTop: '3px', display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
                                <span>⛽ آخر تعبئة: {new Date(pump.lastFill.date).toLocaleDateString('en-GB')} ({pump.daysSinceLast} يوم)</span>
                                {pump.nextEstimate && <span style={{ color: pump.needsAlert ? '#e74c3c' : '#2c3e50', fontWeight: 'bold' }}>📅 القادمة: {new Date(pump.nextEstimate).toLocaleDateString('en-GB')}</span>}
                              </div>
                            )}
                          </div>
                          <button onClick={() => { setPetrolForm({ pumpId: pump.id, date: new Date().toISOString().split('T')[0], price: '', notes: '' }); setShowAddPetrol(true); }} style={{ background: '#fdebd0', border: '1px solid #e67e22', color: '#e67e22', borderRadius: '6px', padding: '6px 10px', cursor: 'pointer', fontSize: '12px', fontWeight: 'bold' }}>⛽ تعبئة</button>
                        </div>

                        {/* إحصائيات */}
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(90px,1fr))', gap: '7px', marginBottom: '10px' }}>
                          <div style={{ background: '#f9f9f9', borderRadius: '7px', padding: '7px', textAlign: 'center' }}><div style={{ fontWeight: 'bold', color: '#2c3e50', fontSize: '14px' }}>{pump.records.length}</div><div style={{ fontSize: '10px', color: '#888' }}>تعبئة</div></div>
                          <div style={{ background: '#f9f9f9', borderRadius: '7px', padding: '7px', textAlign: 'center' }}><div style={{ fontWeight: 'bold', color: '#e67e22', fontSize: '14px' }}>{pump.avgDays ? `${pump.avgDays} ي` : '—'}</div><div style={{ fontSize: '10px', color: '#888' }}>متوسط الدورة</div></div>
                          <div style={{ background: '#f9f9f9', borderRadius: '7px', padding: '7px', textAlign: 'center' }}><div style={{ fontWeight: 'bold', color: '#27ae60', fontSize: '14px' }}>{pump.avgPrice ? `${pump.avgPrice.toFixed(0)} ر` : '—'}</div><div style={{ fontSize: '10px', color: '#888' }}>متوسط التعبئة</div></div>
                          <div style={{ background: pump.needsAlert ? '#fff3e0' : '#f9f9f9', borderRadius: '7px', padding: '7px', textAlign: 'center', border: `1px solid ${barColor}` }}><div style={{ fontWeight: 'bold', color: barColor, fontSize: '14px' }}>{pump.daysLeft !== null ? `${pump.daysLeft} ي` : '—'}</div><div style={{ fontSize: '10px', color: '#888' }}>متبقي</div></div>
                          {pump.monthlyCost && <div style={{ background: '#f9f9f9', borderRadius: '7px', padding: '7px', textAlign: 'center' }}><div style={{ fontWeight: 'bold', color: '#c0392b', fontSize: '14px' }}>{pump.monthlyCost.toFixed(0)} ر</div><div style={{ fontSize: '10px', color: '#888' }}>شهري</div></div>}
                          <div style={{ background: '#f9f9f9', borderRadius: '7px', padding: '7px', textAlign: 'center' }}><div style={{ fontWeight: 'bold', color: '#8e44ad', fontSize: '14px' }}>{pump.totalSpent.toLocaleString()} ر</div><div style={{ fontSize: '10px', color: '#888' }}>الإجمالي</div></div>
                        </div>

                        {/* شريط المتبقي */}
                        {pump.pct !== null && (
                          <div style={{ marginBottom: '10px' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: '#888', marginBottom: '3px' }}>
                              <span>المتبقي التقريبي من الدورة</span>
                              <span style={{ color: barColor, fontWeight: 'bold' }}>{pump.pct}%</span>
                            </div>
                            <div style={{ height: '8px', background: '#eee', borderRadius: '4px' }}>
                              <div style={{ height: '100%', width: `${pump.pct}%`, background: barColor, borderRadius: '4px', transition: 'width 0.3s' }} />
                            </div>
                          </div>
                        )}

                        {/* آخر 5 تعبئات */}
                        {recentRecords.length > 0 && (
                          <div>
                            <div style={{ fontSize: '11px', color: '#888', marginBottom: '5px', fontWeight: 'bold' }}>📋 آخر التعبئات:</div>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                              {recentRecords.map((r, i) => (
                                <div key={r.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: i === 0 ? '#fdebd0' : '#f9f9f9', borderRadius: '6px', padding: '5px 10px', fontSize: '12px' }}>
                                  <span>{new Date(r.date).toLocaleDateString('en-GB')}{r.notes ? ` — ${r.notes}` : ''}</span>
                                  <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                                    {r.price > 0 && <span style={{ fontWeight: 'bold', color: '#e67e22' }}>{r.price} ر</span>}
                                    <button onClick={() => { setPetrolForm({ pumpId: r.pumpId, date: r.date, price: r.price||'', notes: r.notes||'' }); setEditPetrolId(r.id); setShowAddPetrol(true); }} style={{ background: 'none', border: 'none', color: '#e67e22', cursor: 'pointer', fontSize: '12px' }}>✏️</button>
                                    <button onClick={() => { if (window.confirm('حذف؟')) savePetrolRecords(petrolRecords.filter(x => x.id !== r.id)); }} style={{ background: 'none', border: 'none', color: '#e74c3c', cursor: 'pointer', fontSize: '12px' }}>🗑️</button>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* رسم بياني للأسعار */}
                        {prices.length >= 3 && (
                          <div style={{ marginTop: '8px' }}>
                            <div style={{ fontSize: '11px', color: '#888', marginBottom: '4px' }}>📈 تطور أسعار التعبئة:</div>
                            <div style={{ display: 'flex', gap: '2px', alignItems: 'flex-end', height: '35px' }}>
                              {[...pump.records].sort((a,b)=>new Date(a.date)-new Date(b.date)).filter(r=>r.price>0).slice(-12).map((r,i,arr)=>{
                                const maxP = Math.max(...arr.map(x=>x.price));
                                const h = Math.round((r.price/maxP)*100);
                                return <div key={r.id} title={`${new Date(r.date).toLocaleDateString('en-GB')}: ${r.price} ر`} style={{ flex:1, height:`${h}%`, background: i===arr.length-1?'#e67e22':'#f0d0a0', borderRadius:'2px 2px 0 0', minHeight:'3px', cursor:'pointer' }} />;
                              })}
                            </div>
                          </div>
                        )}

                        {pump.records.length === 0 && <div style={{ textAlign: 'center', color: '#bbb', fontSize: '13px', padding: '10px' }}>لا توجد تعبئات مسجلة — اضغط "⛽ تعبئة" لإضافة أول تعبئة</div>}
                      </div>
                    );
                  })}

                  {pumps.length === 0 && <div style={{ textAlign: 'center', padding: '30px', color: '#bbb' }}>أضف مواطير أولاً من تبويب المواطير</div>}

                  {/* Modal إضافة تعبئة بنزين */}
                  {showAddPetrol && (
                    <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1200, padding: '20px' }} onClick={() => setShowAddPetrol(false)}>
                      <div style={{ background: 'white', borderRadius: '12px', maxWidth: '400px', width: '100%', overflow: 'hidden' }} onClick={e => e.stopPropagation()}>
                        <div style={{ background: 'linear-gradient(135deg, #f39c12, #e67e22)', padding: '15px 20px', color: 'white' }}>
                          <h3 style={{ margin: 0, fontSize: '16px' }}>⛽ تسجيل تعبئة بنزين 95</h3>
                          <p style={{ margin: '4px 0 0', fontSize: '12px', opacity: 0.9 }}>{pumps.find(p => p.id === petrolForm.pumpId)?.name}</p>
                        </div>
                        <div style={{ padding: '18px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                          <div>
                            <label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '4px' }}>الماطور</label>
                            <select value={petrolForm.pumpId} onChange={e => setPetrolForm(p => ({ ...p, pumpId: e.target.value }))} style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px', width: '100%', fontSize: '13px' }}>
                              <option value="">— اختر —</option>
                              {pumps.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                            </select>
                          </div>
                          <div>
                            <label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '4px' }}>📅 تاريخ التعبئة</label>
                            <input type="date" value={petrolForm.date} onChange={e => setPetrolForm(p => ({ ...p, date: e.target.value }))} style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px', width: '100%', fontSize: '13px' }} />
                          </div>
                          <div>
                            <label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '4px' }}>💰 تكلفة التعبئة (ريال)</label>
                            <input type="number" min="0" step="0.5" value={petrolForm.price} onChange={e => setPetrolForm(p => ({ ...p, price: e.target.value }))} placeholder="مثال: 150" style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px', width: '100%', fontSize: '13px' }} />
                          </div>
                          <div>
                            <label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '4px' }}>📝 ملاحظات</label>
                            <input value={petrolForm.notes} onChange={e => setPetrolForm(p => ({ ...p, notes: e.target.value }))} placeholder="اختياري" style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px', width: '100%', fontSize: '13px' }} />
                          </div>
                          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginTop: '5px' }}>
                            <button onClick={handleSavePetrol} style={{ background: '#e67e22', color: 'white', border: 'none', padding: '11px', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold', fontSize: '14px' }}>✓ حفظ</button>
                            <button onClick={() => setShowAddPetrol(false)} style={{ background: '#ddd', border: 'none', padding: '11px', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold' }}>إلغاء</button>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* ===== تبويب صيانة المواطير ===== */}
              {pumpTab === 'pumpmaint' && (
                <div>
                  {/* ملخص تكاليف الصيانة */}
                  {pumpMaintenance.length > 0 && (() => {
                    const total = pumpMaintenance.reduce((s, r) => s + (r.cost || 0), 0);
                    const upcoming = pumpMaintenance.filter(r => { const d = daysUntilMaint(r.nextDate); return d !== null && d <= 30; });
                    return (
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: '8px', marginBottom: '14px' }}>
                        <div style={{ background: '#f5f6fa', borderRadius: '8px', padding: '10px', textAlign: 'center', border: '1px solid #ddd' }}><div style={{ fontWeight: 'bold', color: '#2c3e50', fontSize: '15px' }}>{pumpMaintenance.length}</div><div style={{ fontSize: '11px', color: '#888' }}>سجل صيانة</div></div>
                        <div style={{ background: '#fadbd8', borderRadius: '8px', padding: '10px', textAlign: 'center', border: '1px solid #f1948a' }}><div style={{ fontWeight: 'bold', color: '#c0392b', fontSize: '15px' }}>{total.toLocaleString()} ر</div><div style={{ fontSize: '11px', color: '#888' }}>إجمالي التكاليف</div></div>
                        <div style={{ background: upcoming.length > 0 ? '#fff3e0' : '#d5f5e3', borderRadius: '8px', padding: '10px', textAlign: 'center', border: `1px solid ${upcoming.length > 0 ? '#e67e22' : '#a9dfbf'}` }}><div style={{ fontWeight: 'bold', color: upcoming.length > 0 ? '#e67e22' : '#27ae60', fontSize: '15px' }}>{upcoming.length}</div><div style={{ fontSize: '11px', color: '#888' }}>قادمة خلال 30 يوم</div></div>
                      </div>
                    );
                  })()}

                  {/* زر إضافة + اختيار الماطور */}
                  {showAddPumpMaint ? (
                    <div style={{ background: '#f5f6fa', border: '2px solid #2c3e50', borderRadius: '10px', padding: '14px', marginBottom: '14px' }}>
                      <h4 style={{ color: '#2c3e50', margin: '0 0 12px' }}>🔧 تسجيل صيانة ماطور</h4>
                      <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr', gap: '10px' }}>
                        <div><label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '4px' }}>الماطور</label>
                          <select value={pumpMaintPumpId || ''} onChange={e => setPumpMaintPumpId(e.target.value)} style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px', width: '100%', fontSize: '13px' }}>
                            <option value="">— اختر —</option>
                            {pumps.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                            <option value="general">عام (كل المواطير)</option>
                          </select>
                        </div>
                        <div><label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '4px' }}>عنوان الصيانة *</label><input value={pumpMaintForm.title} onChange={e => setPumpMaintForm(p => ({ ...p, title: e.target.value }))} placeholder="مثال: تغيير فلتر الهواء، إصلاح تسريب" style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px', width: '100%', fontSize: '13px' }} /></div>
                        <div><label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '4px' }}>📅 تاريخ الصيانة *</label><input type="date" value={pumpMaintForm.date} onChange={e => setPumpMaintForm(p => ({ ...p, date: e.target.value }))} style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px', width: '100%', fontSize: '13px' }} /></div>
                        <div><label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '4px' }}>💰 التكلفة (ريال)</label><input type="number" min="0" value={pumpMaintForm.cost} onChange={e => setPumpMaintForm(p => ({ ...p, cost: e.target.value }))} placeholder="0" style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px', width: '100%', fontSize: '13px' }} /></div>
                        <div><label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '4px' }}>👨‍🔧 الفني / المورد</label><input value={pumpMaintForm.technician} onChange={e => setPumpMaintForm(p => ({ ...p, technician: e.target.value }))} placeholder="اختياري" style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px', width: '100%', fontSize: '13px' }} /></div>
                        <div><label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '4px' }}>🔄 تاريخ الصيانة القادمة</label><input type="date" value={pumpMaintForm.nextDate} onChange={e => setPumpMaintForm(p => ({ ...p, nextDate: e.target.value }))} style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px', width: '100%', fontSize: '13px' }} /></div>
                        <div style={{ gridColumn: isMobile ? '1' : '1 / -1' }}><label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '4px' }}>📝 وصف العمل</label><textarea value={pumpMaintForm.description} onChange={e => setPumpMaintForm(p => ({ ...p, description: e.target.value }))} placeholder="ما الذي تم عمله بالتفصيل..." rows={2} style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px', width: '100%', fontSize: '13px', fontFamily: 'inherit', resize: 'vertical' }} /></div>
                      </div>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginTop: '12px' }}>
                        <button onClick={handleSavePumpMaint} style={{ background: '#2c3e50', color: 'white', border: 'none', padding: '10px', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold' }}>✓ حفظ</button>
                        <button onClick={() => { setShowAddPumpMaint(false); setPumpMaintForm({ date: new Date().toISOString().split('T')[0], title: '', cost: '', description: '', technician: '', nextDate: '', notes: '' }); }} style={{ background: '#ddd', border: 'none', padding: '10px', borderRadius: '6px', cursor: 'pointer' }}>إلغاء</button>
                      </div>
                    </div>
                  ) : (
                    <button onClick={() => setShowAddPumpMaint(true)} style={{ width: '100%', padding: '11px', background: '#2c3e50', color: 'white', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold', fontSize: '13px', marginBottom: '14px' }}>🔧 تسجيل صيانة جديدة</button>
                  )}

                  {/* السجل مجمّع حسب الماطور */}
                  {pumps.map(pump => {
                    const recs = [...pumpMaintenance.filter(r => r.pumpId === pump.id)].sort((a, b) => new Date(b.date) - new Date(a.date));
                    if (recs.length === 0) return null;
                    const pumpTotal = recs.reduce((s, r) => s + (r.cost || 0), 0);
                    return (
                      <div key={pump.id} style={{ marginBottom: '14px' }}>
                        <div style={{ fontWeight: 'bold', color: '#2c3e50', fontSize: '13px', marginBottom: '6px', display: 'flex', justifyContent: 'space-between' }}>
                          <span>⚙️ {pump.name}</span>
                          <span style={{ color: '#e74c3c', fontSize: '12px' }}>{pumpTotal.toLocaleString()} ر</span>
                        </div>
                        {recs.map(rec => <MaintRecord key={rec.id} rec={rec} onEdit={() => { setPumpMaintForm({ date: rec.date, title: rec.title, cost: rec.cost||'', description: rec.description||'', technician: rec.technician||'', nextDate: rec.nextDate||'', notes: rec.notes||'' }); setEditPumpMaintId(rec.id); setPumpMaintPumpId(rec.pumpId); setShowAddPumpMaint(true); }} onDelete={() => { if (window.confirm('حذف؟')) savePumpMaint(pumpMaintenance.filter(r => r.id !== rec.id)); }} />)}
                      </div>
                    );
                  })}
                  {/* الصيانة العامة */}
                  {pumpMaintenance.filter(r => r.pumpId === 'general').length > 0 && (
                    <div style={{ marginBottom: '14px' }}>
                      <div style={{ fontWeight: 'bold', color: '#2c3e50', fontSize: '13px', marginBottom: '6px' }}>⚙️ عام (كل المواطير)</div>
                      {pumpMaintenance.filter(r => r.pumpId === 'general').sort((a,b) => new Date(b.date)-new Date(a.date)).map(rec => <MaintRecord key={rec.id} rec={rec} onEdit={() => { setPumpMaintForm({ date: rec.date, title: rec.title, cost: rec.cost||'', description: rec.description||'', technician: rec.technician||'', nextDate: rec.nextDate||'', notes: rec.notes||'' }); setEditPumpMaintId(rec.id); setPumpMaintPumpId('general'); setShowAddPumpMaint(true); }} onDelete={() => { if (window.confirm('حذف؟')) savePumpMaint(pumpMaintenance.filter(r => r.id !== rec.id)); }} />)}
                    </div>
                  )}
                  {pumpMaintenance.length === 0 && <div style={{ textAlign: 'center', padding: '30px', color: '#bbb' }}><div style={{ fontSize: '36px', marginBottom: '8px' }}>🔧</div><div>لا توجد سجلات صيانة بعد</div></div>}
                </div>
              )}
            </div>

            <div style={{ padding: '13px 20px', borderTop: '1px solid #eee' }}>
              <button onClick={() => setShowPumpSystem(false)} style={{ width: '100%', background: '#2c3e50', color: 'white', border: 'none', padding: '11px', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold', fontSize: '14px' }}>إغلاق</button>
            </div>
          </div>
        </div>
      )}

      {/* ===== Modal المكتبة البيطرية ===== */}
      {showVetLibrary && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.65)', display: 'flex', justifyContent: 'center', alignItems: 'flex-start', zIndex: 1000, padding: '15px', overflowY: 'auto' }} onClick={() => setShowVetLibrary(false)}>
          <div style={{ background: 'white', borderRadius: '14px', maxWidth: '750px', width: '100%', marginTop: '15px', overflow: 'hidden', boxShadow: '0 10px 40px rgba(0,0,0,0.3)' }} onClick={e => e.stopPropagation()}>

            {/* Header */}
            <div style={{ background: 'linear-gradient(135deg, #117a65, #0e6655)', padding: '18px 22px', color: 'white', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <h2 style={{ margin: 0, fontSize: '18px' }}>🩺 المكتبة البيطرية</h2>
                <p style={{ margin: '4px 0 0', fontSize: '12px', opacity: 0.85 }}>المخزون · الأسماء · المشتريات · السجل التاريخي · التكاليف</p>
              </div>
              <div style={{ display: 'flex', gap: '8px' }}>
                {vetInventory.some(d => d.needsCritical) && <div style={{ background: '#e74c3c', borderRadius: '8px', padding: '6px 12px', fontSize: '12px', fontWeight: 'bold' }}>🔴 مخزون حرج</div>}
                {vetInventory.some(d => d.needsAlert && !d.needsCritical) && <div style={{ background: '#e67e22', borderRadius: '8px', padding: '6px 12px', fontSize: '12px', fontWeight: 'bold' }}>⚠️ مخزون منخفض</div>}
              </div>
            </div>

            {/* التبويبات */}
            <div style={{ display: 'flex', overflowX: 'auto', borderBottom: '2px solid #eee', background: '#f9f9f9' }}>
              {[
                { key: 'inventory', label: '📦 المخزون' },
                { key: 'drugnames', label: '💊 الأسماء' },
                { key: 'purchases', label: '🛒 المشتريات' },
                { key: 'history', label: '📋 السجل التاريخي' },
                { key: 'costs', label: '💰 التكاليف' },
                { key: 'treatments', label: '🐑 سجل العلاجات' },
                { key: 'experiences', label: '🏆 التجارب' },
              ].map(tab => (
                <button key={tab.key} onClick={() => setVetTab(tab.key)} style={{ flex: '0 0 auto', padding: '10px 12px', background: vetTab === tab.key ? 'white' : 'transparent', border: 'none', borderBottom: vetTab === tab.key ? '3px solid #117a65' : '3px solid transparent', cursor: 'pointer', fontWeight: vetTab === tab.key ? 'bold' : 'normal', color: vetTab === tab.key ? '#117a65' : '#888', fontSize: isMobile ? '11px' : '12px', whiteSpace: 'nowrap' }}>
                  {tab.label}
                </button>
              ))}
            </div>

            <div style={{ maxHeight: '560px', overflowY: 'auto' }}>

              {/* ===== تبويب المخزون الجديد ===== */}
              {vetTab === 'inventory' && (
                <div style={{ padding: '15px' }}>
                  {/* أداة السحب من المخزون */}
                  {showWithdrawMed ? (
                    <div style={{ background: '#fff3e0', border: '2px solid #e67e22', borderRadius: '10px', padding: '14px', marginBottom: '14px' }}>
                      <h4 style={{ color: '#e67e22', margin: '0 0 10px' }}>📤 سحب من المخزون (استخدام)</h4>
                      <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr 1fr', gap: '10px' }}>
                        <div><label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '4px' }}>الدواء</label>
                          <select value={withdrawForm.drugId} onChange={e => setWithdrawForm(p => ({ ...p, drugId: e.target.value }))} style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px', width: '100%', fontSize: '13px' }}>
                            <option value="">— اختر —</option>
                            {vetInventory.filter(d => d.currentStock > 0).map(d => <option key={d.id} value={d.id}>{d.name} ({d.currentStock} {d.unit})</option>)}
                          </select>
                        </div>
                        <div><label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '4px' }}>الكمية</label>
                          <input type="number" min="0.5" step="0.5" value={withdrawForm.qty} onChange={e => setWithdrawForm(p => ({ ...p, qty: e.target.value }))} style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px', width: '100%', fontSize: '13px' }} />
                        </div>
                        <div><label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '4px' }}>التاريخ</label>
                          <input type="date" value={withdrawForm.date} onChange={e => setWithdrawForm(p => ({ ...p, date: e.target.value }))} style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px', width: '100%', fontSize: '13px' }} />
                        </div>
                      </div>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', marginTop: '10px' }}>
                        <button onClick={handleWithdrawMed} style={{ background: '#e67e22', color: 'white', border: 'none', padding: '9px', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold' }}>✓ تأكيد السحب</button>
                        <button onClick={() => setShowWithdrawMed(false)} style={{ background: '#ddd', border: 'none', padding: '9px', borderRadius: '6px', cursor: 'pointer' }}>إلغاء</button>
                      </div>
                    </div>
                  ) : (
                    <button onClick={() => setShowWithdrawMed(true)} style={{ width: '100%', padding: '10px', background: '#e67e22', color: 'white', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold', fontSize: '13px', marginBottom: '14px' }}>📤 سحب من المخزون (استخدام)</button>
                  )}
                  {vetInventory.map(drug => {
                    const stockColor = drug.needsCritical ? '#e74c3c' : drug.needsAlert ? '#e67e22' : '#27ae60';
                    const stockBg = drug.needsCritical ? '#fff0f0' : drug.needsAlert ? '#fff8f0' : '#f0fdf5';
                    return (
                      <div key={drug.id} style={{ background: stockBg, border: `1.5px solid ${stockColor}30`, borderRadius: '10px', padding: '12px 14px', marginBottom: '8px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '6px' }}>
                          <div style={{ flex: 1 }}>
                            <div style={{ fontWeight: 'bold', fontSize: '14px', display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                              💊 {drug.name}
                              {drug.category && <span style={{ fontSize: '10px', background: '#e8f5f0', color: '#117a65', padding: '1px 6px', borderRadius: '4px' }}>{drug.category}</span>}
                              {drug.needsCritical && <span style={{ background: '#e74c3c', color: 'white', fontSize: '10px', padding: '2px 6px', borderRadius: '4px' }}>🔴 حرج</span>}
                              {drug.needsAlert && !drug.needsCritical && <span style={{ background: '#e67e22', color: 'white', fontSize: '10px', padding: '2px 6px', borderRadius: '4px' }}>⚠️ منخفض</span>}
                            </div>
                          </div>
                          <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                            <div style={{ textAlign: 'center', background: 'white', borderRadius: '8px', padding: '6px 14px', border: `2px solid ${stockColor}` }}>
                              <div style={{ fontWeight: 'bold', fontSize: '20px', color: stockColor }}>{drug.currentStock}</div>
                              <div style={{ fontSize: '10px', color: '#888' }}>{drug.unit}</div>
                            </div>
                            {drug.needsAlert && (
                              <button onClick={() => { const s = [...silencedMedAlerts]; const idx = s.indexOf(drug.id); if (idx >= 0) s.splice(idx,1); else s.push(drug.id); saveSilencedMedAlerts(s); }} style={{ background: '#fef9e7', border: '1px solid #b7950b', color: '#b7950b', borderRadius: '6px', padding: '4px 8px', cursor: 'pointer', fontSize: '10px', whiteSpace: 'nowrap' }}>
                                {silencedMedAlerts.includes(drug.id) ? '🔔 تفعيل' : '🔕 إسكات'}
                              </button>
                            )}
                          </div>
                        </div>
                        {drug.purchases.length > 0 && (
                          <div style={{ marginTop: '8px' }}>
                            <div style={{ fontSize: '11px', color: '#888', marginBottom: '4px', fontWeight: 'bold' }}>الدفعات (الأقدم أولاً):</div>
                            {drug.purchases.map(p => {
                              const d = p.expiry ? Math.ceil((new Date(p.expiry)-new Date())/86400000) : null;
                              return (
                                <div key={p.id} style={{ background: d !== null && d <= 0 ? '#fff0f0' : d !== null && d <= 90 ? '#fff8f0' : '#f9f9f9', borderRadius: '5px', padding: '4px 8px', marginBottom: '2px', fontSize: '11px', display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '4px' }}>
                                  <span><strong>{p.qty} {drug.unit}</strong> — 🛒 {new Date(p.date).toLocaleDateString('en-GB')}{p.pricePerUnit > 0 ? ` — 💰 ${p.pricePerUnit} ر` : ''}</span>
                                  {p.expiry && <span style={{ color: d !== null && d <= 0 ? '#e74c3c' : d !== null && d <= 90 ? '#e67e22' : '#27ae60', fontWeight: 'bold' }}>📅 {new Date(p.expiry).toLocaleDateString('en-GB')}</span>}
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              {/* ===== تبويب الأسماء ===== */}
              {vetTab === 'drugnames' && (
                <div style={{ padding: '15px' }}>
                  {showAddDrugName ? (
                    <div style={{ background: '#f0fdf5', border: '2px solid #117a65', borderRadius: '10px', padding: '14px', marginBottom: '14px' }}>
                      <h4 style={{ color: '#117a65', margin: '0 0 10px' }}>{editDrugNameId ? '✏️ تعديل' : '➕ إضافة دواء'}</h4>
                      <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr', gap: '10px' }}>
                        <div><label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '4px' }}>اسم الدواء *</label><input value={drugNameForm.name} onChange={e => setDrugNameForm(p => ({ ...p, name: e.target.value }))} placeholder="مثال: تايلوزين" style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px', width: '100%', fontSize: '13px' }} /></div>
                        <div><label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '4px' }}>الوحدة</label>
                          <select value={drugNameForm.unit} onChange={e => setDrugNameForm(p => ({ ...p, unit: e.target.value }))} style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px', width: '100%', fontSize: '13px' }}>
                            <option>علبة</option><option>زجاجة</option><option>كيس</option><option>قارورة</option><option>أمبول</option><option>لتر</option>
                          </select>
                        </div>
                        <div><label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '4px' }}>التصنيف</label><input value={drugNameForm.category} onChange={e => setDrugNameForm(p => ({ ...p, category: e.target.value }))} placeholder="مثال: مضاد حيوي" style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px', width: '100%', fontSize: '13px' }} /></div>
                        <div><label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '4px' }}>تنبيه عند أقل من</label><input type="number" min="1" value={drugNameForm.minAlert} onChange={e => setDrugNameForm(p => ({ ...p, minAlert: parseInt(e.target.value)||3 }))} style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px', width: '100%', fontSize: '13px' }} /></div>
                      </div>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginTop: '12px' }}>
                        <button onClick={() => {
                          if (!drugNameForm.name) { alert('أدخل الاسم'); return; }
                          if (editDrugNameId) { saveDrugNames(drugNames.map(d => d.id === editDrugNameId ? { ...d, ...drugNameForm } : d)); setEditDrugNameId(null); }
                          else saveDrugNames([...drugNames, { id: `dn_${Date.now()}`, ...drugNameForm }]);
                          setDrugNameForm({ name: '', unit: 'علبة', category: '', minAlert: 3 });
                          setShowAddDrugName(false);
                        }} style={{ background: '#117a65', color: 'white', border: 'none', padding: '10px', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold' }}>✓ حفظ</button>
                        <button onClick={() => { setShowAddDrugName(false); setEditDrugNameId(null); setDrugNameForm({ name: '', unit: 'علبة', category: '', minAlert: 3 }); }} style={{ background: '#ddd', border: 'none', padding: '10px', borderRadius: '6px', cursor: 'pointer' }}>إلغاء</button>
                      </div>
                    </div>
                  ) : (
                    <button onClick={() => setShowAddDrugName(true)} style={{ width: '100%', padding: '10px', background: '#117a65', color: 'white', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold', fontSize: '13px', marginBottom: '12px' }}>➕ إضافة دواء للقائمة</button>
                  )}
                  {drugNames.map(drug => (
                    <div key={drug.id} style={{ background: 'white', border: '1px solid #eee', borderRadius: '8px', padding: '10px 13px', marginBottom: '6px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '6px' }}>
                      <div>
                        <div style={{ fontWeight: 'bold', fontSize: '13px' }}>💊 {drug.name}</div>
                        <div style={{ fontSize: '11px', color: '#888', marginTop: '2px' }}>{drug.unit} · {drug.category || '—'} · تنبيه عند: {drug.minAlert || 3}</div>
                      </div>
                      <div style={{ display: 'flex', gap: '5px' }}>
                        <button onClick={() => { setDrugNameForm({ name: drug.name, unit: drug.unit, category: drug.category||'', minAlert: drug.minAlert||3 }); setEditDrugNameId(drug.id); setShowAddDrugName(true); }} style={{ background: '#f0f9f6', border: '1px solid #117a65', color: '#117a65', borderRadius: '5px', padding: '4px 8px', cursor: 'pointer', fontSize: '12px' }}>✏️</button>
                        <button onClick={() => { if (window.confirm('حذف؟')) saveDrugNames(drugNames.filter(d => d.id !== drug.id)); }} style={{ background: '#fff0f0', border: '1px solid #e74c3c', color: '#e74c3c', borderRadius: '5px', padding: '4px 8px', cursor: 'pointer', fontSize: '12px' }}>🗑️</button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* ===== تبويب المشتريات ===== */}
              {vetTab === 'purchases' && (
                <div style={{ padding: '15px' }}>
                  {showAddVetPurchase ? (
                    <div style={{ background: '#f0fdf5', border: '2px solid #117a65', borderRadius: '10px', padding: '14px', marginBottom: '14px' }}>
                      <h4 style={{ color: '#117a65', margin: '0 0 10px' }}>{editVetPurchaseId ? '✏️ تعديل' : '🛒 مشترى جديد'}</h4>
                      <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr', gap: '10px' }}>
                        <div><label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '4px' }}>الدواء *</label>
                          <select value={vetPurchaseForm.drugId} onChange={e => setVetPurchaseForm(p => ({ ...p, drugId: e.target.value }))} style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px', width: '100%', fontSize: '13px' }}>
                            <option value="">— اختر —</option>
                            {drugNames.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                          </select>
                        </div>
                        <div><label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '4px' }}>📅 تاريخ الشراء *</label><input type="date" value={vetPurchaseForm.date} onChange={e => setVetPurchaseForm(p => ({ ...p, date: e.target.value }))} style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px', width: '100%', fontSize: '13px' }} /></div>
                        <div><label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '4px' }}>الكمية *</label><input type="number" min="0.5" step="0.5" value={vetPurchaseForm.qty} onChange={e => setVetPurchaseForm(p => ({ ...p, qty: e.target.value }))} placeholder="5" style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px', width: '100%', fontSize: '13px' }} /></div>
                        <div><label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '4px' }}>💰 سعر الوحدة (ريال)</label><input type="number" min="0" step="0.5" value={vetPurchaseForm.pricePerUnit} onChange={e => setVetPurchaseForm(p => ({ ...p, pricePerUnit: e.target.value }))} placeholder="25" style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px', width: '100%', fontSize: '13px' }} /></div>
                        <div><label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '4px' }}>📅 تاريخ الانتهاء</label><input type="date" value={vetPurchaseForm.expiry} onChange={e => setVetPurchaseForm(p => ({ ...p, expiry: e.target.value }))} style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px', width: '100%', fontSize: '13px' }} /></div>
                        <div><label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '4px' }}>📝 ملاحظات</label><input value={vetPurchaseForm.notes} onChange={e => setVetPurchaseForm(p => ({ ...p, notes: e.target.value }))} style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px', width: '100%', fontSize: '13px' }} /></div>
                      </div>
                      {vetPurchaseForm.qty && vetPurchaseForm.pricePerUnit && (
                        <div style={{ background: '#d5f5e3', borderRadius: '7px', padding: '7px 12px', marginTop: '8px', fontSize: '13px', color: '#27ae60', fontWeight: 'bold' }}>
                          💵 الإجمالي: {(parseFloat(vetPurchaseForm.qty)*parseFloat(vetPurchaseForm.pricePerUnit)).toFixed(2)} ريال
                        </div>
                      )}
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginTop: '12px' }}>
                        <button onClick={handleSaveVetPurchase} style={{ background: '#117a65', color: 'white', border: 'none', padding: '10px', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold' }}>✓ حفظ وتحديث المخزون</button>
                        <button onClick={() => { setShowAddVetPurchase(false); setEditVetPurchaseId(null); setVetPurchaseForm({ drugId:'', date: new Date().toISOString().split('T')[0], qty:'', pricePerUnit:'', expiry:'', notes:'' }); }} style={{ background: '#ddd', border: 'none', padding: '10px', borderRadius: '6px', cursor: 'pointer' }}>إلغاء</button>
                      </div>
                    </div>
                  ) : (
                    <button onClick={() => setShowAddVetPurchase(true)} style={{ width: '100%', padding: '10px', background: '#117a65', color: 'white', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold', fontSize: '13px', marginBottom: '12px' }}>🛒 مشترى جديد</button>
                  )}
                  {[...vetPurchases].sort((a,b) => new Date(b.date)-new Date(a.date)).map(p => {
                    const drug = drugNames.find(d => d.id === p.drugId);
                    return (
                      <div key={p.id} style={{ background: 'white', border: '1px solid #eee', borderRadius: '8px', padding: '10px 13px', marginBottom: '6px', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '6px' }}>
                        <div>
                          <div style={{ fontWeight: 'bold', fontSize: '13px' }}>💊 {drug?.name || 'غير معروف'}</div>
                          <div style={{ fontSize: '11px', color: '#888', marginTop: '2px', display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                            <span>📅 {new Date(p.date).toLocaleDateString('en-GB')}</span>
                            <span style={{ fontWeight: 'bold', color: '#117a65' }}>{p.qty} {drug?.unit}</span>
                            {p.pricePerUnit > 0 && <span style={{ color: '#27ae60' }}>💰 {p.pricePerUnit} ر → {(p.qty*p.pricePerUnit).toFixed(0)} ر</span>}
                            {p.expiry && <span>تنتهي: {new Date(p.expiry).toLocaleDateString('en-GB')}</span>}
                          </div>
                          {p.notes && <div style={{ fontSize: '11px', color: '#aaa', marginTop: '2px' }}>📝 {p.notes}</div>}
                        </div>
                        <div style={{ display: 'flex', gap: '5px' }}>
                          <button onClick={() => { setVetPurchaseForm({ drugId: p.drugId, date: p.date, qty: p.qty, pricePerUnit: p.pricePerUnit||'', expiry: p.expiry||'', notes: p.notes||'' }); setEditVetPurchaseId(p.id); setShowAddVetPurchase(true); }} style={{ background: '#f0f9f6', border: '1px solid #117a65', color: '#117a65', borderRadius: '5px', padding: '4px 8px', cursor: 'pointer', fontSize: '12px' }}>✏️</button>
                          <button onClick={() => { if (window.confirm('حذف؟')) saveVetPurchases(vetPurchases.filter(x => x.id !== p.id)); }} style={{ background: '#fff0f0', border: '1px solid #e74c3c', color: '#e74c3c', borderRadius: '5px', padding: '4px 8px', cursor: 'pointer', fontSize: '12px' }}>🗑️</button>
                        </div>
                      </div>
                    );
                  })}
                  {vetPurchases.length === 0 && <div style={{ textAlign: 'center', padding: '25px', color: '#bbb', fontSize: '13px' }}>لا توجد مشتريات بعد</div>}
                </div>
              )}

              {/* ===== تبويب السجل التاريخي ===== */}
              {vetTab === 'history' && (
                <div style={{ padding: '15px' }}>
                  <div style={{ background: '#f0f4ff', borderRadius: '8px', padding: '10px 14px', marginBottom: '12px', fontSize: '12px', color: '#2471a3' }}>📋 سجل كامل بجميع المشتريات والسحوبات</div>
                  {[
                    ...vetPurchases.map(p => ({ ...p, _type: 'purchase' })),
                    ...vetWithdrawals.map(w => ({ ...w, _type: 'withdrawal' })),
                  ].sort((a,b) => new Date(b.date)-new Date(a.date)).map(item => {
                    const drug = drugNames.find(d => d.id === item.drugId);
                    const isPurchase = item._type === 'purchase';
                    return (
                      <div key={item.id} style={{ background: isPurchase ? '#f0fdf5' : '#fff8f0', border: `1px solid ${isPurchase ? '#a9dfbf' : '#f0c27f'}`, borderRadius: '8px', padding: '10px 13px', marginBottom: '6px', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '6px' }}>
                        <div>
                          <div style={{ fontWeight: 'bold', fontSize: '13px', color: isPurchase ? '#117a65' : '#e67e22' }}>
                            {isPurchase ? '🛒 شراء' : '📤 سحب'} — {drug?.name || '?'}
                          </div>
                          <div style={{ fontSize: '11px', color: '#666', marginTop: '2px', display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                            <span>📅 {new Date(item.date).toLocaleDateString('en-GB')}</span>
                            <span style={{ fontWeight: 'bold' }}>{item.qty} {drug?.unit}</span>
                            {isPurchase && item.pricePerUnit > 0 && <span style={{ color: '#27ae60' }}>💰 {item.pricePerUnit} ر — إجمالي: {(item.qty*item.pricePerUnit).toFixed(0)} ر</span>}
                            {isPurchase && item.expiry && <span>تنتهي: {new Date(item.expiry).toLocaleDateString('en-GB')}</span>}
                          </div>
                          {item.notes && <div style={{ fontSize: '11px', color: '#aaa', marginTop: '2px' }}>📝 {item.notes}</div>}
                        </div>
                        <button onClick={() => { if (!window.confirm('حذف؟')) return; if (isPurchase) saveVetPurchases(vetPurchases.filter(x => x.id !== item.id)); else saveVetWithdrawals(vetWithdrawals.filter(x => x.id !== item.id)); }} style={{ background: '#fff0f0', border: '1px solid #e74c3c', color: '#e74c3c', borderRadius: '5px', padding: '3px 7px', cursor: 'pointer', fontSize: '11px' }}>🗑️</button>
                      </div>
                    );
                  })}
                  {vetPurchases.length === 0 && vetWithdrawals.length === 0 && <div style={{ textAlign: 'center', padding: '30px', color: '#bbb' }}><div style={{ fontSize: '36px' }}>📋</div><div>لا توجد سجلات</div></div>}
                </div>
              )}

              {/* ===== تبويب التكاليف ===== */}
              {vetTab === 'costs' && (
                <div style={{ padding: '15px' }}>
                  <div style={{ background: 'linear-gradient(135deg, #117a65, #0e6655)', borderRadius: '10px', padding: '15px', marginBottom: '14px', color: 'white' }}>
                    <div style={{ fontSize: '12px', opacity: 0.9, marginBottom: '10px' }}>💰 تكاليف الأدوية البيطرية</div>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: '8px', textAlign: 'center' }}>
                      {[{ label: 'هذا الشهر', val: vetCostStats.monthlyCost.toFixed(0)+' ر' }, { label: 'هذه السنة', val: vetCostStats.yearlyCost.toFixed(0)+' ر' }, { label: 'الكلي', val: vetCostStats.totalCost.toFixed(0)+' ر' }].map(s => (
                        <div key={s.label} style={{ background: 'rgba(255,255,255,0.2)', borderRadius: '8px', padding: '10px' }}>
                          <div style={{ fontWeight: 'bold', fontSize: '16px' }}>{s.val}</div>
                          <div style={{ fontSize: '10px', opacity: 0.85 }}>{s.label}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                  {vetCostStats.byDrug.map(drug => {
                    const pct = vetCostStats.totalCost > 0 ? Math.round((drug.total/vetCostStats.totalCost)*100) : 0;
                    return (
                      <div key={drug.id} style={{ background: 'white', border: '1px solid #eee', borderRadius: '8px', padding: '10px 13px', marginBottom: '6px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '5px' }}>
                          <span style={{ fontWeight: 'bold', fontSize: '13px' }}>💊 {drug.name}</span>
                          <span style={{ fontWeight: 'bold', color: '#117a65' }}>{drug.total.toFixed(0)} ر ({pct}%)</span>
                        </div>
                        <div style={{ height: '6px', background: '#eee', borderRadius: '3px' }}><div style={{ height: '100%', width: `${pct}%`, background: '#117a65', borderRadius: '3px' }} /></div>
                        <div style={{ fontSize: '11px', color: '#888', marginTop: '3px' }}>{drug.count} {drug.unit} مشتراة</div>
                      </div>
                    );
                  })}
                  {vetCostStats.byDrug.length === 0 && <div style={{ textAlign: 'center', padding: '20px', color: '#bbb', fontSize: '12px' }}>سجّل مشتريات لتظهر التكاليف</div>}
                </div>
              )}

              {/* ===== التبويبات القديمة (سجل العلاجات + التجارب) ===== */}
              {vetTab === 'oldinventory_skip' && (
                <div style={{ padding: '15px 20px' }}>
                  {/* ملخص */}
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: '10px', marginBottom: '15px' }}>
                    {[
                      { label: 'عدد الأدوية', val: medicines.length, color: '#117a65', icon: '💊' },
                      { label: 'تنتهي قريباً', val: expiringMedicines.length, color: expiringMedicines.length > 0 ? '#e74c3c' : '#27ae60', icon: '⚠️' },
                      { label: 'إجمالي التكلفة', val: totalInventoryCost.toLocaleString() + ' ر', color: '#d4ac0d', icon: '💰' },
                    ].map(s => (
                      <div key={s.label} style={{ background: '#f9f9f9', borderRadius: '8px', padding: '10px', textAlign: 'center', border: '1px solid #eee' }}>
                        <div style={{ fontSize: '15px', fontWeight: 'bold', color: s.color }}>{s.icon} {s.val}</div>
                        <div style={{ fontSize: '11px', color: '#888', marginTop: '3px' }}>{s.label}</div>
                      </div>
                    ))}
                  </div>

                  {/* قائمة الأدوية مع الدفعات */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginBottom: '15px' }}>
                    {medicines.map(med => {
                      const batches = med.batches || [];
                      const totalBoxes = batches.length > 0 ? batches.reduce((s, b) => s + (parseFloat(b.boxes) || 0), 0) : (parseFloat(med.boxes) || 0);
                      const totalCost = (parseFloat(med.cost) || 0) * totalBoxes;
                      const hasExpiring = batches.some(b => { const d = daysUntilExpiry(b.expiry); return d !== null && d <= 90; });
                      const hasExpired = batches.some(b => { const d = daysUntilExpiry(b.expiry); return d !== null && d <= 0; });

                      return (
                        <div key={med.id} style={{ background: hasExpired ? '#fff0f0' : hasExpiring ? '#fff8f0' : 'white', border: `1.5px solid ${hasExpired ? '#e74c3c' : hasExpiring ? '#e67e22' : '#eee'}`, borderRadius: '10px', padding: '12px 15px' }}>
                          {/* رأس الدواء */}
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '6px', marginBottom: batches.length > 0 ? '10px' : '0' }}>
                            <div style={{ flex: 1 }}>
                              <div style={{ fontWeight: 'bold', fontSize: '14px', color: '#1a1a1a', display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                                💊 {med.name}
                                {hasExpired && <span style={{ background: '#e74c3c', color: 'white', fontSize: '10px', padding: '2px 6px', borderRadius: '4px' }}>⚠️ دفعة منتهية!</span>}
                                {hasExpiring && !hasExpired && <span style={{ background: '#e67e22', color: 'white', fontSize: '10px', padding: '2px 6px', borderRadius: '4px' }}>دفعة تنتهي قريباً</span>}
                              </div>
                              <div style={{ display: 'flex', gap: '14px', marginTop: '5px', flexWrap: 'wrap', fontSize: '12px', color: '#666' }}>
                                <span>📦 إجمالي: <strong>{totalBoxes} {med.unit}</strong></span>
                                <span>💵 سعر الوحدة: <strong>{med.cost} ر</strong></span>
                                <span>🧾 <strong style={{ color: '#117a65' }}>{totalCost.toLocaleString()} ر</strong></span>
                                <span style={{ color: '#888' }}>{batches.length} دفعة</span>
                              </div>
                            </div>
                            <div style={{ display: 'flex', gap: '5px' }}>
                              <button onClick={() => { setMedicineBatchId(med.id); setShowAddMedicineBatch(true); }} style={{ background: '#e8f5e9', border: '1px solid #27ae60', color: '#27ae60', borderRadius: '6px', padding: '5px 8px', cursor: 'pointer', fontSize: '11px', fontWeight: 'bold' }}>📦 دفعة</button>
                              <button onClick={() => { setMedicineForm({ name: med.name, unit: med.unit || 'علبة', cost: med.cost || '' }); setEditMedicineId(med.id); setShowAddMedicine(true); }} style={{ background: '#f0f9f6', border: '1px solid #117a65', color: '#117a65', borderRadius: '6px', padding: '5px 8px', cursor: 'pointer', fontSize: '13px' }}>✏️</button>
                              <button onClick={() => handleDeleteMedicine(med.id)} style={{ background: '#fff0f0', border: '1px solid #e74c3c', color: '#e74c3c', borderRadius: '6px', padding: '5px 8px', cursor: 'pointer', fontSize: '13px' }}>🗑️</button>
                            </div>
                          </div>

                          {/* الدفعات */}
                          {batches.length > 0 && (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
                              {batches.map((batch, bi) => {
                                const d = daysUntilExpiry(batch.expiry);
                                const bExpired = d !== null && d <= 0;
                                const bExpiring = d !== null && d <= 90 && d > 0;
                                return (
                                  <div key={batch.id} style={{ background: bExpired ? '#fff0f0' : bExpiring ? '#fff8f0' : '#f9f9f9', border: `1px solid ${bExpired ? '#e74c3c' : bExpiring ? '#e67e22' : '#ddd'}`, borderRadius: '7px', padding: '7px 10px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '6px' }}>
                                    <div style={{ fontSize: '12px', display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
                                      <span style={{ background: '#e8eaf6', color: '#3949ab', borderRadius: '4px', padding: '1px 6px', fontSize: '11px', fontWeight: 'bold' }}>دفعة {bi + 1}</span>
                                      <span><strong>{batch.boxes}</strong> {med.unit}</span>
                                      {batch.cost > 0 && <span style={{ color: '#27ae60', fontWeight: 'bold' }}>💰 {batch.cost} ر</span>}
                                      {batch.purchaseDate && <span style={{ color: '#888' }}>🛒 {new Date(batch.purchaseDate).toLocaleDateString('en-GB')}</span>}
                                      <span style={{ color: bExpired ? '#e74c3c' : bExpiring ? '#e67e22' : '#27ae60', fontWeight: 'bold' }}>
                                        📅 {new Date(batch.expiry).toLocaleDateString('en-GB')}
                                        {d !== null && <span style={{ fontSize: '11px', marginRight: '4px' }}>({bExpired ? `منتهي منذ ${Math.abs(d)} يوم` : `باقي ${d} يوم`})</span>}
                                      </span>
                                      {batch.notes && <span style={{ color: '#aaa', fontSize: '11px' }}>— {batch.notes}</span>}
                                    </div>
                                    <div style={{ display: 'flex', gap: '4px' }}>
                                      <button onClick={() => { setMedicineBatchId(med.id); setEditBatchId(batch.id); setMedicineBatchForm({ boxes: String(batch.boxes), expiry: batch.expiry, purchaseDate: batch.purchaseDate || '', cost: String(batch.cost || ''), notes: batch.notes || '' }); setShowAddMedicineBatch(true); }} style={{ background: '#f0f9f6', border: '1px solid #117a65', color: '#117a65', borderRadius: '4px', padding: '2px 6px', cursor: 'pointer', fontSize: '11px' }}>✏️</button>
                                      <button onClick={() => { if (!window.confirm('حذف هذه الدفعة؟')) return; const updated = medicines.map(m => m.id === med.id ? { ...m, batches: m.batches.filter(b => b.id !== batch.id) } : m); saveMedicines(updated); }} style={{ background: '#fff0f0', border: '1px solid #e74c3c', color: '#e74c3c', borderRadius: '4px', padding: '2px 6px', cursor: 'pointer', fontSize: '11px' }}>🗑️</button>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          )}
                          {batches.length === 0 && (
                            <div style={{ fontSize: '11px', color: '#bbb', marginTop: '5px', textAlign: 'center' }}>لا توجد دفعات — اضغط "📦 دفعة" لإضافة كمية مع تاريخ انتهاء</div>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {/* Modal إضافة دفعة */}
                  {showAddMedicineBatch && medicineBatchId && (
                    <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1200, padding: '20px' }} onClick={() => { setShowAddMedicineBatch(false); setEditBatchId(null); setMedicineBatchForm({ boxes: '', expiry: '', purchaseDate: '', cost: '', notes: '' }); }}>
                      <div style={{ background: 'white', borderRadius: '12px', maxWidth: '420px', width: '100%', overflow: 'hidden' }} onClick={e => e.stopPropagation()}>
                        <div style={{ background: 'linear-gradient(135deg, #117a65, #0e6655)', padding: '14px 18px', color: 'white' }}>
                          <h3 style={{ margin: 0, fontSize: '15px' }}>{editBatchId ? '✏️ تعديل دفعة' : '📦 إضافة دفعة'} — {medicines.find(m => m.id === medicineBatchId)?.name}</h3>
                          <p style={{ margin: '3px 0 0', fontSize: '11px', opacity: 0.85 }}>كل دفعة لها كميتها وسعرها وتاريخ انتهائها الخاص</p>
                        </div>
                        <div style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: '11px' }}>
                          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                            <div><label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '4px' }}>📦 الكمية ({medicines.find(m => m.id === medicineBatchId)?.unit}) *</label><input type="number" min="1" value={medicineBatchForm.boxes} onChange={e => setMedicineBatchForm(p => ({ ...p, boxes: e.target.value }))} placeholder="مثال: 3" style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px', width: '100%', fontSize: '13px' }} /></div>
                            <div><label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '4px' }}>💰 سعر الوحدة (ريال)</label><input type="number" min="0" step="0.5" value={medicineBatchForm.cost} onChange={e => setMedicineBatchForm(p => ({ ...p, cost: e.target.value }))} placeholder="مثال: 25" style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px', width: '100%', fontSize: '13px' }} /></div>
                            <div><label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '4px' }}>📅 تاريخ الشراء</label><input type="date" value={medicineBatchForm.purchaseDate} onChange={e => setMedicineBatchForm(p => ({ ...p, purchaseDate: e.target.value }))} style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px', width: '100%', fontSize: '13px' }} /></div>
                            <div><label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '4px' }}>📅 تاريخ الانتهاء *</label><input type="date" value={medicineBatchForm.expiry} onChange={e => setMedicineBatchForm(p => ({ ...p, expiry: e.target.value }))} style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px', width: '100%', fontSize: '13px' }} /></div>
                          </div>
                          {medicineBatchForm.boxes && medicineBatchForm.cost && (
                            <div style={{ background: '#d5f5e3', borderRadius: '6px', padding: '7px 12px', fontSize: '12px', color: '#27ae60', fontWeight: 'bold' }}>
                              💵 إجمالي الدفعة: {(parseFloat(medicineBatchForm.boxes) * parseFloat(medicineBatchForm.cost)).toFixed(2)} ريال
                            </div>
                          )}
                          <div><label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '4px' }}>📝 ملاحظة</label><input value={medicineBatchForm.notes} onChange={e => setMedicineBatchForm(p => ({ ...p, notes: e.target.value }))} placeholder="مثال: من صيدلية كذا، لوط رقم..." style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px', width: '100%', fontSize: '13px' }} /></div>
                          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                            <button onClick={handleSaveMedicineBatch} style={{ background: '#117a65', color: 'white', border: 'none', padding: '10px', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold' }}>✓ حفظ</button>
                            <button onClick={() => { setShowAddMedicineBatch(false); setEditBatchId(null); setMedicineBatchForm({ boxes: '', expiry: '', purchaseDate: '', cost: '', notes: '' }); }} style={{ background: '#ddd', border: 'none', padding: '10px', borderRadius: '6px', cursor: 'pointer' }}>إلغاء</button>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* نموذج إضافة/تعديل دواء */}
                  {showAddMedicine ? (
                    <div style={{ background: '#f0f9f6', border: '2px solid #117a65', borderRadius: '10px', padding: '15px' }}>
                      <h4 style={{ color: '#117a65', margin: '0 0 12px' }}>{editMedicineId ? '✏️ تعديل اسم الدواء' : '➕ إضافة دواء جديد'}</h4>
                      <p style={{ fontSize: '12px', color: '#888', margin: '0 0 10px' }}>بعد الإضافة اضغط "📦 دفعة" لإضافة الكميات مع تواريخ انتهائها</p>
                      <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr', gap: '10px' }}>
                        <div><label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '4px' }}>اسم الدواء *</label><input value={medicineForm.name} onChange={e => setMedicineForm(p => ({ ...p, name: e.target.value }))} placeholder="مثال: بي كمبلكس" style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px', width: '100%', fontSize: '13px' }} /></div>
                        <div><label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '4px' }}>وحدة القياس</label>
                          <select value={medicineForm.unit} onChange={e => setMedicineForm(p => ({ ...p, unit: e.target.value }))} style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px', width: '100%', fontSize: '13px' }}>
                            <option>علبة</option><option>زجاجة</option><option>كيس</option><option>قارورة</option><option>حبة</option><option>لتر</option>
                          </select>
                        </div>
                        <div><label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '4px' }}>تكلفة الوحدة (ريال)</label><input type="number" min="0" value={medicineForm.cost} onChange={e => setMedicineForm(p => ({ ...p, cost: e.target.value }))} placeholder="مثال: 25" style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px', width: '100%', fontSize: '13px' }} /></div>
                      </div>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginTop: '12px' }}>
                        <button onClick={handleSaveMedicine} style={{ background: '#117a65', color: 'white', border: 'none', padding: '10px', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold' }}>✓ حفظ</button>
                        <button onClick={() => { setShowAddMedicine(false); setEditMedicineId(null); setMedicineForm({ name: '', unit: 'علبة', cost: '' }); }} style={{ background: '#ddd', border: 'none', padding: '10px', borderRadius: '6px', cursor: 'pointer' }}>إلغاء</button>
                      </div>
                    </div>
                  ) : (
                    <button onClick={() => setShowAddMedicine(true)} style={{ width: '100%', padding: '11px', background: '#117a65', color: 'white', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold', fontSize: '13px' }}>➕ إضافة دواء جديد</button>
                  )}
                </div>
              )}

              {/* ===== تبويب سجل العلاجات ===== */}
              {vetTab === 'treatments' && (
                <div style={{ padding: '15px 20px' }}>
                  {/* نموذج إضافة علاج */}
                  {showAddTreatment ? (
                    <div style={{ background: '#f0f4ff', border: '2px solid #2471a3', borderRadius: '10px', padding: '15px', marginBottom: '15px' }}>
                      <h4 style={{ color: '#2471a3', margin: '0 0 12px' }}>➕ تسجيل علاج جديد</h4>
                      <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr', gap: '10px' }}>
                        <div>
                          <label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '4px' }}>رقم الحيوان *</label>
                          <input value={treatmentForm.animalNumber} onChange={e => setTreatmentForm(p => ({ ...p, animalNumber: e.target.value }))} placeholder="مثال: 1234" style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px', width: '100%', fontSize: '13px' }} />
                        </div>
                        <div>
                          <label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '4px' }}>نوع الحيوان</label>
                          <select value={treatmentForm.animalType} onChange={e => setTreatmentForm(p => ({ ...p, animalType: e.target.value }))} style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px', width: '100%', fontSize: '13px' }}>
                            {animalTypes.map(t => <option key={t} value={t}>{t === 'sheep' ? '🐑 ضان' : t === 'goat' ? '🐐 ماعز' : `🐄 ${t}`}</option>)}
                          </select>
                        </div>
                        <div>
                          <label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '4px' }}>📅 تاريخ العلاج</label>
                          <input type="date" value={treatmentForm.date} onChange={e => setTreatmentForm(p => ({ ...p, date: e.target.value }))} style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px', width: '100%', fontSize: '13px' }} />
                        </div>
                        <div>
                          <label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '4px' }}>💊 الدواء المستخدم *</label>
                          <select value={treatmentForm.medicine} onChange={e => setTreatmentForm(p => ({ ...p, medicine: e.target.value }))} style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px', width: '100%', fontSize: '13px' }}>
                            <option value="">اختر الدواء</option>
                            {medicines.map(m => <option key={m.id} value={m.name}>{m.name}</option>)}
                            <option value="أخرى">أخرى</option>
                          </select>
                        </div>
                        <div>
                          <label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '4px' }}>الجرعة</label>
                          <input value={treatmentForm.dose} onChange={e => setTreatmentForm(p => ({ ...p, dose: e.target.value }))} placeholder="مثال: 5ml يومياً" style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px', width: '100%', fontSize: '13px' }} />
                        </div>
                        <div>
                          <label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '4px' }}>نتيجة العلاج</label>
                          <select value={treatmentForm.result} onChange={e => setTreatmentForm(p => ({ ...p, result: e.target.value }))} style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px', width: '100%', fontSize: '13px' }}>
                            <option value="pending">⏳ جاري العلاج</option>
                            <option value="success">✅ تعافى</option>
                            <option value="failed">❌ لم يتعافَ</option>
                            <option value="died">💀 نفق</option>
                          </select>
                        </div>
                        <div style={{ gridColumn: isMobile ? '1' : '1 / -1' }}>
                          <label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '4px' }}>📝 ملاحظات (وصف المرض، الأعراض)</label>
                          <textarea value={treatmentForm.notes} onChange={e => setTreatmentForm(p => ({ ...p, notes: e.target.value }))} placeholder="مثال: إسهال مائي، ضعف عام، رفض الأكل..." rows={2} style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px', width: '100%', fontSize: '13px', fontFamily: 'inherit', resize: 'vertical' }} />
                        </div>
                      </div>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginTop: '12px' }}>
                        <button onClick={handleSaveTreatment} style={{ background: '#2471a3', color: 'white', border: 'none', padding: '10px', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold' }}>✓ حفظ</button>
                        <button onClick={() => setShowAddTreatment(false)} style={{ background: '#ddd', border: 'none', padding: '10px', borderRadius: '6px', cursor: 'pointer' }}>إلغاء</button>
                      </div>
                    </div>
                  ) : (
                    <button onClick={() => setShowAddTreatment(true)} style={{ width: '100%', padding: '11px', background: '#2471a3', color: 'white', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold', fontSize: '13px', marginBottom: '15px' }}>➕ تسجيل علاج جديد</button>
                  )}

                  {/* قائمة العلاجات */}
                  {treatmentRecords.length === 0 ? (
                    <div style={{ textAlign: 'center', padding: '30px', color: '#bbb' }}>لا توجد سجلات علاج بعد</div>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                      {[...treatmentRecords].sort((a, b) => new Date(b.date) - new Date(a.date)).map(tr => {
                        const resultColors = { success: '#27ae60', failed: '#e74c3c', died: '#7f8c8d', pending: '#e67e22' };
                        const resultLabels = { success: '✅ تعافى', failed: '❌ لم يتعافَ', died: '💀 نفق', pending: '⏳ جاري' };
                        return (
                          <div key={tr.id} style={{ background: 'white', border: '1px solid #eee', borderRadius: '10px', padding: '12px 15px', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '10px', flexWrap: 'wrap' }}>
                            <div style={{ flex: 1 }}>
                              <div style={{ fontWeight: 'bold', fontSize: '14px', color: '#1a1a1a' }}>
                                رقم {tr.animalNumber}
                                <span style={{ marginRight: '8px', fontSize: '12px', color: '#888' }}>{tr.animalType === 'sheep' ? '🐑' : tr.animalType === 'goat' ? '🐐' : '🐄'}</span>
                              </div>
                              <div style={{ fontSize: '12px', color: '#666', marginTop: '4px', display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
                                <span>📅 {new Date(tr.date).toLocaleDateString('en-GB')}</span>
                                <span>💊 {tr.medicine}</span>
                                {tr.dose && <span>💉 {tr.dose}</span>}
                              </div>
                              {tr.notes && <div style={{ fontSize: '12px', color: '#888', marginTop: '4px', background: '#f9f9f9', padding: '4px 8px', borderRadius: '5px' }}>{tr.notes}</div>}
                            </div>
                            <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                              <span style={{ background: resultColors[tr.result] + '20', color: resultColors[tr.result], fontSize: '11px', padding: '3px 8px', borderRadius: '8px', fontWeight: 'bold', whiteSpace: 'nowrap' }}>{resultLabels[tr.result]}</span>
                              <button onClick={() => { if (window.confirm('حذف هذا السجل؟')) saveTreatments(treatmentRecords.filter(t => t.id !== tr.id)); }} style={{ background: '#fff0f0', border: '1px solid #e74c3c', color: '#e74c3c', borderRadius: '5px', padding: '4px 7px', cursor: 'pointer', fontSize: '12px' }}>🗑️</button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* ===== تبويب التجارب الناجحة ===== */}
              {vetTab === 'experiences' && (
                <div style={{ padding: '15px 20px' }}>
                  {/* نموذج إضافة تجربة */}
                  {showAddExperience ? (
                    <div style={{ background: '#fffbf0', border: '2px solid #d4ac0d', borderRadius: '10px', padding: '15px', marginBottom: '15px' }}>
                      <h4 style={{ color: '#b7950b', margin: '0 0 12px' }}>{editExperienceId ? '✏️ تعديل تجربة' : '➕ إضافة تجربة ناجحة'}</h4>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                        <div>
                          <label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '4px' }}>🦠 المرض أو الحالة *</label>
                          <input value={experienceForm.disease} onChange={e => setExperienceForm(p => ({ ...p, disease: e.target.value }))} placeholder="مثال: إسهال مائي حاد، التهاب رئوي..." style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px', width: '100%', fontSize: '13px' }} />
                        </div>
                        <div>
                          <label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '4px' }}>🔍 الأعراض</label>
                          <textarea value={experienceForm.symptoms} onChange={e => setExperienceForm(p => ({ ...p, symptoms: e.target.value }))} placeholder="صف الأعراض التي لاحظتها..." rows={2} style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px', width: '100%', fontSize: '13px', fontFamily: 'inherit', resize: 'vertical' }} />
                        </div>
                        <div>
                          <label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '4px' }}>💊 الدواء/الأدوية المستخدمة</label>
                          <input value={experienceForm.medicine} onChange={e => setExperienceForm(p => ({ ...p, medicine: e.target.value }))} placeholder="مثال: تايلوزين + بي كمبلكس" style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px', width: '100%', fontSize: '13px' }} />
                        </div>
                        <div>
                          <label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '4px' }}>📋 طريقة العلاج *</label>
                          <textarea value={experienceForm.treatment} onChange={e => setExperienceForm(p => ({ ...p, treatment: e.target.value }))} placeholder="اشرح طريقة العلاج بالتفصيل — الجرعة، المدة، التكرار..." rows={3} style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px', width: '100%', fontSize: '13px', fontFamily: 'inherit', resize: 'vertical' }} />
                        </div>
                        <div>
                          <label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '6px' }}>
                            ⭐ نسبة النجاح: <span style={{ color: '#d4ac0d', fontSize: '14px' }}>{experienceForm.successRate}%</span>
                          </label>
                          <input type="range" min="10" max="100" step="5" value={experienceForm.successRate} onChange={e => setExperienceForm(p => ({ ...p, successRate: parseInt(e.target.value) }))} style={{ width: '100%', accentColor: '#d4ac0d' }} />
                          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: '#bbb' }}><span>10%</span><span>50%</span><span>100%</span></div>
                        </div>
                        <div>
                          <label style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', marginBottom: '4px' }}>📝 ملاحظات إضافية</label>
                          <textarea value={experienceForm.notes} onChange={e => setExperienceForm(p => ({ ...p, notes: e.target.value }))} placeholder="أي تفاصيل إضافية مفيدة..." rows={2} style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px', width: '100%', fontSize: '13px', fontFamily: 'inherit', resize: 'vertical' }} />
                        </div>
                      </div>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginTop: '12px' }}>
                        <button onClick={handleSaveExperience} style={{ background: '#d4ac0d', color: 'white', border: 'none', padding: '10px', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold' }}>✓ حفظ</button>
                        <button onClick={() => { setShowAddExperience(false); setEditExperienceId(null); setExperienceForm({ disease: '', symptoms: '', treatment: '', medicine: '', successRate: 90, notes: '' }); }} style={{ background: '#ddd', border: 'none', padding: '10px', borderRadius: '6px', cursor: 'pointer' }}>إلغاء</button>
                      </div>
                    </div>
                  ) : (
                    <button onClick={() => setShowAddExperience(true)} style={{ width: '100%', padding: '11px', background: '#d4ac0d', color: 'white', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold', fontSize: '13px', marginBottom: '15px' }}>➕ إضافة تجربة ناجحة</button>
                  )}

                  {experiences.length === 0 ? (
                    <div style={{ textAlign: 'center', padding: '30px', color: '#bbb' }}>
                      <div style={{ fontSize: '36px', marginBottom: '8px' }}>📖</div>
                      <div>ابدأ بتوثيق تجاربك الناجحة — ستكون مرجعاً قيّماً</div>
                    </div>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                      {[...experiences].sort((a, b) => b.successRate - a.successRate).map(exp => {
                        const rateColor = exp.successRate >= 80 ? '#27ae60' : exp.successRate >= 60 ? '#e67e22' : '#e74c3c';
                        return (
                          <div key={exp.id} style={{ background: 'white', border: '1.5px solid #f0e68c', borderRadius: '12px', overflow: 'hidden' }}>
                            {/* رأس التجربة */}
                            <div style={{ background: '#fffbf0', padding: '12px 15px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #f0e68c' }}>
                              <div>
                                <div style={{ fontWeight: 'bold', fontSize: '15px', color: '#14352c' }}>🦠 {exp.disease}</div>
                                {exp.medicine && <div style={{ fontSize: '12px', color: '#888', marginTop: '2px' }}>💊 {exp.medicine}</div>}
                              </div>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                <div style={{ textAlign: 'center', background: rateColor + '20', border: `2px solid ${rateColor}`, borderRadius: '8px', padding: '4px 10px' }}>
                                  <div style={{ fontSize: '16px', fontWeight: 'bold', color: rateColor }}>{exp.successRate}%</div>
                                  <div style={{ fontSize: '10px', color: rateColor }}>نجاح</div>
                                </div>
                                <button onClick={() => { setExperienceForm({ disease: exp.disease, symptoms: exp.symptoms || '', treatment: exp.treatment, medicine: exp.medicine || '', successRate: exp.successRate, notes: exp.notes || '' }); setEditExperienceId(exp.id); setShowAddExperience(true); }} style={{ background: '#f0f9f6', border: '1px solid #117a65', color: '#117a65', borderRadius: '6px', padding: '5px 8px', cursor: 'pointer', fontSize: '12px' }}>✏️</button>
                                <button onClick={() => { if (window.confirm('حذف هذه التجربة؟')) saveExperiences(experiences.filter(e => e.id !== exp.id)); }} style={{ background: '#fff0f0', border: '1px solid #e74c3c', color: '#e74c3c', borderRadius: '6px', padding: '5px 8px', cursor: 'pointer', fontSize: '12px' }}>🗑️</button>
                              </div>
                            </div>
                            {/* تفاصيل */}
                            <div style={{ padding: '12px 15px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                              {exp.symptoms && (
                                <div style={{ background: '#fef9e7', borderRadius: '6px', padding: '8px 10px' }}>
                                  <span style={{ fontSize: '11px', fontWeight: 'bold', color: '#b7950b' }}>🔍 الأعراض: </span>
                                  <span style={{ fontSize: '12px', color: '#555' }}>{exp.symptoms}</span>
                                </div>
                              )}
                              <div style={{ background: '#f0f9f6', borderRadius: '6px', padding: '8px 10px' }}>
                                <span style={{ fontSize: '11px', fontWeight: 'bold', color: '#117a65' }}>📋 طريقة العلاج: </span>
                                <span style={{ fontSize: '12px', color: '#555', whiteSpace: 'pre-wrap' }}>{exp.treatment}</span>
                              </div>
                              {exp.notes && (
                                <div style={{ background: '#f4f6f7', borderRadius: '6px', padding: '8px 10px' }}>
                                  <span style={{ fontSize: '11px', fontWeight: 'bold', color: '#666' }}>📝 ملاحظات: </span>
                                  <span style={{ fontSize: '12px', color: '#555' }}>{exp.notes}</span>
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>

            <div style={{ padding: '13px 20px', borderTop: '1px solid #eee' }}>
              <button onClick={() => setShowVetLibrary(false)} style={{ width: '100%', background: '#117a65', color: 'white', border: 'none', padding: '11px', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold', fontSize: '14px' }}>إغلاق</button>
            </div>
          </div>
        </div>
      )}

      {/* Modal المبيعات والأرباح */}
      {showSalesReport && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.6)', display: 'flex', justifyContent: 'center', alignItems: 'flex-start', zIndex: 1000, padding: '20px', overflowY: 'auto' }} onClick={() => setShowSalesReport(false)}>
          <div style={{ background: 'white', borderRadius: '12px', maxWidth: '720px', width: '100%', marginTop: '20px', overflow: 'hidden' }} onClick={e => e.stopPropagation()}>

            {/* Header */}
            <div style={{ background: 'linear-gradient(135deg, #d4ac0d, #b7950b)', padding: '20px 25px', color: 'white' }}>
              <h2 style={{ margin: 0, fontSize: '18px' }}>💰 المبيعات والأرباح</h2>
              <p style={{ margin: '5px 0 0', fontSize: '12px', opacity: 0.9 }}>تتبع مبيعاتك وأرباحك في أي فترة زمنية</p>
            </div>

            {/* التبويبان */}
            <div style={{ display: 'flex', borderBottom: '2px solid #eee' }}>
              {[
                { key: 'sales', label: '📋 تقرير المبيعات' },
                { key: 'profits', label: '📊 تقرير الأرباح' },
              ].map(tab => (
                <button key={tab.key} onClick={() => setSalesReportTab(tab.key)} style={{ flex: 1, padding: '13px', background: salesReportTab === tab.key ? '#fef9e7' : 'white', border: 'none', borderBottom: salesReportTab === tab.key ? '3px solid #d4ac0d' : '3px solid transparent', cursor: 'pointer', fontWeight: salesReportTab === tab.key ? 'bold' : 'normal', color: salesReportTab === tab.key ? '#b7950b' : '#666', fontSize: '13px', transition: 'all 0.2s' }}>
                  {tab.label}
                </button>
              ))}
            </div>

            {/* الفلاتر */}
            <div style={{ padding: '15px 20px', background: '#fef9e7', borderBottom: '1px solid #f9e79f' }}>
              <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr 1fr', gap: '10px', alignItems: 'end' }}>
                <div>
                  <label style={{ fontSize: '12px', fontWeight: 'bold', color: '#555', display: 'block', marginBottom: '4px' }}>نوع الحيوان</label>
                  <select value={salesReportType} onChange={e => setSalesReportType(e.target.value)} style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px', width: '100%', fontSize: '13px' }}>
                    <option value="all">الكل</option>
                    {animalTypes.map(t => <option key={t} value={t}>{t === 'sheep' ? '🐑 ضان' : t === 'goat' ? '🐐 ماعز' : `🐄 ${t}`}</option>)}
                  </select>
                </div>
                <div>
                  <label style={{ fontSize: '12px', fontWeight: 'bold', color: '#555', display: 'block', marginBottom: '4px' }}>📅 من تاريخ</label>
                  <input type="date" value={salesDateFrom} onChange={e => setSalesDateFrom(e.target.value)} style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px', width: '100%', fontSize: '13px' }} />
                </div>
                <div>
                  <label style={{ fontSize: '12px', fontWeight: 'bold', color: '#555', display: 'block', marginBottom: '4px' }}>📅 إلى تاريخ</label>
                  <input type="date" value={salesDateTo} onChange={e => setSalesDateTo(e.target.value)} style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px', width: '100%', fontSize: '13px' }} />
                </div>
              </div>
            </div>

            {/* ملخص أرقام */}
            <div style={{ padding: '15px 20px', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: '10px', background: '#fffbf0', borderBottom: '1px solid #eee' }}>
              {[
                { label: 'عدد المبيعات', val: salesReportData.list.length, color: '#2471a3', icon: '🐑' },
                { label: 'إجمالي البيع', val: salesReportData.totalSales.toLocaleString() + ' ر', color: '#27ae60', icon: '💵' },
                { label: 'إجمالي الشراء', val: salesReportData.totalCost.toLocaleString() + ' ر', color: '#e67e22', icon: '🛒' },
                { label: 'صافي الربح', val: salesReportData.totalProfit.toLocaleString() + ' ر', color: salesReportData.totalProfit >= 0 ? '#27ae60' : '#e74c3c', icon: salesReportData.totalProfit >= 0 ? '📈' : '📉' },
              ].map(s => (
                <div key={s.label} style={{ background: 'white', borderRadius: '8px', padding: '10px', textAlign: 'center', border: '1px solid #f0e68c' }}>
                  <div style={{ fontSize: '16px', fontWeight: 'bold', color: s.color }}>{s.icon} {s.val}</div>
                  <div style={{ fontSize: '11px', color: '#888', marginTop: '3px' }}>{s.label}</div>
                </div>
              ))}
            </div>

            {/* المحتوى حسب التبويب */}
            <div style={{ padding: '15px 20px', maxHeight: '420px', overflowY: 'auto' }}>
              {salesReportData.list.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '50px', color: '#999' }}>
                  <div style={{ fontSize: '40px', marginBottom: '10px' }}>📭</div>
                  <div>لا توجد مبيعات في هذه الفترة</div>
                  {!salesDateFrom && <div style={{ fontSize: '12px', marginTop: '8px', color: '#bbb' }}>حدد تاريخ البداية لتصفية النتائج</div>}
                </div>
              ) : salesReportTab === 'sales' ? (
                // ===== تبويب المبيعات =====
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {salesReportData.list.map((animal, i) => (
                    <div key={`${animal.type}-${animal.id}`} style={{ background: 'white', border: '1px solid #f0e68c', borderRadius: '10px', padding: '12px 15px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
                      <div>
                        <div style={{ fontWeight: 'bold', fontSize: '15px', color: '#14352c' }}>
                          #{animal.number}
                          <span style={{ marginRight: '8px', fontSize: '12px', color: '#888' }}>{animal.type === 'sheep' ? '🐑 ضان' : animal.type === 'goat' ? '🐐 ماعز' : `🐄 ${animal.type}`}</span>
                        </div>
                        <div style={{ fontSize: '12px', color: '#888', marginTop: '3px' }}>
                          📅 تاريخ البيع: {new Date(animal.saleDate).toLocaleDateString('en-GB')}
                          {animal.purchaseDate && <span style={{ marginRight: '10px' }}>🛒 تاريخ الشراء: {new Date(animal.purchaseDate).toLocaleDateString('en-GB')}</span>}
                        </div>
                      </div>
                      <div style={{ textAlign: 'left', display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                        {animal.purchasePriceNum > 0 && (
                          <div style={{ background: '#fdebd0', borderRadius: '6px', padding: '6px 10px', textAlign: 'center' }}>
                            <div style={{ fontSize: '13px', fontWeight: 'bold', color: '#e67e22' }}>{animal.purchasePriceNum.toLocaleString()} ر</div>
                            <div style={{ fontSize: '10px', color: '#e67e22' }}>سعر الشراء</div>
                          </div>
                        )}
                        <div style={{ background: '#d5f5e3', borderRadius: '6px', padding: '6px 10px', textAlign: 'center' }}>
                          <div style={{ fontSize: '13px', fontWeight: 'bold', color: '#27ae60' }}>{animal.salePriceNum.toLocaleString()} ر</div>
                          <div style={{ fontSize: '10px', color: '#27ae60' }}>سعر البيع</div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                // ===== تبويب الأرباح =====
                <div>
                  {salesReportData.withProfit.length === 0 ? (
                    <div style={{ textAlign: 'center', padding: '30px', background: '#fef9e7', borderRadius: '10px', color: '#b7950b' }}>
                      <div style={{ fontSize: '30px', marginBottom: '8px' }}>⚠️</div>
                      <div style={{ fontWeight: 'bold', marginBottom: '5px' }}>لا يوجد سعر شراء مسجل</div>
                      <div style={{ fontSize: '12px' }}>عند إضافة أو تعديل حيوان، أدخل "سعر الشراء" لحساب الربح الصافي</div>
                    </div>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                      {salesReportData.withProfit
                        .sort((a, b) => b.profit - a.profit)
                        .map(animal => {
                          const isProfit = animal.profit >= 0;
                          return (
                            <div key={`${animal.type}-${animal.id}`} style={{ background: isProfit ? '#f9fff9' : '#fff9f9', border: `1px solid ${isProfit ? '#a9dfbf' : '#f1948a'}`, borderRadius: '10px', padding: '12px 15px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
                              <div>
                                <div style={{ fontWeight: 'bold', fontSize: '15px', color: '#14352c' }}>
                                  #{animal.number}
                                  <span style={{ marginRight: '8px', fontSize: '12px', color: '#888' }}>{animal.type === 'sheep' ? '🐑' : animal.type === 'goat' ? '🐐' : '🐄'}</span>
                                </div>
                                <div style={{ fontSize: '12px', color: '#888', marginTop: '3px', display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
                                  <span>🛒 شراء: {animal.purchasePriceNum.toLocaleString()} ر</span>
                                  <span>💵 بيع: {animal.salePriceNum.toLocaleString()} ر</span>
                                  <span>📅 {new Date(animal.saleDate).toLocaleDateString('en-GB')}</span>
                                </div>
                              </div>
                              <div style={{ background: isProfit ? '#27ae60' : '#e74c3c', color: 'white', borderRadius: '8px', padding: '8px 14px', textAlign: 'center', minWidth: '90px' }}>
                                <div style={{ fontSize: '16px', fontWeight: 'bold' }}>{isProfit ? '+' : ''}{animal.profit.toLocaleString()}</div>
                                <div style={{ fontSize: '10px', opacity: 0.9 }}>ريال {isProfit ? 'ربح' : 'خسارة'}</div>
                              </div>
                            </div>
                          );
                        })}
                      {/* ملخص نهائي */}
                      <div style={{ background: salesReportData.totalProfit >= 0 ? '#d5f5e3' : '#fadbd8', borderRadius: '10px', padding: '15px', marginTop: '5px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', border: `2px solid ${salesReportData.totalProfit >= 0 ? '#27ae60' : '#e74c3c'}` }}>
                        <span style={{ fontWeight: 'bold', fontSize: '14px', color: '#333' }}>📊 إجمالي الأرباح ({salesReportData.withProfit.length} حيوان)</span>
                        <span style={{ fontWeight: 'bold', fontSize: '18px', color: salesReportData.totalProfit >= 0 ? '#27ae60' : '#e74c3c' }}>
                          {salesReportData.totalProfit >= 0 ? '+' : ''}{salesReportData.totalProfit.toLocaleString()} ريال
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            <div style={{ padding: '15px 20px', borderTop: '1px solid #eee' }}>
              <button onClick={() => setShowSalesReport(false)} style={{ width: '100%', background: '#d4ac0d', color: 'white', border: 'none', padding: '12px', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold', fontSize: '14px' }}>إغلاق</button>
            </div>
          </div>
        </div>
      )}

      {/* Modal تقرير الأرقام */}
      {showNumbersReport && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.6)', display: 'flex', justifyContent: 'center', alignItems: 'flex-start', zIndex: 1000, padding: '20px', overflowY: 'auto' }} onClick={() => setShowNumbersReport(false)}>
          <div style={{ background: 'white', borderRadius: '12px', maxWidth: '680px', width: '100%', marginTop: '20px', overflow: 'hidden' }} onClick={e => e.stopPropagation()}>

            {/* Header */}
            <div style={{ background: 'linear-gradient(135deg, #2471a3, #1a5276)', padding: '20px 25px', color: 'white' }}>
              <h2 style={{ margin: 0, fontSize: '18px' }}>🔢 تقرير الأرقام</h2>
              <p style={{ margin: '5px 0 0', fontSize: '12px', opacity: 0.85 }}>عرض كل الأرقام وإمكانية إعادة تفعيلها</p>
            </div>

            {/* فلاتر */}
            <div style={{ padding: '15px 20px', background: '#f0f4f8', borderBottom: '1px solid #ddd' }}>
              <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr', gap: '10px', marginBottom: '12px' }}>
                <div>
                  <label style={{ fontSize: '12px', fontWeight: 'bold', color: '#555', display: 'block', marginBottom: '4px' }}>نوع الحيوان</label>
                  <select value={numbersReportType} onChange={e => setNumbersReportType(e.target.value)} style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px', width: '100%', fontSize: '13px' }}>
                    <option value="all">الكل</option>
                    {animalTypes.map(t => <option key={t} value={t}>{t === 'sheep' ? '🐑 ضان' : t === 'goat' ? '🐐 ماعز' : `🐄 ${t}`}</option>)}
                  </select>
                </div>
                <div>
                  <label style={{ fontSize: '12px', fontWeight: 'bold', color: '#555', display: 'block', marginBottom: '4px' }}>تصفية حسب الحالة</label>
                  <select value={numbersReportFilter} onChange={e => setNumbersReportFilter(e.target.value)} style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px', width: '100%', fontSize: '13px' }}>
                    <option value="all">الكل ({numbersReportData.all.length})</option>
                    <option value="active">✅ الموجودة ({numbersReportData.active.length})</option>
                    <option value="sold">💰 المباعة ({numbersReportData.sold.length})</option>
                    <option value="dead">🔪 المذبوحة/الميتة ({numbersReportData.dead.length})</option>
                    <option value="reuse">♻️ قابلة للإعادة ({numbersReportData.reuse.length})</option>
                  </select>
                </div>
              </div>

              {/* ملخص سريع */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '8px' }}>
                {[
                  { label: 'الكل', val: numbersReportData.all.length, color: '#2471a3', bg: '#d6eaf8' },
                  { label: '✅ موجود', val: numbersReportData.active.length, color: '#27ae60', bg: '#d5f5e3' },
                  { label: '💰 مباع', val: numbersReportData.sold.length, color: '#e67e22', bg: '#fdebd0' },
                  { label: '🔪 ذُبح', val: numbersReportData.dead.length, color: '#e74c3c', bg: '#fadbd8' },
                ].map(s => (
                  <div key={s.label} style={{ background: s.bg, borderRadius: '8px', padding: '8px', textAlign: 'center' }}>
                    <div style={{ fontSize: '18px', fontWeight: 'bold', color: s.color }}>{s.val}</div>
                    <div style={{ fontSize: '11px', color: s.color }}>{s.label}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* القائمة */}
            <div style={{ padding: '15px 20px', maxHeight: '420px', overflowY: 'auto' }}>
              {(() => {
                const list = numbersReportFilter === 'all' ? numbersReportData.all
                  : numbersReportFilter === 'active' ? numbersReportData.active
                  : numbersReportFilter === 'sold' ? numbersReportData.sold
                  : numbersReportFilter === 'dead' ? numbersReportData.dead
                  : numbersReportData.reuse;
                if (list.length === 0) return (
                  <div style={{ textAlign: 'center', padding: '40px', color: '#999' }}>
                    <div style={{ fontSize: '36px', marginBottom: '10px' }}>📭</div>
                    <div>لا توجد أرقام في هذه الفئة</div>
                  </div>
                );
                return (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    {list.map(animal => {
                      const isActive = animal.status === 'active' || animal.status === 'productive';
                      const isSold = animal.status === 'sold';
                      const isDead = animal.status === 'slaughtered' || animal.status === 'dead';
                      const statusColor = isActive ? '#27ae60' : isSold ? '#e67e22' : '#e74c3c';
                      const statusBg = isActive ? '#d5f5e3' : isSold ? '#fdebd0' : '#fadbd8';
                      const statusLabel = isActive ? '✅ موجود' : isSold ? '💰 مباع' : '🔪 مذبوح/ميت';
                      const canReuse = !isActive;
                      return (
                        <div key={`${animal.type}-${animal.id}`} style={{ background: 'white', border: '1px solid #e8e8e8', borderRadius: '10px', padding: '12px 15px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', boxShadow: '0 1px 3px rgba(0,0,0,0.06)' }}>
                          <div style={{ flex: 1 }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '4px' }}>
                              <span style={{ fontWeight: 'bold', fontSize: '16px', color: '#1a5276' }}>#{animal.number}</span>
                              <span style={{ fontSize: '11px', background: statusBg, color: statusColor, padding: '2px 8px', borderRadius: '10px', fontWeight: 'bold' }}>{statusLabel}</span>
                              <span style={{ fontSize: '11px', color: '#888' }}>{animal.type === 'sheep' ? '🐑 ضان' : animal.type === 'goat' ? '🐐 ماعز' : `🐄 ${animal.type}`}</span>
                            </div>
                            <div style={{ fontSize: '12px', color: '#888', display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
                              <span>{animal.gender === 'male' ? '🐏 ذكر' : '🐑 أنثى'}</span>
                              <span>📅 {formatAge(animal.birthDate)}</span>
                              {isSold && animal.saleDate && <span>💰 بيع: {animal.saleDate}</span>}
                              {isSold && animal.salePrice && <span>💵 {animal.salePrice} ريال</span>}
                              {isDead && animal.slaughterDate && <span>📅 ذُبح: {animal.slaughterDate}</span>}
                            </div>
                          </div>
                          {/* زر إعادة التفعيل */}
                          {canReuse && (
                            <button
                              onClick={() => handleReactivate(animal)}
                              style={{ background: '#27ae60', color: 'white', border: 'none', borderRadius: '8px', padding: '8px 12px', cursor: 'pointer', fontSize: '12px', fontWeight: 'bold', whiteSpace: 'nowrap', marginRight: '8px' }}
                            >
                              ♻️ إعادة تفعيل
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                );
              })()}
            </div>

            {/* Footer */}
            <div style={{ padding: '15px 20px', borderTop: '1px solid #eee' }}>
              <button onClick={() => setShowNumbersReport(false)} style={{ width: '100%', background: '#2471a3', color: 'white', border: 'none', padding: '12px', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold', fontSize: '14px' }}>إغلاق</button>
            </div>
          </div>
        </div>
      )}

      {/* Modal تقرير العويد */}
      {showAgeReport && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.6)', display: 'flex', justifyContent: 'center', alignItems: 'flex-start', zIndex: 1000, padding: '20px', overflowY: 'auto' }} onClick={() => setShowAgeReport(false)}>
          <div style={{ background: 'white', borderRadius: '12px', maxWidth: '650px', width: '100%', marginTop: '20px', overflow: 'hidden' }} onClick={e => e.stopPropagation()}>
            
            {/* Header */}
            <div style={{ background: 'linear-gradient(135deg, #8e44ad, #6c3483)', padding: '20px 25px', color: 'white' }}>
              <h2 style={{ margin: 0, fontSize: '18px' }}>👴 تقرير العويد والكبار</h2>
              <p style={{ margin: '5px 0 0', fontSize: '12px', opacity: 0.85 }}>الحيوانات النشطة مرتبة من الأكبر للأصغر</p>
            </div>

            {/* التبويبات */}
            <div style={{ display: 'flex', borderBottom: '2px solid #eee', background: '#f2f6f3' }}>
              {[{ key: 'list', label: '👴 قائمة العويد' }, { key: 'lastbirth', label: '🐣 آخر ولادة' }].map(tab => (
                <button key={tab.key} onClick={() => setAgeReportTab(tab.key)} style={{ flex: 1, padding: '11px', background: ageReportTab === tab.key ? 'white' : 'transparent', border: 'none', borderBottom: ageReportTab === tab.key ? '3px solid #8e44ad' : '3px solid transparent', cursor: 'pointer', fontWeight: ageReportTab === tab.key ? 'bold' : 'normal', color: ageReportTab === tab.key ? '#8e44ad' : '#888', fontSize: isMobile ? '12px' : '13px' }}>
                  {tab.label}
                </button>
              ))}
            </div>
              <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr 1fr', gap: '12px', alignItems: 'end' }}>
                <div>
                  <label style={{ fontSize: '12px', fontWeight: 'bold', color: '#555', display: 'block', marginBottom: '5px' }}>نوع الحيوان</label>
                  <select
                    value={ageReportFilter.type}
                    onChange={e => setAgeReportFilter(p => ({ ...p, type: e.target.value }))}
                    style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px', width: '100%', fontSize: '13px' }}
                  >
                    <option value="all">الكل</option>
                    {animalTypes.map(t => (
                      <option key={t} value={t}>{t === 'sheep' ? '🐑 ضان' : t === 'goat' ? '🐐 ماعز' : `🐄 ${t}`}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label style={{ fontSize: '12px', fontWeight: 'bold', color: '#555', display: 'block', marginBottom: '5px' }}>الحد الأدنى للعمر (سنوات)</label>
                  <input
                    type="number" min="0" max="30"
                    value={ageReportFilter.minYears}
                    onChange={e => setAgeReportFilter(p => ({ ...p, minYears: parseInt(e.target.value) || 0 }))}
                    style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px', width: '100%', fontSize: '13px' }}
                  />
                </div>
                <div>
                  <label style={{ fontSize: '12px', fontWeight: 'bold', color: '#555', display: 'block', marginBottom: '5px' }}>الأشهر الإضافية</label>
                  <select
                    value={ageReportFilter.minMonths}
                    onChange={e => setAgeReportFilter(p => ({ ...p, minMonths: parseInt(e.target.value) }))}
                    style={{ padding: '8px', border: '1px solid #ddd', borderRadius: '6px', width: '100%', fontSize: '13px' }}
                  >
                    {[0,1,2,3,4,5,6,7,8,9,10,11].map(m => <option key={m} value={m}>{m} شهر</option>)}
                  </select>
                </div>
              </div>
              <div style={{ marginTop: '10px', fontSize: '13px', color: '#8e44ad', fontWeight: 'bold' }}>
                🔍 عرض الحيوانات التي عمرها أكثر من {ageReportFilter.minYears} سنة {ageReportFilter.minMonths > 0 ? `و ${ageReportFilter.minMonths} شهر` : ''} — النتائج: {ageReportAnimals.length}
              </div>
            </div>

            {/* النتائج */}
            <div style={{ maxHeight: '450px', overflowY: 'auto' }}>{ageReportTab === 'list' ? <div style={{ padding: '15px 25px' }}>
              {ageReportAnimals.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '40px', color: '#999' }}>
                  <div style={{ fontSize: '40px', marginBottom: '10px' }}>🔍</div>
                  <div>لا توجد حيوانات بهذا العمر</div>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  {ageReportAnimals.map((animal, index) => (
                    <div key={`${animal.type}-${animal.id}`} style={{ background: index === 0 ? '#fdf3ff' : '#f9f9f9', border: `2px solid ${index === 0 ? '#8e44ad' : '#eee'}`, borderRadius: '10px', padding: '12px 15px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        {/* ترتيب */}
                        <div style={{ background: index === 0 ? '#8e44ad' : '#ddd', color: index === 0 ? 'white' : '#555', borderRadius: '50%', width: '28px', height: '28px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold', fontSize: '13px', flexShrink: 0 }}>
                          {index + 1}
                        </div>
                        <div>
                          <div style={{ fontWeight: 'bold', fontSize: '15px', color: '#14352c' }}>
                            رقم {animal.number}
                            {index === 0 && <span style={{ marginRight: '6px', fontSize: '12px', background: '#8e44ad', color: 'white', padding: '2px 6px', borderRadius: '4px' }}>الأكبر</span>}
                          </div>
                          <div style={{ fontSize: '12px', color: '#666', marginTop: '2px' }}>
                            {animal.type === 'sheep' ? '🐑 ضان' : animal.type === 'goat' ? '🐐 ماعز' : `🐄 ${animal.type}`}
                            {' · '}
                            {animal.gender === 'male' ? '🐏 ذكر' : '🐑 أنثى'}
                            {animal.healthStatus === 'sick' && <span style={{ color: '#e74c3c', marginRight: '6px' }}> · ⚠️ مريض</span>}
                          </div>
                        </div>
                      </div>
                      {/* العمر */}
                      <div style={{ textAlign: 'center', background: 'white', padding: '8px 12px', borderRadius: '8px', border: '1px solid #ddd', minWidth: '90px' }}>
                        <div style={{ fontSize: '16px', fontWeight: 'bold', color: '#8e44ad' }}>{animal.ageYears > 0 ? `${animal.ageYears} سنة` : ''}</div>
                        <div style={{ fontSize: '13px', color: '#888' }}>{animal.ageMonths > 0 ? `${animal.ageMonths} شهر` : animal.ageYears > 0 ? 'كاملة' : ''}</div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div> : ageReportTab === 'lastbirth' ? <div style={{ padding: '15px 20px' }}>
                  <div style={{ fontSize: '12px', color: '#888', marginBottom: '12px', background: '#f2f6f3', borderRadius: '8px', padding: '8px 12px' }}>
                    يعرض آخر تاريخ ولادة لكل أنثى مع عداد الوقت المنقضي منذها
                  </div>
                  {(() => {
                    const typesToSearch = ageReportFilter.type === 'all' ? Object.keys(animals) : [ageReportFilter.type];
                    const rows = [];
                    typesToSearch.forEach(type => {
                      const typeAnimals = animals[type] || {};
                      Object.entries(typeAnimals).forEach(([num, animal]) => {
                        if (animal.gender !== 'female') return;
                        const births = animal.birthHistory || [];
                        if (births.length === 0) return;
                        const sorted = [...births].sort((a,b) => new Date(b.date) - new Date(a.date));
                        const last = sorted[0];
                        const totalDays = Math.floor((new Date() - new Date(last.date)) / 86400000);
                        const years = Math.floor(totalDays / 365);
                        const months = Math.floor((totalDays % 365) / 30);
                        const days = totalDays % 30;
                        const parts = [];
                        if (years > 0) parts.push(`${years} سنة`);
                        if (months > 0) parts.push(`${months} شهر`);
                        if (days > 0 || parts.length === 0) parts.push(`${days} يوم`);
                        rows.push({ num, type, animal, last, elapsed: parts.join(' و'), totalDays, totalBirths: births.length });
                      });
                    });
                    rows.sort((a, b) => b.totalDays - a.totalDays);
                    if (rows.length === 0) return <div style={{ textAlign: 'center', padding: '30px', color: '#bbb' }}>لا توجد إناث لديهن سجل ولادات</div>;
                    return rows.map(r => {
                      const isLong = r.totalDays > 365;
                      return (
                        <div key={`${r.type}-${r.num}`} style={{ background: isLong ? '#fff8f0' : 'white', border: `1px solid ${isLong ? '#e67e22' : '#eee'}`, borderRadius: '9px', padding: '11px 14px', marginBottom: '8px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
                          <div>
                            <div style={{ fontWeight: 'bold', fontSize: '14px', color: '#4a1a6b' }}>
                              رقم {r.num}
                              <span style={{ fontSize: '11px', color: '#888', fontWeight: 'normal', marginRight: '8px' }}>{r.type} · {r.totalBirths} ولادة إجمالاً</span>
                            </div>
                            <div style={{ fontSize: '12px', color: '#666', marginTop: '2px' }}>
                              آخر ولادة: <strong>{new Date(r.last.date).toLocaleDateString('en-GB')}</strong>
                              {r.last.count && <span style={{ marginRight: '8px', color: '#888' }}>· {r.last.count} مولود</span>}
                              {r.last.gender && <span style={{ color: '#888' }}>({r.last.gender === 'male' ? 'ذكور' : r.last.gender === 'female' ? 'إناث' : 'مختلط'})</span>}
                            </div>
                          </div>
                          <div style={{ textAlign: 'center', background: isLong ? '#fdebd0' : '#f5eef8', borderRadius: '8px', padding: '6px 14px', border: `1px solid ${isLong ? '#e67e22' : '#d2b4de'}` }}>
                            <div style={{ fontWeight: 'bold', color: isLong ? '#e67e22' : '#8e44ad', fontSize: '13px' }}>{r.elapsed}</div>
                            <div style={{ fontSize: '10px', color: '#888', marginTop: '2px' }}>بلا ولادة</div>
                          </div>
                        </div>
                      );
                    });
                  })()}
                </div> : null}
            </div>

            {/* Footer */}
            <div style={{ padding: '15px 25px', borderTop: '1px solid #eee' }}>
              <button onClick={() => setShowAgeReport(false)} style={{ width: '100%', background: '#8e44ad', color: 'white', border: 'none', padding: '12px', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold', fontSize: '14px' }}>إغلاق</button>
            </div>
          </div>
      )}

      {/* ===== صفحات v2 ===== */}
      {activePage === 'smartherd' && <SmartHerdPage animals={animals} settings={settings} animalTypes={animalTypes} alertsCount={allAlerts.length} onSaveAnimal={(type, id, data) => saveAnimalToFirebase(user.id, type, id, data)} onBirth={(a) => { setActivePage(''); setBirthForm(freshBirthForm()); setBirthResult(null); setBirthAnimal({ id: a.id, type: a.type, number: a.number }); setShowBirthModal(true); }} onNav={handleNav} onClose={() => setActivePage('')} />}
      {activePage === 'tags' && <TagRegistryPage animals={animals} settings={settings} saveSettings={saveFarmSettings} onSaveAnimal={(type, id, data) => saveAnimalToFirebase(user.id, type, id, data)} onClose={() => setActivePage('')} />}
      {activePage === 'udhiyah' && <UdhiyahPage animals={animals} settings={settings} saveSettings={saveFarmSettings} onClose={() => setActivePage('')} />}
      {activePage === 'reports' && <ReportsHub animals={animals} settings={settings} finance={{ feedPurchases, vetPurchases, foodRecords, workers }} onOpen={handleNav} onClose={() => setActivePage('')} />}
      {activePage === 'tasks' && <TasksPage tasks={tasks} saveTasks={saveTasks} settings={settings} saveSettings={saveFarmSettings} animalTypes={animalTypes} onClose={() => setActivePage('')} />}
      {activePage === 'feedcalc' && <FeedCalcPage userId={user.id} onClose={() => setActivePage('')} />}
    </div>
  );
};

export default App;
