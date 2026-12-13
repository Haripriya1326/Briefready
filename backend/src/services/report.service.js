import { getOne as findProject } from './project.service.js'
import { listForProject } from './ai.service.js'
import { log } from './activity.service.js'
import { buildProjectReport } from '../reports/pdfReport.js'

const fileSafe = s => String(s ?? '').normalize('NFKD').replace(/[^\w\s-]/g, '').trim().replace(/\s+/g, '-').slice(0, 60) || 'project'

// PDF with the project details plus every AI result that has been generated so far.
export async function projectReportPdf(userId, projectId) {
  const project = await findProject(userId, projectId) // 404 for missing or someone else's project
  const results = await listForProject(userId, projectId)
  const bytes = await buildProjectReport({ project: project.toJSON(), results })
  await log(userId, `Exported report for ${project.name}`)
  return { filename: `BriefReady-${fileSafe(project.name)}.pdf`, buffer: Buffer.from(bytes) }
}
