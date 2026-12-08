const parcelEvents = require('../events/parcelEvents');

parcelEvents.on('parcel-booked', function (parcel) {
  try {
    console.log(`[NOTIFY] start ${new Date().toISOString()} ${parcel.trackingId} ${parcel.destinationCity} ${parcel.email}`);
    setTimeout(function () {
      try {
        console.log(`[NOTIFY] done ${new Date().toISOString()} SMS simulated for ${parcel.trackingId}`);
      } catch (error) {
        console.error('[NOTIFY] error', error.message);
      }
    }, 2000);
  } catch (error) {
    console.error('[NOTIFY] error', error.message);
  }
});
