import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { api } from '../../services/api';
import { FormError } from '../auth/AuthShell';
import AuthImage from '../../components/AuthImage';
import LocationPicker from '../maps/LocationPicker';
import { SEVERITIES, capitalize } from '../../utils/complaints';
import { preparePhotos } from '../../utils/photos';

const EMPTY = { title: '', description: '', category: '', severity: '', address: '', anonymous: false };

function PhotoPicker({ photos, setPhotos, setError, required }) {
  const previews = useMemo(() => photos.map(file => URL.createObjectURL(file)), [photos]);
  useEffect(() => () => previews.forEach(url => URL.revokeObjectURL(url)), [previews]);

  async function add(event) {
    const chosen = [...event.target.files];
    event.target.value = '';
    if (photos.length + chosen.length > 3) return setError('You can add at most 3 photos');
    try {
      const ready = await preparePhotos(chosen);
      setError('');
      setPhotos(current => [...current, ...ready].slice(0, 3));
    } catch (err) {
      setError(err.message);
    }
  }

  return <div className="field">
    <span className="form-label" id="photos-label">Photos {required ? '(1–3)' : '(choose 1–3 to replace the current ones)'}</span>
    <div className="photo-grid">
      {photos.map((file, i) => <div key={previews[i]} className="photo-tile">
        <img src={previews[i]} alt={'Selected photo ' + (i + 1)} />
        <button type="button" className="photo-remove" onClick={() => setPhotos(photos.filter((_, j) => j !== i))} aria-label={'Remove photo ' + (i + 1)}>×</button>
      </div>)}
      {photos.length < 3 && <label className="photo-add">
        <input type="file" accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp" multiple onChange={add} aria-labelledby="photos-label" />
        <span aria-hidden="true">＋</span> Add photo
      </label>}
    </div>
    <small className="muted">JPG, PNG or WebP. Large photos are resized automatically. No videos or PDFs.</small>
  </div>;
}

