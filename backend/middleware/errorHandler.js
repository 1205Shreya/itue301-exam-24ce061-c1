module.exports = function errorHandler(error, req, res, next) {
  if (error.name === 'ValidationError') {
    const messages = Object.values(error.errors).map(function (item) { return item.message; });
    return res.status(400).json({ success: false, message: 'Validation failed', errors: messages });
  }
  if (error.code === 11000) {
    return res.status(409).json({ success: false, message: 'A unique value such as email already exists' });
  }
  if (error.name === 'CastError') {
    return res.status(400).json({ success: false, message: 'Invalid ID or field value' });
  }
  if (error.type === 'entity.parse.failed') {
    return res.status(400).json({ success: false, message: 'Invalid JSON body' });
  }
  console.error(error.message);
  res.status(500).json({ success: false, message: 'Server error. Please try again.' });
};
