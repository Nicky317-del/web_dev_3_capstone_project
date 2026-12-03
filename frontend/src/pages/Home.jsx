import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { VideoCard, fromLocal, fromYT } from '../components/VideoCard.jsx';
import { openYouTube } from '../openYT.js';

const TOPICS = ['Music', 'Gaming', 'News', 'Live', 'Sports', 'Coding', 'Podcasts', 'Movies', 'Cooking', 'Comedy', 'Education'];

export default function Home() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const search = params.get('search') || '';
  const tag = params.get('tag') || '';
  const topic = params.get('topic') || '';
  const query = search || topic;

  const [local, setLocal] = useState([]);
  const [yt, setYt] = useState([]);
  const [resume, setResume] = useState([]);
  const [ytError, setYtError] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  // videos uploaded by TubeLite creators
  useEffect(() => {
    const qs = new URLSearchParams({ source: 'upload', limit: '12', ...(query && { search: query }), ...(tag && { tag }) });
    api(`/videos?${qs}`).then((r) => { setLocal(r.videos); setError(''); }).catch((e) => setError(e.message));
  }, [query, tag]);

  // YouTube: search results, or Trending on the plain home page
  useEffect(() => {
    if (tag) { setYt([]); setYtError(''); setLoading(false); return; }
    let dead = false;
    setLoading(true);
    setYtError('');
    const path = query ? `/youtube/search?q=${encodeURIComponent(query)}` : '/youtube/trending';
    api(path)
      .then((r) => { if (!dead) setYt(r.results); })
      .catch((e) => { if (!dead) { setYt([]); setYtError(e.message); } })
      .finally(() => { if (!dead) setLoading(false); });
    return () => { dead = true; };
  }, [query, tag]);

  useEffect(() => {
    if (!user) return setResume([]);
    api('/history/continue').then((r) => setResume(r.filter((h) => h.video))).catch(() => {});
  }, [user]);

  const open = (v) => openYouTube(v, navigate).catch((e) => setYtError(e.message));
  const items = [...local.map((v) => fromLocal(v)), ...yt.map(fromYT)];

  return (
    <>
      <div className="chips">
        <button className={`chipb ${!topic && !search && !tag ? 'on' : ''}`} onClick={() => navigate('/')}>All</button>
        {TOPICS.map((t) => (
          <button key={t} className={`chipb ${topic === t ? 'on' : ''}`} onClick={() => navigate(`/?topic=${encodeURIComponent(t)}`)}>{t}</button>
        ))}
      </div>

      {tag && <h2>Tagged "{tag}"</h2>}
           {error && <p className="error">{error}. Make sure the server is running (https://web-dev-3-capstone-project-r7gj.onrender.com/api/health).</p>}
      {ytError && <p className="error">{ytError}</p>}

      {resume.length > 0 && !query && !tag && (
        <section>
          <h2>Continue watching</h2>
          <div className="vgrid">
            {resume.map((h) => <VideoCard key={h._id} v={fromLocal(h.video, h)} />)}
          </div>
        </section>
      )}

      {loading && <p className="note">Loading</p>}
      {!loading && !error && !ytError && items.length === 0 && <p className="note">Nothing found.</p>}

      {search ? (
        <div className="vlist">
          {items.map((v) => <VideoCard key={v.id || v.youtubeId} v={v} row onOpen={open} />)}
        </div>
      ) : (
        <div className="vgrid">
          {items.map((v) => <VideoCard key={v.id || v.youtubeId} v={v} onOpen={open} />)}
        </div>
      )}
    </>
  );
}