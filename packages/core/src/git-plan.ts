import { z } from 'zod'

// A bounded fork with one common ancestor and branch-exclusive linear stacks.
const sha = z.string().regex(/^(?:[0-9a-f]{40}|[0-9a-f]{64})$/)
const ref = z
  .string()
  .max(255)
  .regex(/^refs\/heads\/.+/)
  .refine(
    (s) =>
      !Array.from(s).some(
        (c) =>
          c.charCodeAt(0) <= 32 ||
          c.charCodeAt(0) === 127 ||
          '~^:?*[\\'.includes(c),
      ) &&
      !s.includes('..') &&
      !s.includes('@{') &&
      !s.endsWith('.') &&
      s
        .split('/')
        .every(
          (part) => part && !part.startsWith('.') && !part.endsWith('.lock'),
        ),
  )
const title = z.string().trim().min(1).max(240)
const nodeId = z.union([sha, z.string().regex(/^plan:[1-9]\d{0,2}$/)])
const commit = z.object({ id: sha, subject: title })
export const historySnapshot = z
  .object({
    base: sha,
    branches: z
      .array(
        z.object({
          ref,
          parent: ref.optional(),
          commits: z.array(commit).max(120),
        }),
      )
      .min(1)
      .max(24),
  })
  .refine(({ base, branches }) => {
    const ids = [base, ...branches.flatMap((b) => b.commits.map((c) => c.id))]
    return (
      new Set(branches.map((b) => b.ref)).size === branches.length &&
      branches.every((b) =>
        validParent(
          new Map(branches.map((row) => [row.ref, row.parent ?? null])),
          b.ref,
          b.parent ?? null,
        ),
      ) &&
      new Set(ids).size === ids.length &&
      ids.every((id) => id.length === base.length)
    )
  }, 'Supply unique branch refs and branch-exclusive commits of the same hash format')
const destination = { to: ref, before: nodeId.nullable() }
const existing = { ...destination, from: ref, source: nodeId }
const operation = z.discriminatedUnion('action', [
  z.object({
    action: z.literal('move_branch'),
    branch: ref,
    onto: ref.nullable(),
  }),
  z.object({ action: z.literal('add'), ...destination, subject: title }),
  z.object({ action: z.literal('move'), ...existing }),
  z.object({ action: z.literal('copy'), ...existing }),
  z.object({ action: z.literal('cherry_pick'), ...existing, source: sha }),
])
export const historyAnswer = z.object({
  format: z.literal('git_plan_v1'),
  base_revision: z.number().int().positive(),
  operations: z.array(operation).max(200),
})
export type GitPlan = z.infer<typeof historyAnswer>
export type GitOperation = z.infer<typeof operation>
export type Snapshot = z.infer<typeof historySnapshot>
function validParent(
  parents: Map<string, string | null>,
  branch: string,
  onto: string | null,
) {
  const seen = new Set([branch])
  while (onto !== null) {
    if (!parents.has(onto) || seen.has(onto)) return false
    seen.add(onto)
    onto = parents.get(onto)
  }
  return true
}

export function originalTips(snapshot: Snapshot) {
  const branches = new Map(snapshot.branches.map((b) => [b.ref, b]))
  function tip(ref: string): string {
    const b = branches.get(ref)
    return b.commits.at(-1)?.id ?? (b.parent ? tip(b.parent) : snapshot.base)
  }
  return Object.fromEntries(snapshot.branches.map((b) => [b.ref, tip(b.ref)]))
}

export function historyTree(snapshot: Snapshot, operations: GitOperation[]) {
  const lanes = new Map(snapshot.branches.map((b) => [b.ref, [...b.commits]]))
  const parents = new Map(
    snapshot.branches.map((b) => [b.ref, b.parent ?? null]),
  )
  for (const [index, op] of operations.entries()) {
    if (op.action === 'move_branch') {
      if (!parents.has(op.branch) || !validParent(parents, op.branch, op.onto))
        throw Error('Choose a parent outside the moving branch stack.')
      if (parents.get(op.branch) === op.onto)
        throw Error('This branch already has that parent.')
      parents.set(op.branch, op.onto)
      continue
    }
    const target = lanes.get(op.to)
    if (!target) throw Error('Unknown destination branch')
    let row = { id: 'plan:' + (index + 1), subject: '' }
    if (op.action === 'add') row.subject = op.subject
    else {
      const lane = lanes.get(op.from)
      const position = lane?.findIndex((c) => c.id === op.source) ?? -1
      if (position < 0) throw Error('Commit is no longer on the source branch')
      const original = lane[position]
      if (op.action === 'move') {
        if (
          op.from === op.to &&
          (op.before === original.id ||
            op.before === (lane[position + 1]?.id ?? null))
        )
          throw Error('Choose a different position')
        row = lane.splice(position, 1)[0]
      } else {
        if (op.action === 'cherry_pick' && op.from === op.to)
          throw Error('Choose another branch to cherry-pick onto')
        row.subject = original.subject
      }
    }
    const position =
      op.before === null
        ? target.length
        : target.findIndex((c) => c.id === op.before)
    if (position < 0) throw Error('Unknown insertion point')
    target.splice(position, 0, row)
  }
  return { lanes, parents }
}
export function replayHistory(snapshot: Snapshot, operations: GitOperation[]) {
  return historyTree(snapshot, operations).lanes
}
