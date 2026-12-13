// End-to-end check of the whole API against YOUR database.
//   1. Start the server in one terminal:   npm run dev
//   2. Run this in another terminal:       npm run check
// It creates two throw-away users (smoke-*@example.test), exercises every endpoint, then deletes
// those users and their data again. Your real data is not touched.
import mongoose from 'mongoose'
import env from '../src/config/env.js'
import User from '../src/models/User.js'
import Project from '../src/models/Project.js'
import Settings from '../src/models/Settings.js'
import Activity from '../src/models/Activity.js'
import AiResult from '../src/models/AiResult.js'

const BASE = process.env.API_URL || `http://localhost:${env.PORT}/api`
let passed = 0
let failed = 0

const check = (name, cond, extra = '') => {
  if (cond) { passed++; console.log(`  ✅ ${name}`) } else { failed++; console.log(`  ❌ ${name} ${extra}`) }
}

async function call(method, path, { token, body } = {}) {
  const res = await fetch(BASE + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) },
    body: body ? JSON.stringify(body) : undefined
  })
  return { status: res.status, json: await res.json().catch(() => ({})) }
}

// Like call(), but for non-JSON responses (the PDF).
async function raw(path, token) {
  const res = await fetch(BASE + path, { headers: token ? { Authorization: `Bearer ${token}` } : {} })
  return { status: res.status, type: res.headers.get('content-type') || '', disposition: res.headers.get('content-disposition') || '', bytes: Buffer.from(await res.arrayBuffer()) }
}

const stamp = Date.now()
const A = { name: 'Smoke Alice', email: `smoke-a-${stamp}@example.test`, password: 'Passw0rd!one' }
const B = { name: 'Smoke Bob', email: `smoke-b-${stamp}@example.test`, password: 'Passw0rd!two' }
const REQUEST = 'We are a small clothing brand and want an online store with a cart and online payments.'