export default function ReportComplaint() {
  const { id } = useParams();
  const editing = Boolean(id);
  const navigate = useNavigate();
  const [categories, setCategories] = useState([]);
  const [form, setForm] = useState(EMPTY);
  const [location, setLocation] = useState(null);
  const [original, setOriginal] = useState(null);
  const [photos, setPhotos] = useState([]);
  const [categoryTouched, setCategoryTouched] = useState(editing);
  const [suggestion, setSuggestion] = useState(null);
  const [error, setError] = useState('');
  const [loadError, setLoadError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = field => value => setForm(current => ({ ...current, [field]: value }));

  useEffect(() => {
    api('/complaints/categories').then(res => setCategories(res.data)).catch(err => setLoadError(err.message));
    if (!editing) return;
    api('/complaints/' + id).then(({ data }) => {
      setOriginal(data);
      setForm({ title: data.title, description: data.description, category: data.category, severity: data.severity, address: data.address, anonymous: data.anonymous });
      setLocation(data.location);
    }).catch(err => setLoadError(err.message));
  }, [id, editing]);

  // Suggest a category from the text; it fills the field only until the citizen picks one themselves.
  useEffect(() => {
    const text = (form.title + ' ' + form.description).trim();
    if (text.length < 10) return setSuggestion(null);
    const timer = setTimeout(() => {
      api('/complaints/suggest-category', { method: 'POST', body: { text } }).then(({ data }) => {
        setSuggestion(data.category ? data : null);
        if (data.category && !categoryTouched) setForm(current => ({ ...current, category: data.category }));
      }).catch(() => setSuggestion(null));
    }, 600);
    return () => clearTimeout(timer);
  }, [form.title, form.description, categoryTouched]);

  async function submit(event) {
    event.preventDefault();
    setError('');
    if (!editing && photos.length === 0) return setError('Add at least one photo');
    if (!form.severity) return setError('Choose how severe the problem is');
    const body = new FormData();
    for (const field of ['title', 'description', 'category', 'severity', 'address']) body.append(field, form[field]);
    body.append('anonymous', String(form.anonymous));
    if (location) { body.append('latitude', location.lat); body.append('longitude', location.lng); }
    else if (editing && original?.location) body.append('clearLocation', 'true');
    photos.forEach(file => body.append('images', file));
    setBusy(true);
    try {
      const { data } = await api(editing ? '/complaints/' + id : '/complaints', { method: editing ? 'PATCH' : 'POST', body });
      navigate('/complaints/' + data.id, { replace: true, state: { notice: editing ? 'Your changes were saved.' : 'Your complaint was submitted for review.' } });
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  if (loadError) return <div className="panel narrow"><FormError message={loadError} /><Link to="/complaints">Back to my complaints</Link></div>;
  if (editing && !original) return <p className="muted" role="status">Loading complaint…</p>;
  if (editing && !original.canEdit) return <div className="panel narrow"><p>This complaint can no longer be edited.</p><Link to={'/complaints/' + id}>View complaint</Link></div>;

  return <form className="report-form" onSubmit={submit}>
    <section className="panel">
      <h2 className="panel-title">{editing ? 'Edit your complaint' : 'What is the problem?'}</h2>
      <div className="field">
        <label className="form-label" htmlFor="title">Title</label>
        <input id="title" className="form-control" value={form.title} onChange={e => set('title')(e.target.value)} required minLength={5} maxLength={120} placeholder="e.g. Deep pothole near the college gate" />
      </div>
      <div className="field">
        <label className="form-label" htmlFor="description">Description</label>
        <textarea id="description" className="form-control" rows={5} value={form.description} onChange={e => set('description')(e.target.value)} required minLength={10} maxLength={4000} placeholder="What is wrong, since when, and who is affected?" />
      </div>
      <div className="field-row">
        <div className="field">
          <label className="form-label" htmlFor="category">Category</label>
          <select id="category" className="form-select" value={form.category} onChange={e => { setCategoryTouched(true); set('category')(e.target.value); }} required>
            <option value="">Choose a category</option>
            {categories.map(c => <option key={c.key} value={c.key}>{c.label}</option>)}
          </select>
          {suggestion && <small className="muted suggestion" role="status">
            Suggested: <strong>{capitalize(suggestion.category)}</strong> (matched “{suggestion.matches.join('”, “')}”)
            {form.category !== suggestion.category && <> · <button type="button" className="link-btn" onClick={() => set('category')(suggestion.category)}>Use it</button></>}
          </small>}
        </div>
        <fieldset className="field">
          <legend className="form-label">How severe is it?</legend>
          <div className="chip-group">
            {SEVERITIES.map(s => <label key={s.key} className={'chip' + (form.severity === s.key ? ' selected' : '')}>
              <input type="radio" name="severity" value={s.key} checked={form.severity === s.key} onChange={() => set('severity')(s.key)} />{s.label}
            </label>)}
          </div>
        </fieldset>
      </div>
      <PhotoPicker photos={photos} setPhotos={setPhotos} setError={setError} required={!editing} />
      {editing && photos.length === 0 && <div className="field">
        <span className="form-label">Current photos</span>
        <div className="photo-grid">{original.images.map((fileId, i) => <AuthImage key={fileId} fileId={fileId} alt={'Current photo ' + (i + 1)} className="photo-tile-img" />)}</div>
      </div>}
    </section>

    <section className="panel">
      <h2 className="panel-title">Where is it?</h2>
      <div className="field">
        <label className="form-label" htmlFor="address">Address</label>
        <input id="address" className="form-control" value={form.address} onChange={e => set('address')(e.target.value)} required minLength={3} maxLength={300} placeholder="Street, landmark, area, city" />
      </div>
      <LocationPicker value={location} onChange={setLocation} />
    </section>

    <section className="panel">
      <label className="check-row">
        <input type="checkbox" className="form-check-input" checked={form.anonymous} onChange={e => set('anonymous')(e.target.checked)} />
        <span><strong>Report anonymously</strong><br /><span className="muted">Other users will not see your name. The Government Admin can still see who reported it.</span></span>
      </label>
      <FormError message={error} />
      <div className="form-actions">
        <button className="btn-civic btn-primary-civic" disabled={busy}>{busy ? 'Saving…' : editing ? 'Save changes' : 'Submit for review'}</button>
        <Link className="btn-civic btn-ghost-civic" to={editing ? '/complaints/' + id : '/complaints'}>Cancel</Link>
      </div>
    </section>
  </form>;
}
