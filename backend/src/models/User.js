import mongoose from 'mongoose'

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    // The Account page lets people edit a free-text role (default shown there is "Freelancer").
    role: { type: String, trim: true, maxlength: 60, default: 'Freelancer' },
    // select:false -> the hash is never loaded from MongoDB unless we ask for it (login only).
    passwordHash: { type: String, required: true, select: false },
    // Bumped on password change/reset so older tokens stop working.
    tokenVersion: { type: Number, default: 0, select: false },
    // Only a SHA-256 hash of the reset token is stored, never the token itself.
    passwordResetToken: { type: String, select: false },
    passwordResetExpires: { type: Date, select: false }
  },
  {
    timestamps: true,
    toJSON: {
      // Safety net: even if a user document is sent as JSON, these fields are removed.
      transform: (doc, ret) => {
        ret.id = ret._id.toString()
        delete ret._id
        delete ret.__v
        delete ret.passwordHash
        delete ret.tokenVersion
        delete ret.passwordResetToken
        delete ret.passwordResetExpires
        return ret
      }
    }
  }
)

export default mongoose.model('User', userSchema)
