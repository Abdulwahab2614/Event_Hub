const router = require('express').Router();
const Event = require('../models/Event');
const Ticket = require('../models/TicketCategory');
const Registration = require('../models/Registration');
const { requireAuth, requireOrg } = require('../middleware/auth');
const { httpError, wrap, str, num, escapeRegex } = require('../lib/http');
const { sanitizeFields, sanitizePage, readDetails } = require('../lib/validate');
const { uniqueSlug, registrationState } = require('../lib/eventHelpers');
const { defaultPage } = require('../lib/defaults');

router.use(requireAuth, requireOrg);

// Every event lookup is scoped to the logged-in organization: another org's id simply returns 404.
const own = async (req) => {
  const e = await Event.findOne({ _id: req.params.id, org: req.org._id });
  if (!e) throw httpError(404, 'Event not found');
  return e;
};
const withTickets = async (e) => ({ event: e, tickets: await Ticket.find({ event: e._id }).sort('createdAt'), state: null });

router.get('/', wrap(async (req, res) => {
  res.json({ events: await Event.find({ org: req.org._id }).select('name slug date startTime status category regCount maxRegistrations banner registrationsClosed').sort('-createdAt') });
}));

router.post('/', wrap(async (req, res) => {
  const d = readDetails(req.body);
  const slug = await uniqueSlug(req.body.slug || d.name);
  const event = await Event.create({ ...d, org: req.org._id, slug, page: { ...defaultPage(), heading: d.name, tagline: d.description.slice(0, 200) } });
  await Ticket.create({ event: event._id, name: 'General', quantity: 100 });
  res.status(201).json({ event });
}));

router.get('/:id', wrap(async (req, res) => {
  const e = await own(req); const { tickets } = await withTickets(e);
  res.json({ event: e, tickets, state: registrationState(e, tickets) });
}));

router.put('/:id', wrap(async (req, res) => {
  const e = await own(req);
  if (['cancelled', 'taken_down'].includes(e.status)) throw httpError(400, 'This event can no longer be edited');
  Object.assign(e, readDetails(req.body));
  if (req.body.slug !== undefined && req.body.slug !== e.slug) {
    const wanted = str(req.body.slug, 60).toLowerCase();
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(wanted)) throw httpError(400, 'Fix the highlighted fields', { slug: 'Use lowercase letters, numbers and hyphens only' });
    if (await Event.findOne({ slug: wanted, _id: { $ne: e._id } })) throw httpError(409, 'Fix the highlighted fields', { slug: 'This link is already taken' });
    e.slug = wanted;
  }
  await e.save();
  res.json({ event: e });
}));

router.put('/:id/page', wrap(async (req, res) => {
  const e = await own(req);
  e.page = sanitizePage(req.body.page);
  await e.save();
  res.json({ event: e });
}));

router.put('/:id/form', wrap(async (req, res) => {
  const e = await own(req);
  e.formFields = sanitizeFields(req.body.fields);
  await e.save();
  res.json({ event: e });
}));

router.put('/:id/tickets', wrap(async (req, res) => {
  const e = await own(req);
  const incoming = Array.isArray(req.body.tickets) ? req.body.tickets : [];
  if (incoming.length < 1 || incoming.length > 15) throw httpError(400, 'Add between 1 and 15 ticket categories');
  const existing = await Ticket.find({ event: e._id });
  const names = new Set();
  const keep = new Map();
  for (const t of incoming) {
    const name = str(t.name, 80); const quantity = num(t.quantity);
    if (!name) throw httpError(400, 'Every ticket category needs a name');
    if (names.has(name.toLowerCase())) throw httpError(400, `Duplicate ticket category "${name}"`);
    names.add(name.toLowerCase());
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 1000000) throw httpError(400, `"${name}": quantity must be a whole number of at least 1`);
    if (t._id) {
      const cur = existing.find((x) => String(x._id) === String(t._id));
      if (!cur) throw httpError(400, 'Unknown ticket category');
      if (quantity < cur.registered) throw httpError(400, `"${name}" already has ${cur.registered} registrations; quantity cannot go below that`);
      keep.set(String(cur._id), { cur, name, quantity });
    }
  }
  for (const cur of existing) if (!keep.has(String(cur._id)) && cur.registered > 0) throw httpError(400, `"${cur.name}" has registrations and cannot be removed`);
  let max = num(req.body.maxRegistrations) ?? 0;
  if (!Number.isInteger(max) || max < 0) throw httpError(400, 'Maximum registrations must be 0 (no limit) or a whole number');
  if (max > 0 && max < e.regCount) throw httpError(400, `Maximum cannot be below the ${e.regCount} registrations already received`);
  const regStart = req.body.regStart ? new Date(req.body.regStart) : null; const regEnd = req.body.regEnd ? new Date(req.body.regEnd) : null;
  if ((regStart && isNaN(regStart)) || (regEnd && isNaN(regEnd))) throw httpError(400, 'Invalid registration dates');
  if (regStart && regEnd && regEnd <= regStart) throw httpError(400, 'Registration end must be after the start');

  await Ticket.deleteMany({ event: e._id, _id: { $nin: [...keep.keys()] } });
  for (const { cur, name, quantity } of keep.values()) { cur.name = name; cur.quantity = quantity; await cur.save(); }
  for (const t of incoming.filter((x) => !x._id)) await Ticket.create({ event: e._id, name: str(t.name, 80), quantity: num(t.quantity) });
  Object.assign(e, { maxRegistrations: max, regStart, regEnd });
  await e.save();
  const tickets = await Ticket.find({ event: e._id }).sort('createdAt');
  res.json({ event: e, tickets });
}));

