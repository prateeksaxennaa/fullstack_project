import React from 'react';
import { formatStatusLabel } from '../utils/formatters';

const SUCCESS_STATES = new Set(['approved', 'completed', 'active']);
const WARNING_STATES = new Set(['pending', 'checked in']);
const DANGER_STATES = new Set(['rejected']);

const StatusBadge = React.memo(function StatusBadge({ status, label }) {
  const normalized = String(status || '').toLowerCase();
  let variant = 'badge-neutral';

  if (SUCCESS_STATES.has(normalized)) {
    variant = 'badge-success';
  } else if (WARNING_STATES.has(normalized)) {
    variant = 'badge-warning';
  } else if (DANGER_STATES.has(normalized)) {
    variant = 'badge-danger';
  }

  return <span className={`badge ${variant}`}>{label || formatStatusLabel(status)}</span>;
});

export default StatusBadge;
