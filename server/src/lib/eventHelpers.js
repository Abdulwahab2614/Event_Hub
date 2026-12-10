const Event = require('../models/Event');
const { slugify } = require('./http');
const crypto = require('crypto');

async function uniqueSlug(base, exceptId) {
  let slug = slugify(base);
  for (let i = 0; i < 10; i++) {
    const clash = await Event.findOne({ slug, ...(exceptId ? { _id: { $ne: exceptId } } : {}) }).select('_id');
    if (!clash) return slug;
    slug = `${slugify(base)}-${crypto.randomBytes(2).toString('hex')}`;
  }
  return `${slugify(base)}-${Date.now()}`;
}
function registrationState(event, tickets, now = new Date()) {
  const seatsLeftTickets = tickets.reduce((n, t) => n + Math.max(0, t.quantity - t.registered), 0);
  const seatsRemaining = event.maxRegistrations > 0 ? Math.max(0, Math.min(event.maxRegistrations - event.regCount, seatsLeftTickets)) : seatsLeftTickets;
  let reason = null;
  if (event.status !== 'published') reason = 'Registrations are not open for this event';
  else if (event.registrationsClosed) reason = 'Registrations are closed';
  else if (event.regStart && now < event.regStart) reason = 'Registrations have not started yet';
  else if (event.regEnd && now > event.regEnd) reason = 'The registration period has ended';
  else if (seatsRemaining <= 0) reason = 'Sold out: no seats remaining';
  return { open: !reason, reason, seatsRemaining };
}
module.exports = { uniqueSlug, registrationState };
