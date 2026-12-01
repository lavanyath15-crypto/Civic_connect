function publicUser(user) {
  const org = user.organization;
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    status: user.status,
    organization: org && org.name ? { id: org.id, name: org.name, type: org.type } : null,
    createdAt: user.createdAt
  };
}

module.exports = { publicUser };
