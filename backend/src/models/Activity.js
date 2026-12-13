import mongoose from 'mongoose'

// Feed shown under "Activity" on the Overview page and "Recent activity" on the Account page.
const activitySchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    x: { type: String, required: true, trim: true, maxlength: 300 } // same key name the frontend uses
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
    toJSON: {
      transform: (doc, ret) => {
        ret.id = ret._id.toString()
        ret.t = new Date(ret.createdAt).toISOString().slice(0, 10) // frontend shows "YYYY-MM-DD: text"
        delete ret._id
        delete ret.__v
        delete ret.user
        return ret
      }
    }
  }
)

activitySchema.index({ user: 1, createdAt: -1 })

export default mongoose.model('Activity', activitySchema)
