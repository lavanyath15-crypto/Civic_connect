const jwt = require('jsonwebtoken');
const User = require('../modules/users/User.model');
const { AppError } = require('./errorHandler');

async function authenticate(req, _res, next) {
  const [scheme, token] = (req.get('authorization') || '').split(' ');
  if (scheme !== 'Bearer' || !token) return next(new AppError(401, 'Please log in to continue'));
  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] });
  } catch {
    return next(new AppError(401, 'Your session has expired. Please log in again'));
  }
  const user = await User.findById(payload.sub).select('+tokenVersion').populate('organization', 'name type');
  if (!user || user.tokenVersion !== payload.v) return next(new AppError(401, 'Your session has expired. Please log in again'));
  if (user.status !== 'active') return next(new AppError(403, 'This account cannot access CivicConnect right now'));
  req.user = user;
  next();
}

module.exports = { authenticate };
