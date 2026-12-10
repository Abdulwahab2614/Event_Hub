const { Schema, model } = require('mongoose');
module.exports = model('Organization', new Schema({
  name: { type: String, required: true, trim: true, maxlength: 120 },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  phone: { type: String, trim: true },
  passwordHash: { type: String, required: true },
  logo: String,
  description: { type: String, maxlength: 1000 },
  role: { type: String, enum: ['org', 'admin'], default: 'org' },
  active: { type: Boolean, default: true },
}, { timestamps: true }));
