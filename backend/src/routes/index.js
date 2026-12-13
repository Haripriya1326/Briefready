import { Router } from 'express'
import { health } from '../controllers/health.controller.js'
import authRoutes from './auth.routes.js'
import userRoutes from './user.routes.js'
import projectRoutes from './project.routes.js'
import settingsRoutes from './settings.routes.js'

const router = Router()

router.get('/health', health)
router.use('/auth', authRoutes)
router.use('/users', userRoutes)
router.use('/projects', projectRoutes)
router.use('/settings', settingsRoutes)

export default router
