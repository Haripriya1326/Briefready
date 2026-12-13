import { Router } from 'express'
import * as c from '../controllers/project.controller.js'
import * as report from '../controllers/report.controller.js'
import aiRoutes from './ai.routes.js'
import { protect } from '../middleware/auth.middleware.js'
import validate from '../middleware/validate.middleware.js'
import { idParam } from '../validators/common.validators.js'
import {
  createProjectSchema, updateProjectSchema, saveBriefSchema, resolveQuestionSchema, itemParams, listProjectsQuery
} from '../validators/project.validators.js'

const router = Router()
router.use(protect)

router.get('/', validate(listProjectsQuery, 'query'), c.list)
router.post('/', validate(createProjectSchema), c.create)
router.delete('/', c.removeAll)

router.get('/:id', validate(idParam, 'params'), c.getOne)
router.patch('/:id', validate(idParam, 'params'), validate(updateProjectSchema), c.update)
router.delete('/:id', validate(idParam, 'params'), c.remove)

router.put('/:id/brief', validate(idParam, 'params'), validate(saveBriefSchema), c.saveBrief)
router.patch('/:id/questions/:itemId', validate(itemParams, 'params'), validate(resolveQuestionSchema), c.setResolved)

// AI features and PDF export (both already behind `protect` above).
router.use('/:id/ai', aiRoutes)
router.get('/:id/report.pdf', validate(idParam, 'params'), report.pdf)

export default router
