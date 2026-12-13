import rateLimit from 'express-rate-limit'
import env from '../config/env.js'

const make = (windowMinutes, prodMax, message) =>
  rateLimit({
    windowMs: windowMinutes * 60 * 1000,
    limit: env.isProd ? prodMax : prodMax * 10, // relaxed while developing
    standardHeaders: true,
    legacyHeaders: false,
    message: { success: false, message }
  })

// Slows down password guessing on login / register / reset.
export const authLimiter = make(15, 30, 'Too many attempts. Please try again in a few minutes.')
export const passwordResetLimiter = make(60, 5, 'Too many reset requests. Please try again later.')

// AI calls cost money and quota: limit them per logged-in user (not per IP). Runs after `protect`.
export const aiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: env.isProd ? 30 : 300,
  keyGenerator: req => `user:${req.user.id}`,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many AI requests. Please wait a few minutes and try again.' }
})
