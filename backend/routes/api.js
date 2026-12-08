const router = require('express').Router();
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { randomUUID } = require('crypto');
const NodeCache = require('node-cache');
const Customer = require('../models/Customer');
const Hub = require('../models/Hub');
const Parcel = require('../models/Parcel');
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');
const validateParcel = require('../middleware/validateParcel');
const parcelEvents = require('../events/parcelEvents');
const cache = new NodeCache({ stdTTL: 60 });
const FLOW = ['booked', 'in-transit', 'out-for-delivery', 'delivered'];

function publicCustomer(customer) {
  return { id: customer._id, name: customer.name, email: customer.email, phone: customer.phone, role: customer.role };
}

router.post('/auth/register', async function (req, res) {
  const { name, email, password, phone } = req.body || {};
  if (typeof password !== 'string' || password.length < 6 || typeof email !== 'string' || !email.includes('@')) {
    return res.status(400).json({ success: false, message: 'Valid email and password of at least 6 characters required' });
  }
  const hashed = await bcrypt.hash(password, 10);
  const customer = await Customer.create({ name, email, password: hashed, phone, role: 'customer' });
  res.status(201).json({ success: true, customer: publicCustomer(customer) });
});

router.post('/auth/login', async function (req, res) {
  const { email, password } = req.body || {};
  if (typeof email !== 'string' || typeof password !== 'string') {
    return res.status(400).json({ success: false, message: 'Email and password required' });
  }
  const customer = await Customer.findOne({ email: email.trim().toLowerCase() }).select('+password');
  if (!customer || !await bcrypt.compare(password, customer.password)) {
    return res.status(401).json({ success: false, message: 'Incorrect email or password' });
  }
  const token = jwt.sign({ id: customer._id, role: customer.role }, process.env.JWT_SECRET, { expiresIn: '1h' });
  res.json({ success: true, token, customer: publicCustomer(customer) });
});

router.get('/hubs', async function (req, res) {
  let hubs = cache.get('hubs:all');
  if (hubs) {
    return res.set('X-Cache', 'HIT').json({ success: true, hubs });
  }
  hubs = await Hub.find().lean();
  cache.set('hubs:all', hubs);
  res.set('X-Cache', 'MISS').json({ success: true, hubs });
});

router.patch('/hubs/:id', authGuard, authorize('agent'), async function (req, res) {
  const hub = await Hub.findById(req.params.id);
  if (!hub) return res.status(404).json({ success: false, message: 'Hub not found' });
  hub.isOperational = !hub.isOperational;
  await hub.save();
  cache.del('hubs:all');
  res.json({ success: true, hub });
});

router.post('/parcels', authGuard, authorize('customer'), validateParcel, async function (req, res) {
  const { originHubId, destinationCity, weightKg, serviceType } = req.body;
  const hub = await Hub.findById(originHubId);
  if (!hub || !hub.isOperational) {
    return res.status(400).json({ success: false, message: 'Origin hub does not exist or is not operational' });
  }
  const customer = await Customer.findById(req.user.id);
  if (!customer) return res.status(401).json({ success: false, message: 'Customer no longer exists' });
  let charge = 50 + 20 * weightKg;
  if (serviceType === 'express') charge *= 1.5;
  const parcel = await Parcel.create({
    trackingId: 'SP' + Date.now() + randomUUID().slice(0, 8), customerId: req.user.id,
    originHubId, destinationCity, weightKg, serviceType, charge: Math.round(charge)
  });
  parcelEvents.emit('parcel-booked', { trackingId: parcel.trackingId, destinationCity, email: customer.email });
  res.status(201).json({ success: true, parcel });
});

router.get('/parcels/my', authGuard, authorize('customer'), async function (req, res) {
  const parcels = await Parcel.find({ customerId: req.user.id }).sort({ createdAt: -1 }).populate('originHubId', 'name city');
  res.json({ success: true, parcels });
});

router.patch('/parcels/:id/cancel', authGuard, async function (req, res) {
  const parcel = await Parcel.findById(req.params.id);
  if (!parcel) return res.status(404).json({ success: false, message: 'Parcel not found' });
  if (String(parcel.customerId) !== req.user.id) return res.status(403).json({ success: false, message: 'You do not own this parcel' });
  if (parcel.status !== 'booked') return res.status(400).json({ success: false, message: 'Only booked parcels can be cancelled' });
  const updated = await Parcel.findOneAndUpdate({ _id: parcel._id, status: 'booked' }, { status: 'cancelled' }, { new: true, runValidators: true });
  if (!updated) return res.status(400).json({ success: false, message: 'Parcel status changed. Refresh and try again.' });
  res.json({ success: true, parcel: updated });
});

router.patch('/parcels/:id/status', authGuard, authorize('agent'), async function (req, res) {
  const { status } = req.body || {};
  // Agents may paste the visible tracking ID; MongoDB IDs still work for Postman.
  let parcel;
  if (req.params.id.startsWith('SP')) parcel = await Parcel.findOne({ trackingId: req.params.id });
  else parcel = await Parcel.findById(req.params.id);
  if (!parcel) return res.status(404).json({ success: false, message: 'Parcel not found' });
  const current = FLOW.indexOf(parcel.status);
  if (current < 0 || current === FLOW.length - 1 || status !== FLOW[current + 1]) {
    return res.status(400).json({ success: false, message: 'Move forward exactly one status at a time' });
  }
  const updated = await Parcel.findOneAndUpdate({ _id: parcel._id, status: parcel.status }, { status }, { new: true, runValidators: true });
  if (!updated) return res.status(400).json({ success: false, message: 'Parcel status changed. Refresh and try again.' });
  res.json({ success: true, parcel: updated });
});

module.exports = router;
