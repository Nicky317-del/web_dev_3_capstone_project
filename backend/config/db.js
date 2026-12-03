import dns from 'node:dns';
import mongoose from 'mongoose';

// Some networks block the SRV lookup Atlas needs, so use public DNS servers
dns.setServers(['8.8.8.8', '1.1.1.1']);

export default async function connectDB() {
  await mongoose.connect(process.env.MONGO_URI, {
    family: 4,
    serverSelectionTimeoutMS: 20000,
  });
  console.log('MongoDB connected');
}