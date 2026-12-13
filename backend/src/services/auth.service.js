import crypto from 'crypto'
import bcrypt from 'bcryptjs'
import User from '../models/User.js'
import env from '../config/env.js'
import ApiError from '../utils/ApiError.js'
import { signToken } from '../utils/token.js'
import { sendPasswordResetEmail } from '../utils/mailer.js'

const SALT_ROUNDS = 12
// Used to keep login timing similar when the email does not exist.
const DUMMY_HASH = bcrypt.hashSync('not-a-real-password', SALT_ROUNDS)
const RESET_MINUTES = 30

const sha256 = value => crypto.createHash('sha256').update(value).digest('hex')
const session = user => ({ token: signToken(user.id, user.tokenVersion ?? 0), user })

export async function register({ name, email, password }) {
  if (await User.exists({ email })) throw new ApiError(409, 'An account with this email already exists')
  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS)
  const user = await User.create({ name, email, passwordHash })
  return session(user)
}

export async function login({ email, password }) {
  const user = await User.findOne({ email }).select('+passwordHash +tokenVersion')
  const ok = await bcrypt.compare(password, user ? user.passwordHash : DUMMY_HASH)
  // Same message for "unknown email" and "wrong password" so attackers cannot tell which one failed.
  if (!user || !ok) throw new ApiError(401, 'Invalid email or password')
  return session(user)
}

export async function getUser(userId) {
  const user = await User.findById(userId)
  if (!user) throw new ApiError(401, 'Invalid or expired token')
  return user
}

export async function changePassword(userId, { currentPassword, newPassword }) {
  const user = await User.findById(userId).select('+passwordHash +tokenVersion')
  if (!user) throw new ApiError(401, 'Invalid or expired token')
  if (!(await bcrypt.compare(currentPassword, user.passwordHash))) throw new ApiError(400, 'Current password is incorrect')
  if (currentPassword === newPassword) throw new ApiError(400, 'New password must be different from the current one')

  user.passwordHash = await bcrypt.hash(newPassword, SALT_ROUNDS)
  user.tokenVersion = (user.tokenVersion ?? 0) + 1 // signs out every other device
  await user.save()
  return session(user) // fresh token so this device stays signed in
}

// Always succeeds from the caller's point of view so nobody can discover which emails are registered.
export async function forgotPassword({ email }) {
  const user = await User.findOne({ email })
  if (!user) return
  const token = crypto.randomBytes(32).toString('hex')
  user.passwordResetToken = sha256(token)
  user.passwordResetExpires = new Date(Date.now() + RESET_MINUTES * 60 * 1000)
  await user.save()
  const url = `${env.clientOrigins[0]}/reset-password?token=${token}`
  await sendPasswordResetEmail(user.email, url)
}

export async function resetPassword({ token, password }) {
  const user = await User.findOne({
    passwordResetToken: sha256(token),
    passwordResetExpires: { $gt: new Date() }
  }).select('+passwordResetToken +passwordResetExpires +tokenVersion')
  if (!user) throw new ApiError(400, 'This reset link is invalid or has expired')

  user.passwordHash = await bcrypt.hash(password, SALT_ROUNDS)
  user.tokenVersion = (user.tokenVersion ?? 0) + 1
  user.passwordResetToken = undefined
  user.passwordResetExpires = undefined
  await user.save()
}
