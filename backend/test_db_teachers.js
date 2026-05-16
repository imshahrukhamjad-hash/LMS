const mongoose = require('mongoose');
require('dotenv').config();

async function test() {
  await mongoose.connect('mongodb://127.0.0.1:27017/lms');
  const db = mongoose.connection.db;
  const users = await db.collection('users').find({ role: 'teacher' }).toArray();
  for (const u of users) {
    console.log(`Email: ${u.email}`);
    console.log(`dashboardBlocked: ${u.dashboardBlocked}`);
    console.log(`unblockAppealStatus: ${u.unblockAppealStatus}`);
    console.log(`unblockAppealText: ${u.unblockAppealText}`);
    console.log('---');
  }
  process.exit();
}

test();
