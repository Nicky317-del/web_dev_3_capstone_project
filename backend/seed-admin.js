// Run once: node seed-admin.js   (creates an admin since signup can't)
import 'dotenv/config';
import mongoose from 'mongoose';
import User from './models/User.js';

await mongoose.connect(process.env.MONGO_URI);
const email = 'admin@tubelite.com';
if (!(await User.findOne({ email }))) {
  await User.create({ name: 'Admin', email, password: 'admin123', role: 'admin' });
  console.log('Admin created:', email, '/ admin123 (change this!)');
} else console.log('Admin already exists');
await mongoose.disconnect();
