const { Schema, model } = require('mongoose');
const D = require('../lib/defaults');

const field = new Schema({
  key: String, label: String, type: { type: String, enum: D.FIELD_TYPES }, required: Boolean, placeholder: String,
  options: [String], minLength: Number, maxLength: Number, min: Number, max: Number,
}, { _id: false });
const item = new Schema({ title: String, subtitle: String, text: String }, { _id: false });
const section = new Schema({
  id: String, type: { type: String, enum: D.SECTION_TYPES }, title: String, content: String, items: [item], enabled: { type: Boolean, default: true },
}, { _id: false });

const eventSchema = new Schema({
  org: { type: Schema.Types.ObjectId, ref: 'Organization', required: true, index: true },
  name: { type: String, required: true, trim: true },
  slug: { type: String, required: true, unique: true },
  description: String, category: String,
  date: String, startTime: String, endTime: String, // date as YYYY-MM-DD, times as HH:MM
  mode: { type: String, enum: ['online', 'offline'], default: 'offline' },
  venue: String, onlineLink: String, organizerName: String, contactEmail: String, contactPhone: String,
  banner: String, logo: String, videoUrl: String,
  status: { type: String, enum: ['draft', 'published', 'unpublished', 'cancelled', 'taken_down'], default: 'draft', index: true },
  registrationsClosed: { type: Boolean, default: false },
  regStart: Date, regEnd: Date,
  maxRegistrations: { type: Number, default: 0 }, // 0 = no event-wide limit (ticket quantities still apply)
  regCount: { type: Number, default: 0 },
  formFields: { type: [field], default: D.defaultFields },
  page: {
    template: { type: String, enum: D.TEMPLATES, default: 'classic' },
    heading: String, tagline: String, highlights: [String],
    theme: { primary: String, background: String, text: String, font: { type: String, enum: D.FONTS } },
    sections: [section],
  },
}, { timestamps: true });
module.exports = model('Event', eventSchema);
