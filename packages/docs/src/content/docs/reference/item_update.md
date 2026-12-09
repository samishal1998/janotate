---
title: item_update
---
Revise an open item. Omit reply to correct an unanswered item with no discussion. After an answer, skip or comment, include a reply explaining the revision. The previous body remains in the thread.

```json
{
  "name": "item_update",
  "arguments": {
    "review_id": "$review_id",
    "item_id": "$item_id",
    "patch": {
      "title": "Revised question"
    },
    "reply": "Updated following your comment."
  }
}
```
