import * as users from '../services/user.service.js'
import * as projects from '../services/project.service.js'
import * as activity from '../services/activity.service.js'
import asyncHandler from '../utils/asyncHandler.js'
import { ok } from '../utils/response.js'

export const updateMe = asyncHandler(async (req, res) =>
  ok(res, { user: await users.updateProfile(req.user.id, req.body) }, 'Profile updated'))

// Statistics + recent activity for the Account page.
export const myStats = asyncHandler(async (req, res) =>
  ok(res, { stats: await projects.stats(req.user.id) }))

export const myActivity = asyncHandler(async (req, res) =>
  ok(res, { activity: await activity.list(req.user.id, 12) }))
