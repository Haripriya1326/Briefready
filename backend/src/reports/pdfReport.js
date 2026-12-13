import pdfLib from 'pdf-lib' // CommonJS package: default import works in every Node version
import { FEATURES } from '../ai/features.js'

const { PDFDocument, StandardFonts, rgb } = pdfLib

const W = 595.28 // A4
const H = 841.89
const M = 50
const COL = {
  navy: rgb(0.082, 0.157, 0.251),
  gold: rgb(0.839, 0.702, 0.416),
  beige: rgb(0.941, 0.835, 0.686),
  text: rgb(0.1, 0.12, 0.16),
  muted: rgb(0.42, 0.46, 0.52),
  line: rgb(0.86, 0.86, 0.86),
  red: rgb(0.74, 0.17, 0.17),
  amber: rgb(0.7, 0.45, 0.03),
  green: rgb(0.1, 0.5, 0.28)
}
const TONE = { high: COL.red, critical: COL.red, missing: COL.red, medium: COL.amber, important: COL.amber, unclear: COL.amber, low: COL.green, optional: COL.green, confirmed: COL.green }
const tone = k => TONE[k] || COL.muted
const upper = s => String(s ?? '').replace(/-/g, ' ').toUpperCase()
const date = d => (d ? new Date(d).toISOString().slice(0, 10) : '')

class Writer {
  constructor(pdf, fonts) {
    this.pdf = pdf
    this.f = fonts
    this.newPage()
  }

  newPage() {
    this.page = this.pdf.addPage([W, H])
    this.y = H - M
  }

  ensure(h) {
    if (this.y - h < M + 25) this.newPage()
  }

  // Standard PDF fonts only cover Latin text. Anything else is replaced so a stray character
  // (an emoji, Devanagari, ...) can never make the export fail.
  clean(s, font) {
    const ok = font.getCharacterSet()
    const text = String(s ?? '')
      .replace(/₹/g, 'Rs. ')
      .replace(/[\u2192\u21D2]/g, '->')
      .replace(/[\u2713\u2714]/g, 'v')
      .replace(/\t/g, '    ')
      .replace(/[\u00A0\u2007\u202F]/g, ' ')
      .replace(/[\u200B-\u200D\uFEFF]/g, '')
    let out = ''
    for (const ch of text) out += ch === '\n' || ok.includes(ch.codePointAt(0)) ? ch : '?'
    return out
  }

  wrap(text, font, size, maxW) {
    const lines = []
    for (const para of this.clean(text, font).split('\n')) {
      let line = ''
      for (const word of para.split(' ')) {
        const attempt = line ? `${line} ${word}` : word
        if (font.widthOfTextAtSize(attempt, size) <= maxW) { line = attempt; continue }
        if (line) lines.push(line)
        line = ''
        let rest = word
        while (font.widthOfTextAtSize(rest, size) > maxW) { // a single very long word: break it
          let n = rest.length
          while (n > 1 && font.widthOfTextAtSize(rest.slice(0, n), size) > maxW) n--
          lines.push(rest.slice(0, n))
          rest = rest.slice(n)
        }
        line = rest
      }
      lines.push(line)
    }
    return lines
  }

  // Wrapped paragraph. opts: size, font, color, indent, after, prefix {text,color}, bar
  para(text, { size = 10, font = this.f.regular, color = COL.text, indent = 0, after = 4, prefix, bar = false } = {}) {
    if (text === undefined || text === null || text === '') return
    let x = M + indent
    let first = null
    if (prefix) {
      const pText = this.clean(prefix.text, this.f.bold)
      const pw = this.f.bold.widthOfTextAtSize(pText, size)
      first = { text: pText, w: pw, color: prefix.color }
      x += pw + 6
    }
    const lh = size * 1.4
    const lines = this.wrap(text, font, size, W - M - x)
    lines.forEach((line, i) => {
      this.ensure(lh)
      this.y -= lh
      if (bar) this.page.drawRectangle({ x: M, y: this.y - 3, width: 2, height: lh, color: COL.gold })
      if (i === 0 && first) this.page.drawText(first.text, { x: M + indent, y: this.y, size, font: this.f.bold, color: first.color })
      this.page.drawText(line, { x, y: this.y, size, font, color })
    })
    this.y -= after
  }

