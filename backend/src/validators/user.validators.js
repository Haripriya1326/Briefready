import { z } from 'zod'
import { email } from './common.validators.js'

// Account page fields: Name, Email, Role. At least one must be sent.
export const updateProfileSchema = z
  .object({
    name: z.string().trim().min(2, 'Name must be at least 2 characters').max(80, 'Name is too long'),
    email,
    role: z.string().trim().max(60, 'Role is too long')
  })
  .partial()
  .refine(v => Object.keys(v).length > 0, { message: 'Send at least one field to update' })
