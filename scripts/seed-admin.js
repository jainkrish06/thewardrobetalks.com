// Creates a Super Admin. Choose your own email and password:
//   ADMIN_EMAIL=you@example.com ADMIN_PASSWORD='a long password' node scripts/seed-admin.js
const { randomUUID } = require('crypto');
const { MongoClient } = require('mongodb');
const bcrypt = require('bcryptjs');
require('dotenv').config();

const { MONGO_URL = 'mongodb://localhost:27017', DB_NAME = 'wardrobe_talks', ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;

async function seed() {
  if (!ADMIN_EMAIL || !ADMIN_PASSWORD || ADMIN_PASSWORD.length < 8) {
    throw new Error('Set ADMIN_EMAIL, and ADMIN_PASSWORD with at least 8 characters.');
  }
  const email = ADMIN_EMAIL.trim().toLowerCase();
  const client = await new MongoClient(MONGO_URL).connect();
  try {
    const admins = client.db(DB_NAME).collection('admins');
    if (await admins.findOne({ email })) {
      console.log(`${email} already exists. Nothing was changed.`);
      return;
    }
    await admins.insertOne({
      id: randomUUID(),
      email,
      passwordHash: await bcrypt.hash(ADMIN_PASSWORD, 10),
      role: 'SUPER_ADMIN',
      name: 'Super Admin',
      createdAt: new Date()
    });
    console.log(`Super Admin created: ${email}`);
  } finally {
    await client.close();
  }
}

seed().catch((err) => {
  console.error(err.message);
  process.exitCode = 1;
});