  gap(n = 6) {
    this.y -= n
  }

  h2(title) {
    this.ensure(60)
    this.gap(14)
    this.para(title, { size: 14, font: this.f.bold, color: COL.navy, after: 2 })
    this.page.drawRectangle({ x: M, y: this.y - 2, width: W - 2 * M, height: 1.2, color: COL.gold })
    this.gap(8)
  }

  h3(title) {
    this.ensure(40)
    this.gap(4)
    this.para(title, { size: 11, font: this.f.bold, color: COL.navy, after: 3 })
  }

  field(label, value, indent = 12) {
    if (!value) return
    this.para(`${label}: ${value}`, { size: 9.5, indent, after: 2 })
  }

  muted(text, o = {}) {
    this.para(text, { size: 9, font: this.f.italic, color: COL.muted, after: 3, ...o })
  }
}

// ---------- sections ----------

function details(w, project) {
  const f = project.form || {}
  const rows = [
    ['Project type', project.type],
    ['Created', date(project.createdAt)],
    ['Target audience', f.aud],
    ['End users', f.users],
    ['Main goal', f.goal],
    ['Your role', f.role],
    ['Technology', f.tech],
    ['Deadline', f.undecided ? 'Not decided' : f.deadline],
    ['Additional context', f.ctx]
  ]
  w.h2('Project details')
  for (const [k, v] of rows) if (v) w.para(`${k}: ${v}`, { size: 10, after: 3 })
}

function clientRequest(w, project) {
  w.h2('Client request')
  w.muted('Original message, exactly as saved.')
  w.para(project.text, { size: 10, bar: true, indent: 8, after: 6 })
}

function brief(w, project) {
  const b = project.brief || {}
  const rows = [['Overview', b.overview], ['Objective', b.objective], ['Audience', b.audience], ['Timeline', b.timeline], ['Responsibilities', b.resp]].filter(([, v]) => v)
  if (!rows.length) return
  w.h2(`Project brief${b.saved ? '' : ' (draft)'}`)
  for (const [k, v] of rows) {
    w.h3(k)
    w.para(v, { indent: 12 })
  }
}

function savedItems(w, items) {
  w.h2('Requirements overview')
  w.muted('From the analysis stored with the project. Generate the AI Project Clarity Map for a deeper analysis.')
  for (const i of items) {
    w.para(i.req, { size: 10, prefix: { text: upper(i.s), color: tone(i.s) }, after: 2 })
    if (i.q) w.para(`Ask: ${i.q}`, { size: 9, color: COL.muted, indent: 12, after: 3 })
  }
}

function aiHeader(w, feature, result) {
  w.h2(FEATURES[feature].label)
  if (!result) return w.muted('Not generated yet for this project.')
  w.muted(`Generated ${date(result.generatedAt)}${result.model ? ` with ${result.model}` : ''}`, { after: 1 })
  if (result.stale) w.para('Note: the project was edited after this was generated. Re-run it for an up-to-date result.', { size: 9, color: COL.amber, after: 4 })
  if (result.data.summary) w.para(result.data.summary, { size: 10, after: 6 })
}

