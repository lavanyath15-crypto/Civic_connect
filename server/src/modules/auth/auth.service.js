const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const User = require('../users/User.model');
const Organization = require('../organizations/Organization.model');
const { recordAudit } = require('../audit/audit.service');
const { AppError } = require('../../middleware/errorHandler');

const PUBLIC_ROLES = ['citizen', 'department_officer', 'university_admin', 'faculty_mentor', 'student', 'industry_partner'];
const NEW_ORGANIZATION = { university_admin: 'university', industry_partner: 'industry' };
const JOIN_ORGANIZATION = { faculty_mentor: 'university', student: 'university', department_officer: 'department' };
const SESSION_LENGTH = '8h';
// Compared against when an email is unknown so failed logins take the same time.
const DUMMY_HASH = bcrypt.hashSync('civicconnect-unknown-user', 12);

function issueToken(user) {
  return jwt.sign({ sub: user.id, v: user.tokenVersion }, process.env.JWT_SECRET, { algorithm: 'HS256', expiresIn: SESSION_LENGTH });
}

function duplicateError(err) {
  if (err.code !== 11000) return err;
  const field = Object.keys(err.keyPattern || {})[0];
  if (field === 'email') return new AppError(409, 'An account with this email already exists');
  if (field === 'nameKey') return new AppError(409, 'This organization is already registered');
  if (field === 'organization') return new AppError(409, 'This department already has an active officer');
  if (field === 'role') return new AppError(409, 'A Government Admin already exists');
  return new AppError(409, 'This record already exists');
}

async function inTransaction(work) {
  const session = await mongoose.startSession();
  try {
    return await session.withTransaction(() => work(session));
  } catch (err) {
    throw duplicateError(err);
  } finally {
    await session.endSession();
  }
}

async function register({ name, email, password, role, organizationName, organizationId }) {
  if (!PUBLIC_ROLES.includes(role)) throw new AppError(400, 'Choose a valid role');
  const passwordHash = await bcrypt.hash(password, 12);
  const user = await inTransaction(async session => {
    let organization;
    if (NEW_ORGANIZATION[role]) {
      if (!organizationName) throw new AppError(400, 'Enter your organization name');
      [organization] = await Organization.create([{ type: NEW_ORGANIZATION[role], name: organizationName }], { session });
    } else if (JOIN_ORGANIZATION[role]) {
      organization = mongoose.isValidObjectId(organizationId)
        && await Organization.findOne({ _id: organizationId, type: JOIN_ORGANIZATION[role] }).session(session);
      if (!organization) throw new AppError(400, JOIN_ORGANIZATION[role] === 'department' ? 'Choose your department' : 'Choose your university');
    }
    const [created] = await User.create([{ name, email, passwordHash, role, organization: organization?._id }], { session });
    await recordAudit({ actor: created._id, action: 'account.registered', targetType: 'User', targetId: created._id, details: { role } }, session);
    created.organization = organization;
    return created;
  });
  return { user, token: issueToken(user) };
}

async function login({ email, password }) {
  const user = await User.findOne({ email: email.toLowerCase() }).select('+passwordHash +tokenVersion').populate('organization', 'name type');
  const matches = await bcrypt.compare(password, user ? user.passwordHash : DUMMY_HASH);
  if (!user || !matches) throw new AppError(401, 'Incorrect email or password');
  if (user.status !== 'active') throw new AppError(403, 'This account cannot access CivicConnect right now');
  return { user, token: issueToken(user) };
}

async function logout(user) {
  await User.updateOne({ _id: user._id }, { $inc: { tokenVersion: 1 } });
}

async function changePassword(user, { currentPassword, newPassword }) {
  const stored = await User.findById(user._id).select('+passwordHash');
  if (!(await bcrypt.compare(currentPassword, stored.passwordHash))) throw new AppError(400, 'Your current password is incorrect');
  if (currentPassword === newPassword) throw new AppError(400, 'Choose a password you are not already using');
  const passwordHash = await bcrypt.hash(newPassword, 12);
  // Bumping tokenVersion signs out every other session; the caller receives a fresh token.
  const updated = await inTransaction(async session => {
    const next = await User.findByIdAndUpdate(user._id, { passwordHash, $inc: { tokenVersion: 1 } }, { returnDocument: 'after', session }).select('+tokenVersion');
    await recordAudit({ actor: user._id, action: 'account.password_changed', targetType: 'User', targetId: user._id }, session);
    return next;
  });
  return issueToken(updated);
}

async function createGovernmentAdmin({ name, email, password }) {
  if (await User.exists({ role: 'government_admin' })) throw new AppError(409, 'A Government Admin already exists');
  const passwordHash = await bcrypt.hash(password, 12);
  return inTransaction(async session => {
    const [admin] = await User.create([{ name, email, passwordHash, role: 'government_admin' }], { session });
    await recordAudit({ action: 'admin.provisioned', targetType: 'User', targetId: admin._id }, session);
    return admin;
  });
}

async function resetGovernmentAdminPassword(password) {
  const passwordHash = await bcrypt.hash(password, 12);
  return inTransaction(async session => {
    const admin = await User.findOneAndUpdate({ role: 'government_admin' }, { passwordHash, $inc: { tokenVersion: 1 } }, { returnDocument: 'after', session });
    if (!admin) throw new AppError(404, 'No Government Admin exists yet');
    await recordAudit({ action: 'admin.password_reset', targetType: 'User', targetId: admin._id }, session);
    return admin;
  });
}

module.exports = { PUBLIC_ROLES, register, login, logout, changePassword, createGovernmentAdmin, resetGovernmentAdminPassword };
