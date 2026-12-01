import React from 'react';
import { STATUS } from '../../utils/complaints';

export default function StatusBadge({ status }) {
  const info = STATUS[status] || { label: status, tone: 'grey' };
  return <span className={'status-badge tone-' + info.tone}>{info.label}</span>;
}
