// Authentication middleware
const authenticate = (req, res, next) => {
  if (req.isAuthenticated()) {
    return next();
  }
  res.redirect('/auth/login');
};

// Check if user is admin
const requireAdmin = (req, res, next) => {
  if (req.user && req.user.role === 'admin') {
    return next();
  }
  res.status(403).render('error', {
    title: 'Access Denied',
    message: 'Admin access required',
    error: { status: 403 }
  });
};

// Check if user owns the resource or is admin
const requireOwnership = (req, res, next) => {
  if (req.user && (req.user.role === 'admin' || req.user._id.toString() === req.params.userId)) {
    return next();
  }
  res.status(403).render('error', {
    title: 'Access Denied',
    message: 'You do not have permission to access this resource',
    error: { status: 403 }
  });
};

// API authentication (for AJAX requests)
const apiAuth = (req, res, next) => {
  if (req.isAuthenticated()) {
    return next();
  }
  res.status(401).json({ success: false, message: 'Authentication required' });
};

module.exports = {
  authenticate,
  requireAdmin,
  requireOwnership,
  apiAuth
};