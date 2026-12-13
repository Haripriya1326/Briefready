import env from '../config/env.js'
import ApiError from '../utils/ApiError.js'

// Thin client for the Gemini REST API (generateContent). No SDK needed: Node 18+ has fetch.
// The API key is sent in a header (never in the URL) and is never logged or returned.

const MAX_RETRIES = 2 // extra attempts for temporary Google-side failures (500/502/503/504, network)
const RETRYABLE_HTTP = new Set([500, 502, 503, 504])
const BLOCKED = new Set(['SAFETY', 'PROHIBITED_CONTENT', 'BLOCKLIST', 'SPII', 'IMAGE_SAFETY', 'RECITATION'])
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms))

class UpstreamError extends ApiError {
  constructor(statusCode, message, retryable = false) {
    super(statusCode, message)
    this.retryable = retryable
  }
}

export const isConfigured = () => Boolean(env.GEMINI_API_KEY)

function mapHttpError(status, payload) {
  const detail = payload?.error?.message || ''
  console.error(`Gemini API error ${status} ${payload?.error?.status || ''}: ${detail}`)
  if (status === 429) return new UpstreamError(429, 'The AI service is busy or the usage quota is used up. Please try again in a minute.')
  if (status === 401 || status === 403 || (status === 400 && /api key/i.test(detail))) {
    return new UpstreamError(503, 'The AI service rejected the server\'s API key. Check GEMINI_API_KEY in backend/.env.')
  }
  if (status === 404) return new UpstreamError(503, `The configured Gemini model "${env.GEMINI_MODEL}" is not available. Check GEMINI_MODEL in backend/.env.`)
  if (status === 400) return new UpstreamError(502, 'The AI service could not process this request.')
  return new UpstreamError(502, 'The AI service is temporarily unavailable. Please try again.', RETRYABLE_HTTP.has(status))
}

async function requestOnce(body) {
  let res
  try {
    res = await fetch(`${env.GEMINI_BASE_URL}/models/${encodeURIComponent(env.GEMINI_MODEL)}:generateContent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': env.GEMINI_API_KEY },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(env.GEMINI_TIMEOUT_MS)
    })
  } catch (err) {
    if (err.name === 'TimeoutError' || err.name === 'AbortError') {
      throw new UpstreamError(504, 'The AI service took too long to respond. Please try again.')
    }
    console.error('Gemini network error:', err.cause?.code || err.message)
    throw new UpstreamError(502, 'Could not reach the AI service. Please try again.', true)
  }

  const payload = await res.json().catch(() => null)
  if (!res.ok) throw mapHttpError(res.status, payload)

  if (payload?.promptFeedback?.blockReason) {
    throw new UpstreamError(422, 'The AI service declined to process this project\'s content.')
  }
  const candidate = payload?.candidates?.[0]
  if (!candidate) throw new UpstreamError(502, 'The AI service returned an empty response. Please try again.')
  if (BLOCKED.has(candidate.finishReason)) {
    throw new UpstreamError(422, 'The AI service declined to process this project\'s content.')
  }
  // Skip "thought" parts (the model's reasoning); keep only the answer.
  const text = (candidate.content?.parts || []).filter(p => !p.thought && typeof p.text === 'string').map(p => p.text).join('')
  if (candidate.finishReason === 'MAX_TOKENS') throw new UpstreamError(502, 'The AI response was cut off. Please try again.')
  if (!text.trim()) throw new UpstreamError(502, 'The AI service returned an empty response. Please try again.')

  return {
    text,
    model: payload.modelVersion || env.GEMINI_MODEL,
    usage: { promptTokens: payload.usageMetadata?.promptTokenCount || 0, outputTokens: payload.usageMetadata?.candidatesTokenCount || 0 }
  }
}

// Sends one prompt and returns { text, model, usage }. `text` is JSON because of responseMimeType.
export async function generateJson({ system, prompt, jsonSchema }) {
  if (!env.GEMINI_API_KEY) {
    throw new ApiError(503, 'AI features are not configured. Add GEMINI_API_KEY to backend/.env and restart the server.')
  }
  // No temperature: some current Gemini models ignore custom sampling values.
  const body = {
    systemInstruction: { parts: [{ text: system }] },
    contents: [{ role: 'user', parts: [{ text: prompt }] }],
    generationConfig: { responseMimeType: 'application/json', responseJsonSchema: jsonSchema, maxOutputTokens: 16384 }
  }
  for (let attempt = 0; ; attempt++) {
    try {
      return await requestOnce(body)
    } catch (err) {
      if (!err.retryable || attempt >= MAX_RETRIES) throw err
      await sleep(1000 * 2 ** attempt)
    }
  }
}
