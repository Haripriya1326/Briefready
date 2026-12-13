import mongoose from 'mongoose'

// "Notification preferences" toggles on the Account and Settings pages (src/dashboard.jsx -> Notif).
const settingsSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    notif: {
      email: { type: Boolean, default: true }, // Email on new analysis
      digest: { type: Boolean, default: false }, // Weekly digest
      reminders: { type: Boolean, default: true } // Reminders for open questions
    }
  },
  {
    timestamps: true,
    toJSON: {
      transform: (doc, ret) => {
        delete ret._id
        delete ret.__v
        delete ret.user
        return ret
      }
    }
  }
)

export default mongoose.model('Settings', settingsSchema)
