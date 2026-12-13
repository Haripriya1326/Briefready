import { z } from 'zod'
import { PROJECT_TYPES, ITEM_STATUS, ITEM_PRIORITY } from '../models/Project.js'

const str = max => z.string().trim().max(max)

// Fields of the "New project" context step. All optional, like in the UI.
export const formSchema = z
  .object({
    aud: str(60),
    users: str(60),
    goal: str(60),
    role: str(60),
    tech: str(200),
    deadline: str(40),
    undecided: z.boolean(),
    ctx: str(5000)
  })
  .partial()

export const itemSchema = z.object({
  id: z.string().trim().regex(/^[\w-]{1,40}$/, 'Invalid item id'),
  s: z.enum(ITEM_STATUS),
  req: z.string().trim().min(1).max(300),
  why: str(1000).optional(),
  ev: str(1000).nullable().optional(),
  q: str(600).optional(),
  p: z.enum(ITEM_PRIORITY).optional()
})

const items = z.array(itemSchema).max(100).refine(
  list => new Set(list.map(i => i.id)).size === list.length,
  { message: 'Item ids must be unique' }
)

export const resolvedSchema = z.record(z.string().regex(/^[\w-]{1,40}$/, 'Invalid item id'), z.boolean())

export const briefSchema = z
  .object({
    overview: str(3000),
    objective: str(3000),
    audience: str(3000),
    timeline: str(3000),
    resp: str(3000)
  })
  .partial()

// The 20-character minimum matches the "Paste a client request" check in the New project page.
const text = z.string().trim().min(20, 'Client request must be at least 20 characters').max(20000, 'Client request is too long')

export const createProjectSchema = z.object({
  name: str(120).optional(),
  type: z.enum(PROJECT_TYPES).optional(),
  text,
  form: formSchema.optional(),
  items: items.optional(),
  resolved: resolvedSchema.optional(),
  brief: briefSchema.optional()
})

export const updateProjectSchema = z
  .object({
    name: z.string().trim().min(1, 'Project name cannot be empty').max(120),
    type: z.enum(PROJECT_TYPES),
    text,
    form: formSchema,
    items
  })
  .partial()
  .refine(v => Object.keys(v).length > 0, { message: 'Send at least one field to update' })

export const saveBriefSchema = briefSchema

export const resolveQuestionSchema = z.object({ resolved: z.boolean() })

export const itemParams = z.object({
  id: z.string().regex(/^[a-f\d]{24}$/i, 'Invalid id'),
  itemId: z.string().regex(/^[\w-]{1,40}$/, 'Invalid item id')
})

export const listProjectsQuery = z.object({
  search: z.string().trim().max(100).optional(),
  type: z.enum(PROJECT_TYPES).optional(),
  sort: z.enum(['new', 'old', 'name']).default('new')
})
