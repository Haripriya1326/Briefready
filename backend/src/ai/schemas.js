import { z } from 'zod'

// "Wire" schemas = exactly what we ask Gemini to return. They are used twice:
//   1. converted to JSON Schema and sent as `responseJsonSchema` (Gemini then must follow it), and
//   2. used to validate the reply (never trust the model, even with a schema).
// normalize.js then cleans the validated reply (length limits, ids, evidence check) before saving.

const level = z.enum(['low', 'medium', 'high'])
const priority = z.enum(['critical', 'important', 'optional'])
const s = description => z.string().describe(description)

const clarityMap = z.object({
  summary: s('2-3 sentences: how clear is this request overall, and what matters most'),
  readiness: z.enum(['ready', 'needs-clarification', 'not-ready']).describe('ready = could start now; not-ready = critical gaps'),
  items: z
    .array(
      z.object({
        id: s('short unique lowercase slug, e.g. "payment-methods"'),
        s: z.enum(['confirmed', 'unclear', 'missing']).describe('confirmed = stated clearly; unclear = mentioned but vague; missing = important but not mentioned'),
        req: s('the requirement in at most 12 words'),
        why: s('1-2 sentences explaining the status'),
        ev: z.string().nullable().describe('EXACT words copied from the client request that support this item; null when missing'),
        q: z.string().nullable().describe('the question to ask the client; required for unclear and missing, null for confirmed'),
        p: priority.nullable().describe('how much it blocks the work; null for confirmed')
      })
    )
    .min(1)
})

const clarityLens = z.object({
  summary: s('2-3 sentences about the overall clarity of the wording'),
  clarityScore: z.number().int().min(0).max(100).describe('0 = completely vague, 100 = precise and testable'),
  statements: z.array(
    z.object({
      text: s('EXACT words copied from the client request (a phrase or sentence)'),
      issueType: z.enum(['vague', 'ambiguous', 'subjective', 'unmeasurable', 'conflicting', 'incomplete', 'assumption']),
      severity: level,
      why: s('why this wording is unclear, in one or two sentences'),
      improved: s('a clearer, testable rewrite of the statement'),
      question: z.string().nullable().describe('a short question that would resolve it, or null')
    })
  )
})

const scopeBoundary = z.object({
  summary: s('2-3 sentences describing the scope boundary'),
  inScope: z.array(
    z.object({
      item: s('deliverable or requirement, at most 12 words'),
      detail: s('what is included, one sentence'),
      evidence: z.string().nullable().describe('EXACT words from the client request, or null')
    })
  ),
  needsConfirmation: z.array(z.object({ item: s('mentioned but open item'), reason: s('what is undecided') })),
  outOfScope: z.array(
    z.object({
      item: s('something that should NOT be assumed included'),
      reason: s('why it is outside the described scope'),
      basis: z.enum(['explicit', 'proposed']).describe('explicit = client said so; proposed = the freelancer should propose excluding it')
    })
  ),
  creepRisks: z.array(
    z.object({
      risk: s('how scope could silently grow'),
      trigger: s('the vague wording or gap that causes it'),
      likelihood: level,
      prevention: s('a concrete way to prevent it')
    })
  ),
  assumptions: z.array(z.string()).describe('assumptions the freelancer should confirm in writing')
})

const projectGrief = z.object({
  summary: s('2-3 sentences about the main project risks'),
  overallRisk: level,
  risks: z
    .array(
      z.object({
        title: s('short risk name'),
        category: z.enum(['scope', 'timeline', 'budget', 'technical', 'communication', 'resources', 'quality', 'legal', 'other']),
        description: s('what could go wrong and why, grounded in this project'),
        likelihood: level,
        impact: level,
        mitigation: s('concrete steps to reduce or handle it'),
        earlyWarning: s('a sign that this risk is starting to happen')
      })
    )
    .min(1),
  challenges: z.array(z.object({ title: s('short challenge name'), description: s('why it is hard here'), suggestion: s('how to approach it') }))
})

const clientQuestions = z.object({
  summary: s('1-2 sentences about what most needs answering'),
  questions: z
    .array(
      z.object({
        question: s('a polite question written to the client, in plain language'),
        reason: s('why the answer matters for this project'),
        category: z.enum(['scope', 'design', 'content', 'technical', 'timeline', 'budget', 'process', 'legal']),
        priority,
        relatedRequirement: z.string().nullable().describe('the requirement this relates to, or null')
      })
    )
    .min(1)
})

export const WIRE = {
  'clarity-map': clarityMap,
  'clarity-lens': clarityLens,
  'scope-boundary': scopeBoundary,
  'project-grief': projectGrief,
  'client-questions': clientQuestions
}

// JSON Schema for Gemini's `responseJsonSchema`.
export function jsonSchemaFor(feature) {
  const schema = z.toJSONSchema(WIRE[feature])
  delete schema.$schema
  return schema
}
