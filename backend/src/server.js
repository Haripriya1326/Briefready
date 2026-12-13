import mongoose from 'mongoose'
import env from './config/env.js'
import { connectDB } from './config/db.js'
import app from './app.js'

try {
  await connectDB()
} catch (err) {
  console.error('\n❌ Could not connect to MongoDB Atlas:', err.message)
  console.error('   Check MONGODB_URI in backend/.env and that your IP address is allowed in Atlas -> Network Access.\n')
  process.exit(1)
}

const server = app.listen(env.PORT, () => {
  console.log(`🚀 BriefReady API running on http://localhost:${env.PORT}/api  (${env.NODE_ENV})`)
})

server.on('error', err => {
  console.error(err.code === 'EADDRINUSE' ? `\n❌ Port ${env.PORT} is already in use. Stop the other process or change PORT in .env.\n` : err)
  process.exit(1)
})

const shutdown = async () => {
  server.close()
  await mongoose.connection.close()
  process.exit(0)
}
process.on('SIGINT', shutdown)
process.on('SIGTERM', shutdown)
