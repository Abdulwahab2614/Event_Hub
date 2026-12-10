const crypto = require('crypto');
const { httpError, str, num } = require('./http');
const D = require('./defaults');

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE = /^\+?[0-9][0-9\s-]{6,14}$/;
const COLOR = /^#[0-9a-fA-F]{6}$/;
const URL_RE = /^https?:\/\/[^\s]+$/i;
const IMG = /^\/uploads\/[a-f0-9]{32}\.(png|jpg|webp|gif)$/;

/* ---------- form field definitions (builder) ---------- */
function sanitizeFields(input) {
  if (!Array.isArray(input) || input.length === 0 || input.length > 40) throw httpError(400, 'The form needs between 1 and 40 fields');
  const seen = new Set();
  const out = input.map((f, i) => {
    const label = str(f.label, 100);
    if (!label) throw httpError(400, `Field ${i + 1} needs a label`);
    if (!D.FIELD_TYPES.includes(f.type)) throw httpError(400, `Field "${label}" has an invalid type`);
    let key = typeof f.key === 'string' && /^[a-z][a-z0-9_]{0,39}$/i.test(f.key) ? f.key : 'f_' + crypto.randomBytes(4).toString('hex');
    while (seen.has(key)) key += crypto.randomBytes(1).toString('hex');
    seen.add(key);
    const field = { key, label, type: f.type, required: !!f.required, placeholder: str(f.placeholder, 100) };
    if (D.CHOICE_TYPES.includes(f.type)) {
      const opts = [...new Set((Array.isArray(f.options) ? f.options : []).map((o) => str(o, 100)).filter(Boolean))].slice(0, 30);
      if (opts.length < 1) throw httpError(400, `Field "${label}" needs at least one option`);
      field.options = opts;
    }
    if (['text', 'textarea'].includes(f.type)) { field.minLength = num(f.minLength); field.maxLength = num(f.maxLength); }
    if (f.type === 'number') { field.min = num(f.min); field.max = num(f.max); }
    if (field.minLength != null && field.maxLength != null && field.minLength > field.maxLength) throw httpError(400, `"${label}": min length is above max length`);
    if (field.min != null && field.max != null && field.min > field.max) throw httpError(400, `"${label}": min is above max`);
    return field;
  });
  if (!out.some((f) => f.type === 'email' && f.required)) throw httpError(400, 'The form needs a required Email field (it is used for the confirmation email)');
  return out;
}

/* ---------- participant answers ---------- */
function checkValue(f, v) {
  const empty = v === undefined || v === null || v === '' || (Array.isArray(v) && v.length === 0);
  if (empty) return f.required ? `${f.label} is required` : null;
  switch (f.type) {
    case 'email': return typeof v === 'string' && v.length <= 254 && EMAIL.test(v.trim()) ? null : 'Enter a valid email address';
    case 'phone': return typeof v === 'string' && PHONE.test(v.trim()) ? null : 'Enter a valid phone number';
    case 'number': {
      const n = Number(v);
      if (typeof v === 'object' || !Number.isFinite(n)) return 'Enter a valid number';
      if (f.min != null && n < f.min) return `Must be at least ${f.min}`;
      if (f.max != null && n > f.max) return `Must be at most ${f.max}`;
      return null;
    }
    case 'text': case 'textarea': {
      if (typeof v !== 'string') return 'Invalid value';
      const len = v.trim().length;
      if (len > (f.maxLength ?? (f.type === 'text' ? 300 : 3000))) return `Must be at most ${f.maxLength ?? (f.type === 'text' ? 300 : 3000)} characters`;
      if (f.minLength != null && len < f.minLength) return `Must be at least ${f.minLength} characters`;
      return null;
    }
    case 'dropdown': case 'radio': return typeof v === 'string' && f.options.includes(v) ? null : 'Choose one of the listed options';
    case 'checkbox': return Array.isArray(v) && v.every((x) => f.options.includes(x)) ? null : 'Choose from the listed options';
    case 'date': return typeof v === 'string' && !Number.isNaN(Date.parse(v)) ? null : 'Enter a valid date';
    default: return 'Unsupported field';
  }
}
function validateAnswers(fields, answers) {
  const errors = {}; const clean = {};
  const a = answers && typeof answers === 'object' && !Array.isArray(answers) ? answers : {};
  for (const f of fields) {
    const err = checkValue(f, a[f.key]);
    if (err) errors[f.key] = err;
    else if (a[f.key] !== undefined && a[f.key] !== '') clean[f.key] = typeof a[f.key] === 'string' ? a[f.key].trim() : a[f.key];
  }
  return { errors, clean };
}

