// One response shape for the whole API:
//   success: { success: true, message, data }
//   error:   { success: false, message, errors? }   (see error.middleware.js)
export const ok = (res, data = null, message = 'OK', status = 200) =>
  res.status(status).json({ success: true, message, data })

export const created = (res, data, message = 'Created') => ok(res, data, message, 201)
