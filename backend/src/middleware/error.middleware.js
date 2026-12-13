import { ZodError } from 'zod'
import mongoose from 'mongoose'
import env from '../config/env.js'
import ApiError from '../utils/ApiError.js'

export const notFound = (req, res, next) => next(new ApiError(404, `Route not found: ${req.method} ${req.originalUrl}`))

// Last middleware: every error in the app ends up here and leaves in the same JSON shape.
// eslint-disable-next-line no-unused-vars
export const errorHandler = (err, req, res, next) => {
  let status = err.statusCode || 500
  let message = err.message
  let errors

  if (err instanceof ZodError) {
    status = 400
    message = 'Validation failed'
    errors = err.issues.map(i => ({ field: i.path.join('.') || 'body', message: i.message }))
  } else if (err instanceof mongoose.Error.ValidationError) {
    status = 400
    message = 'Validation failed'
    errors = Object.values(err.errors).map(e => ({ field: e.path, message: e.message }))
  } else if (err instanceof mongoose.Error.CastError) {
    status = 400
    message = `Invalid ${err.path}`
  } else if (err.code === 11000) {
    status = 409
    message = 'That value is already in use'
    if (err.keyPattern?.email) message = 'An account with this email already exists'
  } else if (err.type === 'entity.parse.failed') {
    status = 400
    message = 'Request body is not valid JSON'
  } else if (err.type === 'entity.too.large') {
    status = 413
    message = 'Request body is too large'
  } else if (err instanceof ApiError) {
    errors = err.errors
  }

  if (status >= 500) {
    console.error(err)
    if (env.isProd) message = 'Something went wrong on our side'
  }

  res.status(status).json({ success: false, message, ...(errors && { errors }) })
}
