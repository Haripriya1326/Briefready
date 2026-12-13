import * as ai from '../services/ai.service.js'
import asyncHandler from '../utils/asyncHandler.js'
import { ok } from '../utils/response.js'

export const generate = asyncHandler(async (req, res) => {
  const result = await ai.generate(req.user.id, req.params.id, req.params.feature, req.body)
  ok(res, { result }, `${result.label} generated`)
})

export const listAll = asyncHandler(async (req, res) =>
  ok(res, { results: await ai.listForProject(req.user.id, req.params.id) }))

export const getOne = asyncHandler(async (req, res) =>
  ok(res, { result: await ai.getSaved(req.user.id, req.params.id, req.params.feature) }))
