const router = require('express').Router();
const crypto = require('crypto');
const QRCode = require('qrcode');
const rateLimit = require('express-rate-limit');
const Event = require('../models/Event');
const Ticket = require('../models/TicketCategory');
const Registration = require('../models/Registration');
const { httpError, wrap } = require('../lib/http');
const { validateAnswers } = require('../lib/validate');
const { registrationState } = require('../lib/eventHelpers');
const { sendConfirmation } = require('../lib/mailer');

const regLimiter = rateLimit({ windowMs: 10 * 60 * 1000, limit: 30, standardHeaders: true, legacyHeaders: false, message: { message: 'Too many attempts, try again later' } });
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const newRegId = () => 'REG-' + Array.from(crypto.randomBytes(8), (b) => ALPHABET[b % 32]).join('');

async function loadPublic(slug) {
  const e = await Event.findOne({ slug, status: 'published' }).populate('org', 'name logo active');
  if (!e || !e.org || !e.org.active) throw httpError(404, 'Event not found');
  return e;
}

router.get('/events/:slug', wrap(async (req, res) => {
  const e = await loadPublic(req.params.slug);
  const tickets = await Ticket.find({ event: e._id }).sort('createdAt');
  const o = e.toObject();
  res.json({
    event: {
      name: o.name, slug: o.slug, description: o.description, category: o.category, date: o.date, startTime: o.startTime, endTime: o.endTime, mode: o.mode,
      venue: o.venue, onlineLink: o.onlineLink, organizerName: o.organizerName, contactEmail: o.contactEmail, contactPhone: o.contactPhone,
      banner: o.banner, logo: o.logo, videoUrl: o.videoUrl, regStart: o.regStart, regEnd: o.regEnd, formFields: o.formFields, page: o.page,
      org: { name: o.org.name, logo: o.org.logo },
    },
    tickets: tickets.map((t) => ({ _id: t._id, name: t.name, quantity: t.quantity, remaining: Math.max(0, t.quantity - t.registered) })),
    state: registrationState(e, tickets),
  });
}));

router.post('/events/:slug/register', regLimiter, wrap(async (req, res) => {
  const e = await loadPublic(req.params.slug);
  const tickets = await Ticket.find({ event: e._id });
  const state = registrationState(e, tickets);
  if (!state.open) throw httpError(409, state.reason);

  const ticket = tickets.find((t) => String(t._id) === String(req.body.ticketId));
  if (!ticket) throw httpError(400, 'Choose a ticket category', { ticketId: 'Choose a ticket category' });
  const { errors, clean } = validateAnswers(e.formFields, req.body.answers);
  if (Object.keys(errors).length) throw httpError(400, 'Please fix the highlighted fields', errors);

  const emailField = e.formFields.find((f) => f.type === 'email' && f.required) || e.formFields.find((f) => f.type === 'email');
  const phoneField = e.formFields.find((f) => f.type === 'phone');
  const nameField = e.formFields.find((f) => f.key === 'full_name') || e.formFields.find((f) => f.type === 'text');
  const email = String(clean[emailField.key] || '').toLowerCase();
  const name = (nameField && clean[nameField.key]) || email;
  if (await Registration.findOne({ event: e._id, email })) throw httpError(409, 'This email is already registered for the event', emailField ? { [emailField.key]: 'Already registered' } : {});

  // Reserve seats atomically so concurrent requests can never oversell.
  const ticketLock = await Ticket.findOneAndUpdate({ _id: ticket._id, $expr: { $lt: ['$registered', '$quantity'] } }, { $inc: { registered: 1 } }, { new: true });
  if (!ticketLock) throw httpError(409, `"${ticket.name}" is sold out`, { ticketId: 'This category is sold out' });
  const eventLock = await Event.findOneAndUpdate(
    { _id: e._id, status: 'published', registrationsClosed: false, $or: [{ maxRegistrations: 0 }, { $expr: { $lt: ['$regCount', '$maxRegistrations'] } }] },
    { $inc: { regCount: 1 } }, { new: true });
  if (!eventLock) { await Ticket.updateOne({ _id: ticket._id }, { $inc: { registered: -1 } }); throw httpError(409, 'Sorry, the event just reached capacity'); }

  let reg;
  try {
    reg = await Registration.create({ event: e._id, registrationId: newRegId(), ticket: ticket._id, ticketName: ticket.name, name, email, phone: phoneField ? clean[phoneField.key] : undefined, answers: clean });
  } catch (err) {
    await Promise.all([Ticket.updateOne({ _id: ticket._id }, { $inc: { registered: -1 } }), Event.updateOne({ _id: e._id }, { $inc: { regCount: -1 } })]);
    if (err.code === 11000) throw httpError(409, 'This email is already registered for the event');
    throw err;
  }
  sendConfirmation({ to: email, name, event: e, registration: reg }).catch((err) => console.error('Email failed:', err.message));
  res.status(201).json({ registrationId: reg.registrationId });
}));

router.get('/registrations/:registrationId', wrap(async (req, res) => {
  const r = await Registration.findOne({ registrationId: req.params.registrationId }).populate('event', 'name slug date startTime endTime venue mode banner');
  if (!r) throw httpError(404, 'Registration not found');
  const [local, domain] = (r.email || '').split('@');
  res.json({
    registrationId: r.registrationId, name: r.name, ticketName: r.ticketName, createdAt: r.createdAt,
    email: domain ? `${local.slice(0, 2)}***@${domain}` : '', event: r.event,
    qr: await QRCode.toDataURL(r.registrationId, { margin: 1, width: 320 }),
  });
}));
module.exports = router;
