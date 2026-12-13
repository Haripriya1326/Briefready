import mongoose from 'mongoose'

const { Schema } = mongoose

// Allowed values mirror the option chips in the frontend (src/data.js -> OPTS.type).
export const PROJECT_TYPES = ['Website', 'Mobile App', 'UI/UX', 'Software', 'E-commerce', 'Marketing', 'Other']
export const ITEM_STATUS = ['confirmed', 'unclear', 'missing']
export const ITEM_PRIORITY = ['critical', 'important', 'optional']

// "New project" step 1 (context). Every field is optional in the UI.
const formSchema = new Schema(
  {
    aud: { type: String, trim: true, maxlength: 60, default: '' },
    users: { type: String, trim: true, maxlength: 60, default: '' },
    goal: { type: String, trim: true, maxlength: 60, default: '' },
    role: { type: String, trim: true, maxlength: 60, default: '' },
    tech: { type: String, trim: true, maxlength: 200, default: '' },
    deadline: { type: String, trim: true, maxlength: 40, default: '' }, // "YYYY-MM-DD" or "Not decided"
    undecided: { type: Boolean, default: false },
    ctx: { type: String, trim: true, maxlength: 5000, default: '' }
  },
  { _id: false }
)

// One row of the analysis (a node of the Clarity Map / Lens / Questions pages).
const itemSchema = new Schema(
  {
    id: { type: String, required: true, trim: true, maxlength: 40 },
    s: { type: String, enum: ITEM_STATUS, required: true },
    req: { type: String, required: true, trim: true, maxlength: 300 },
    why: { type: String, trim: true, maxlength: 1000, default: '' },
    ev: { type: String, trim: true, maxlength: 1000, default: null }, // quote from the client request
    q: { type: String, trim: true, maxlength: 600 }, // question to ask the client
    p: { type: String, enum: ITEM_PRIORITY }
  },
  { _id: false }
)

// Project Brief page.
const briefSchema = new Schema(
  {
    saved: { type: Boolean, default: false },
    overview: { type: String, trim: true, maxlength: 3000, default: '' },
    objective: { type: String, trim: true, maxlength: 3000, default: '' },
    audience: { type: String, trim: true, maxlength: 3000, default: '' },
    timeline: { type: String, trim: true, maxlength: 3000, default: '' },
    resp: { type: String, trim: true, maxlength: 3000, default: '' }
  },
  { _id: false }
)

const projectSchema = new Schema(
  {
    // Ownership: every query in the service layer filters by this field.
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    name: { type: String, required: true, trim: true, minlength: 1, maxlength: 120 },
    type: { type: String, enum: PROJECT_TYPES, default: 'E-commerce' },
    // The client's original request (the "source of truth" in the UI).
    text: { type: String, required: true, trim: true, minlength: 20, maxlength: 20000 },
    form: { type: formSchema, default: () => ({}) },
    // Analysis result. Produced by the frontend demo analyser today; by the backend in a later phase.
    items: { type: [itemSchema], default: [] },
    // { [itemId]: true } -> questions marked as resolved.
    resolved: { type: Map, of: Boolean, default: () => new Map() },
    brief: { type: briefSchema, default: () => ({}) }
  },
  {
    timestamps: true,
    toJSON: {
      flattenMaps: true,
      transform: (doc, ret) => {
        ret.id = ret._id.toString()
        // The frontend shows a "date" (YYYY-MM-DD) on each project.
        ret.date = ret.createdAt ? new Date(ret.createdAt).toISOString().slice(0, 10) : undefined
        ret.user = ret.user?.toString()
        delete ret._id
        delete ret.__v
        return ret
      }
    }
  }
)

projectSchema.index({ user: 1, createdAt: -1 })

export default mongoose.model('Project', projectSchema)
