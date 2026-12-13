import User from '../models/User.js'
import ApiError from '../utils/ApiError.js'
import asyncHandler from '../utils/asyncHandler.js'
import { verifyToken } from '../utils/token.js'

// Put this before any route that needs a logged-in user. On success: req.user = { id }.
// Every service query filters by req.user.id so users only ever see their own data.
export const protect = asyncHandler(async (req, res, next) => {
  const header = req.headers.authorization || ''
  const [scheme, token] = header.split(' ')
  if (scheme !== 'Bearer' || !token) throw new ApiError(401, 'Authentication required')

  let payload
  try {
    payload = verifyToken(token)
  } catch {
    throw new ApiError(401, 'Invalid or expired token')
  }

  // Make sure the account still exists and the token was not revoked (password changed/reset).
  const user = await User.findById(payload.sub).select('_id +tokenVersion')
  if (!user || (payload.tv ?? 0) !== (user.tokenVersion ?? 0)) throw new ApiError(401, 'Invalid or expired token')

  req.user = { id: user._id.toString() }
  next()
})
