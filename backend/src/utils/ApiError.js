// An error we throw on purpose; the error handler turns it into a clean JSON response.
export default class ApiError extends Error {
  constructor(statusCode, message, errors) {
    super(message)
    this.statusCode = statusCode
    this.errors = errors
  }
}