const RENDER = {
  'clarity-map'(w, d) {
    const readiness = { ready: 'Ready to start', 'needs-clarification': 'Needs clarification', 'not-ready': 'Not ready: critical gaps' }[d.readiness]
    w.para(`Status: ${readiness || d.readiness}   |   Confirmed ${d.counts.confirmed}   Unclear ${d.counts.unclear}   Missing ${d.counts.missing}`, { size: 9.5, font: w.f.bold, color: COL.navy, after: 6 })
    for (const group of ['confirmed', 'unclear', 'missing']) {
      for (const i of d.items.filter(x => x.s === group)) {
        w.para(i.req, { font: w.f.bold, prefix: { text: upper(i.s), color: tone(i.s) }, after: 1 })
        w.para(i.why, { size: 9.5, indent: 12, after: 1 })
        if (i.ev) w.para(`"${i.ev}"`, { size: 9, font: w.f.italic, color: COL.muted, indent: 12, after: 1 })
        if (i.q) w.para(`Ask the client: ${i.q}${i.p ? `  [${i.p}]` : ''}`, { size: 9.5, indent: 12, after: 1 })
        w.gap(4)
      }
    }
  },

  'clarity-lens'(w, d) {
    w.para(`Clarity score: ${d.clarityScore}/100   |   ${d.counts.total} unclear statement${d.counts.total === 1 ? '' : 's'} (${d.counts.high} high, ${d.counts.medium} medium, ${d.counts.low} low)`, { size: 9.5, font: w.f.bold, color: COL.navy, after: 6 })
    for (const s of d.statements) {
      w.para(`"${s.text}"`, { font: w.f.bold, prefix: { text: upper(s.severity), color: tone(s.severity) }, after: 1 })
      w.para(`${upper(s.issueType)}: ${s.why}`, { size: 9.5, indent: 12, after: 1 })
      w.para(`Clearer wording: ${s.improved}`, { size: 9.5, indent: 12, color: COL.green, after: 1 })
      if (s.question) w.para(`Ask the client: ${s.question}`, { size: 9.5, indent: 12, after: 1 })
      w.gap(4)
    }
    if (!d.statements.length) w.muted('No unclear statements were found.')
  },

  'scope-boundary'(w, d) {
    const block = (title, rows, render) => {
      if (!rows.length) return
      w.h3(title)
      rows.forEach(render)
    }
    block('In scope', d.inScope, x => {
      w.para(x.item, { font: w.f.bold, indent: 8, prefix: { text: '•', color: COL.green }, after: 1 })
      w.para(x.detail, { size: 9.5, indent: 20, after: x.evidence ? 1 : 3 })
      if (x.evidence) w.para(`"${x.evidence}"`, { size: 9, font: w.f.italic, color: COL.muted, indent: 20, after: 3 })
    })
    block('Needs confirmation', d.needsConfirmation, x => {
      w.para(x.item, { font: w.f.bold, indent: 8, prefix: { text: '•', color: COL.amber }, after: 1 })
      w.para(x.reason, { size: 9.5, indent: 20, after: 3 })
    })
    block('Out of scope', d.outOfScope, x => {
      w.para(x.item, { font: w.f.bold, indent: 8, prefix: { text: '•', color: COL.red }, after: 1 })
      w.para(`${x.basis === 'explicit' ? 'Excluded by the client' : 'Proposed exclusion'}: ${x.reason}`, { size: 9.5, indent: 20, after: 3 })
    })
    block('Scope creep risks', d.creepRisks, x => {
      w.para(x.risk, { font: w.f.bold, indent: 8, prefix: { text: upper(x.likelihood), color: tone(x.likelihood) }, after: 1 })
      w.para(`Trigger: ${x.trigger}`, { size: 9.5, indent: 20, after: 1 })
      w.para(`Prevention: ${x.prevention}`, { size: 9.5, indent: 20, after: 3 })
    })
    block('Assumptions to confirm', d.assumptions.map(a => ({ a })), x => w.para(x.a, { size: 9.5, indent: 8, prefix: { text: '•', color: COL.navy }, after: 2 }))
  },

  'project-grief'(w, d) {
    w.para(`Overall risk: ${upper(d.overallRisk)}   |   ${d.counts.high} high, ${d.counts.medium} medium, ${d.counts.low} low`, { size: 9.5, font: w.f.bold, color: tone(d.overallRisk), after: 6 })
    for (const r of d.risks) {
      w.para(r.title, { font: w.f.bold, prefix: { text: upper(r.severity), color: tone(r.severity) }, after: 1 })
      w.para(`${upper(r.category)}  |  likelihood ${r.likelihood}, impact ${r.impact}`, { size: 8.5, color: COL.muted, indent: 12, after: 1 })
      w.para(r.description, { size: 9.5, indent: 12, after: 1 })
      w.para(`Mitigation: ${r.mitigation}`, { size: 9.5, indent: 12, after: 1 })
      w.para(`Early warning: ${r.earlyWarning}`, { size: 9.5, indent: 12, color: COL.muted, after: 1 })
      w.gap(4)
    }
    if (d.challenges.length) {
      w.h3('Challenges')
      for (const c of d.challenges) {
        w.para(c.title, { font: w.f.bold, indent: 8, prefix: { text: '•', color: COL.navy }, after: 1 })
        w.para(c.description, { size: 9.5, indent: 20, after: 1 })
        w.para(`Approach: ${c.suggestion}`, { size: 9.5, indent: 20, after: 3 })
      }
    }
  },

  'client-questions'(w, d) {
    w.para(`${d.counts.total} questions   |   ${d.counts.critical} critical, ${d.counts.important} important, ${d.counts.optional} optional`, { size: 9.5, font: w.f.bold, color: COL.navy, after: 6 })
    d.questions.forEach((q, i) => {
      w.para(q.question, { font: w.f.bold, prefix: { text: `${i + 1}.`, color: tone(q.priority) }, after: 1 })
      w.para(`${upper(q.priority)}  |  ${upper(q.category)}${q.relatedRequirement ? `  |  ${q.relatedRequirement}` : ''}`, { size: 8.5, color: COL.muted, indent: 18, after: 1 })
      w.para(`Why it matters: ${q.reason}`, { size: 9.5, indent: 18, after: 4 })
    })
  }
}

