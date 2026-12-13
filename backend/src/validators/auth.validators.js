import { z } from 'zod'
import { email, password } from './common.validators.js'

export const registerSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(80, 'Name is too long'),
  email,
  password
})

export const loginSchema = z.object({
  email,
  password: z.string().min(1, 'Password is required')
})

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required'),
  newPassword: password
})

export const forgotPasswordSchema = z.object({ email })

export const resetPasswordSchema = z.object({
  token: z.string().trim().min(20, 'Reset token is invalid').max(200),
  password
})
