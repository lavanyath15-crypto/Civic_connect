const { Router } = require('express');
const { body } = require('express-validator');
const { rateLimit } = require('express-rate-limit');
const auth = require('./auth.service');
const { publicUser } = require('../users/users.service');
const { authenticate } = require('../../middleware/authenticate');
const { validate } = require('../../middleware/validate');

const router = Router();
const limiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 30, message: { success: false, message: 'Too many attempts. Please wait a few minutes and try again' } });

const email = body('email').isString().trim().toLowerCase().isEmail().withMessage('Enter a valid email address').isLength({ max: 254 });
const password = field => body(field).isString().withMessage('Enter a password')
  .isLength({ min: 8 }).withMessage('Password must be at least 8 characters')
  .custom(value => Buffer.byteLength(value) <= 72).withMessage('Password must be at most 72 characters');

router.post('/register', limiter,
  body('name').isString().trim().isLength({ min: 2, max: 80 }).withMessage('Enter your name (2–80 characters)'),
  email,
  password('password'),
  body('role').isIn(auth.PUBLIC_ROLES).withMessage('Choose a valid role'),
  body('organizationName').optional().isString().trim().isLength({ min: 2, max: 120 }).withMessage('Organization name must be 2–120 characters'),
  body('organizationId').optional().isString(),
  validate,
  async (req, res) => {
    const { user, token } = await auth.register(req.body);
    res.status(201).json({ success: true, message: 'Account created', data: { token, user: publicUser(user) } });
  });

router.post('/login', limiter,
  email,
  body('password').isString().notEmpty().withMessage('Enter your password'),
  validate,
  async (req, res) => {
    const { user, token } = await auth.login(req.body);
    res.json({ success: true, data: { token, user: publicUser(user) } });
  });

router.get('/me', authenticate, (req, res) => {
  res.json({ success: true, data: { user: publicUser(req.user) } });
});

router.post('/logout', authenticate, async (req, res) => {
  await auth.logout(req.user);
  res.status(204).end();
});

router.post('/change-password', limiter, authenticate,
  body('currentPassword').isString().notEmpty().withMessage('Enter your current password'),
  password('newPassword'),
  validate,
  async (req, res) => {
    const token = await auth.changePassword(req.user, req.body);
    res.json({ success: true, message: 'Password changed. Other sessions were signed out', data: { token } });
  });

module.exports = router;
