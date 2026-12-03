import mongoose from 'mongoose';
const { ObjectId } = mongoose.Schema.Types;

const playlistSchema = new mongoose.Schema(
  {
    user: { type: ObjectId, ref: 'User', required: true, index: true },
    name: { type: String, required: true, trim: true },
    videos: [{ type: ObjectId, ref: 'Video' }],
  },
  { timestamps: true }
);

export default mongoose.model('Playlist', playlistSchema);
