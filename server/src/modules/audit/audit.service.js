const AuditLog = require('./AuditLog.model');

function recordAudit({ actor, action, targetType, targetId, details }, session) {
  return AuditLog.create([{ actor, action, targetType, targetId, details }], { session });
}

module.exports = { recordAudit };
