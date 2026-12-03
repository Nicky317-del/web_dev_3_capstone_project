import Video from '../models/Video.js';
import User from '../models/User.js';
import { h } from '../utils/asyncHandler.js';

const API = 'https://www.googleapis.com/youtube/v3';
const DETAILS = 'snippet,contentDetails,statistics,status';
const cache = new Map(); // key -> { time, results }
const SEARCH_TTL = 10 * 60 * 1000;
const TRENDING_TTL = 30 * 60 * 1000;

async function yt(endpoint, params) {
  const key = process.env.YOUTUBE_API_KEY;
  if (!key) {
    const e = new Error('YouTube is not set up yet. Add YOUTUBE_API_KEY to the server .env and restart.');
    e.status = 503;
    throw e;
  }
  const url = `${API}/${endpoint}?${new URLSearchParams({ ...params, key })}`;

  let res;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      res = await fetch(url, { signal: AbortSignal.timeout(15000) });
      break;
    } catch {
      if (attempt === 1) {
        const e = new Error("Can't reach YouTube right now. Check your internet connection and try again.");
        e.status = 504;
        throw e;
      }
    }
  }

  const data = await res.json();
  if (!res.ok) {
    const e = new Error(data.error?.message || 'YouTube API error');
    e.status = res.status === 403 ? 503 : 502; // 403 usually means quota used up or key restricted
    throw e;
  }
  return data;
}

const mapItem = (i) => ({
  youtubeId: i.id,
  title: i.snippet.title,
  channelTitle: i.snippet.channelTitle,
  channelId: i.snippet.channelId,
  thumbnail: i.snippet.thumbnails?.high?.url || i.snippet.thumbnails?.medium?.url,
  views: Number(i.statistics?.viewCount || 0),
  publishedAt: i.snippet.publishedAt,
  duration: i.contentDetails?.duration,
  description: (i.snippet.description || '').slice(0, 200),
  embeddable: i.status?.embeddable !== false,
});

async function details(ids) {
  const data = await yt('videos', { part: DETAILS, id: ids.join(',') });
  return (data.items || []).map(mapItem).filter((v) => v.embeddable);
}

// GET /api/youtube/search?q=   (about 101 quota units, cached 10 minutes)
export const search = h(async (req, res) => {
  const q = String(req.query.q || '').trim();
  if (!q) return res.status(400).json({ message: 'Search text required' });

  const k = `s:${q.toLowerCase()}`;
  const hit = cache.get(k);
  if (hit && Date.now() - hit.time < SEARCH_TTL) return res.json({ results: hit.results });

  const found = await yt('search', {
    part: 'snippet', type: 'video', videoEmbeddable: 'true', safeSearch: 'moderate', maxResults: '20', q,
  });
  const ids = (found.items || []).map((i) => i.id.videoId).filter(Boolean);
  const results = ids.length ? await details(ids) : [];
  cache.set(k, { time: Date.now(), results });
  res.json({ results });
});

// GET /api/youtube/trending   (1 quota unit, cached 30 minutes)
export const trending = h(async (req, res) => {
  const hit = cache.get('trending');
  if (hit && Date.now() - hit.time < TRENDING_TTL) return res.json({ results: hit.results });

  const data = await yt('videos', {
    part: DETAILS, chart: 'mostPopular', regionCode: process.env.YT_REGION || 'IN', maxResults: '24',
  });
  const results = (data.items || []).map(mapItem).filter((v) => v.embeddable);
  cache.set('trending', { time: Date.now(), results });
  res.json({ results });
});

// POST /api/youtube/import  { youtubeId, title, channelTitle, channelId, description }
// Saves the video once (no extra YouTube call) and returns its TubeLite _id
export const importVideo = h(async (req, res) => {
  const { youtubeId, title, channelTitle, channelId, description } = req.body;
  if (!/^[A-Za-z0-9_-]{11}$/.test(youtubeId || '')) return res.status(400).json({ message: 'Invalid YouTube video id' });

  let video = await Video.findOne({ youtubeId, source: 'youtube' });
  if (!video) {
    if (!title) return res.status(400).json({ message: 'Video title required' });
    video = await Video.create({
      source: 'youtube',
      youtubeId,
      title: String(title).slice(0, 200),
      description: String(description || '').slice(0, 1000),
      ytChannelTitle: String(channelTitle || '').slice(0, 100),
      ytChannelId: String(channelId || '').slice(0, 60),
    });
  }
  res.json({ _id: video._id });
});

// ---- subscriptions to YouTube creators (needs login) ----

// GET /api/youtube/subscriptions
export const mySubs = h(async (req, res) => {
  const u = await User.findById(req.user.id).select('ytSubscriptions');
  res.json(u?.ytSubscriptions || []);
});

// POST /api/youtube/subscriptions  { key, name }  -> toggles
export const toggleSub = h(async (req, res) => {
  const key = String(req.body.key || '').slice(0, 100);
  const name = String(req.body.name || '').slice(0, 100);
  if (!key) return res.status(400).json({ message: 'Creator key required' });

  const u = await User.findById(req.user.id);
  const same = (s) => s.key === key || (name && s.name === name);
  const has = u.ytSubscriptions.some(same);
  u.ytSubscriptions = has ? u.ytSubscriptions.filter((s) => !same(s)) : [...u.ytSubscriptions, { key, name }];
  await u.save();
  res.json({ subscribed: !has });
});