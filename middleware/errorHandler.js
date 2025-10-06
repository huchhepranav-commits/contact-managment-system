const errorHandler = (err, req, res, next) => {
  console.error('Error:', err);

  // Mongoose validation error
  if (err.name === 'ValidationError') {
    const errors = Object.values(err.errors).map(e => e.message);
    return res.status(400).render('error', {
      title: 'Validation Error',
      message: 'Please check your input and try again',
      error: { status: 400 },
      details: errors
    });
  }

  // Mongoose duplicate key error
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue)[0];
    return res.status(400).render('error', {
      title: 'Duplicate Error',
      message: `${field} already exists`,
      error: { status: 400 }
    });
  }

  // JWT error
  if (err.name === 'JsonWebTokenError') {
    return res.status(401).render('error', {
      title: 'Authentication Error',
      message: 'Invalid token',
      error: { status: 401 }
    });
  }

  // JWT expired error
  if (err.name === 'TokenExpiredError') {
    return res.status(401).render('error', {
      title: 'Authentication Error',
      message: 'Token expired',
      error: { status: 401 }
    });
  }

  // Multer error
  if (err.code === 'LIMIT_FILE_SIZE') {
    return res.status(400).render('error', {
      title: 'File Too Large',
      message: 'File size must be less than 5MB',
      error: { status: 400 }
    });
  }

  // Default error
  res.status(err.status || 500).render('error', {
    title: 'Error',
    message: err.message || 'Something went wrong',
    error: err
  });
};

module.exports = {
  errorHandler
};