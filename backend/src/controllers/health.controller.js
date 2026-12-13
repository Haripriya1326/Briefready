import mongoose from 'mongoose'
import { ok } from '../utils/response.js'

export const health = (req, res) =>
  ok(res, {
    status: 'ok',
    uptime: Math.round(process.uptime()),
    database: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
    timestamp: new Date().toISOString()
  }, 'BriefReady API is running')
