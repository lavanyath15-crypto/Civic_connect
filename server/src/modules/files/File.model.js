const { Schema, model } = require('mongoose');

// Uploaded evidence lives in Atlas (user decision). Data is excluded from queries unless asked for.
const fileSchema = new Schema({
  owner: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  purpose: { type: String, required: true, enum: ['complaint_image', 'proposal_image', 'completion_image'] },
  mimeType: { type: String, required: true, enum: ['image/jpeg', 'image/png', 'image/webp'] },
  size: { type: Number, required: true },
  data: { type: Buffer, required: true, select: false }
}, { timestamps: { createdAt: true, updatedAt: false } });

module.exports = model('File', fileSchema);
