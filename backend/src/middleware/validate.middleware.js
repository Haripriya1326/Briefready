// Usage: router.post('/x', validate(schema), controller)       -> validates req.body
//        router.get('/x/:id', validate(schema, 'params'), ...) -> validates req.params (or 'query')
// Replaces the input with the cleaned data; a failure goes to the error handler (HTTP 400).
export default (schema, source = 'body') => (req, res, next) => {
  const result = schema.safeParse(req[source])
  if (!result.success) return next(result.error)
  if (source === 'query') {
    // req.query is read-only in some Express setups, so keep the parsed copy separately.
    req.validatedQuery = result.data
  } else {
    req[source] = result.data
  }
  next()
}