/* ---------- landing page ---------- */
function sanitizePage(p) {
  if (!p || typeof p !== 'object') throw httpError(400, 'Invalid page data');
  const th = p.theme || {};
  const sections = (Array.isArray(p.sections) ? p.sections : []).slice(0, 20).map((s, i) => {
    if (!D.SECTION_TYPES.includes(s.type)) throw httpError(400, 'Invalid section type');
    return {
      id: str(s.id, 40) || `${s.type}-${i}`, type: s.type, title: str(s.title, 100) || D.SECTION_TITLES[s.type],
      content: str(s.content, 5000), enabled: s.enabled !== false,
      items: (Array.isArray(s.items) ? s.items : []).slice(0, 30).map((it) => ({ title: str(it.title, 150), subtitle: str(it.subtitle, 150), text: str(it.text, 1000) })),
    };
  });
  return {
    template: D.TEMPLATES.includes(p.template) ? p.template : 'classic',
    heading: str(p.heading, 150), tagline: str(p.tagline, 300),
    highlights: (Array.isArray(p.highlights) ? p.highlights : []).map((h) => str(h, 200)).filter(Boolean).slice(0, 12),
    theme: {
      primary: COLOR.test(th.primary) ? th.primary : '#0f766e', background: COLOR.test(th.background) ? th.background : '#ffffff',
      text: COLOR.test(th.text) ? th.text : '#1b1f2a', font: D.FONTS.includes(th.font) ? th.font : 'sans',
    },
    sections,
  };
}

/* ---------- event details ---------- */
function readDetails(b) {
  const errors = {};
  const d = {
    name: str(b.name, 150), description: str(b.description, 5000), category: str(b.category, 60),
    date: str(b.date, 10), startTime: str(b.startTime, 5), endTime: str(b.endTime, 5),
    mode: b.mode === 'online' ? 'online' : 'offline', venue: str(b.venue, 300), onlineLink: str(b.onlineLink, 500),
    organizerName: str(b.organizerName, 120), contactEmail: str(b.contactEmail, 254), contactPhone: str(b.contactPhone, 20),
    videoUrl: str(b.videoUrl, 500),
  };
  if (!d.name) errors.name = 'Event name is required';
  if (!d.category) errors.category = 'Category is required';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d.date) || Number.isNaN(Date.parse(d.date))) errors.date = 'Choose a valid date';
  if (!/^\d{2}:\d{2}$/.test(d.startTime)) errors.startTime = 'Choose a start time';
  if (!/^\d{2}:\d{2}$/.test(d.endTime)) errors.endTime = 'Choose an end time';
  else if (!errors.startTime && d.endTime <= d.startTime) errors.endTime = 'End time must be after start time';
  if (d.mode === 'offline' && !d.venue) errors.venue = 'Venue is required for offline events';
  if (d.mode === 'online' && d.onlineLink && !URL_RE.test(d.onlineLink)) errors.onlineLink = 'Enter a valid link starting with http(s)://';
  if (!d.organizerName) errors.organizerName = 'Organizer name is required';
  if (d.contactEmail && !EMAIL.test(d.contactEmail)) errors.contactEmail = 'Enter a valid email';
  if (d.contactPhone && !PHONE.test(d.contactPhone)) errors.contactPhone = 'Enter a valid phone number';
  if (d.videoUrl && !URL_RE.test(d.videoUrl)) errors.videoUrl = 'Enter a valid link starting with http(s)://';
  for (const k of ['banner', 'logo']) if (b[k] !== undefined) { if (b[k] === '' || b[k] === null) d[k] = ''; else if (IMG.test(b[k])) d[k] = b[k]; else errors[k] = 'Invalid image'; }
  if (Object.keys(errors).length) throw httpError(400, 'Please fix the highlighted fields', errors);
  return d;
}

module.exports = { EMAIL, PHONE, sanitizeFields, validateAnswers, sanitizePage, readDetails };
