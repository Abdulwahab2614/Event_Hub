const { Schema, model } = require('mongoose');
module.exports = model('TicketCategory', new Schema({
  event: { type: Schema.Types.ObjectId, ref: 'Event', required: true, index: true },
  name: { type: String, required: true, trim: true, maxlength: 80 },
  quantity: { type: Number, required: true, min: 1 },
  registered: { type: Number, default: 0 },
}, { timestamps: true }));
