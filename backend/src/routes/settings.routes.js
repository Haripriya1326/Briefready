import { Router } from 'express'
import * as c from '../controllers/settings.controller.js'
import { protect } from '../middleware/auth.middleware.js'
import validate from '../middleware/validate.middleware.js'
import { updateSettingsSchema } from '../validators/settings.validators.js'

const router = Router()
router.use(protect)

router.get('/', c.get)
router.patch('/', validate(updateSettingsSchema), c.update)

export default router
