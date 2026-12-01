const { Schema, model } = require('mongoose');
const { CATEGORIES } = require('../departments/departments.service');

const STATUSES = ['pending_review', 'clarification_requested', 'rejected', 'approved', 'withdrawn', 'resolved'];
const SEVERITIES = ['low', 'medium', 'high', 'critical'];
const BEFORE_APPROVAL = ['pending_review', 'clarification_requested', 'rejected', 'withdrawn'];

const historySchema = new Schema({
  action: { type: String, required: true, enum: ['submitted', 'approved', 'rejected', 'clarification_requested', 'resubmitted', 'withdrawn', 'routed', 'resolved'] },
  note: { type: String, trim: true, maxlength: 1000 },
  by: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  at: { type: Date, required: true, default: Date.now }
}, { _id: false });

const pointSchema = new Schema({
  type: { type: String, enum: ['Point'], required: true },
  coordinates: { type: [Number], required: true } // [longitude, latitude]
}, { _id: false });

const complaintSchema = new Schema({
  reporter: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  title: { type: String, required: true, trim: true, maxlength: 120 },
  description: { type: String, required: true, trim: true, maxlength: 4000 },
  category: { type: String, required: true, enum: CATEGORIES.map(c => c.key) },
  suggestedCategory: { type: String, enum: [...CATEGORIES.map(c => c.key), null], default: null },
  severity: { type: String, required: true, enum: SEVERITIES },
  address: { type: String, required: true, trim: true, maxlength: 300 },
  location: { type: pointSchema, default: undefined },
  anonymous: { type: Boolean, default: false },
  images: { type: [{ type: Schema.Types.ObjectId, ref: 'File' }], validate: v => v.length >= 1 && v.length <= 3 },
  status: { type: String, required: true, enum: STATUSES, default: 'pending_review' },
  withdrawalReason: { type: String, trim: true, maxlength: 150 },
  reviewDueAt: { type: Date, required: true },
  suggestedPriority: { type: String, enum: [...SEVERITIES, null], default: null },
  priority: { type: String, enum: [...SEVERITIES, null], default: null },
  publicSummary: { type: String, trim: true, maxlength: 400 },
  publicArea: { type: String, trim: true, maxlength: 120 },
  approvedAt: { type: Date },
  resolvedAt: { type: Date },
  department: { type: Schema.Types.ObjectId, ref: 'Organization', default: null },
  routedAt: { type: Date },
  history: { type: [historySchema], default: [] },
  deletedAt: { type: Date, default: null }
}, { timestamps: true });

complaintSchema.index({ reporter: 1, createdAt: -1 });
complaintSchema.index({ status: 1, createdAt: -1 });
complaintSchema.index({ status: 1, reviewDueAt: 1 });
complaintSchema.index({ status: 1, approvedAt: -1 });
complaintSchema.index({ category: 1, status: 1 });
complaintSchema.index({ department: 1, status: 1, approvedAt: -1 });
complaintSchema.index({ location: '2dsphere' });

module.exports = model('Complaint', complaintSchema);
Object.assign(module.exports, { STATUSES, SEVERITIES, BEFORE_APPROVAL });
