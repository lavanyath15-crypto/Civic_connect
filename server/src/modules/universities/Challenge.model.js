const { Schema, model } = require('mongoose');

// An approved complaint opened to invited universities for proposals.
const challengeSchema = new Schema({
  complaint: { type: Schema.Types.ObjectId, ref: 'Complaint', required: true },
  requirements: { type: String, required: true, trim: true, maxlength: 2000 },
  deadline: { type: Date, required: true },
  invited: {
    type: [{ university: { type: Schema.Types.ObjectId, ref: 'Organization', required: true }, invitedAt: { type: Date, required: true }, _id: false }],
    validate: v => v.length >= 1
  },
  // open → accepted (a university accepted) → completed (marked done, awaiting verification) → verified.
  // A rejected completion returns the challenge to accepted.
  status: { type: String, required: true, enum: ['open', 'accepted', 'completed', 'verified'], default: 'open' },
  // The proposal currently waiting for its university's 24-hour acceptance, if any.
  selection: {
    type: new Schema({ proposal: { type: Schema.Types.ObjectId, ref: 'Proposal', required: true }, selectedAt: Date, expiresAt: Date }, { _id: false }),
    default: null
  },
  // Every "mark as complete" attempt, with the Government Admin's decision on it.
  completions: {
    type: [new Schema({
      note: { type: String, required: true, trim: true, maxlength: 2000 },
      image: { type: Schema.Types.ObjectId, ref: 'File', required: true },
      university: { type: Schema.Types.ObjectId, ref: 'Organization', required: true },
      submittedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
      submittedAt: { type: Date, required: true },
      decision: { type: String, enum: ['verified', 'rejected', null], default: null },
      decisionNote: { type: String, trim: true, maxlength: 1000 },
      decidedAt: { type: Date }
    }, { _id: false })],
    default: []
  },
  createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true }
}, { timestamps: true });

// One challenge per complaint for now. Reassignment after a cancelled project will revisit this.
challengeSchema.index({ complaint: 1 }, { unique: true });
challengeSchema.index({ 'invited.university': 1, status: 1 });

module.exports = model('Challenge', challengeSchema);
