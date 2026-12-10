export const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
export const PHONE = /^\+?[0-9][0-9\s-]{6,14}$/;

// Mirrors the server-side rules so users get instant feedback (the server re-validates everything).
export function validateField(f, v) {
  const empty = v === undefined || v === null || v === '' || (Array.isArray(v) && v.length === 0);
  if (empty) return f.required ? `${f.label} is required` : '';
  switch (f.type) {
    case 'email': return EMAIL.test(String(v).trim()) ? '' : 'Enter a valid email address';
    case 'phone': return PHONE.test(String(v).trim()) ? '' : 'Enter a valid phone number';
    case 'number': {
      const n = Number(v);
      if (!Number.isFinite(n)) return 'Enter a valid number';
      if (f.min != null && n < f.min) return `Must be at least ${f.min}`;
      if (f.max != null && n > f.max) return `Must be at most ${f.max}`;
      return '';
    }
    case 'text': case 'textarea': {
      const len = String(v).trim().length;
      if (f.minLength != null && len < f.minLength) return `Must be at least ${f.minLength} characters`;
      if (f.maxLength != null && len > f.maxLength) return `Must be at most ${f.maxLength} characters`;
      return '';
    }
    default: return '';
  }
}
export const FIELD_TYPES = [
  ['text', 'Short text'], ['textarea', 'Long text'], ['email', 'Email'], ['phone', 'Phone'], ['number', 'Number'],
  ['dropdown', 'Dropdown'], ['radio', 'Radio buttons'], ['checkbox', 'Checkboxes'], ['date', 'Date'],
];
export const CHOICE = ['dropdown', 'radio', 'checkbox'];
export const SECTION_META = {
  about: { label: 'About the event', text: true },
  schedule: { label: 'Event schedule', labels: { title: 'Session', subtitle: 'Time', text: 'Details' } },
  speakers: { label: 'Speakers & guests', labels: { title: 'Name', subtitle: 'Role / organization', text: 'Short bio' } },
  sponsors: { label: 'Sponsors', labels: { title: 'Sponsor name', subtitle: 'Tier or website' } },
  venue: { label: 'Venue details', text: true },
  faqs: { label: 'FAQs', labels: { title: 'Question', text: 'Answer' } },
  contact: { label: 'Contact information', text: true },
};
export const FONTS = { sans: 'Inter, "Segoe UI", system-ui, sans-serif', serif: 'Georgia, "Times New Roman", serif', rounded: '"Trebuchet MS", "Segoe UI", sans-serif', mono: 'ui-monospace, Menlo, Consolas, monospace' };
export const fmtDate = (d) => (d ? new Date(d + 'T00:00:00').toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }) : '');
export const fmtDateTime = (d) => (d ? new Date(d).toLocaleString(undefined, { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '');
export const toLocalInput = (d) => { if (!d) return ''; const x = new Date(d); x.setMinutes(x.getMinutes() - x.getTimezoneOffset()); return x.toISOString().slice(0, 16); };
