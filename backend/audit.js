// Additional requirement checks. Run from backend: node audit.js
// Uses only new audit parcels/accounts and restores any hub it toggles.
require('dotenv').config();
const fs = require('fs');
const path = require('path');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const { randomBytes } = require('crypto');
const Customer = require('./models/Customer');
const Hub = require('./models/Hub');
const Parcel = require('./models/Parcel');
const app = require('./server');
const results = [];

function verify(label, condition) {
  assert(condition, label);
  results.push({ requirement: label, passed: true });
}

async function audit() {
  await mongoose.connect(process.env.MONGO_URI);
  await Promise.all([Customer.init(), Hub.init(), Parcel.init()]);
  const server = app.listen(0);
  await new Promise(function (resolve) { server.once('listening', resolve); });
  const base = 'http://127.0.0.1:' + server.address().port + '/api/v1';
  async function call(method, route, body, token = '') {
    const response = await fetch(base + route, {
      method,
      headers: { 'Content-Type': 'application/json', Authorization: token ? 'Bearer ' + token : '' },
      body: body === undefined ? undefined : JSON.stringify(body)
    });
    return { status: response.status, data: await response.json(), cache: response.headers.get('X-Cache') };
  }
  try {
    const privateLogin = fs.readFileSync(path.join(__dirname, '../tmp/demo-login.txt'), 'utf8');
    const email = privateLogin.match(/Customer email: (.+)/)[1].trim();
    const agentEmail = privateLogin.match(/Agent email: (.+)/)[1].trim();
    const password = privateLogin.match(/Password: (.+)/)[1].trim();
    const customer = (await call('POST', '/auth/login', { email, password })).data;
    const agent = (await call('POST', '/auth/login', { email: agentEmail, password })).data;
    verify('Existing customer and directly promoted agent can log in', !!customer.token && !!agent.token);
    verify('Customer password is hidden by default', !(await Customer.findOne({ email })).password);
    const hash = (await Customer.findOne({ email }).select('+password')).password;
    verify('Stored password is a bcrypt hash', hash.startsWith('$2') && hash !== password);
    const token = customer.token;
    const strangerEmail = 'audit' + Date.now() + '@example.com';
    const strangerPassword = randomBytes(12).toString('hex');
    await call('POST', '/auth/register', { name: 'Audit Other Customer', email: strangerEmail, password: strangerPassword });
    const stranger = (await call('POST', '/auth/login', { email: strangerEmail, password: strangerPassword })).data;
    const hubResult = await call('GET', '/hubs');
    verify('At least three seeded hubs, including a closed hub', hubResult.data.hubs.length >= 3 && hubResult.data.hubs.some(function (hub) { return !hub.isOperational; }));
    const hub = hubResult.data.hubs.find(function (item) { return item.isOperational; });
    verify('At least one operational origin hub', !!hub);
    const body = { originHubId: hub._id, destinationCity: 'Audit City', weightKg: 0.1, serviceType: 'standard' };
    const first = await call('POST', '/parcels', { ...body, status: 'delivered', charge: 999 }, token);
    verify('Minimum weight accepted; supplied status ignored; server charge calculated', first.status === 201 && first.data.parcel.status === 'booked' && first.data.parcel.charge === 52);
    const second = await call('POST', '/parcels', { ...body, weightKg: 30, serviceType: 'express' }, token);
    verify('Maximum weight accepted and express rule applied', second.status === 201 && second.data.parcel.charge === 975);
    verify('Generated tracking IDs differ', first.data.parcel.trackingId !== second.data.parcel.trackingId);
    const otherParcel = await call('POST', '/parcels', body, stranger.token);
    const own = (await call('GET', '/parcels/my', undefined, token)).data.parcels;
    verify('Customer never receives another customer parcel', !own.some(function (parcel) { return parcel._id === otherParcel.data.parcel._id; }) && own.every(function (parcel) { return parcel.customerId === customer.customer.id; }));
    verify('Parcels are sorted newest first', own.every(function (parcel, i) { return i === 0 || new Date(own[i - 1].createdAt) >= new Date(parcel.createdAt); }));
    verify('Origin is populated with name and city', own.every(function (parcel) { return parcel.originHubId && parcel.originHubId.name && parcel.originHubId.city; }));
    const forbidden = await call('PATCH', '/parcels/' + first.data.parcel._id + '/cancel', {}, stranger.token);
    verify('Different customer cannot cancel a booked parcel', forbidden.status === 403);
    const cancelled = await call('PATCH', '/parcels/' + first.data.parcel._id + '/cancel', {}, token);
    verify('Owner can cancel own booked parcel', cancelled.status === 200 && cancelled.data.parcel.status === 'cancelled');
    verify('Cancelled parcel cannot advance', (await call('PATCH', '/parcels/' + first.data.parcel._id + '/status', { status: 'in-transit' }, agent.token)).status === 400);
    verify('Missing origin hub returns 400', (await call('POST', '/parcels', { destinationCity: 'Audit', weightKg: 1, serviceType: 'standard' }, token)).status === 400);
    verify('Weight below minimum returns 400', (await call('POST', '/parcels', { ...body, weightKg: 0.09 }, token)).status === 400);
    verify('Invalid service returns 400', (await call('POST', '/parcels', { ...body, serviceType: 'overnight' }, token)).status === 400);
    const invalidName = await call('POST', '/auth/register', { email: 'missing-name' + Date.now() + '@example.com', password: strangerPassword });
    verify('Mongoose ValidationError maps to 400 with message list', invalidName.status === 400 && Array.isArray(invalidName.data.errors) && invalidName.data.errors.length > 0);
    verify('Validation error response contains no stack trace or hash', !JSON.stringify(invalidName.data).includes('stack') && !JSON.stringify(invalidName.data).includes('$2'));
    const indexes = await Parcel.collection.indexes();
    verify('Actual MongoDB compound index exists', indexes.some(function (index) { return index.key.customerId === 1 && index.key.createdAt === -1; }));
    verify('Actual tracking ID unique index exists', indexes.some(function (index) { return index.key.trackingId === 1 && index.unique; }));
    const saved = await Parcel.findById(second.data.parcel._id);
    verify('Timestamps are persisted', saved.createdAt instanceof Date && saved.updatedAt instanceof Date);
    await call('PATCH', '/hubs/' + hub._id, {}, agent.token);
    try {
      const miss = await call('GET', '/hubs');
      const hit = await call('GET', '/hubs');
      verify('Hub toggle invalidates cache and returns changed data', miss.cache === 'MISS' && miss.data.hubs.find(function (item) { return item._id === hub._id; }).isOperational === false);
      verify('Second hub GET is HIT with the same data', hit.cache === 'HIT' && JSON.stringify(hit.data) === JSON.stringify(miss.data));
    } finally {
      await call('PATCH', '/hubs/' + hub._id, {}, agent.token);
    }
    verify('Hub was restored', (await Hub.findById(hub._id)).isOperational === true);
    await new Promise(function (resolve) { setTimeout(resolve, 2200); });
    fs.writeFileSync(path.join(__dirname, '../evidence/task-audit.json'), JSON.stringify({ auditedAt: new Date().toISOString(), source: 'Real Atlas queries and HTTP requests; not Postman evidence', checks: results }, null, 2));
    console.log('PASS: ' + results.length + ' additional requirement checks. No Postman or screenshot evidence is claimed.');
  } finally {
    server.close();
    await mongoose.disconnect();
  }
}
audit().catch(function (error) { console.error(error.message); process.exitCode = 1; });
