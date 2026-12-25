import { MongoClient } from 'mongodb'

const OPTIONS = {
  serverSelectionTimeoutMS: 5000,
  connectTimeoutMS: 5000,
  maxPoolSize: 10
}

// Returns the database, or null when MONGO_URL is not configured. Throws when it
// is configured but unreachable, so callers never mistake an outage for "no data".
// All requests in one server instance share a single connection.
export async function getDb() {
  const url = process.env.MONGO_URL
  if (!url) return null

  if (!globalThis.__wtMongo) {
    globalThis.__wtMongo = new MongoClient(url, OPTIONS).connect().catch((err) => {
      globalThis.__wtMongo = null
      throw err
    })
  }
  const client = await globalThis.__wtMongo
  return client.db(process.env.DB_NAME || 'wardrobe_talks')
}
