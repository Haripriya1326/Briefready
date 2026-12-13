import env from '../config/env.js'

// No email provider is connected yet (planned for a later phase).
// In development the reset link is printed in the terminal so you can test the flow.
export async function sendPasswordResetEmail(email, resetUrl) {
  const key = process.env.RESEND_API_KEY
  if (key) {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: process.env.MAIL_FROM || 'onboarding@resend.dev', to: email, subject: 'Reset your BriefReady password', text: `Reset your password (valid 30 minutes): ${resetUrl}` })
    })
    if (!res.ok) console.error('Email send failed:', res.status)
  } else if (!env.isProd) {
    console.log(`\n📧 [DEV] Password reset requested for ${email}\n   Open: ${resetUrl}\n`)
  } else {
    console.warn(`Password reset requested for ${email}, but no email provider is configured.`)
  }
}
