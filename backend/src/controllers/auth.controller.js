import * as auth from '../services/auth.service.js'
import asyncHandler from '../utils/asyncHandler.js'
import { ok, created } from '../utils/response.js'

export const register = asyncHandler(async (req, res) =>
  created(res, await auth.register(req.body), 'Account created'))

export const login = asyncHandler(async (req, res) =>
  ok(res, await auth.login(req.body), 'Signed in'))

export const me = asyncHandler(async (req, res) =>
  ok(res, { user: await auth.getUser(req.user.id) }))

// Tokens are stateless, so signing out = the client deletes its token. This endpoint exists so the
// frontend has one place to call (and so server-side revocation can be added later).
export const logout = (req, res) => ok(res, null, 'Signed out')

export const changePassword = asyncHandler(async (req, res) =>
  ok(res, await auth.changePassword(req.user.id, req.body), 'Password changed'))

export const forgotPassword = asyncHandler(async (req, res) => {
  await auth.forgotPassword(req.body)
  ok(res, null, 'If an account exists for that email, a reset link has been sent')
})

export const resetPassword = asyncHandler(async (req, res) => {
  await auth.resetPassword(req.body)
  ok(res, null, 'Password reset. You can now sign in')
})
