// Database-free checks: run with node check.js in backend.
const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcrypt');
const Customer = require('./models/Customer');
const Hub = require('./models/Hub');
const Parcel = require('./models/Parcel');
process.env.JWT_SECRET = 'local-verification-secret-only';
const app = require('./server');

async function check() {
  assert(new Customer({}).validateSync().errors.name);
  assert(new Hub({ name: 'Test', city: 'Anand', pincode: '123' }).validateSync().errors.pincode);
  assert(new Parcel({ weightKg: 31 }).validateSync().errors.weightKg);
  assert.equal(Customer.collection.name, 'Customer');
  assert.equal(Hub.collection.name, 'Hub');
  assert.equal(Parcel.collection.name, 'Parcel');
  assert(Parcel.schema.indexes().some(function (index) { return index[0].customerId === 1 && index[0].createdAt === -1; }));
  const hash = await bcrypt.hash('test-pass', 10);
  assert(await bcrypt.compare('test-pass', hash));
  const server = app.listen(0);
  await new Promise(function (resolve) { server.once('listening', resolve); });
  const url = 'http://127.0.0.1:' + server.address().port + '/api/v1';
  async function request(path, method, token, body) {
    const headers = { 'Content-Type': 'application/json' };
    if (token) headers.Authorization = 'Bearer ' + token;
    return fetch(url + path, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
  }
  try {
    const token = jwt.sign({ id: '507f1f77bcf86cd799439011', role: 'customer' }, process.env.JWT_SECRET);
    const expired = jwt.sign({ id: '507f1f77bcf86cd799439011', role: 'customer' }, process.env.JWT_SECRET, { expiresIn: -1 });
    assert.equal((await request('/parcels/my', 'GET')).status, 401);
    assert.equal((await request('/parcels/my', 'GET', 'invalid')).status, 401);
    assert.equal((await request('/parcels/my', 'GET', expired)).status, 401);
    assert.equal((await request('/hubs/507f1f77bcf86cd799439011', 'PATCH', token)).status, 403);
    assert.equal((await request('/parcels', 'POST', token, { destinationCity: '', weightKg: 2, serviceType: 'express' })).status, 400);
    assert.equal((await request('/parcels', 'POST', token, { destinationCity: 'Anand', weightKg: '2', serviceType: 'express' })).status, 400);
    assert.equal((await request('/parcels', 'POST', token)).status, 400);
    assert.equal((await request('/auth/register', 'POST')).status, 400);
    assert.equal((await request('/auth/login', 'POST')).status, 400);
    const response = await request('/missing', 'GET');
    assert.equal(response.status, 404);
    assert.deepEqual(await response.json(), { success: false, message: 'Route not found' });
    console.log('PASS: schema rules, collection names, compound index, bcrypt, JWT rejection, role guard, validation before database and JSON 404.');
    console.log('Database CRUD, timing and browser checks are separate; this check does not claim to test them.');
  } finally { server.close(); }
}
check().catch(function (error) { console.error(error); process.exitCode = 1; });
