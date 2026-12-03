import { Link } from 'react-router-dom';
import { initial, avatarColor, viewsText, ago, clock } from '../format.js';

export const fromLocal = (v, h) => ({
  id: v._id,
  youtubeId: v.youtubeId,
  title: v.title,
  channel: v.channel?.name || v.ytChannelTitle || '',
  views: v.views || 0,
  date: v.createdAt,
  thumb: `https://i.ytimg.com/vi/${v.youtubeId}/hqdefault.jpg`,
  desc: v.description,
  pct: h && h.duration ? Math.min(100, (h.progressSeconds / h.duration) * 100) : 0,
});

export const fromYT = (i) => ({
  id: null,
  youtubeId: i.youtubeId,
  title: i.title,
  channel: i.channelTitle,
    
  channelId: i.channelId,
  views: i.views,
  date: i.publishedAt,
  thumb: i.thumbnail,
  duration: i.duration,
  desc: i.description,
});

export function Avatar({ name, small }) {
  return (
    <span className={`avatar${small ? ' sm' : ''}`} style={{ background: avatarColor(name) }}>
      {initial(name)}
    </span>
  );
}

// v = normalized video. row = list layout (search results). small = compact row (Up next).
export function VideoCard({ v, onOpen, row, small }) {
  const cls = `${row ? 'vrow' : 'vcard'}${small ? ' sm' : ''}`;
  const meta = `${viewsText(v.views)} • ${ago(v.date)}`;

  const thumb = (
    <div className="vthumb">
      <img src={v.thumb} alt="" loading="lazy" />
      {v.duration && clock(v.duration) && <span className="dur">{clock(v.duration)}</span>}
      {v.pct > 0 && <span className="vprog"><i style={{ width: `${v.pct}%` }} /></span>}
    </div>
  );

  const body = row ? (
    <>
      {thumb}
      <div className="vtext">
        <h3 className="vtitle">{v.title}</h3>
        <div className="vmeta">{meta}</div>
        <div className="vchan"><Avatar name={v.channel} small /><span className="vmeta">{v.channel}</span></div>
        {v.desc && <div className="vmeta vdesc">{v.desc}</div>}
      </div>
    </>
  ) : (
    <>
      {thumb}
      <div className="vinfo">
        <Avatar name={v.channel} />
        <div>
          <h3 className="vtitle">{v.title}</h3>
          <div className="vmeta">{v.channel}</div>
          <div className="vmeta">{meta}</div>
        </div>
      </div>
    </>
  );

  if (v.id) return <Link to={`/watch/${v.id}`} className={cls}>{body}</Link>;
  return (
    <div className={cls} role="link" tabIndex={0} onClick={() => onOpen(v)} onKeyDown={(e) => e.key === 'Enter' && onOpen(v)}>
      {body}
    </div>
  );
}

// Used by the Channel page
export default function Card({ video }) {
  return <VideoCard v={fromLocal(video)} />;
}