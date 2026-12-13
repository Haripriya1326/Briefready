import { Router } from 'express'
import * as c from '../controllers/auth.controller.js'
import { protect } from '../middleware/auth.middleware.js'
import { authLimiter, passwordResetLimiter } from '../middleware/rateLimit.middleware.js'
import validate from '../middleware/validate.middleware.js'
import {
  registerSchema, loginSchema, changePasswordSchema, forgotPasswordSchema, resetPasswordSchema
} from '../validators/auth.validators.js'

const router = Router()

router.post('/register', authLimiter, validate(registerSchema), c.register)
router.post('/login', authLimiter, validate(loginSchema), c.login)
router.post('/logout', protect, c.logout)
router.get('/me', protect, c.me)
router.patch('/change-password', protect, authLimiter, validate(changePasswordSchema), c.changePassword)
router.post('/forgot-password', passwordResetLimiter, validate(forgotPasswordSchema), c.forgotPassword)
router.post('/reset-password', authLimiter, validate(resetPasswordSchema), c.resetPassword)

export default router
