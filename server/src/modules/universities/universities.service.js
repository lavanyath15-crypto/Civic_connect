const Organization = require('../organizations/Organization.model');

async function listUniversities() {
  const universities = await Organization.find({ type: 'university' }).sort('name');
  return universities.map(u => ({ id: u.id, name: u.name }));
}

module.exports = { listUniversities };
