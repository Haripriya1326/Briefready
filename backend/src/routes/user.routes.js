import { Router } from 'express'
import * as c from '../controllers/user.controller.js'
import { protect } from '../middleware/auth.middleware.js'
import validate from '../middleware/validate.middleware.js'
import { updateProfileSchema } from '../validators/user.validators.js'

const router = Router()
router.use(protect)

router.patch('/me', validate(updateProfileSchema), c.updateMe)
router.get('/me/stats', c.myStats)
router.get('/me/activity', c.myActivity)

export default router
