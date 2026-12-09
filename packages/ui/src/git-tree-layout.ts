import type { historyTree } from '../../core/src/git-plan'
type Tree = ReturnType<typeof historyTree>
export type GraphRow = {
  id: string
  parent: string | null
  ref: string | null
  subject: string
  lane: number
  refs: string[]
}
export function gitTreeRows(tree: Tree, base: string, branchesOnly: boolean) {
  const rows: GraphRow[] = [
    {
      id: base,
      parent: null,
      ref: null,
      subject: 'Shared base',
      lane: 0,
      refs: [],
    },
  ]
  const byId = new Map(rows.map((row) => [row.id, row]))
  const refs = [...tree.lanes.keys()]
  function visit(parentRef: string | null, parentId: string) {
    for (const ref of refs.filter((r) => tree.parents.get(r) === parentRef)) {
      let tip = parentId
      const lane = refs.indexOf(ref) + 1
      const nodes = branchesOnly
        ? [{ id: ref, subject: ref.slice(11) }]
        : tree.lanes.get(ref)
      for (const node of nodes) {
        const row = { ...node, ref, parent: tip, lane, refs: [] }
        rows.push(row)
        byId.set(row.id, row)
        tip = row.id
      }
      byId.get(tip).refs.push(ref)
      visit(ref, tip)
    }
  }
  visit(null, base)
  return rows.reverse()
}

// Rows arrive children first. Center each parent over the span of its children.
export function branchCanvas(rows: GraphRow[]) {
  const spans = new Map<string, { first: number; last: number }>()
  const points = new Map<string, { x: number; y: number }>()
  let leaves = 0
  let width = 0
  for (const row of rows) {
    if (!spans.has(row.id)) {
      spans.set(row.id, { first: leaves, last: leaves })
      leaves++
    }
    const span = spans.get(row.id)!
    if (row.parent) {
      const parent = spans.get(row.parent)
      spans.set(row.parent, {
        first: Math.min(span.first, parent?.first ?? span.first),
        last: Math.max(span.last, parent?.last ?? span.last),
      })
    }
  }
  for (const row of [...rows].reverse()) {
    const span = spans.get(row.id)!
    const x = row.parent ? points.get(row.parent)!.x + 194 : 16
    points.set(row.id, { x, y: 38 + (span.first + span.last) * 44 })
    width = Math.max(width, x + 190)
  }
  return { points, width, height: leaves * 88 + 12 }
}
