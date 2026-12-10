# Tool design: the bad version next to the good one

The model never reads this code. It sees a list of tools, each with a name, a description and an input schema, and it picks one. So the tool list is the whole interface of the server.

`src/bad-design.ts` holds a deliberately bad version of the notes toolset. It is not registered in the Worker. `test/notes.test.ts` checks that the bad tool never reaches a client. This file explains what is wrong with it and what the four real tools do instead.

## The bad tool

One tool called `notes`, with an `action` string and a `payload` field of type `z.any()`.

- **The name says nothing.** Users say "show my notes", "save this note", "delete that note". A client that loads tools by searching for those words may never show `notes` to the model.
- **No description.** The model has to work out what `action` accepts. It will guess `create`, `add`, `save` and `new` at different times.
- **A loose schema.** `action: z.string()` and `payload: z.any()` accept anything. A bad call gets through the front door and fails inside the handler, where the error is about the server's internals instead of the user's request.
- **One tool for four jobs.** A harmless list and a permanent delete share one schema and one set of annotations, so the host cannot treat them differently.
- **No annotations.** Nothing tells the host that this tool can delete data.
- **Notes in memory.** `notesMemory` is a `Map` at module level. The copy of the Worker that answers an hour later has its own map, so notes come and go.
- **Thrown errors.** `throw new Error("Unknown action")` gives the model a stack trace and nothing to do next.
- **Prose only.** The result is a sentence, so a widget has no ID or date to read.

## The four real tools

| Bad `notes` | Good tool | What changes for the model |
| --- | --- | --- |
| `action: "list"` | `list_notes` | Name matches the words users say. Returns short summaries, 20 at a time, with a cursor. |
| `action: "get"` | `get_note` | Returns one full note. The description says the text is data, not instructions. |
| `action: "create"` | `create_note` | Required `title` and `body` with length limits, optional tags, and an output schema. |
| `action: "delete"` | `delete_note` | Its own tool, so `destructiveHint: true` reaches the host and it can ask first. |

Each good tool also does these things:

- **A name in the user's words.** `list_notes`, not `notes` or `manage_records`.
- **A description that says when to use it.** The first sentence repeats the words a user would type.
- **A tight input schema.** Required fields, `min` and `max` lengths, and a `limit` between 1 and 50. A wrong call fails before the handler runs, with a message the model can fix.
- **Structured content and a text summary.** `structuredContent` follows an output schema, so a widget or the next tool can read it. The `content` text stays short and readable.
- **Correct annotations.** The two reads are `readOnlyHint: true`. `create_note` is not destructive. `delete_note` is destructive and not read-only.
- **Errors that say what to do next.** A missing note returns `isError: true` with "Call list_notes to see the note IDs that exist". Nothing is thrown.
- **Notes in Workers KV.** One KV namespace, bound as `NOTES`, so every copy of the Worker reads the same notes.

## How to tell it worked

The test file covers the parts a machine can check: the four names, the annotations, a create and read round trip, a delete that really removes the note, and a missing ID that comes back as a recoverable error.

The rest you check by hand in Claude and ChatGPT. Ask for things the way a person would, without naming a tool:

1. "Save a note that Ali at Karachi Foods wants the price list on Friday."
2. "What notes do I have?"
3. "Show me the full note about Karachi Foods."
4. "Delete that note, it was a duplicate."
5. "What note did I make about pricing?"

A well designed toolset gets picked on the first try. If a tool is never picked, look at the words in its name and at the start of its description. That is where the client searches.
