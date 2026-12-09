import { z } from 'zod'

const body = z.string().min(1).max(100000)
const cell = z.string().max(4000)
const table = z
  .object({
    type: z.literal('table'),
    columns: z.array(cell.min(1)).min(1).max(24),
    rows: z.array(z.array(cell).max(24)).max(200),
  })
  .refine(
    (t) => t.rows.every((row) => row.length === t.columns.length),
    'Each row must match the column count',
  )

export const contentBlocks = z
  .array(
    z.discriminatedUnion('type', [
      z.object({ type: z.literal('markdown'), text: body }),
      z.object({
        type: z.literal('code'),
        code: body,
        language: z.string().max(60).optional(),
      }),
      z.object({ type: z.literal('diff'), patch: body }),
      table,
    ]),
  )
  .min(1)
  .max(64)
  .describe(
    'Ordered evidence blocks. Use markdown for headings and lists, table for comparisons, and code or diff for exact source.',
  )
export type ContentBlock = z.infer<typeof contentBlocks>[number]

export function contentSummary(blocks: ContentBlock[] = []): string {
  return blocks
    .map((block) => {
      switch (block.type) {
        case 'markdown':
          return block.text
        case 'table':
          return [block.columns, ...block.rows]
            .map((row) => row.join(', '))
            .join('\n')
        case 'code':
          return block.code
        case 'diff':
          return block.patch
      }
    })
    .join('\n\n')
}
