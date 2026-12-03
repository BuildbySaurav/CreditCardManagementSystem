const STATUS_VARIANT_MAP = {
  Active: 'success',
  Approved: 'success',
  Successful: 'success',
  COMPLETED: 'success',
  'Pending Activation': 'info',
  'Under Review': 'info',
  Pending: 'warning',
  Blocked: 'danger',
  Rejected: 'danger',
  Failed: 'danger',
  Suspended: 'danger',
  Expired: 'neutral',
  Closed: 'neutral',
};

export default function StatusBadge({ status }) {
  const variant = STATUS_VARIANT_MAP[status] || 'neutral';
  return <span className={`badge badge-${variant}`}>{status || 'Unknown'}</span>;
}
