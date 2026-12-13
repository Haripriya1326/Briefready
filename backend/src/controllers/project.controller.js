import * as projects from '../services/project.service.js'
import asyncHandler from '../utils/asyncHandler.js'
import { ok, created } from '../utils/response.js'

export const list = asyncHandler(async (req, res) => {
  const list = await projects.list(req.user.id, req.validatedQuery)
  ok(res, { projects: list, count: list.length })
})

export const getOne = asyncHandler(async (req, res) =>
  ok(res, { project: await projects.getOne(req.user.id, req.params.id) }))

export const create = asyncHandler(async (req, res) =>
  created(res, { project: await projects.create(req.user.id, req.body) }, 'Project created'))

export const update = asyncHandler(async (req, res) =>
  ok(res, { project: await projects.update(req.user.id, req.params.id, req.body) }, 'Project updated'))

export const remove = asyncHandler(async (req, res) => {
  await projects.remove(req.user.id, req.params.id)
  ok(res, null, 'Project deleted')
})

export const removeAll = asyncHandler(async (req, res) =>
  ok(res, { deleted: await projects.removeAll(req.user.id) }, 'All projects deleted'))

export const saveBrief = asyncHandler(async (req, res) =>
  ok(res, { project: await projects.saveBrief(req.user.id, req.params.id, req.body) }, 'Brief saved'))

export const setResolved = asyncHandler(async (req, res) =>
  ok(res, { project: await projects.setResolved(req.user.id, req.params.id, req.params.itemId, req.body.resolved) }, 'Question updated'))
