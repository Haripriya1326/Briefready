import { z } from 'zod'

export const email = z.string().trim().toLowerCase().pipe(z.email('Enter a valid email address'))

// bcrypt only uses the first 72 bytes of a password, so we cap it there.
export const password = z.string().min(8, 'Password must be at least 8 characters').max(72, 'Password must be at most 72 characters')

export const objectId = z.string().regex(/^[a-f\d]{24}$/i, 'Invalid id')

export const idParam = z.object({ id: objectId })
