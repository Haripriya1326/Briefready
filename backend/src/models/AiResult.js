import mongoose from 'mongoose'
import { FEATURE_KEYS } from '../ai/features.js'

// One document per (project, feature): the latest AI result. Generating again replaces it.
const aiResultSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    project: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', required: true },
    feature: { type: String, enum: FEATURE_KEYS, required: true },
    // The validated, normalised result (its shape depends on the feature, see src/ai/schemas.js).
    data: { type: mongoose.Schema.Types.Mixed, required: true },
    model: { type: String, default: '' },
    // Fingerprint of the project fields the AI saw. If the project changes later, the result is "stale".
    inputHash: { type: String, required: true },
    usage: {
      promptTokens: { type: Number, default: 0 },
      outputTokens: { type: Number, default: 0 }
    },
    generatedAt: { type: Date, default: Date.now }
  },
  { timestamps: true }
)

aiResultSchema.index({ project: 1, feature: 1 }, { unique: true })

export default mongoose.model('AiResult', aiResultSchema)
