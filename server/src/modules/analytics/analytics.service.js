const Complaint = require('../complaints/Complaint.model');

// Counts come straight from stored complaints. "Resolved" stays 0 until the resolution feature exists.
async function citizenSummary(user) {
  const rows = await Complaint.aggregate([
    { $match: { reporter: user._id, deletedAt: null } },
    { $group: { _id: '$status', count: { $sum: 1 } } }
  ]);
  const by = Object.fromEntries(rows.map(r => [r._id, r.count]));
  const total = rows.reduce((sum, r) => sum + r.count, 0);
  return {
    total,
    pending: (by.pending_review || 0) + (by.clarification_requested || 0),
    approved: by.approved || 0,
    resolved: by.resolved || 0,
    rejected: by.rejected || 0,
    withdrawn: by.withdrawn || 0
  };
}

module.exports = { citizenSummary };
