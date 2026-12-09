import { historyAnswer } from './git-plan.ts'
import { contentBlocks } from './content.ts'
import { payloads, walkthroughTargetsExist } from './catalog.ts'
import { z } from 'zod'
const text = z.string().trim().min(1).max(10000)
const authoring = {
  guide: text.optional(),
  content: contentBlocks.optional(),
  context: text.optional(),
  group: z.string().trim().min(1).max(120).optional(),
  key: z
    .string()
    .regex(/^[a-z][a-z0-9_-]{0,63}$/)
    .optional(),
}
const option = z.object({
  id: text,
  label: text,
  tradeoffs: text.optional(),
  content: contentBlocks.optional(),
  recommended: z.boolean().optional(),
})
export const decision = z
  .object({
    ...authoring,
    prompt: text.optional(),
    kind: z.literal('decision'),
    tags: z.array(text).max(32).optional(),
    title: text,
    options: z
      .array(
        option.refine(
          (o) => !!(o.tradeoffs || o.content),
          'Provide tradeoffs or content',
        ),
      )
      .min(1)
      .max(100),
    status: z.enum(['asked', 'defaulted']).optional(),
    default: text.optional(),
    allow_other: z.boolean().default(true),
    source: z
      .object({
        by: z.enum(['user', 'agent']),
        basis: z.enum(['stated', 'inferred', 'unverified']).optional(),
      })
      .optional(),
    evidence: z
      .array(
        z.object({
          label: text,
          url: z.url({ protocol: /^https?$/ }).optional(),
        }),
      )
      .optional(),
  })
  .refine(
    (i) =>
      new Set(i.options.map((o) => o.id)).size === i.options.length &&
      i.options.filter((o) => o.recommended).length <= 1,
    {
      path: ['options'],
      message: 'Options need distinct ids and at most one recommendation',
    },
  )
const fields = {
  ...authoring,
  title: text,
  source: decision.shape.source,
  evidence: decision.shape.evidence,
}
const claim = z.object({
  ...fields,
  kind: z.literal('claim'),
  claims: z
    .array(z.object({ id: text, label: text, evidence: text.optional() }))
    .min(1),
})
const defaults = z.object({
  ...fields,
  kind: z.literal('defaults'),
  defaults: z.array(z.object({ id: text, label: text, value: text })).min(1),
})
const resource = z.url({ protocol: /^https$/ }).refine((s) => {
  const u = new URL(s)
  return (
    !u.username &&
    !u.password &&
    !u.hash &&
    !u.search &&
    !u.pathname.endsWith('/') &&
    !/[\s;'*]/.test(s)
  )
}, 'Use an exact HTTPS asset URL')
const html = z.object({
  ...fields,
  kind: z.literal('html'),
  display_only: z.literal(false).optional(),
  assets: z
    .object({
      scripts: z.array(resource).max(10).optional(),
      styles: z.array(resource).max(10).optional(),
      images: z.array(resource).max(10).optional(),
    })
    .optional(),
  html: z.string().max(200000),
  expects: z
    .object({
      type: z.literal('object'),
      properties: z.record(z.string(), z.unknown()),
    })
    .passthrough(),
})
const displayHtml = z.object({
  ...fields,
  kind: z.literal('html'),
  display_only: z.literal(true),
  html: z.string().max(200000),
  expects: z.never().optional(),
  assets: z.never().optional(),
})
const catalog = Object.entries(payloads).map(([kind, shape]) => {
  const schema = z.object({ ...fields, kind: z.literal(kind), ...shape })
  return kind === 'diagram'
    ? schema.refine(
        (version) => 'spec' in version && walkthroughTargetsExist(version),
        {
          path: ['walkthrough'],
          message: 'Walkthrough targets must exist in the base diagram',
        },
      )
    : schema
})
export const itemSchema = z.union([
  decision,
  claim,
  defaults,
  html,
  displayHtml,
  ...catalog,
])
export const tools = {
  decisions_query: z.object({
    text: z.string().max(1000).default(''),
    kinds: z.array(text).default([]),
    tags: z.array(text).max(32).default([]),
    limit: z.number().int().min(1).max(100).default(20),
  }),
  discussion_reply: z.object({
    review_id: z.uuid(),
    item_id: z.uuid(),
    parent_id: z.uuid(),
    reply: text,
  }),
  item_update: z.object({
    review_id: z.uuid(),
    item_id: z.uuid(),
    patch: z.record(z.string(), z.unknown()),
    reply: text.optional(),
    parent_id: z.uuid().optional(),
  }),
  review_open: z.object({
    title: text,
    items: z
      .array(itemSchema)
      .min(1)
      .max(100)
      .refine((items) => {
        const keys = items.flatMap((item) => (item.key ? [item.key] : []))
        return new Set(keys).size === keys.length
      }, 'Item keys must be unique'),
    mode: z.enum(['workspace', 'session']).optional(),
    ttl_hours: z.number().positive().max(87600).optional(),
  }),
  review_close: z.object({ review_id: z.uuid() }),
  review_get: z.object({ review_id: z.uuid() }),
  review_status: z.object({ review_id: z.uuid() }),
  review_wait: z.object({
    review_id: z.uuid(),
    after_comment: z.number().int().nonnegative().optional(),
    wait_seconds: z.number().int().min(1).max(45).default(45),
  }),
}
export const submission = z.record(
  z.uuid(),
  z.union([
    historyAnswer,
    z.object({ option: text }),
    z.object({ other: text }),
    z.object({ code: z.string().max(100000) }),
    z.object({
      format: z.literal('unified_diff'),
      patch: z.string().max(500000),
      base_revision: z.int().positive(),
    }),
    z.object({ values: z.record(text, text) }),
  ]),
)
export const anchor = z.discriminatedUnion('type', [
  z.object({ type: z.literal('item') }),
  z.object({
    type: z.literal('node'),
    path: text,
    ledger_id: z
      .string()
      .regex(/^[a-f0-9]{12}$/)
      .optional(),
  }),
  z.object({
    type: z.literal('text'),
    ledger_id: z
      .string()
      .regex(/^[a-f0-9]{12}$/)
      .optional(),
    section_id: text.optional(),
    start: z.number().int().nonnegative().optional(),
    exact: z.string().min(1).max(10000),
    prefix: z.string(),
    suffix: z.string(),
  }),
])
export const commentInput = z.object({
  body: text,
  anchor,
  parent_id: z.uuid().optional(),
})

export type ItemInput = z.infer<typeof itemSchema>
