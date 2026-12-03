import { api } from './api.js';

// Saves a YouTube search result as a TubeLite video, then opens its Watch page
export async function openYouTube(v, navigate) {
  const r = await api('/youtube/import', {
    method: 'POST',
    body: { youtubeId: v.youtubeId, title: v.title, channelTitle: v.channel, channelId: v.channelId, description: v.desc },
  });
  navigate(`/watch/${r._id}`);
}