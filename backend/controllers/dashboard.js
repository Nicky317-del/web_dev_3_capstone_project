import mongoose from 'mongoose';
import Video from '../models/Video.js';
import { h } from '../utils/asyncHandler.js';

// Creator dashboard: views, likes, comments per video using aggregation
export const creatorStats = h(async (req, res) => {
  const owner = new mongoose.Types.ObjectId(req.user.id);
  const [result] = await Video.aggregate([
    { $match: { owner } },
    { $lookup: { from: 'comments', localField: '_id', foreignField: 'video', as: 'comments' } },
    {
      $project: {
        title: 1, youtubeId: 1, views: 1, createdAt: 1,
        likes: { $size: '$likes' },
        comments: { $size: '$comments' },
      },
    },
    {
      $facet: {
        videos: [{ $sort: { views: -1 } }],
        totals: [
          { $group: { _id: null, videos: { $sum: 1 }, views: { $sum: '$views' }, likes: { $sum: '$likes' }, comments: { $sum: '$comments' } } },
          { $project: { _id: 0 } },
        ],
      },
    },
  ]);
  res.json({
    totals: result.totals[0] || { videos: 0, views: 0, likes: 0, comments: 0 },
    videos: result.videos,
  });
});
