import { z } from 'zod'
import { objectId } from './common.validators.js'
import { FEATURE_KEYS } from '../ai/features.js'

export const featureParams = z.object({
  id: objectId,
  feature: z.enum(FEATURE_KEYS, { error: `Unknown AI feature. Use one of: ${FEATURE_KEYS.join(', ')}` })
})

// Optional body for POST /projects/:id/ai/:feature
export const generateBody = z.object({
  // clarity-map only: also store the generated items as the project's own `items`.
  applyToProject: z.boolean().optional()
})
