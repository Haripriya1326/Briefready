import express from 'express'
import fs from 'fs'
import { fileURLToPath } from 'url'
import cors from 'cors'
import helmet from 'helmet'
import env from './config/env.js'
import routes from './routes/index.js'
import { notFound, errorHandler } from './middleware/error.middleware.js'

const app = express()

app.disable('x-powered-by')
if (env.isProd) app.set('trust proxy', 1) // correct client IPs for rate limits behind the host's proxy
app.use(helmet())
app.use(cors({ origin: env.clientOrigins, credentials: true, exposedHeaders: ['Content-Disposition'] }))
app.use(express.json({ limit: '1mb' }))

app.use('/api', routes)

// In production one service serves both the API and the built React app.
const dist = fileURLToPath(new URL('../../dist', import.meta.url))
if (fs.existsSync(dist)) {
  app.use(express.static(dist))
  app.get(/^(?!\/api).*/, (req, res) => res.sendFile('index.html', { root: dist }))
}
app.use(notFound)
app.use(errorHandler)

export default app
