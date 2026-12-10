const BASE = '/api';
export const getToken = () => localStorage.getItem('token');

async function request(path, { method = 'GET', body, form, raw } = {}) {
  const headers = {}; const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  let payload;
  if (form) payload = form;
  else if (body !== undefined) { headers['Content-Type'] = 'application/json'; payload = JSON.stringify(body); }
  let res;
  try { res = await fetch(BASE + path, { method, headers, body: payload }); }
  catch { throw Object.assign(new Error('Cannot reach the server. Check your connection.'), { errors: {} }); }
  if (raw && res.ok) return res;
  let data = null;
  try { data = await res.json(); } catch { /* empty body */ }
  if (!res.ok) throw Object.assign(new Error(data?.message || 'Something went wrong'), { status: res.status, errors: data?.errors || {} });
  return data;
}
export const api = {
  get: (p) => request(p),
  post: (p, body) => request(p, { method: 'POST', body }),
  put: (p, body) => request(p, { method: 'PUT', body }),
  patch: (p, body) => request(p, { method: 'PATCH', body }),
  del: (p) => request(p, { method: 'DELETE' }),
  form: (p, form) => request(p, { method: 'POST', form }),
  upload: async (file) => { const f = new FormData(); f.append('file', file); return (await request('/auth/upload', { method: 'POST', form: f })).url; },
};
export async function downloadFile(path, filename) {
  const res = await request(path, { raw: true });
  const url = URL.createObjectURL(await res.blob());
  const a = Object.assign(document.createElement('a'), { href: url, download: filename });
  document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url);
}
