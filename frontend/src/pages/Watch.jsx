import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';
import Icon from '../components/Icon.jsx';
import { Avatar, VideoCard, fromLocal, fromYT } from '../components/VideoCard.jsx';
import { openYouTube } from '../openYT.js';
import { viewsText, ago } from '../format.js';

function loadYT() {
  return new Promise((resolve) => {
    if (window.YT?.Player) return resolve(window.YT);
    window.onYouTubeIframeAPIReady = () => resolve(window.YT);
    if (!document.getElementById('yt-api')) {
      const s = document.createElement('script');
      s.id = 'yt-api';
      s.src = 'https://www.youtube.com/iframe_api';
      document.head.appendChild(s);
    }
  });
}

export default function Watch() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [video, setVideo] = useState(null);
  const [error, setError] = useState('');
  const [likes, setLikes] = useState({ liked: false, likeCount: 0 });
  const [subscribed, setSubscribed] = useState(false);
  const [comments, setComments] = useState([]);
  const [text, setText] = useState('');
  const [playlists, setPlaylists] = useState([]);
  const [upNext, setUpNext] = useState([]);
  const [more, setMore] = useState(false);
  const [share, setShare] = useState(false);
  const [msg, setMsg] = useState('');
  const box = useRef(null);
  const timer = useRef(null);

  // small pop-up message at the bottom of the screen
  const say = (t) => {
    setMsg(t);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setMsg(''), 3000);
  };

  // Load the video (this request also counts one view)
  useEffect(() => {
    setVideo(null); setError(''); setMore(false); setShare(false);
    api(`/videos/${id}`).then((v) => { setVideo(v); setLikes({ liked: false, likeCount: v.likeCount }); }).catch((e) => setError(e.message));
    api(`/videos/${id}/comments`).then(setComments).catch(() => {});
  }, [id]);

  // "Up next": TubeLite uploads + YouTube Trending (cached on the server)
  useEffect(() => {
    Promise.all([
      api('/videos?source=upload&limit=6').then((r) => r.videos.map((v) => fromLocal(v))).catch(() => []),
      api('/youtube/trending').then((r) => r.results.map(fromYT)).catch(() => []),
    ]).then(([a, b]) => setUpNext([...a, ...b]));
  }, [id]);

  // like state + playlists
  useEffect(() => {
    if (!user) return;
    api(`/videos/${id}/like`).then(setLikes).catch(() => {});
    api('/playlists').then(setPlaylists).catch(() => {});
  }, [id, user]);

  // subscribed state (TubeLite channel or YouTube creator)
  useEffect(() => {
    if (!user || !video) { setSubscribed(false); return; }
    if (video.channel) {
      api('/channels/subscriptions').then((subs) => setSubscribed(subs.some((c) => c._id === video.channel._id))).catch(() => {});
    } else {
      const key = video.ytChannelId || `name:${video.ytChannelTitle || ''}`;
      api('/youtube/subscriptions')
        .then((subs) => setSubscribed(subs.some((s) => s.key === key || (video.ytChannelTitle && s.name === video.ytChannelTitle))))
        .catch(() => {});
    }
  }, [user, video?._id]);

  // close the share menu when clicking anywhere else
  useEffect(() => {
    if (!share) return;
    const close = () => setShare(false);
    document.addEventListener('click', close);
    return () => document.removeEventListener('click', close);
  }, [share]);

  // Player with resume + progress saving (powers "Continue watching")
  useEffect(() => {
    if (!video) return;
    let player, tick, dead = false;
    const save = () => {
      if (!user || !player?.getCurrentTime) return;
      api(`/history/${id}`, { method: 'PUT', body: { progressSeconds: Math.floor(player.getCurrentTime()), duration: Math.floor(player.getDuration() || 0) } }).catch(() => {});
    };
    (async () => {
      let start = 0;
      if (user) { try { start = (await api(`/history/${id}`)).progressSeconds || 0; } catch { /* no history yet */ } }
      const YT = await loadYT();
      if (dead || !box.current) return;
      const el = document.createElement('div');
      box.current.innerHTML = '';
      box.current.appendChild(el);
      player = new YT.Player(el, {
        videoId: video.youtubeId,
        playerVars: { start, rel: 0 },
        events: {
          onStateChange: (e) => {
            clearInterval(tick);
            if (e.data === 1) tick = setInterval(save, 10000); // playing
            if (e.data === 2 || e.data === 0) save(); // paused / ended
          },
        },
      });
    })();
    return () => { dead = true; clearInterval(tick); save(); try { player?.destroy(); } catch { /* ignore */ } };
  }, [video?._id, user?.id]);

  const act = async (fn) => { try { await fn(); } catch (e) { say(e.message); } };
  const needLogin = (what) => { if (!user) { say(`Sign in to ${what}.`); return true; } return false; };

  const like = () => needLogin('like videos') || act(async () => {
    const r = await api(`/videos/${id}/like`, { method: 'POST' });
    setLikes(r);
    say(r.liked ? 'Added to your liked videos' : 'Like removed');
  });

  const subscribe = () => needLogin('subscribe') || act(async () => {
    const name = video.channel?.name || video.ytChannelTitle || 'this creator';
    const r = video.channel
      ? await api(`/channels/${video.channel._id}/subscribe`, { method: 'POST' })
      : await api('/youtube/subscriptions', { method: 'POST', body: { key: video.ytChannelId || `name:${video.ytChannelTitle || ''}`, name: video.ytChannelTitle } });
    setSubscribed(r.subscribed);
    say(r.subscribed ? `Subscribed to ${name}` : `Unsubscribed from ${name}`);
    window.dispatchEvent(new Event('tubelite-subs')); // refreshes the sidebar list
  });

  const watchLater = () => needLogin('save videos') || act(async () => {
    const r = await api(`/watch-later/${id}`, { method: 'POST' });
    say(r.saved ? 'Saved to Watch later' : 'Removed from Watch later');
  });

  const addToPlaylist = (pid) => pid && act(async () => {
    await api(`/playlists/${pid}/videos`, { method: 'POST', body: { videoId: id } });
    say('Added to playlist');
  });

  const shareUrl = window.location.href;
  const copyLink = async () => {
    try { await navigator.clipboard.writeText(shareUrl); say('Link copied to clipboard'); } catch { say(shareUrl); }
  };

  const openNext = (v) => openYouTube(v, navigate).catch((e) => say(e.message));

  const comment = (e) => {
    e.preventDefault();
    if (needLogin('comment')) return;
    act(async () => { const c = await api(`/videos/${id}/comments`, { method: 'POST', body: { text } }); setComments([c, ...comments]); setText(''); });
  };
  const removeComment = (cid) => act(async () => { await api(`/comments/${cid}`, { method: 'DELETE' }); setComments(comments.filter((c) => c._id !== cid)); });

  if (error) return <p className="error">{error}</p>;
  if (!video) return <p className="note">Loading video</p>;

  const channelName = video.channel?.name || video.ytChannelTitle || '';
  const shareText = encodeURIComponent(video.title);
  const shareLink = encodeURIComponent(shareUrl);

  return (
    <div className="wl">
      <div>
        <div className="player" ref={box} />
        <h1 className="wtitle">{video.title}</h1>

        <div className="wbar">
          <div className="owner">
            <Avatar name={channelName} />
            <div>
              {video.channel ? (
                <Link to={`/channel/${video.channel._id}`} className="chan">{channelName}</Link>
              ) : (
                <Link to={`/?search=${encodeURIComponent(channelName)}`} className="chan">{channelName}</Link>
              )}
              <div className="muted small2">{video.channel ? 'TubeLite creator' : 'YouTube creator'}</div>
            </div>
            <button className={subscribed ? 'act on' : 'btn'} onClick={subscribe}>
              <Icon name="bell" size={18} />{subscribed ? 'Subscribed' : 'Subscribe'}
            </button>
          </div>

          <div className="actions">
            <button className={`act ${likes.liked ? 'on' : ''}`} onClick={like} aria-pressed={likes.liked}>
              <Icon name="thumb" size={20} />{likes.liked ? 'Liked' : 'Like'} · {likes.likeCount}
            </button>

            <div className="sharewrap">
              <button className="act" onClick={(e) => { e.stopPropagation(); setShare(!share); }} aria-expanded={share}>
                <Icon name="share" size={20} />Share
              </button>
              {share && (
                <div className="sharepop" onClick={(e) => e.stopPropagation()}>
                  <button className="act" onClick={() => { copyLink(); setShare(false); }}>Copy link</button>
                  <a className="act" target="_blank" rel="noreferrer" href={`https://wa.me/?text=${shareText}%20${shareLink}`}>WhatsApp</a>
                  <a className="act" target="_blank" rel="noreferrer" href={`https://t.me/share/url?url=${shareLink}&text=${shareText}`}>Telegram</a>
                  <a className="act" target="_blank" rel="noreferrer" href={`https://twitter.com/intent/tweet?text=${shareText}&url=${shareLink}`}>X</a>
                  <a className="act" href={`mailto:?subject=${shareText}&body=${shareLink}`}>Email</a>
                </div>
              )}
            </div>

            <button className="act" onClick={watchLater}><Icon name="later" size={20} />Watch later</button>
            {user && playlists.length > 0 && (
              <select className="act" onChange={(e) => { addToPlaylist(e.target.value); e.target.value = ''; }} defaultValue="" aria-label="Save to playlist">
                <option value="" disabled>Save to...</option>
                {playlists.map((p) => <option key={p._id} value={p._id}>{p.name}</option>)}
              </select>
            )}
          </div>
        </div>

        <div className="dbox">
          <strong>{viewsText(video.views)} • {ago(video.createdAt)}</strong>
          {video.tags?.length > 0 && <div>{video.tags.map((t) => <Link key={t} className="tag" to={`/?tag=${encodeURIComponent(t)}`}>#{t}</Link>)}</div>}
          {video.description && <p className={more ? 'desc' : 'desc clamp'}>{video.description}</p>}
          {video.description && <button className="link" onClick={() => setMore(!more)}>{more ? 'Show less' : '...more'}</button>}
        </div>

        <h2 className="ctitle">{comments.length} Comments</h2>
        {user ? (
          <form onSubmit={comment} className="cform">
            <Avatar name={user.name} />
            <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Add a comment..." maxLength={1000} required />
            <button className="btn">Comment</button>
          </form>
        ) : <p className="muted"><Link to="/login">Sign in</Link> to comment.</p>}
        <ul className="comments">
          {comments.map((c) => (
            <li key={c._id}>
              <Avatar name={c.user?.name} />
              <div>
                <strong>{c.user?.name || 'Deleted user'}</strong> <span className="muted small2">{ago(c.createdAt)}</span>
                <p>{c.text}</p>
                {(user?.id === c.user?._id || user?.role === 'admin') && <button className="link" onClick={() => removeComment(c._id)}>Delete</button>}
              </div>
            </li>
          ))}
        </ul>
      </div>

      <aside className="up">
        {upNext
          .filter((v) => v.youtubeId !== video.youtubeId)
          .slice(0, 20)
          .map((v) => <VideoCard key={v.id || v.youtubeId} v={v} row small onOpen={openNext} />)}
      </aside>

      {msg && <div className="toast" role="status">{msg}</div>}
    </div>
  );
}