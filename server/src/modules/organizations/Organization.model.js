const { Schema, model } = require('mongoose');

const organizationSchema = new Schema({
  type: { type: String, required: true, enum: ['university', 'industry', 'department'] },
  name: { type: String, required: true, trim: true, maxlength: 120 },
  nameKey: { type: String, required: true },
  category: { type: String }
}, { timestamps: true });

organizationSchema.index({ type: 1, nameKey: 1 }, { unique: true });

organizationSchema.pre('validate', function setNameKey() {
  if (!this.name) return;
  this.name = this.name.trim().replace(/\s+/g, ' ');
  this.nameKey = this.name.toLowerCase();
});

module.exports = model('Organization', organizationSchema);
