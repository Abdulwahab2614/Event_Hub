const router = require('express').Router();
const Event = require('../models/Event');
const Registration = require('../models/Registration');
const { requireAuth, requireOrg } = require('../middleware/auth');
const { wrap } = require('../lib/http');

router.get('/', requireAuth, requireOrg, wrap(async (req, res) => {
  const today = new Date().toISOString().slice(0, 10);
  const events = await Event.find({ org: req.org._id }).select('name slug date startTime status regCount banner').sort('date');
  const live = events.filter((e) => !['cancelled', 'taken_down'].includes(e.status));
  const ids = events.map((e) => e._id);
  const recent = await Registration.find({ event: { $in: ids } }).sort('-createdAt').limit(8).populate('event', 'name');
  res.json({
    totals: { events: events.length, active: events.filter((e) => e.status === 'published' && e.date >= today).length, registrations: events.reduce((n, e) => n + e.regCount, 0) },
    upcoming: live.filter((e) => e.date >= today).slice(0, 6),
    past: live.filter((e) => e.date < today).reverse().slice(0, 6),
    recent: recent.map((r) => ({ id: r._id, registrationId: r.registrationId, name: r.name, email: r.email, ticketName: r.ticketName, createdAt: r.createdAt, eventName: r.event?.name, eventId: r.event?._id })),
  });
}));
module.exports = router;
