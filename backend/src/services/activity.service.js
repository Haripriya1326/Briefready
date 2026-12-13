import Activity from '../models/Activity.js'

// Activity logging must never break the main action, so failures are swallowed.
export const log = async (userId, x) => {
  try {
    await Activity.create({ user: userId, x })
  } catch (err) {
    console.error('Could not write activity:', err.message)
  }
}

export const list = (userId, limit = 12) =>
  Activity.find({ user: userId }).sort({ createdAt: -1 }).limit(limit)
