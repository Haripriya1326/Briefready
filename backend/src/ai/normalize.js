// Turns a validated Gemini reply into the clean object we store and return.
// Enforces length limits, makes ids safe/unique, verifies quotes against the real client request,
// and computes derived fields. Throws when the reply is unusable so the caller can retry.

const clip = (v, max) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, max)
const clipOrNull = (v, max) => clip(v, max) || null
const escapeRegex = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const tolerant = w => escapeRegex(w).replace(/['’‘]/g, "['’‘]").replace(/["“”]/g, '["“”]')

// Finds `quote` inside the client's text (ignoring case, line breaks and curly-vs-straight quotes).
// Returns the exact slice from the original text, or null if the model's quote is not really there.
export function locate(text, quote) {
  const q = String(quote ?? '')
    .trim()
    .replace(/^(\.{3}|…)\s*|\s*(\.{3}|…)$/g, '')
    .replace(/^["'“”‘’\s]+|["'“”‘’\s.,;:!?]+$/g, '') // surrounding quotes and trailing punctuation are not part of the match
    .trim()
  if (q.length < 2) return null
  const re = new RegExp(q.split(/\s+/).map(tolerant).join('\\s+'), 'i')
  const m = re.exec(text)
  return m ? { start: m.index, end: m.index + m[0].length, text: m[0] } : null
}

const slug = s => String(s ?? '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 30)

function makeIds(prefix) {
  const used = new Set()
  return (raw, index) => {
    const base = slug(raw) || `${prefix}${index + 1}`
    let id = base
    for (let n = 2; used.has(id); n++) id = `${base}-${n}`
    used.add(id)
    return id
  }
}

const RANK = { critical: 0, high: 0, important: 1, medium: 1, optional: 2, low: 2 }
const byRank = key => (a, b) => (RANK[a[key]] ?? 9) - (RANK[b[key]] ?? 9)
const SCORE = { low: 1, medium: 2, high: 3 }

function clarityMap(w, { text }) {
  const nextId = makeIds('item')
  const items = []
  for (const raw of w.items.slice(0, 30)) {
    const req = clip(raw.req, 300)
    if (!req) continue
    const found = raw.s === 'missing' ? null : locate(text, raw.ev)
    let status = raw.s
    let why = clip(raw.why, 1000)
    // A "confirmed" requirement must be backed by a real quote; otherwise we do not claim it is confirmed.
    if (status === 'confirmed' && !found) {
      status = 'unclear'
      why = clip(`Could not be matched to the client's wording. ${why}`, 1000)
    }
    const item = { id: nextId(raw.id, items.length), s: status, req, why, ev: found ? clip(found.text, 1000) : null }
    if (status !== 'confirmed') {
      item.q = clip(raw.q, 600) || `Can you clarify: ${req.toLowerCase()}?`.slice(0, 600)
      item.p = raw.p || 'important'
    }
    items.push(item)
  }
  if (!items.length) throw new Error('no usable requirements in the reply')
  const count = k => items.filter(i => i.s === k).length
  return {
    summary: clip(w.summary, 1500),
    readiness: w.readiness,
    counts: { total: items.length, confirmed: count('confirmed'), unclear: count('unclear'), missing: count('missing'), questions: items.filter(i => i.q).length },
    items
  }
}

function clarityLens(w, { text }) {
  const nextId = makeIds('s')
  const seen = new Set()
  const statements = []
  for (const raw of w.statements.slice(0, 20)) {
    const found = locate(text, raw.text)
    if (!found) continue
    const key = `${found.start}:${found.end}`
    if (seen.has(key)) continue
    seen.add(key)
    statements.push({
      id: nextId('', statements.length),
      text: found.text.slice(0, 600),
      start: found.start,
      end: found.end,
      issueType: raw.issueType,
      severity: raw.severity,
      why: clip(raw.why, 1000),
      improved: clip(raw.improved, 1000),
      question: clipOrNull(raw.question, 600)
    })
  }
  if (w.statements.length && !statements.length) throw new Error('none of the quoted statements exist in the client request')
  statements.sort((a, b) => byRank('severity')(a, b) || a.start - b.start)
  const count = k => statements.filter(s => s.severity === k).length
  return {
    summary: clip(w.summary, 1500),
    clarityScore: Math.max(0, Math.min(100, Math.round(w.clarityScore))),
    counts: { total: statements.length, high: count('high'), medium: count('medium'), low: count('low') },
    statements
  }
}

function scopeBoundary(w, { text }) {
  const list = (arr, map) => arr.slice(0, 20).map((x, i) => ({ id: String(i + 1), ...map(x) }))
  const out = {
    summary: clip(w.summary, 1500),
    inScope: list(w.inScope, x => ({ item: clip(x.item, 300), detail: clip(x.detail, 800), evidence: locate(text, x.evidence)?.text.slice(0, 600) ?? null })),
    needsConfirmation: list(w.needsConfirmation, x => ({ item: clip(x.item, 300), reason: clip(x.reason, 800) })),
    outOfScope: list(w.outOfScope, x => ({ item: clip(x.item, 300), reason: clip(x.reason, 800), basis: x.basis })),
    creepRisks: list(w.creepRisks, x => ({ risk: clip(x.risk, 400), trigger: clip(x.trigger, 600), likelihood: x.likelihood, prevention: clip(x.prevention, 800) })),
    assumptions: w.assumptions.map(a => clip(a, 500)).filter(Boolean).slice(0, 15)
  }
  for (const k of ['inScope', 'needsConfirmation', 'outOfScope']) out[k] = out[k].filter(x => x.item)
  out.creepRisks = out.creepRisks.filter(x => x.risk)
  if (!out.inScope.length && !out.outOfScope.length && !out.creepRisks.length) throw new Error('empty scope analysis')
  out.creepRisks.sort(byRank('likelihood'))
  return out
}

function projectGrief(w) {
  const nextId = makeIds('risk')
  const risks = w.risks
    .slice(0, 15)
    .map((r, i) => {
      const score = SCORE[r.likelihood] * SCORE[r.impact]
      return {
        id: nextId(r.title, i),
        title: clip(r.title, 200),
        category: r.category,
        description: clip(r.description, 1200),
        likelihood: r.likelihood,
        impact: r.impact,
        score, // likelihood x impact, 1 (low/low) to 9 (high/high)
        severity: score >= 6 ? 'high' : score >= 3 ? 'medium' : 'low',
        mitigation: clip(r.mitigation, 1200),
        earlyWarning: clip(r.earlyWarning, 600)
      }
    })
    .filter(r => r.title)
    .sort((a, b) => b.score - a.score)
  if (!risks.length) throw new Error('no usable risks in the reply')
  return {
    summary: clip(w.summary, 1500),
    overallRisk: w.overallRisk,
    counts: { total: risks.length, high: risks.filter(r => r.severity === 'high').length, medium: risks.filter(r => r.severity === 'medium').length, low: risks.filter(r => r.severity === 'low').length },
    risks,
    challenges: w.challenges.slice(0, 8).map((c, i) => ({ id: String(i + 1), title: clip(c.title, 200), description: clip(c.description, 1000), suggestion: clip(c.suggestion, 1000) })).filter(c => c.title)
  }
}

function clientQuestions(w) {
  const seen = new Set()
  const questions = []
  for (const raw of w.questions) {
    const question = clip(raw.question, 600)
    const key = question.toLowerCase()
    if (!question || seen.has(key)) continue
    seen.add(key)
    questions.push({
      question,
      reason: clip(raw.reason, 800),
      category: raw.category,
      priority: raw.priority,
      relatedRequirement: clipOrNull(raw.relatedRequirement, 300)
    })
  }
  if (!questions.length) throw new Error('no usable questions in the reply')
  questions.sort(byRank('priority'))
  const final = questions.slice(0, 30).map((q, i) => ({ id: `q${i + 1}`, ...q }))
  return {
    summary: clip(w.summary, 1000),
    counts: { total: final.length, critical: final.filter(q => q.priority === 'critical').length, important: final.filter(q => q.priority === 'important').length, optional: final.filter(q => q.priority === 'optional').length },
    questions: final
  }
}

const NORMALIZERS = {
  'clarity-map': clarityMap,
  'clarity-lens': clarityLens,
  'scope-boundary': scopeBoundary,
  'project-grief': projectGrief,
  'client-questions': clientQuestions
}

export const normalize = (feature, wire, ctx) => NORMALIZERS[feature](wire, ctx)
