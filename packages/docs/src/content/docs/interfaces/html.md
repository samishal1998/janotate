---
title: HTML form
---
Supply a fragment with a form posting to its current URL. The separate-origin sandbox permits scripts and forms. Its submission URL expires after one accepted answer. Form fields are strings. Scripted forms can post JSON to the same URL. Declare the accepted fields in an object schema. The parent displays validation errors and acceptance.

<img alt="A filled editor preference in the sandboxed HTML form" src="../../screenshots/html.png" />

```json
{
  "name": "review_open",
  "arguments": {
    "title": "Editor preferences",
    "items": [
      {
        "kind": "html",
        "title": "Set the shift editor",
        "html": "<form method='post'><h3>Shift editor</h3><p>Choose the editor used to open exported notes.</p><label>Name <input name='editor' required></label> <button>Save</button></form>",
        "expects": {
          "type": "object",
          "properties": {
            "editor": {
              "type": "string",
              "minLength": 1
            }
          },
          "required": [
            "editor"
          ]
        }
      }
    ]
  }
}
```


The optional assets object accepts lists named scripts, styles and images. List only the exact HTTPS resources the form needs. By default the frame can fetch only its own submission URL. Use postMessage with type resize and a numeric height to fit the frame, or type submit to ask the parent to refresh its status. The server determines whether the submission was accepted.

The policy restricts subresource requests, form targets and top-level navigation. Browsers can allow a sandboxed document to navigate its own frame. A web iframe alone does not guarantee network isolation for arbitrary hostile JavaScript.

For a read-only passage, set `display_only` to true and provide `html` without `expects` or assets. Janotate renders text, paragraphs, headings, lists, links and code as inert elements that support passage comments. Scripts, forms and embedded media are omitted. Interactive forms continue to use the sandbox.
