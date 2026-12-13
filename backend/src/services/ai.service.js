import crypto from 'node:crypto'
import AiResult from '../models/AiResult.js'
import ApiError from '../utils/ApiError.js'
import { getOne as findProject } from './project.service.js'
import { log } from './activity.service.js'
import * as gemini from './gemini.service.js'
import { FEATURES } from '../ai/features.js'
import { WIRE, jsonSchemaFor } from '../ai/schemas.js'
import { SYSTEM_INSTRUCTION, buildPrompt } from '../ai/prompts.js'
import { normalize } from '../ai/normalize.js'

const MAX_ATTEMPTS = 2 // second attempt only if the first reply was not valid JSON / did not match the schema
const inFlight = new Set() // one running generation per project+feature (protects the quota from double clicks)

const pick = (obj, keys) => Object.fromEntries(keys.map(k => [k, obj?.[k] ?? '']))

// Fingerprint of the project data the AI works from. If it changes, saved results become "stale".
export function hashProject(project) {
  const p = typeof project.toObject === 'function' ? project.toObject() : project
  const material = {
    name: p.name,
    type: p.type,
    text: p.text,
    form: { ...pick(p.form, ['aud', 'users', 'goal', 'role', 'tech', 'deadline', 'ctx']), undecided: Boolean(p.form?.undecided) },
    brief: pick(p.brief, ['overview', 'objective', 'audience', 'timeline', 'resp'])
  }
  return crypto.createHash('sha256').update(JSON.stringify(material)).digest('hex')
}

export function present(doc, currentHash) {
  return {
    id: String(doc._id),
    project: String(doc.project),
    feature: doc.feature,
    label: FEATURES[doc.feature]?.label,
    data: doc.data,
    model: doc.model,
    generatedAt: doc.generatedAt,
    stale: doc.inputHash !== currentHash // the project was edited after this result was generated
  }
}

const parseJson = text => {
  const cleaned = text.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '')
  return JSON.parse(cleaned)
}

// Calls Gemini, validates the reply against the feature's schema, normalises it. Retries once on a bad reply.
async function run(feature, project, analysisItems) {
  let prompt = buildPrompt(feature, project, analysisItems)
  const jsonSchema = jsonSchemaFor(feature)
  let lastProblem = ''
  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    const reply = await gemini.generateJson({ system: SYSTEM_INSTRUCTION, prompt, jsonSchema })
    try {
      const parsed = WIRE[feature].safeParse(parseJson(reply.text))
      if (!parsed.success) throw new Error(parsed.error.issues.slice(0, 3).map(i => `${i.path.join('.')}: ${i.message}`).join('; '))
      const data = normalize(feature, parsed.data, { text: project.text })
      return { data, model: reply.model, usage: reply.usage }
    } catch (err) {
      lastProblem = err.message
      console.error(`AI ${feature} attempt ${attempt} unusable: ${lastProblem}`)
      prompt += `\n\nYour previous reply was rejected (${lastProblem.slice(0, 300)}). Return valid JSON that follows the schema, and copy quotes exactly from the client request.`
    }
  }
  throw new ApiError(502, 'The AI returned a response we could not use. Please try again.')
}

export async function generate(userId, projectId, feature, { applyToProject = false } = {}) {
  if (applyToProject && feature !== 'clarity-map') {
    throw new ApiError(400, 'applyToProject is only available for the clarity-map feature')
  }
  const project = await findProject(userId, projectId) // 404 for missing or someone else's project
  if (!gemini.isConfigured()) {
    throw new ApiError(503, 'AI features are not configured. Add GEMINI_API_KEY to backend/.env and restart the server.')
  }

  const lockKey = `${project.id}:${feature}`
  if (inFlight.has(lockKey)) throw new ApiError(409, 'This analysis is already running for this project. Please wait for it to finish.')
  inFlight.add(lockKey)
  try {
    const inputHash = hashProject(project)
    const plain = project.toObject({ flattenMaps: true }) // plain objects for prompts (resolved becomes a normal object)

    // Features that build on the analysis use the AI clarity map if one is saved, else the project's stored items.
    let analysisItems = []
    if (FEATURES[feature].useAnalysis) {
      const map = await AiResult.findOne({ user: userId, project: project._id, feature: 'clarity-map' }).lean()
      analysisItems = map?.data?.items ?? plain.items
    }

    const { data, model, usage } = await run(feature, plain, analysisItems)

    const doc = await AiResult.findOneAndUpdate(
      { user: userId, project: project._id, feature },
      { $set: { data, model, inputHash, usage, generatedAt: new Date() } },
      { upsert: true, new: true, setDefaultsOnInsert: true, runValidators: true }
    ).lean()

    if (applyToProject) {
      // Opt-in: make the AI clarity map the project's `items` (what the Phase 1 pages and stats read).
      project.items = data.items
      for (const key of [...project.resolved.keys()]) if (!data.items.some(i => i.id === key)) project.resolved.delete(key)
      await project.save()
    }

    await log(userId, FEATURES[feature].activity(project.name))
    return present(doc, inputHash)
  } finally {
    inFlight.delete(lockKey)
  }
}

// All saved results of a project, keyed by feature (null = not generated yet).
export async function listForProject(userId, projectId) {
  const project = await findProject(userId, projectId)
  const hash = hashProject(project)
  const docs = await AiResult.find({ user: userId, project: project._id }).lean()
  const results = Object.fromEntries(Object.keys(FEATURES).map(k => [k, null]))
  for (const d of docs) if (d.feature in results) results[d.feature] = present(d, hash)
  return results
}

export async function getSaved(userId, projectId, feature) {
  const project = await findProject(userId, projectId)
  const doc = await AiResult.findOne({ user: userId, project: project._id, feature }).lean()
  if (!doc) throw new ApiError(404, `No saved ${FEATURES[feature].label} result for this project yet. Generate it first.`)
  return present(doc, hashProject(project))
}

export const removeForProject = (userId, projectId) => AiResult.deleteMany({ user: userId, project: projectId })
export const removeAllForUser = userId => AiResult.deleteMany({ user: userId })
