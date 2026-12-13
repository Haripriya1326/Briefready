// Lets controllers be async without try/catch: any thrown error reaches the error handler.
export default fn => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next)
