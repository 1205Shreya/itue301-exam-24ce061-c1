const mongoose = require('mongoose');

const schema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  password: { type: String, required: true, select: false },
  phone: String,
  role: { type: String, enum: ['customer', 'agent', 'admin'], default: 'customer' }
}, { timestamps: true });

module.exports = mongoose.model('Customer', schema, 'Customer');
