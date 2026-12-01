const Organization = require('../organizations/Organization.model');
const User = require('../users/User.model');

// Complaints in "other" have no department; the Government Admin routes them manually.
const CATEGORIES = [
  { key: 'roads', label: 'Roads', department: 'Public Works Department' },
  { key: 'water', label: 'Water', department: 'Water Supply Department' },
  { key: 'garbage', label: 'Garbage', department: 'Sanitation Department' },
  { key: 'electricity', label: 'Electricity', department: 'Electricity Department' },
  { key: 'other', label: 'Other', department: null }
];

async function ensureDepartments() {
  for (const { key, department } of CATEGORIES) {
    if (!department) continue;
    await Organization.updateOne(
      { type: 'department', category: key },
      { $setOnInsert: { type: 'department', category: key, name: department, nameKey: department.toLowerCase() } },
      { upsert: true }
    );
  }
}

async function listDepartments() {
  const [departments, officers] = await Promise.all([
    Organization.find({ type: 'department' }).sort('name'),
    User.find({ role: 'department_officer', status: 'active' }).select('organization')
  ]);
  const staffed = new Set(officers.map(officer => String(officer.organization)));
  return departments.map(d => ({ id: d.id, name: d.name, category: d.category, hasOfficer: staffed.has(d.id) }));
}

module.exports = { CATEGORIES, ensureDepartments, listDepartments };
