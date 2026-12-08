require('dotenv').config();
const mongoose = require('mongoose');
const Hub = require('./models/Hub');

async function seed() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    const hubs = [
      { name: 'Anand Central', city: 'Anand', pincode: '388001', isOperational: true },
      { name: 'Ahmedabad North', city: 'Ahmedabad', pincode: '380001', isOperational: true },
      { name: 'Surat South', city: 'Surat', pincode: '395001', isOperational: false }
    ];
    for (const hub of hubs) {
      await Hub.updateOne({ name: hub.name }, { $setOnInsert: hub }, { upsert: true, runValidators: true });
    }
    console.log('Three hubs ready; existing hubs were preserved.');
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}
seed();
