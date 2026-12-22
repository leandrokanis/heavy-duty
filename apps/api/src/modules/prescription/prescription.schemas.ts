import { z } from '@hono/zod-openapi'

// Plain optional fields so the service refuses a missing or invalid value with its domain error.
export const SetOneRepMaxInputSchema = z.object({
  exerciseSlug: z.string().optional().openapi({ example: 'agachamento-livre' }),
  oneRepMaxG: z.number().optional().openapi({ example: 140000 }),
})

export const OneRepMaxSourceSchema = z.enum(['informed', 'sets']).openapi('OneRepMaxSource')

export const OneRepMaxSchema = z
  .object({
    exerciseSlug: z.string().openapi({ example: 'agachamento-livre' }),
    oneRepMaxG: z.number().int().nullable().openapi({ example: 140000 }),
    source: OneRepMaxSourceSchema,
    informedOneRepMaxG: z.number().int().nullable().openapi({ example: 140000 }),
    informedAt: z.string().nullable().openapi({ example: '2026-12-21T10:00:00.000Z' }),
  })
  .openapi('OneRepMax')

export const WorkSetInputSchema = z
  .object({
    performedAt: z.string().openapi({ example: '2026-12-18T19:05:00.000Z' }),
    loadG: z.number().int().openapi({ example: 100000 }),
    reps: z.number().int().openapi({ example: 5 }),
    rpeTenths: z.number().int().nullable().openapi({ example: null }),
  })
  .openapi('WorkSetInput')

export const OneRepMaxInputSchema = z
  .object({
    informedG: z.number().int().nullable().openapi({ example: 140000 }),
    workSets: z.array(WorkSetInputSchema),
  })
  .openapi('OneRepMaxInput')

export type SetOneRepMaxInput = z.infer<typeof SetOneRepMaxInputSchema>
export type OneRepMax = z.infer<typeof OneRepMaxSchema>
