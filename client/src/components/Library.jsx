import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import BottomNav from './BottomNav';
import { api } from '../api';
import '../styles/Library.css';

export default function Library() {
  const navigate = useNavigate();
  const fileRef = useRef(null);
  const [docs, setDocs] = useState([]);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);

  async function reload() {
    setLoading(true);
    try {
      const res = await api.listDocuments();
      setDocs(res.documents || []);
      setError(null);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { reload(); }, []);

  async function handleUpload(e) {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    setUploading(true);
    try {
      const res = await api.uploadDocument(file, file.name);
      if (res && res.document) navigate(`/viewer/${res.document.id}`);
    } catch (err) {
      setError(err.message);
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  }

  return (
    <div className="app-shell">
      <div className="library">
        <div className="library__header">
          <div className="library__title">Library</div>
          <button
            type="button"
            className="library__upload"
            onClick={() => fileRef.current && fileRef.current.click()}
            disabled={uploading}
          >
            {uploading ? 'Uploading...' : '+ Upload'}
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="application/pdf"
            hidden
            onChange={handleUpload}
          />
        </div>

        {error && <div className="library__error">{error}</div>}

        {loading ? (
          <div className="library__empty">Loading...</div>
        ) : docs.length === 0 ? (
          <div className="library__empty">No PDFs yet. Upload one to start.</div>
        ) : (
          <ul className="library__list">
            {docs.map((d) => (
              <li key={d.id} className="library__item">
                <div>
                  <div className="library__item-title">{d.title}</div>
                  <div className="library__item-sub">
                    {new Date(d.created_at).toLocaleString()}
                  </div>
                </div>
                <button
                  type="button"
                  className="library__upload"
                  onClick={() => navigate(`/viewer/${d.id}`)}
                >
                  Open
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
      <BottomNav active="grid" onSelect={() => {}} />
    </div>
  );
}