// project: plain project object (toJSON shape). results: { [feature]: presented result | null }.
export async function buildProjectReport({ project, results = {}, generatedAt = new Date() }) {
  const pdf = await PDFDocument.create()
  const fonts = {
    regular: await pdf.embedFont(StandardFonts.Helvetica),
    bold: await pdf.embedFont(StandardFonts.HelveticaBold),
    italic: await pdf.embedFont(StandardFonts.HelveticaOblique)
  }
  pdf.setTitle(`${project.name} - BriefReady report`)
  pdf.setProducer('BriefReady')
  pdf.setCreator('BriefReady')

  const w = new Writer(pdf, fonts)

  // Title band on page 1 (grows with a long project name)
  const titleLines = w.wrap(project.name, fonts.bold, 20, W - 2 * M).slice(0, 2)
  const band = titleLines.length * 25 + 84
  w.page.drawRectangle({ x: 0, y: H - band, width: W, height: band, color: COL.navy })
  w.page.drawRectangle({ x: 0, y: H - band - 2, width: W, height: 2.5, color: COL.gold })
  w.page.drawText('BRIEFREADY  |  PROJECT REPORT', { x: M, y: H - 38, size: 9, font: fonts.bold, color: COL.gold })
  titleLines.forEach((line, i) => w.page.drawText(line, { x: M, y: H - 66 - i * 25, size: 20, font: fonts.bold, color: COL.beige }))
  w.page.drawText(w.clean(`${project.type}  |  Report generated ${date(generatedAt)}`, fonts.regular), { x: M, y: H - 66 - titleLines.length * 25 - 2, size: 9.5, font: fonts.regular, color: rgb(0.8, 0.8, 0.8) })
  w.y = H - band - 14

  details(w, project)
  clientRequest(w, project)
  brief(w, project)
  if (project.items?.length && !results['clarity-map']) savedItems(w, project.items)

  for (const feature of Object.keys(FEATURES)) {
    const result = results[feature]
    aiHeader(w, feature, result)
    if (result) RENDER[feature](w, result.data)
  }

  // Footer on every page
  const pages = pdf.getPages()
  pages.forEach((page, i) => {
    page.drawRectangle({ x: M, y: 38, width: W - 2 * M, height: 0.6, color: COL.line })
    page.drawText(w.clean(`BriefReady  |  ${project.name}`.slice(0, 80), fonts.regular), { x: M, y: 26, size: 8, font: fonts.regular, color: COL.muted })
    const label = `Page ${i + 1} of ${pages.length}`
    page.drawText(label, { x: W - M - fonts.regular.widthOfTextAtSize(label, 8), y: 26, size: 8, font: fonts.regular, color: COL.muted })
  })

  return pdf.save()
}
