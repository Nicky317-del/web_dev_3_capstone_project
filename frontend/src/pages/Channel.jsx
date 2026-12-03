import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';
import VideoCard from '../components/VideoCard.jsx';

export default function Channel() {
  const { id } = useParams();
  const { user } = useAuth();
  const [ch, setCh] = useState(null);
  const [subscribed, setSubscribed] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    api(`/channels/${id}`).then(setCh).catch((e) => setError(e.message));
    if (user) api('/channels/subscriptions').then((s) => setSubscribed(s.some((c) => c._id === id))).catch(() => {});
  }, [id, user]);

  const toggle = async () => {
    try {
      const r = await api(`/channels/${id}/subscribe`, { method: 'POST' });
      setSubscribed(r.subscribed);
      setCh({ ...ch, subscriberCount: r.subscriberCount });
    } catch (e) { setError(e.message); }
  };

  if (error) return <p className="error">{error}</p>;
  if (!ch) return <p className="note">Loading channel</p>;
  return (
    <>
      <div className="chead">
        <div>
          <h1>{ch.name}</h1>
          <p className="muted">{ch.subscriberCount} subscribers</p>
          {ch.description && <p>{ch.description}</p>}
        </div>
        {user ? <button className={subscribed ? 'ghost' : 'btn'} onClick={toggle}>{subscribed ? 'Subscribed' : 'Subscribe'}</button> : <p className="muted">Log in to subscribe.</p>}
      </div>
      <h2>Videos</h2>
      {ch.videos.length === 0 && <p className="note">This channel has no videos yet.</p>}
      <div className="grid">{ch.videos.map((v) => <VideoCard key={v._id} video={{ ...v, channel: { name: ch.name } }} />)}</div>
    </>
  );
}