try {
  console.log(`Testing ${BASE}\n`)

  console.log('Health')
  let r = await call('GET', '/health')
  check('GET /health is 200 and database connected', r.status === 200 && r.json.data?.database === 'connected')

  console.log('Auth')
  r = await call('POST', '/auth/register', { body: A })
  check('register -> 201 with token and no password hash', r.status === 201 && r.json.data?.token && !JSON.stringify(r.json).includes('passwordHash'))
  const tokenA = r.json.data?.token
  r = await call('POST', '/auth/register', { body: A })
  check('duplicate email -> 409', r.status === 409)
  r = await call('POST', '/auth/register', { body: { ...B, password: 'short' } })
  check('weak password -> 400 with field errors', r.status === 400 && r.json.errors?.[0]?.field === 'password')
  r = await call('POST', '/auth/register', { body: B })
  const tokenB = r.json.data?.token
  r = await call('POST', '/auth/login', { body: { email: A.email, password: 'wrong-password' } })
  check('wrong password -> 401', r.status === 401)
  r = await call('POST', '/auth/login', { body: { email: A.email.toUpperCase(), password: A.password } })
  check('login (email is case-insensitive) -> 200', r.status === 200 && r.json.data?.token)
  r = await call('GET', '/auth/me')
  check('/auth/me without token -> 401', r.status === 401)
  r = await call('GET', '/auth/me', { token: tokenA })
  check('/auth/me with token -> user', r.status === 200 && r.json.data?.user?.email === A.email && r.json.data.user.role === 'Freelancer')

  console.log('Profile')
  r = await call('PATCH', '/users/me', { token: tokenA, body: { name: 'Alice Renamed', role: 'Designer' } })
  check('update name + role', r.status === 200 && r.json.data?.user?.name === 'Alice Renamed' && r.json.data.user.role === 'Designer')
  r = await call('PATCH', '/users/me', { token: tokenA, body: { email: B.email } })
  check('taking another user\'s email -> 409', r.status === 409)
  r = await call('PATCH', '/users/me', { token: tokenA, body: {} })
  check('empty update -> 400', r.status === 400)

  console.log('Projects')
  r = await call('POST', '/projects', { token: tokenA, body: { name: 'Shop', text: 'short' } })
  check('request under 20 chars -> 400', r.status === 400)
  r = await call('POST', '/projects', {
    token: tokenA,
    body: {
      name: 'Threadhouse Online Store', type: 'E-commerce', text: REQUEST,
      form: { goal: 'Business Growth', deadline: '2027-01-31' },
      items: [
        { id: 'store', s: 'confirmed', req: 'Build an online clothing store', why: 'Named.', ev: 'online store' },
        { id: 'disc', s: 'unclear', req: 'Discount feature', why: 'Vague.', q: 'Which discounts?', p: 'important' }
      ]
    }
  })
  check('create project -> 201 with id and date', r.status === 201 && r.json.data?.project?.id && /^\d{4}-\d\d-\d\d$/.test(r.json.data.project.date))
  const pid = r.json.data?.project?.id
  r = await call('POST', '/projects', { token: tokenA, body: { text: REQUEST, type: 'Not a type' } })
  check('invalid project type -> 400', r.status === 400)
  r = await call('GET', '/projects', { token: tokenA })
  check('list returns my project', r.status === 200 && r.json.data?.count === 1)
  r = await call('GET', `/projects?search=thread`, { token: tokenA })
  check('search by name', r.json.data?.count === 1)
  r = await call('GET', `/projects/${pid}`, { token: tokenA })
  check('get one', r.status === 200 && r.json.data?.project?.items?.length === 2)
  r = await call('PATCH', `/projects/${pid}`, { token: tokenA, body: { name: 'Threadhouse v2', form: { tech: 'React' } } })
  check('update merges form fields', r.status === 200 && r.json.data?.project?.name === 'Threadhouse v2' && r.json.data.project.form.goal === 'Business Growth' && r.json.data.project.form.tech === 'React')
  r = await call('PATCH', `/projects/${pid}/questions/disc`, { token: tokenA, body: { resolved: true } })
  check('resolve a question', r.status === 200 && r.json.data?.project?.resolved?.disc === true)
  r = await call('PATCH', `/projects/${pid}/questions/nope`, { token: tokenA, body: { resolved: true } })
  check('unknown question -> 404', r.status === 404)
  r = await call('PUT', `/projects/${pid}/brief`, { token: tokenA, body: { overview: 'An online store.' } })
  check('save brief marks it saved', r.status === 200 && r.json.data?.project?.brief?.saved === true && r.json.data.project.brief.overview === 'An online store.')

  console.log('Ownership')
  r = await call('GET', `/projects/${pid}`, { token: tokenB })
  check('other user cannot read it -> 404', r.status === 404)
  r = await call('PATCH', `/projects/${pid}`, { token: tokenB, body: { name: 'Hacked' } })
  check('other user cannot edit it -> 404', r.status === 404)
  r = await call('DELETE', `/projects/${pid}`, { token: tokenB })
  check('other user cannot delete it -> 404', r.status === 404)
  r = await call('GET', '/projects', { token: tokenB })
  check('other user list is empty', r.json.data?.count === 0)
  r = await call('GET', '/projects/not-an-id', { token: tokenA })
  check('malformed id -> 400', r.status === 400)

  console.log('Stats, activity, settings')
  r = await call('GET', '/users/me/stats', { token: tokenA })
  check('stats', r.status === 200 && r.json.data?.stats?.projects === 1 && r.json.data.stats.briefs === 1 && r.json.data.stats.openQuestions === 0)
  r = await call('GET', '/users/me/activity', { token: tokenA })
  check('activity feed has entries', r.status === 200 && r.json.data?.activity?.length >= 3 && r.json.data.activity[0].t)
  r = await call('GET', '/settings', { token: tokenA })
  check('default settings (email on, digest off, reminders on)', r.json.data?.settings?.notif?.email === true && r.json.data.settings.notif.digest === false && r.json.data.settings.notif.reminders === true)
  r = await call('PATCH', '/settings', { token: tokenA, body: { notif: { digest: true } } })
  check('update one toggle keeps the others', r.status === 200 && r.json.data?.settings?.notif?.digest === true && r.json.data.settings.notif.email === true)
  r = await call('PATCH', '/settings', { token: tokenA, body: { notif: { digest: 'yes' } } })
  check('non-boolean setting -> 400', r.status === 400)

  console.log('Password')
  r = await call('PATCH', '/auth/change-password', { token: tokenA, body: { currentPassword: 'nope-nope', newPassword: 'NewPassw0rd!' } })
  check('wrong current password -> 400', r.status === 400)
  r = await call('PATCH', '/auth/change-password', { token: tokenA, body: { currentPassword: A.password, newPassword: 'NewPassw0rd!' } })
  check('change password -> new token', r.status === 200 && r.json.data?.token)
  const newTokenA = r.json.data?.token
  r = await call('GET', '/auth/me', { token: tokenA })
  check('old token no longer works', r.status === 401)
  r = await call('GET', '/auth/me', { token: newTokenA })
  check('new token works', r.status === 200)
  r = await call('POST', '/auth/login', { body: { email: A.email, password: 'NewPassw0rd!' } })
  check('login with new password', r.status === 200)
  r = await call('POST', '/auth/forgot-password', { body: { email: 'nobody@example.test' } })
  check('forgot-password for unknown email still -> 200', r.status === 200)
  r = await call('POST', '/auth/reset-password', { body: { token: 'x'.repeat(64), password: 'AnotherPass1!' } })
  check('bad reset token -> 400', r.status === 400)
  r = await call('POST', '/auth/logout', { token: newTokenA })
  check('logout -> 200', r.status === 200)

  console.log('AI features and PDF export')
  const FEATURES = ['clarity-map', 'clarity-lens', 'scope-boundary', 'project-grief', 'client-questions']
  r = await call('GET', `/projects/${pid}/ai`)
  check('AI results without token -> 401', r.status === 401)
  r = await call('POST', `/projects/${pid}/ai/clarity-map`)
  check('generating without token -> 401', r.status === 401)
  r = await call('GET', `/projects/${pid}/ai`, { token: newTokenA })
  check('nothing generated yet: all five features are null', r.status === 200 && FEATURES.every(f => r.json.data?.results?.[f] === null))
  r = await call('POST', `/projects/${pid}/ai/not-a-feature`, { token: newTokenA })
  check('unknown feature -> 400', r.status === 400)
  r = await call('GET', `/projects/${pid}/ai/clarity-lens`, { token: newTokenA })
  check('no saved result yet -> 404', r.status === 404)
  r = await call('POST', `/projects/${pid}/ai/clarity-lens`, { token: newTokenA, body: { applyToProject: true } })
  check('applyToProject on a non-map feature -> 400 (or 503 without API key)', r.status === 400 || r.status === 503)
  r = await call('GET', `/projects/${pid}/ai`, { token: tokenB })
  check("other user cannot read this project's AI results -> 404", r.status === 404)
  r = await call('POST', `/projects/${pid}/ai/clarity-map`, { token: tokenB })
  check("other user cannot generate on this project -> 404", r.status === 404)

  let pdf = await raw(`/projects/${pid}/report.pdf`)
  check('PDF without token -> 401', pdf.status === 401)
  pdf = await raw(`/projects/${pid}/report.pdf`, tokenB)
  check("other user cannot export this project's PDF -> 404", pdf.status === 404)
  pdf = await raw(`/projects/${pid}/report.pdf`, newTokenA)
  check('PDF export without AI results -> real PDF download', pdf.status === 200 && pdf.type.includes('application/pdf') && pdf.bytes.subarray(0, 5).toString() === '%PDF-' && /attachment; filename="BriefReady-.+\.pdf"/.test(pdf.disposition))
  const pdfSizeBefore = pdf.bytes.length

  if (!env.GEMINI_API_KEY) {
    r = await call('POST', `/projects/${pid}/ai/clarity-map`, { token: newTokenA })
    check('no GEMINI_API_KEY -> 503 with a clear message', r.status === 503 && /GEMINI_API_KEY/.test(r.json.message || ''))
    console.log('  ⚠️  GEMINI_API_KEY is not set: live generation checks skipped (add it to backend/.env to run them).')
  } else {
    console.log('  (GEMINI_API_KEY found: calling Gemini for real. This takes a little while.)')
    for (const f of FEATURES) {
      r = await call('POST', `/projects/${pid}/ai/${f}`, { token: newTokenA })
      check(`generate ${f} -> 200 with saved result`, r.status === 200 && r.json.data?.result?.feature === f && r.json.data.result.stale === false && r.json.data.result.data?.summary, `(status ${r.status}: ${r.json.message || ''})`)
    }
    r = await call('GET', `/projects/${pid}/ai`, { token: newTokenA })
    check('all five results can be retrieved', r.status === 200 && FEATURES.every(f => r.json.data?.results?.[f]?.data))
    r = await call('GET', `/projects/${pid}/ai/client-questions`, { token: newTokenA })
    check('retrieve one result', r.status === 200 && r.json.data?.result?.data?.questions?.length > 0)
    const doc = await AiResult.findOne({ project: pid, feature: 'clarity-map' }).lean()
    check('result is stored in MongoDB', Boolean(doc?.data?.items?.length))
    r = await call('PATCH', `/projects/${pid}`, { token: newTokenA, body: { text: REQUEST + ' We also want a blog and a newsletter.' } })
    r = await call('GET', `/projects/${pid}/ai/clarity-map`, { token: newTokenA })
    check('editing the client request marks saved results as stale', r.json.data?.result?.stale === true)
    pdf = await raw(`/projects/${pid}/report.pdf`, newTokenA)
    check('PDF export now includes the AI results (bigger file)', pdf.status === 200 && pdf.bytes.length > pdfSizeBefore)
  }

  console.log('Delete')
  r = await call('DELETE', `/projects/${pid}`, { token: newTokenA })
  check('delete own project', r.status === 200)
  r = await call('GET', `/projects/${pid}`, { token: newTokenA })
  check('deleted project is gone -> 404', r.status === 404)
  await mongoose.connect(env.MONGODB_URI)
  check('saved AI results are deleted with the project', (await AiResult.countDocuments({ project: pid })) === 0)
  r = await call('DELETE', '/projects', { token: newTokenA })
  check('delete all projects', r.status === 200)
} catch (err) {
  failed++
  console.log('\n❌ Could not finish. Is the server running (npm run dev)?', err.message)
} finally {
  // Remove everything the test created.
  await mongoose.connect(env.MONGODB_URI)
  const users = await User.find({ email: new RegExp(`^smoke-[ab]-${stamp}@example\\.test$`) }).select('_id')
  const ids = users.map(u => u._id)
  await Promise.all([
    Project.deleteMany({ user: { $in: ids } }),
    Settings.deleteMany({ user: { $in: ids } }),
    Activity.deleteMany({ user: { $in: ids } }),
    AiResult.deleteMany({ user: { $in: ids } }),
    User.deleteMany({ _id: { $in: ids } })
  ])
  await mongoose.disconnect()
  console.log(`\n${passed} passed, ${failed} failed. Test users removed.`)
  process.exit(failed ? 1 : 0)
}
