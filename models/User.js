import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

const userSchema = new mongoose.Schema({
  username: {
    type: String,
    required: [true, 'Username is required'],
    unique: true,
    trim: true
  },
  password: {
    type: String,
    required: [true, 'Password is required'],
    minlength: 6,
    select: false
  },
  role: {
    type: String,
    enum: ['admin', 'user'],
    default: 'user'
  },
  // NEW: Store active session token for single-device login
  activeToken: {
    type: String,
    default: null
  },
  // NEW: Store token creation time
  tokenCreatedAt: {
    type: Date,
    default: null
  },
  // NEW: Store last activity time
  lastActivity: {
    type: Date,
    default: Date.now
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

// Hash password before saving
userSchema.pre('save', async function(next) {
  if (!this.isModified('password')) {
    next();
  }
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
});

// Compare password
userSchema.methods.comparePassword = async function(enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

// Generate JWT token with 30-minute expiry
userSchema.methods.getSignedJwtToken = function() {
  return jwt.sign(
    { id: this._id, username: this.username, role: this.role },
    process.env.JWT_SECRET,
    { expiresIn: '30m' } // CHANGED: 30 days → 30 minutes
  );
};

// NEW: Method to save active token (single session)
userSchema.methods.saveActiveToken = async function(token) {
  this.activeToken = token;
  this.tokenCreatedAt = new Date();
  this.lastActivity = new Date();
  await this.save();
};

// NEW: Method to clear token (logout)
userSchema.methods.clearToken = async function() {
  this.activeToken = null;
  this.tokenCreatedAt = null;
  await this.save();
};

// NEW: Method to update last activity
userSchema.methods.updateActivity = async function() {
  this.lastActivity = new Date();
  await this.save();
};

export default mongoose.model('User', userSchema);