const { Schema, model } = require('mongoose');

const auditLogSchema = new Schema({
  actor: { type: Schema.Types.ObjectId, ref: 'User' },
  action: { type: String, required: true },
  targetType: { type: String, required: true },
  targetId: { type: Schema.Types.ObjectId, required: true },
  details: { type: Schema.Types.Mixed }
}, { timestamps: { createdAt: true, updatedAt: false } });

auditLogSchema.index({ targetType: 1, targetId: 1, createdAt: -1 });

module.exports = model('AuditLog', auditLogSchema);
