const dns = require('node:dns');
const mongoose = require('mongoose');

async function connectDatabase(uri, options = {}) {
  if (!uri) throw new Error('Missing database configuration');
  // Optional: some Windows networks give Node no usable DNS server, so mongodb+srv lookups fail.
  if (process.env.DNS_SERVERS) dns.setServers(process.env.DNS_SERVERS.split(',').map(s => s.trim()).filter(Boolean));
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 8000, ...options });
  // Build unique indexes before accepting requests; they enforce one-admin and one-officer rules.
  await Promise.all(Object.values(mongoose.models).map(model => model.init()));
}

module.exports = { connectDatabase };
