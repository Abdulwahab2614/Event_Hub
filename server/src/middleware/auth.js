const jwt = require('jsonwebtoken');
const Org = require('../models/Organization');
const { httpError, wrap } = require('../lib/http');

const sign = (org) => jwt.sign({ id: org._id }, process.env.JWT_SECRET, { expiresIn: '7d' });
const requireAuth = wrap(async (req, res, next) => {
  const h = req.headers.authorization || '';
  if (!h.startsWith('Bearer ')) throw httpError(401, 'Please log in');
  let payload;
  try { payload = jwt.verify(h.slice(7), process.env.JWT_SECRET); } catch { throw httpError(401, 'Session expired, please log in again'); }
  const org = await Org.findById(payload.id);
  if (!org) throw httpError(401, 'Account not found');
  if (!org.active) throw httpError(403, 'This account has been deactivated');
  req.org = org;
  next();
});
const requireOrg = (req, res, next) => (req.org.role === 'org' ? next() : next(httpError(403, 'Organization account required')));
const requireAdmin = (req, res, next) => (req.org.role === 'admin' ? next() : next(httpError(403, 'Admin access required')));
module.exports = { sign, requireAuth, requireOrg, requireAdmin };
