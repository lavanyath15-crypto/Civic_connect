const { Schema, model } = require('mongoose');

// Internal officer findings on a routed complaint. Notes are never edited or deleted.
const noteSchema = new Schema({
  complaint: { type: Schema.Types.ObjectId, ref: 'Complaint', required: true },
  department: { type: Schema.Types.ObjectId, ref: 'Organization', required: true },
  author: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  observation: { type: String, required: true, trim: true, maxlength: 2000 },
  recommendation: { type: String, required: true, trim: true, maxlength: 2000 }
}, { timestamps: { createdAt: true, updatedAt: false } });

noteSchema.index({ complaint: 1, createdAt: 1 });
noteSchema.index({ department: 1, complaint: 1 });

module.exports = model('DepartmentNote', noteSchema);
