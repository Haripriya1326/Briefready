import { Router } from 'express'
import * as c from '../controllers/ai.controller.js'
import validate from '../middleware/validate.middleware.js'
import { aiLimiter } from '../middleware/rateLimit.middleware.js'
import { idParam } from '../validators/common.validators.js'
import { featureParams, generateBody } from '../validators/ai.validators.js'

// Mounted at /projects/:id/ai, behind `protect` (JWT) from project.routes.js.
const router = Router({ mergeParams: true })

router.get('/', validate(idParam, 'params'), c.listAll)
router.get('/:feature', validate(featureParams, 'params'), c.getOne)
router.post('/:feature', validate(featureParams, 'params'), validate(generateBody), aiLimiter, c.generate)

export default router
