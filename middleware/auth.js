const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET;

const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

  if (!token) {
    return res.status(401).json({ message: 'Access token required' });
  }

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) {
      return res.status(403).json({ message: 'Invalid or expired token' });
    }
    req.user = user;
    next();
  });
};

const requireAdmin = (req, res, next) => {
  if (req.user.role !== 'Admin') {
    return res.status(403).json({ message: 'Admin access required' });
  }
  next();
};

const requireStaff = (req, res, next) => {
  if (req.user.role !== 'Staff' && req.user.role !== 'Admin') {
    return res.status(403).json({ message: 'Staff or Admin access required' });
  }
  next();
};

const requireStaffOrClient = (req, res, next) => {
  if (req.user.role !== 'Staff' && req.user.role !== 'Admin' && req.user.role !== 'Client') {
    return res.status(403).json({ message: 'Access denied' });
  }
  next();
};

const requireClient = (req, res, next) => {
  if (req.user.role !== 'Client' && req.user.role !== 'Admin') {
    return res.status(403).json({ message: 'Client or Admin access required' });
  }
  next();
};

module.exports = {
  authenticateToken,
  requireAdmin,
  requireStaff,
  requireStaffOrClient,
  requireClient,
};
