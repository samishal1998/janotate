---
title: Git history
---

Use `git_history` when the reviewer needs to arrange commits before an agent changes a repository. Provide a common base SHA and branch-exclusive stacks ordered oldest first. Use full local branch refs and full commit hashes. Each branch can set `parent` to another full ref to model a stack on that branch’s tip. Empty branches inherit their parent’s tip. Supply linear, branch-exclusive segments. Merge commits and forks from the interior of a segment are outside this model.

Switch between **Branches** (one node per branch) and **Commits** (one node per commit with branch labels at the tips). A **Branch head** badge marks each tip in Commits. The commit title acts on that single commit. The separate **Branch** handle selects the whole stack. After an edit, switch between **Original** and **Planned** to compare ancestry and tip positions. Select a label to inspect the branch’s own commits. Drag that label onto another label in either view, or select it and choose **Stack here**. Moving a branch rebases its entire stack, carrying its descendants. Use **Move to shared base** to detach a stack.

**Move** transfers or reorders a commit. **Copy** duplicates an existing or planned commit while retaining its source. **Cherry-pick** requests a replay of an existing commit onto a different branch. **Add** inserts a new commit subject. Drop on a commit to insert before it, or drop at the branch tip to append. Keyboard users can select a source and activate a placement button. Undo removes the last operation.

On submission, read `value.format = git_plan_v1`, `base_revision`, `base`, `expected_tips` and the ordered `operations`. A whole-branch move is `{"action":"move_branch","branch":"refs/heads/topic","onto":"refs/heads/main"}`. A null `onto` means the shared base. Each commit operation names the full destination ref (`to`) and insertion point (`before`, null for the tip). Existing sources carry `from` and `source`. Add, copy and cherry-pick produce `plan:N` where N is the one-based operation index. Move retains the logical ID even if the eventual Git rewrite changes its SHA. An empty operations list accepts the original layout.

Before applying a submitted plan, compare every expected tip with the repository and resolve any drift with the reviewer. Determine the contents of proposed new commits with the reviewer. Janotate records intent and never writes refs.

```json
{
  "name": "review_open",
  "arguments": {
    "title": "Search release \u00b7 branch rehearsal",
    "items": [
      {
        "kind": "git_history",
        "title": "Prepare the search release",
        "context": "Move tracing to observability, cherry-pick the timeout fix onto search, then add a commit describing the rollout. This example uses a fictional repository.",
        "snapshot": {
          "base": "1405df66cbe219b0bf6355bc3d60361a8376b6b4",
          "branches": [
            {
              "ref": "refs/heads/feature/search",
              "commits": [
                {
                  "id": "2f2421252390318b1cb9255c4a6b5c4fc9c4d35b",
                  "subject": "Index document titles"
                },
                {
                  "id": "3155a9fe8124f1f1f448bc2f19a5d06a48aecb79",
                  "subject": "Expose search endpoint"
                },
                {
                  "id": "46e9f413ea031cf5692eaabea105b0cd8cafcdb9",
                  "subject": "Trace slow queries"
                }
              ]
            },
            {
              "ref": "refs/heads/release/maintenance",
              "commits": [
                {
                  "id": "6b98cc8b3e9142561019af554715d0a7308f53fa",
                  "subject": "Correct timeout units"
                }
              ]
            },
            {
              "ref": "refs/heads/observability",
              "commits": []
            }
          ]
        }
      }
    ]
  }
}
```
