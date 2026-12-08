require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const app = express();
require('./listeners/notificationListener');

app.use(require('./middleware/requestLogger'));
app.use(cors({ exposedHeaders: ['X-Cache'] }));
app.use(express.json());
app.use('/api/v1', require('./routes/api'));
app.use(require('./middleware/notFound'));
app.use(require('./middleware/errorHandler'));

async function start() {
  try {
    if (!process.env.MONGO_URI || !process.env.JWT_SECRET || process.env.JWT_SECRET === 'replace-with-a-long-random-secret') {
      throw new Error('Set MONGO_URI and a real JWT_SECRET in backend/.env');
    }
    await mongoose.connect(process.env.MONGO_URI);
    await Promise.all([require('./models/Customer').init(), require('./models/Hub').init(), require('./models/Parcel').init()]);
    console.log('MongoDB connected');
    app.listen(process.env.PORT || 5000, function () { console.log('SwiftParcel API on port ' + (process.env.PORT || 5000)); });
  } catch (error) {
    console.error('Startup failed:', error.message);
    process.exitCode = 1;
  }
}

if (require.main === module) start();
module.exports = app;
