const router = require('express').Router();
const Org = require('../models/Organization');
const Event = require('../models/Event');
const { requireAuth, requireAdmin } = require('../middleware/auth');
const { httpError, wrap } = require('../lib/http');

router.use(requireAuth, requireAdmin);

router.get('/overview', wrap(async (req, res) => {
  const [orgs, events, regs] = await Promise.all([Org.countDocuments({ role: 'org' }), Event.countDocuments(), Event.aggregate([{ $group: { _id: null, n: { $sum: '$regCount' } } }])]);
  res.json({ organizations: orgs, events, registrations: regs[0]?.n || 0 });
}));
router.get('/orgs', wrap(async (req, res) => {
  const orgs = await Org.find({ role: 'org' }).select('-passwordHash').sort('-createdAt').lean();
  const counts = await Event.aggregate([{ $group: { _id: '$org', events: { $sum: 1 }, registrations: { $sum: '$regCount' } } }]);
  const map = new Map(counts.map((c) => [String(c._id), c]));
  res.json({ orgs: orgs.map((o) => ({ ...o, events: map.get(String(o._id))?.events || 0, registrations: map.get(String(o._id))?.registrations || 0 })) });
}));
router.patch('/orgs/:id/active', wrap(async (req, res) => {
  const o = await Org.findOne({ _id: req.params.id, role: 'org' });
  if (!o) throw httpError(404, 'Organization not found');
  o.active = !!req.body.active; await o.save();
  res.json({ ok: true, active: o.active });
}));
router.get('/events', wrap(async (req, res) => {
  res.json({ events: await Event.find().select('name slug date status regCount org').populate('org', 'name').sort('-createdAt') });
}));
router.patch('/events/:id/takedown', wrap(async (req, res) => {
  const e = await Event.findById(req.params.id);
  if (!e) throw httpError(404, 'Event not found');
  e.status = req.body.takedown ? 'taken_down' : 'unpublished'; await e.save();
  res.json({ ok: true, status: e.status });
}));
module.exports = router;
