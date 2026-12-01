const { AppError } = require('./errorHandler');

function authorize(...roles) {
  return (req, _res, next) => {
    if (req.user && roles.includes(req.user.role)) return next();
    next(new AppError(403, 'You do not have permission to do this'));
  };
}

module.exports = { authorize };
