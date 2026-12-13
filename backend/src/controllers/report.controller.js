import * as reports from '../services/report.service.js'
import asyncHandler from '../utils/asyncHandler.js'

export const pdf = asyncHandler(async (req, res) => {
  const { filename, buffer } = await reports.projectReportPdf(req.user.id, req.params.id)
  res.set({
    'Content-Type': 'application/pdf',
    'Content-Disposition': `attachment; filename="${filename}"`,
    'Content-Length': buffer.length,
    'Cache-Control': 'private, no-store'
  })
  res.end(buffer)
})
