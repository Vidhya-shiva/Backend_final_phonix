import jwt from 'jsonwebtoken';
import User from '../models/User.js';

// Protect routes - check if user is authenticated
export const protect = async (req, res, next) => {
  let token;

  // Check if token exists in headers
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    token = req.headers.authorization.split(' ')[1];
  } 
  // Check if token exists in cookies
  else if (req.cookies && req.cookies.token) {
    token = req.cookies.token;
  }

  // Make sure token exists
  if (!token) {
    return res.status(401).json({
      success: false,
      message: 'Not authorized to access this route. Please login.'
    });
  }

  try {
    // Verify token with JWT
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    
    // NEW: Fetch user from database and check if token matches
    const user = await User.findById(decoded.id);
    
    // Check if user exists
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'User not found. Please login again.'
      });
    }
    
    // NEW: CRITICAL - Check if this token matches the one in database
    if (user.activeToken !== token) {
      return res.status(401).json({
        success: false,
        message: 'Session expired. Please login again.'
      });
    }
    
    // NEW: Check token age (30 minutes expiry)
    const tokenAge = Date.now() - new Date(user.tokenCreatedAt).getTime();
    const maxAge = 30 * 60 * 1000; // 30 minutes in milliseconds
    
    if (tokenAge > maxAge) {
      // Clear expired token
      await user.clearToken();
      return res.status(401).json({
        success: false,
        message: 'Token expired. Please login again.'
      });
    }
    
    // Add user info to request
    req.user = decoded;
    
    next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: 'Not authorized to access this route. Token is invalid or expired.'
    });
  }
};

// Grant access to specific roles
export const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Not authorized to access this route'
      });
    }

    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `User role '${req.user.role}' is not authorized to access this route`
      });
    }
    
    next();
  };
};