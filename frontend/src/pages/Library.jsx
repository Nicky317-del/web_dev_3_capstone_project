import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api, thumb } from '../api.js';

function Row({ video, extra, action }) {
  if (!video) return null;
  return (
    <li className="lrow">
      <Link to={`/watch/${video._id}`}><img src={thumb(video.youtubeId)} alt="" /></Link>
      <div><Link to={`/watch/${video._id}`}>{video.title}</Link>{extra && <p className="muted">{extra}</p>}</div>
      {action}
    </li>
  );
}

export default function Library() {
    const [params, setParams] = useSearchParams();
  const tab = params.get('tab') || 'history';
  const setTab = (k) => setParams({ tab: k });
  const [history, setHistory] = useState([]);
  const [later, setLater] = useState([]);
  const [lists, setLists] = useState([]);
  const [name, setName] = useState('');
  const [error, setError] = useState('');

  const load = () => {
    api('/history').then(setHistory).catch((e) => setError(e.message));
    api('/watch-later').then(setLater).catch(() => {});
    api('/playlists').then(setLists).catch(() => {});
  };
  useEffect(load, []);

  const run = async (fn) => { try { await fn(); load(); } catch (e) { setError(e.message); } };

  return (
    <>
      <h1>Library</h1>
      <div className="tabs">
        {[['history', 'History'], ['later', 'Watch later'], ['lists', 'Playlists']].map(([k, label]) => (
          <button key={k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{label}</button>
        ))}
      </div>
      {error && <p className="error">{error}</p>}

      {tab === 'history' && (
        <>
          {history.length > 0 && <button className="ghost" onClick={() => run(() => api('/history', { method: 'DELETE' }))}>Clear history</button>}
          {history.length === 0 && <p className="note">Videos you watch will show up here.</p>}
          <ul className="list">
            {history.map((h) => <Row key={h._id} video={h.video} extra={h.completed ? 'Finished' : `Stopped at ${Math.floor(h.progressSeconds / 60)} min`} />)}
          </ul>
        </>
      )}

      {tab === 'later' && (
        <>
          {later.length === 0 && <p className="note">Nothing saved. Use "Watch later" on a video page.</p>}
          <ul className="list">
            {later.map((v) => <Row key={v._id} video={v} action={<button className="link" onClick={() => run(() => api(`/watch-later/${v._id}`, { method: 'POST' }))}>Remove</button>} />)}
          </ul>
        </>
      )}

      {tab === 'lists' && (
        <>
          <form className="row" onSubmit={(e) => { e.preventDefault(); run(async () => { await api('/playlists', { method: 'POST', body: { name } }); setName(''); }); }}>
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="New playlist name" required />
            <button className="btn">Create playlist</button>
          </form>
          {lists.length === 0 && <p className="note">No playlists yet.</p>}
          {lists.map((p) => (
            <section key={p._id} className="panel">
              <div className="row between">
                <h2>{p.name}</h2>
                <button className="link" onClick={() => run(() => api(`/playlists/${p._id}`, { method: 'DELETE' }))}>Delete playlist</button>
              </div>
              {p.videos.length === 0 && <p className="muted">Empty. Add videos from their watch page.</p>}
              <ul className="list">
                {p.videos.map((v) => <Row key={v._id} video={v} action={<button className="link" onClick={() => run(() => api(`/playlists/${p._id}/videos/${v._id}`, { method: 'DELETE' }))}>Remove</button>} />)}
              </ul>
            </section>
          ))}
        </>
      )}
    </>
  );
}