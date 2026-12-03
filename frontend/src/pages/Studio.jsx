import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';

export default function Studio() {
  const [channel, setChannel] = useState(undefined); // undefined = loading, null = none
  const [stats, setStats] = useState(null);
  const [cForm, setCForm] = useState({ name: '', description: '' });
  const [vForm, setVForm] = useState({ title: '', url: '', tags: '', description: '' });
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');

  const load = () => {
    api('/channels/mine').then(setChannel).catch(() => setChannel(null));
    api('/dashboard').then(setStats).catch(() => {});
  };
  useEffect(load, []);

  const run = async (fn, ok) => {
    setError(''); setMsg('');
    try { await fn(); setMsg(ok); load(); } catch (e) { setError(e.message); }
  };

  if (channel === undefined) return <p className="note">Loading Studio</p>;

  if (channel === null) {
    return (
      <form className="panel auth" onSubmit={(e) => { e.preventDefault(); run(() => api('/channels', { method: 'POST', body: cForm }), 'Channel created.'); }}>
        <h1>Create your channel</h1>
        <label>Channel name<input value={cForm.name} onChange={(e) => setCForm({ ...cForm, name: e.target.value })} required /></label>
        <label>Description<textarea value={cForm.description} onChange={(e) => setCForm({ ...cForm, description: e.target.value })} rows={3} /></label>
        {error && <p className="error">{error}</p>}
        <button className="btn">Create channel</button>
      </form>
    );
  }

  const t = stats?.totals || { videos: 0, views: 0, likes: 0, comments: 0 };
  return (
    <>
      <h1>{channel.name} <Link className="muted small" to={`/channel/${channel._id}`}>View channel</Link></h1>

      <section>
        <h2>Dashboard</h2>
        <div className="stats">
          {[['Videos', t.videos], ['Views', t.views], ['Likes', t.likes], ['Comments', t.comments]].map(([k, v]) => (
            <div key={k}><strong>{v}</strong><span>{k}</span></div>
          ))}
        </div>
        {stats?.videos.length > 0 && (
          <div className="scroll">
            <table>
              <thead><tr><th>Video</th><th>Views</th><th>Likes</th><th>Comments</th><th /></tr></thead>
              <tbody>
                {stats.videos.map((v) => (
                  <tr key={v._id}>
                    <td><Link to={`/watch/${v._id}`}>{v.title}</Link></td>
                    <td>{v.views}</td><td>{v.likes}</td><td>{v.comments}</td>
                    <td><button className="link" onClick={() => window.confirm('Delete this video?') && run(() => api(`/videos/${v._id}`, { method: 'DELETE' }), 'Video deleted.')}>Delete</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <form className="panel" onSubmit={(e) => { e.preventDefault(); run(async () => { await api('/videos', { method: 'POST', body: vForm }); setVForm({ title: '', url: '', tags: '', description: '' }); }, 'Video added.'); }}>
        <h2>Add a video</h2>
        <label>YouTube link<input value={vForm.url} onChange={(e) => setVForm({ ...vForm, url: e.target.value })} placeholder="https://youtu.be/..." required /></label>
        <label>Title<input value={vForm.title} onChange={(e) => setVForm({ ...vForm, title: e.target.value })} required /></label>
        <label>Tags, separated by commas<input value={vForm.tags} onChange={(e) => setVForm({ ...vForm, tags: e.target.value })} /></label>
        <label>Description<textarea rows={3} value={vForm.description} onChange={(e) => setVForm({ ...vForm, description: e.target.value })} /></label>
        {error && <p className="error" role="alert">{error}</p>}
        {msg && <p className="muted" role="status">{msg}</p>}
        <button className="btn">Add video</button>
      </form>
    </>
  );
}