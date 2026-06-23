const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { body, validationResult } = require('express-validator');
const rateLimit = require('express-rate-limit');

const UserModel = require('../models/User');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

// Basic rate limiting on auth endpoints to slow brute force attempts
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many attempts. Please try again later.' }
});

const AVATAR_COLORS = ['#6366f1', '#ec4899', '#10b981', '#f59e0b', '#3b82f6', '#ef4444', '#8b5cf6', '#14b8a6'];
function randomAvatarColor() {
  return AVATAR_COLORS[Math.floor(Math.random() * AVATAR_COLORS.length)];
}

function signToken(user) {
  return jwt.sign(
    { id: user.id, username: user.username, email: user.email },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
}

function validate(req, res, next) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ error: errors.array()[0].msg, errors: errors.array() });
  }
  next();
}

// ---------- POST /api/auth/register ----------
router.post(
  '/register',
  authLimiter,
  [
    body('username')
      .trim()
      .isLength({ min: 3, max: 30 })
      .withMessage('Username must be 3-30 characters long')
      .matches(/^[a-zA-Z0-9_]+$/)
      .withMessage('Username can only contain letters, numbers, and underscores'),
    body('email').trim().isEmail().withMessage('A valid email is required').normalizeEmail(),
    body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters long')
  ],
  validate,
  (req, res, next) => {
    try {
      const { username, email, password } = req.body;

      if (UserModel.findByEmail(email)) {
        return res.status(409).json({ error: 'An account with this email already exists.' });
      }
      if (UserModel.findByUsername(username)) {
        return res.status(409).json({ error: 'This username is already taken.' });
      }

      const passwordHash = bcrypt.hashSync(password, 10);
      const user = UserModel.create({
        username,
        email,
        passwordHash,
        avatarColor: randomAvatarColor()
      });

      const token = signToken(user);
      res.status(201).json({ user: UserModel.publicProfile(user), token });
    } catch (err) {
      next(err);
    }
  }
);

// ---------- POST /api/auth/login ----------
router.post(
  '/login',
  authLimiter,
  [
    body('email').trim().isEmail().withMessage('A valid email is required').normalizeEmail(),
    body('password').notEmpty().withMessage('Password is required')
  ],
  validate,
  (req, res, next) => {
    try {
      const { email, password } = req.body;
      const user = UserModel.findByEmail(email);
      if (!user) {
        return res.status(401).json({ error: 'Invalid email or password.' });
      }
      const passwordMatches = bcrypt.compareSync(password, user.password_hash);
      if (!passwordMatches) {
        return res.status(401).json({ error: 'Invalid email or password.' });
      }
      const token = signToken(user);
      res.json({ user: UserModel.publicProfile(user), token });
    } catch (err) {
      next(err);
    }
  }
);

// ---------- GET /api/auth/me ----------
router.get('/me', requireAuth, (req, res, next) => {
  try {
    const user = UserModel.findById(req.user.id);
    if (!user) return res.status(404).json({ error: 'User not found.' });
    res.json({ user });
  } catch (err) {
    next(err);
  }
});

// ---------- PUT /api/auth/profile ----------
router.put(
  '/profile',
  requireAuth,
  [
    body('bio').optional().isLength({ max: 280 }).withMessage('Bio must be 280 characters or fewer'),
    body('avatarColor').optional().isHexColor().withMessage('avatarColor must be a valid hex color')
  ],
  validate,
  (req, res, next) => {
    try {
      const { bio, avatarColor } = req.body;
      const updated = UserModel.updateProfile(req.user.id, { bio, avatarColor });
      res.json({ user: updated });
    } catch (err) {
      next(err);
    }
  }
);

module.exports = router;