router.post('/:id/status', wrap(async (req, res) => {
  const e = await own(req); const action = req.body.action;
  if (e.status === 'taken_down') throw httpError(403, 'This event was taken down by the platform admin');
  if (e.status === 'cancelled') throw httpError(400, 'Cancelled events cannot be changed');
  if (action === 'publish') {
    const count = await Ticket.countDocuments({ event: e._id });
    if (!count) throw httpError(400, 'Add at least one ticket category before publishing');
    e.status = 'published';
  } else if (action === 'unpublish') e.status = 'unpublished';
  else if (action === 'close') e.registrationsClosed = true;
  else if (action === 'reopen') e.registrationsClosed = false;
  else if (action === 'cancel') { e.status = 'cancelled'; e.registrationsClosed = true; }
  else throw httpError(400, 'Unknown action');
  await e.save();
  res.json({ event: e });
}));

router.delete('/:id', wrap(async (req, res) => {
  const e = await own(req);
  await Promise.all([Registration.deleteMany({ event: e._id }), Ticket.deleteMany({ event: e._id }), e.deleteOne()]);
  res.json({ ok: true });
}));

router.get('/:id/stats', wrap(async (req, res) => {
  const e = await own(req);
  const tickets = await Ticket.find({ event: e._id }).sort('createdAt');
  const perDay = await Registration.aggregate([{ $match: { event: e._id } }, { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, count: { $sum: 1 } } }, { $sort: { _id: 1 } }]);
  res.json({
    total: e.regCount, seatsRemaining: registrationState(e, tickets).seatsRemaining, maxRegistrations: e.maxRegistrations,
    perTicket: tickets.map((t) => ({ id: t._id, name: t.name, quantity: t.quantity, registered: t.registered, remaining: t.quantity - t.registered })),
    overTime: perDay.map((d) => ({ date: d._id, count: d.count })),
  });
}));

function regFilter(e, q) {
  const f = { event: e._id };
  const s = str(q.search, 100);
  if (s) { const r = new RegExp(escapeRegex(s), 'i'); f.$or = [{ name: r }, { email: r }, { phone: r }, { registrationId: r }]; }
  if (q.ticket) f.ticket = q.ticket;
  const from = q.from ? new Date(q.from) : null; const to = q.to ? new Date(q.to) : null;
  if ((from && !isNaN(from)) || (to && !isNaN(to))) {
    f.createdAt = {};
    if (from && !isNaN(from)) f.createdAt.$gte = from;
    if (to && !isNaN(to)) { to.setUTCHours(23, 59, 59, 999); f.createdAt.$lte = to; }
  }
  return f;
}

router.get('/:id/registrations', wrap(async (req, res) => {
  const e = await own(req);
  const page = Math.max(1, num(req.query.page) || 1); const limit = Math.min(100, Math.max(1, num(req.query.limit) || 20));
  const f = regFilter(e, req.query);
  const [items, total] = await Promise.all([Registration.find(f).sort('-createdAt').skip((page - 1) * limit).limit(limit), Registration.countDocuments(f)]);
  res.json({ items, total, page, pages: Math.ceil(total / limit) || 1 });
}));

const csvCell = (v) => {
  let s = Array.isArray(v) ? v.join('; ') : v == null ? '' : String(v);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`; // prevent spreadsheet formula injection
  return `"${s.replace(/"/g, '""')}"`;
};
router.get('/:id/registrations/export', wrap(async (req, res) => {
  const e = await own(req);
  const rows = await Registration.find(regFilter(e, req.query)).sort('-createdAt');
  const head = ['Registration ID', 'Ticket', 'Registered at', ...e.formFields.map((f) => f.label)];
  const lines = [head.map(csvCell).join(',')];
  for (const r of rows) lines.push([r.registrationId, r.ticketName, r.createdAt.toISOString(), ...e.formFields.map((f) => r.answers?.[f.key])].map(csvCell).join(','));
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="${e.slug}-participants.csv"`);
  res.send('\uFEFF' + lines.join('\r\n'));
}));

module.exports = router;
