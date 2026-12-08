module.exports = function validateParcel(req, res, next) {
  const { destinationCity, weightKg, serviceType } = req.body || {};
  if (typeof destinationCity !== 'string' || !destinationCity.trim() ||
      typeof weightKg !== 'number' || !Number.isFinite(weightKg) ||
      weightKg < 0.1 || weightKg > 30 ||
      !['standard', 'express'].includes(serviceType)) {
    return res.status(400).json({ success: false, message: 'Enter a destination, weight from 0.1 to 30 kg, and standard or express service' });
  }
  next();
};
