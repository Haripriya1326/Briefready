import User from '../models/User.js'
import ApiError from '../utils/ApiError.js'

export async function updateProfile(userId, changes) {
  if (changes.email && (await User.exists({ email: changes.email, _id: { $ne: userId } }))) {
    throw new ApiError(409, 'An account with this email already exists')
  }
  const user = await User.findByIdAndUpdate(userId, { $set: changes }, { new: true, runValidators: true })
  if (!user) throw new ApiError(401, 'Invalid or expired token')
  return user
}
