const { Schema, model } = require('mongoose');

const ROLES = ['citizen', 'government_admin', 'department_officer', 'university_admin', 'faculty_mentor', 'student', 'industry_partner'];
const STATUSES = ['active', 'suspended', 'banned', 'deletion_requested', 'closed'];

const userSchema = new Schema({
  name: { type: String, required: true, trim: true, maxlength: 80 },
  email: { type: String, required: true, trim: true, lowercase: true, maxlength: 254, unique: true },
  passwordHash: { type: String, required: true, select: false },
  role: { type: String, required: true, enum: ROLES },
  status: { type: String, required: true, enum: STATUSES, default: 'active' },
  organization: { type: Schema.Types.ObjectId, ref: 'Organization' },
  tokenVersion: { type: Number, default: 0, select: false }
}, { timestamps: true });

// Only one Government Admin can ever exist, and each department has at most one active officer.
userSchema.index({ role: 1 }, { unique: true, partialFilterExpression: { role: 'government_admin' } });
userSchema.index({ organization: 1 }, { unique: true, partialFilterExpression: { role: 'department_officer', status: 'active' } });

module.exports = model('User', userSchema);
module.exports.ROLES = ROLES;
