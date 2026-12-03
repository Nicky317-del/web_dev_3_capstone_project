import History from '../models/History.js';
import { h } from '../utils/asyncHandler.js';

// Frontend calls this every ~10s while a video plays, and on pause/end
export const saveProgress = h(async (req, res) => {
  const { progressSeconds = 0, duration = 0 } = req.body;
  const completed = duration > 0 && progressSeconds / duration >= 0.95;
  const entry = await History.findOneAndUpdate(
    { user: req.user.id, video: req.params.videoId },
    { progressSeconds, duration, completed, watchedAt: new Date() },
    { upsert: true, new: true }
  );
  res.json(entry);
});

export const getHistory = h(async (req, res) => {
  res.json(await History.find({ user: req.user.id }).sort('-watchedAt').limit(50).populate('video', 'title youtubeId'));
});

export const clearHistory = h(async (req, res) => {
  await History.deleteMany({ user: req.user.id });
  res.json({ message: 'History cleared' });
});

// "Continue watching": started but not finished
export const continueWatching = h(async (req, res) => {
  res.json(
    await History.find({ user: req.user.id, completed: false, progressSeconds: { $gt: 5 } })
      .sort('-watchedAt').limit(10).populate('video', 'title youtubeId')
  );
});

export const getProgress = h(async (req, res) => {
  const e = await History.findOne({ user: req.user.id, video: req.params.videoId });
  res.json({ progressSeconds: e ? e.progressSeconds : 0 });
});
