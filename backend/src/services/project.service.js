import Project from '../models/Project.js'
import AiResult from '../models/AiResult.js'
import ApiError from '../utils/ApiError.js'
import { log } from './activity.service.js'

const escapeRegex = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

// Single place that enforces ownership: a project is only ever found together with its owner id.
// Another user's project looks exactly like a missing one (404), so ids cannot be probed.
async function findOwned(userId, id) {
  const project = await Project.findOne({ _id: id, user: userId })
  if (!project) throw new ApiError(404, 'Project not found')
  return project
}

export async function list(userId, { search, type, sort = 'new' } = {}) {
  const filter = { user: userId }
  if (type) filter.type = type
  if (search) {
    const re = new RegExp(escapeRegex(search), 'i')
    filter.$or = [{ name: re }, { type: re }]
  }
  const order = { new: { createdAt: -1 }, old: { createdAt: 1 }, name: { name: 1 } }[sort]
  return Project.find(filter).sort(order).collation({ locale: 'en', strength: 2 })
}

export const getOne = findOwned

export async function create(userId, data) {
  const project = await Project.create({ ...data, name: data.name || 'Untitled project', user: userId })
  await log(userId, `Created ${project.name}`)
  if (project.items.length) await log(userId, `Generated clarity map for ${project.name}`)
  return project
}

export async function update(userId, id, changes) {
  const project = await findOwned(userId, id)
  const { form, ...rest } = changes
  project.set(rest)
  if (form) for (const [k, v] of Object.entries(form)) project.set(`form.${k}`, v) // merge, do not wipe other fields
  await project.save()
  return project
}

export async function remove(userId, id) {
  const project = await findOwned(userId, id)
  await project.deleteOne()
  await AiResult.deleteMany({ user: userId, project: project._id }) // saved AI results go with the project
  await log(userId, `Deleted ${project.name}`)
}

// Settings page -> "Delete all projects".
export async function removeAll(userId) {
  const { deletedCount } = await Project.deleteMany({ user: userId })
  await AiResult.deleteMany({ user: userId })
  await log(userId, 'Deleted all projects')
  return deletedCount
}

// Project Brief page -> "Save". Marks the brief as saved.
export async function saveBrief(userId, id, brief) {
  const project = await findOwned(userId, id)
  for (const [k, v] of Object.entries(brief)) project.set(`brief.${k}`, v)
  project.set('brief.saved', true)
  await project.save()
  await log(userId, `Saved brief for ${project.name}`)
  return project
}

// Client Questions page -> checkbox next to a question.
export async function setResolved(userId, id, itemId, resolved) {
  const project = await findOwned(userId, id)
  const item = project.items.find(i => i.id === itemId)
  if (!item) throw new ApiError(404, 'Question not found in this project')
  project.resolved.set(itemId, resolved)
  await project.save()
  if (resolved) await log(userId, `Resolved a question on ${project.name}`)
  return project
}

// Numbers shown on the Account and Overview pages. Mirrors stats() in the frontend (src/store.jsx).
export async function stats(userId) {
  const projects = await Project.find({ user: userId }).select('items resolved brief.saved')
  let open = 0
  let total = 0
  for (const p of projects) {
    const questions = p.items.filter(i => i.q)
    total += questions.length
    open += questions.filter(i => !p.resolved.get(i.id)).length
  }
  return {
    projects: projects.length,
    briefs: projects.filter(p => p.brief?.saved).length,
    openQuestions: open,
    totalQuestions: total
  }
}
