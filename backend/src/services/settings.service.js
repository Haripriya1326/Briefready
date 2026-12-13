import Settings from '../models/Settings.js'

// The settings document is created on first use with the defaults the frontend shows
// (email on, digest off, reminders on).
export async function get(userId) {
  const existing = await Settings.findOne({ user: userId })
  if (existing) return existing
  try {
    return await Settings.create({ user: userId })
  } catch (err) {
    if (err.code === 11000) return Settings.findOne({ user: userId }) // created by a parallel request
    throw err
  }
}

export async function update(userId, { notif }) {
  await get(userId) // make sure it exists
  const set = Object.fromEntries(Object.entries(notif).map(([k, v]) => [`notif.${k}`, v]))
  return Settings.findOneAndUpdate({ user: userId }, { $set: set }, { new: true, runValidators: true })
}
