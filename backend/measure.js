// Run only against your exam database after npm run seed.
// Creates demonstration accounts/parcels and saves REAL HTTP measurements.
require('dotenv').config();
const fs = require('fs');
const path = require('path');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const { randomBytes } = require('crypto');
const Customer = require('./models/Customer');
const app = require('./server');

async function measure() {
  await mongoose.connect(process.env.MONGO_URI);
  await Promise.all([Customer.init(), require('./models/Hub').init(), require('./models/Parcel').init()]);
  const server = app.listen(0);
  await new Promise(function (resolve) { server.once('listening', resolve); });
  const base = 'http://127.0.0.1:' + server.address().port + '/api/v1';
  const results = [];
  async function call(label, method, endpoint, body, token, expected) {
    const headers = { 'Content-Type': 'application/json' };
    if (token) headers.Authorization = 'Bearer ' + token;
    const start = performance.now();
    const response = await fetch(base + endpoint, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
    const data = await response.json();
    results.push({ label, status: response.status, cache: response.headers.get('X-Cache'), ms: Number((performance.now() - start).toFixed(2)) });
    assert.equal(response.status, expected, label + ': ' + JSON.stringify(data));
    return data;
  }
  try {
    const suffix = Date.now();
    const password = randomBytes(12).toString('hex');
    const email = 'customer' + suffix + '@example.com';
    const agentEmail = 'agent' + suffix + '@example.com';
    await call('Register ignores supplied admin role', 'POST', '/auth/register', { name: 'Demo Customer', email, password, role: 'admin' }, '', 201);
    await call('Duplicate email', 'POST', '/auth/register', { name: 'Duplicate', email, password }, '', 409);
    const login = await call('Customer login', 'POST', '/auth/login', { email, password }, '', 200);
    assert.equal(login.customer.role, 'customer');
    assert(!JSON.stringify(login).includes('password'));
    const token = login.token;
    const payload = require('jsonwebtoken').decode(token);
    assert.equal(payload.exp - payload.iat, 3600);
    await call('Wrong password rejected', 'POST', '/auth/login', { email, password: 'incorrect-password' }, '', 401);
    await call('Create agent account as customer first', 'POST', '/auth/register', { name: 'Demo Agent', email: agentEmail, password }, '', 201);
    await Customer.updateOne({ email: agentEmail }, { role: 'agent' });
    const agent = await call('Agent login after direct database promotion', 'POST', '/auth/login', { email: agentEmail, password }, '', 200);
    const hubs = (await call('Initial hubs', 'GET', '/hubs', undefined, '', 200)).hubs;
    const hub = hubs.find(function (item) { return item.isOperational; });
    assert(hub, 'Run npm run seed first');
    const closedHub = hubs.find(function (item) { return !item.isOperational; });
    assert(closedHub, 'Seed at least one non-operational hub');
    const timing = [];
    for (let i = 0; i < 3; i++) {
      await call('Toggle to invalidate cache', 'PATCH', '/hubs/' + hub._id, {}, agent.token, 200);
      await call('MISS ' + (i + 1), 'GET', '/hubs', undefined, '', 200);
      timing.push(results.at(-1));
      assert.equal(results.at(-1).cache, 'MISS');
      await call('HIT ' + (i + 1), 'GET', '/hubs', undefined, '', 200);
      timing.push(results.at(-1));
      assert.equal(results.at(-1).cache, 'HIT');
      await call('Restore hub', 'PATCH', '/hubs/' + hub._id, {}, agent.token, 200);
    }
    const body = { originHubId: hub._id, destinationCity: 'Vadodara', weightKg: 2, serviceType: 'express', charge: 1 };
    await call('Closed hub rejected', 'POST', '/parcels', { ...body, originHubId: closedHub._id }, token, 400);
    await call('Missing hub rejected', 'POST', '/parcels', { ...body, originHubId: '000000000000000000000000' }, token, 400);
    await call('Invalid weight rejected', 'POST', '/parcels', { ...body, weightKg: 31 }, token, 400);
    await call('Customer cannot update status', 'PATCH', '/parcels/000000000000000000000000/status', { status: 'in-transit' }, token, 403);
    const booked = (await call('Book 2kg express ignoring client charge', 'POST', '/parcels', body, token, 201)).parcel;
    assert.equal(booked.charge, 135);
    const parcels = await call('My parcels populated', 'GET', '/parcels/my', undefined, token, 200);
    assert(parcels.parcels.some(function (item) { return item.originHubId.name === hub.name; }));
    await call('Skipped status rejected', 'PATCH', '/parcels/' + booked._id + '/status', { status: 'delivered' }, agent.token, 400);
    await call('Agent advances using visible tracking ID', 'PATCH', '/parcels/' + booked.trackingId + '/status', { status: 'in-transit' }, agent.token, 200);
    await call('Backward status rejected', 'PATCH', '/parcels/' + booked._id + '/status', { status: 'booked' }, agent.token, 400);
    await call('Cancel after dispatch rejected', 'PATCH', '/parcels/' + booked._id + '/cancel', {}, token, 400);
    const second = (await call('Book cancellable parcel', 'POST', '/parcels', { ...body, serviceType: 'standard' }, token, 201)).parcel;
    await call('Cancel own booked parcel', 'PATCH', '/parcels/' + second._id + '/cancel', {}, token, 200);
    await call('Invalid ObjectId', 'PATCH', '/parcels/not-an-id/cancel', {}, token, 400);
    await call('Another user cannot cancel', 'PATCH', '/parcels/' + booked._id + '/cancel', {}, agent.token, 403);
    await call('Advance to out-for-delivery', 'PATCH', '/parcels/' + booked._id + '/status', { status: 'out-for-delivery' }, agent.token, 200);
    await call('Advance to delivered', 'PATCH', '/parcels/' + booked._id + '/status', { status: 'delivered' }, agent.token, 200);
    await call('Delivered parcel cannot advance', 'PATCH', '/parcels/' + booked._id + '/status', { status: 'booked' }, agent.token, 400);
    await call('Unknown parcel', 'PATCH', '/parcels/000000000000000000000000/cancel', {}, token, 404);
    await call('Book parcel for browser demonstration', 'POST', '/parcels', body, token, 201);
    fs.mkdirSync(path.join(__dirname, '../evidence'), { recursive: true });
    fs.writeFileSync(path.join(__dirname, '../evidence/api-measurements.json'), JSON.stringify({ source: 'Node fetch HTTP client, not Postman', capturedAt: new Date().toISOString(), results, timing }, null, 2));
    fs.mkdirSync(path.join(__dirname, '../tmp'), { recursive: true });
    fs.writeFileSync(path.join(__dirname, '../tmp/demo-login.txt'), `Customer email: ${email}\nAgent email: ${agentEmail}\nPassword: ${password}\n`);
    await new Promise(function (resolve) { setTimeout(resolve, 2200); });
    console.log('PASS: API integration and timing. Private demonstration login saved in tmp/demo-login.txt (ignored by Git).');
  } finally {
    server.close();
    await mongoose.disconnect();
  }
}
measure().catch(function (error) { console.error(error.message); process.exitCode = 1; });
