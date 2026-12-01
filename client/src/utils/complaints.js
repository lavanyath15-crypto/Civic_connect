export const STATUS = {
  pending_review: { label: 'Pending review', tone: 'gold' },
  clarification_requested: { label: 'Clarification requested', tone: 'plum' },
  rejected: { label: 'Rejected', tone: 'coral' },
  approved: { label: 'Approved', tone: 'forest' },
  withdrawn: { label: 'Withdrawn', tone: 'grey' },
  resolved: { label: 'Resolved', tone: 'forest' }
};

export const SEVERITIES = [
  { key: 'low', label: 'Low' },
  { key: 'medium', label: 'Medium' },
  { key: 'high', label: 'High' },
  { key: 'critical', label: 'Critical' }
];

export const MAX_PHOTO_BYTES = 2 * 1024 * 1024;
export const PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

export const capitalize = text => (text ? text[0].toUpperCase() + text.slice(1) : '');

export function formatDate(date, withTime = false) {
  return new Date(date).toLocaleString('en-IN', withTime
    ? { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' }
    : { day: 'numeric', month: 'short', year: 'numeric' });
}
