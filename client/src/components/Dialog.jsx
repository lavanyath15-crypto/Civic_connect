import React, { useEffect, useRef } from 'react';

// Native <dialog> gives focus trapping, Escape to close and a backdrop for free.
export default function Dialog({ open, title, children, onClose }) {
  const ref = useRef(null);
  useEffect(() => {
    const dialog = ref.current;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);
  return <dialog ref={ref} className="civic-dialog" onClose={onClose} aria-labelledby="dialog-title">
    <h2 id="dialog-title">{title}</h2>
    {children}
  </dialog>;
}
