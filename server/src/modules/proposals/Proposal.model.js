const { Schema, model } = require('mongoose');

const STATUSES = ['submitted', 'changes_requested', 'selected', 'accepted', 'declined', 'expired'];

// Every submission and revision is kept as a version (title, summary and exactly one photo).
const versionSchema = new Schema({
  number: { type: Number, required: true },
  title: { type: String, required: true, trim: true, maxlength: 150 },
  summary: { type: String, required: true, trim: true, maxlength: 3000 },
  image: { type: Schema.Types.ObjectId, ref: 'File', required: true },
  submittedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  submittedAt: { type: Date, required: true }
}, { _id: false });

const proposalSchema = new Schema({
  challenge: { type: Schema.Types.ObjectId, ref: 'Challenge', required: true },
  complaint: { type: Schema.Types.ObjectId, ref: 'Complaint', required: true },
  university: { type: Schema.Types.ObjectId, ref: 'Organization', required: true },
  status: { type: String, required: true, enum: STATUSES, default: 'submitted' },
  versions: { type: [versionSchema], validate: v => v.length >= 1 },
  changeRequest: { type: new Schema({ note: String, at: Date }, { _id: false }), default: null },
  selectedAt: { type: Date },
  acceptBy: { type: Date },
  respondedAt: { type: Date },
  declineReason: { type: String, trim: true, maxlength: 500 }
}, { timestamps: true });

// One proposal per university per challenge; revisions update this same record.
proposalSchema.index({ challenge: 1, university: 1 }, { unique: true });
proposalSchema.index({ university: 1, updatedAt: -1 });

module.exports = model('Proposal', proposalSchema);
module.exports.STATUSES = STATUSES;
