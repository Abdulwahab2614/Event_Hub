const { Schema, model } = require('mongoose');
const s = new Schema({
  event: { type: Schema.Types.ObjectId, ref: 'Event', required: true, index: true },
  registrationId: { type: String, required: true, unique: true },
  ticket: { type: Schema.Types.ObjectId, ref: 'TicketCategory', required: true },
  ticketName: String,
  name: String, email: { type: String, lowercase: true }, phone: String,
  answers: { type: Schema.Types.Mixed, default: {} }, // every submitted field, keyed by field key
}, { timestamps: true });
s.index({ event: 1, email: 1 }, { unique: true }); // one registration per email per event
module.exports = model('Registration', s);
