import React, { useEffect, useState } from 'react';
import { fetchFile } from '../services/api';

export default function AuthImage({ fileId, alt, className }) {
  const [url, setUrl] = useState(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let objectUrl;
    let active = true;
    fetchFile('/files/' + fileId)
      .then(blob => { if (active) setUrl(objectUrl = URL.createObjectURL(blob)); })
      .catch(() => active && setFailed(true));
    return () => { active = false; if (objectUrl) URL.revokeObjectURL(objectUrl); };
  }, [fileId]);
  if (failed) return <div className={'img-placeholder ' + (className || '')}>Photo unavailable</div>;
  if (!url) return <div className={'img-placeholder ' + (className || '')} role="status">Loading photo…</div>;
  return <img src={url} alt={alt} className={className} />;
}
