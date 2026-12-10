const router = require('express').Router();
const bcrypt = require('bcryptjs');
const fs = require('fs');
const path = require('path');
const rateLimit = require('express-rate-limit');
const Org = require('../models/Organization');
const upload = require('../lib/upload');
const { sign, requireAuth } = require('../middleware/auth');
const { httpError, wrap, str } = require('../lib/http');
const { EMAIL, PHONE } = require('../lib/validate');

const limiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 40, standardHeaders: true, legacyHeaders: false, message: { message: 'Too many attempts, try again later' } });
const publicOrg = (o) => ({ id: o._id, name: o.name, email: o.email, phone: o.phone, logo: o.logo, description: o.description, role: o.role });

router.post('/signup', limiter, upload.single('logo'), wrap(async (req, res) => {
  const cleanup = () => req.file && fs.unlink(path.join(__dirname, '../../uploads', req.file.filename), () => {});
  try {
    const b = req.body; const errors = {};
    const name = str(b.name, 120), email = str(b.email, 254).toLowerCase(), phone = str(b.phone, 20), description = str(b.description, 1000), password = typeof b.password === 'string' ? b.password : '';
    if (!name) errors.name = 'Organization name is required';
    if (!EMAIL.test(email)) errors.email = 'Enter a valid email';
    if (!PHONE.test(phone)) errors.phone = 'Enter a valid phone number';
    if (password.length < 8 || !/[A-Za-z]/.test(password) || !/\d/.test(password)) errors.password = 'Use at least 8 characters with a letter and a number';
    if (Object.keys(errors).length) throw httpError(400, 'Please fix the highlighted fields', errors);
    if (await Org.findOne({ email })) throw httpError(409, 'An account with this email already exists', { email: 'Already registered' });
    const org = await Org.create({ name, email, phone, description, passwordHash: await bcrypt.hash(password, 12), logo: req.file ? `/uploads/${req.file.filename}` : undefined });
    res.status(201).json({ token: sign(org), org: publicOrg(org) });
  } catch (e) { cleanup(); throw e; }
}));

router.post('/login', limiter, wrap(async (req, res) => {
  const email = str(req.body.email, 254).toLowerCase(); const password = typeof req.body.password === 'string' ? req.body.password : '';
  const org = email && (await Org.findOne({ email }));
  if (!org || !(await bcrypt.compare(password, org.passwordHash))) throw httpError(401, 'Incorrect email or password');
  if (!org.active) throw httpError(403, 'This account has been deactivated. Contact the platform admin.');
  res.json({ token: sign(org), org: publicOrg(org) });
}));

router.get('/me', requireAuth, (req, res) => res.json({ org: publicOrg(req.org) }));

// image upload for authenticated users (banners, logos)
router.post('/upload', requireAuth, upload.single('file'), (req, res, next) => (req.file ? res.status(201).json({ url: `/uploads/${req.file.filename}` }) : next(httpError(400, 'No file uploaded'))));

module.exports = router;
