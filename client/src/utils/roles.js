export const ROLES = {
  citizen: { label: 'Citizen', blurb: 'Report local problems and follow them to a solution.' },
  department_officer: { label: 'Department Officer', blurb: 'Review complaints routed to your department and add observations.', joins: 'department' },
  university_admin: { label: 'University Admin', blurb: 'Register your university, submit proposals and manage project teams.', creates: 'University name' },
  faculty_mentor: { label: 'Faculty Mentor', blurb: 'Guide a student team and review its final work.', joins: 'university' },
  student: { label: 'Student', blurb: 'Join a university team working on a real civic challenge.', joins: 'university' },
  industry_partner: { label: 'Industry Partner', blurb: 'Offer expertise, equipment or funding to approved projects.', creates: 'Company name' },
  government_admin: { label: 'Government Admin' }
};

export const PUBLIC_ROLES = Object.keys(ROLES).filter(role => role !== 'government_admin');

export function initials(name = '') {
  return name.trim().split(/\s+/).slice(0, 2).map(part => part[0]).join('').toUpperCase();
}

export function memberSince(date) {
  return new Date(date).toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
}
