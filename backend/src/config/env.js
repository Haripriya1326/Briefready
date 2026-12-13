import 'dotenv/config'
import { z } from 'zod'

// Every setting comes from environment variables (see .env.example). Nothing secret lives in code.
const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(5001),
  MONGODB_URI: z.string({ error: 'is required (your MongoDB Atlas connection string)' }).min(1, 'is required (your MongoDB Atlas connection string)'),
  JWT_SECRET: z.string({ error: 'is required (a long random string)' }).min(32, 'must be at least 32 characters'),
  JWT_EXPIRES_IN: z.string().default('7d'),
  CLIENT_ORIGIN: z.string().default('http://localhost:5173'),

  // Gemini (AI features). Optional so the rest of the API still starts without it;
  // the AI endpoints answer 503 until GEMINI_API_KEY is set.
  GEMINI_API_KEY: z.string().trim().optional().transform(v => v || undefined),
  GEMINI_MODEL: z.string().trim().min(1).default('gemini-3.6-flash'),
  GEMINI_TIMEOUT_MS: z.coerce.number().int().min(5000).max(300000).default(90000),
  GEMINI_BASE_URL: z.string().trim().url().default('https://generativelanguage.googleapis.com/v1beta')
})

const parsed = schema.safeParse(process.env)
if (!parsed.success) {
  console.error('\n❌ Invalid environment configuration (check backend/.env):')
  for (const issue of parsed.error.issues) console.error(`   - ${issue.path.join('.')}: ${issue.message}`)
  console.error('\nTip: copy .env.example to .env and fill in the values.\n')
  process.exit(1)
}

const env = {
  ...parsed.data,
  isProd: parsed.data.NODE_ENV === 'production',
  aiEnabled: Boolean(parsed.data.GEMINI_API_KEY),
  clientOrigins: parsed.data.CLIENT_ORIGIN.split(',').map(s => s.trim()).filter(Boolean)
}

export default env
