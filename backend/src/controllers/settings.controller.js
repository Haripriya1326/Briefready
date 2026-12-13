import * as settings from '../services/settings.service.js'
import asyncHandler from '../utils/asyncHandler.js'
import { ok } from '../utils/response.js'

export const get = asyncHandler(async (req, res) =>
  ok(res, { settings: await settings.get(req.user.id) }))

export const update = asyncHandler(async (req, res) =>
  ok(res, { settings: await settings.update(req.user.id, req.body) }, 'Settings saved'))
