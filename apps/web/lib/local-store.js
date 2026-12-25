import fs from 'fs'
import path from 'path'

// JSON-file storage for running the site locally without MongoDB.
// Production always uses MongoDB: a serverless host throws these files away.
const FILES = [
  path.join(process.cwd(), 'db_backup.json'),
  path.join(process.cwd(), '..', '..', 'db_backup.json')
]

function store() {
  if (!globalThis.__wtLocalStore) globalThis.__wtLocalStore = readBackupFile() || {}
  return globalThis.__wtLocalStore
}

export function readBackupFile() {
  for (const file of FILES) {
    try {
      if (fs.existsSync(file)) return JSON.parse(fs.readFileSync(file, 'utf8'))
    } catch (err) {
      console.error(`Could not read ${file}:`, err.message)
    }
  }
  return null
}

export function readLocal(collection) {
  const rows = store()[collection]
  return Array.isArray(rows) ? rows : []
}

export function writeLocal(collection, rows) {
  const data = store()
  data[collection] = rows
  try {
    fs.writeFileSync(FILES[0], JSON.stringify(data, null, 2), 'utf8')
  } catch (err) {
    console.error('Could not save local data:', err.message)
  }
}
