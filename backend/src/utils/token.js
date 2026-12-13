import jwt from 'jsonwebtoken'
import env from '../config/env.js'

// "tv" (token version) lets us invalidate every old token of a user, e.g. after a password change.
export const signToken = (userId, tokenVersion = 0) =>
  jwt.sign({ sub: userId, tv: tokenVersion }, env.JWT_SECRET, { expiresIn: env.JWT_EXPIRES_IN })

export const verifyToken = token => jwt.verify(token, env.JWT_SECRET)
