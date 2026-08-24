# Notes Templater

Append or prepend **templated** text to an Apple Note from Raycast.

Where the built-in Apple Notes extension's _Add Text to Note_ drops your raw text at the
bottom of a note, this one runs the text through a template first — so every entry lands
with the timestamp, prefix and formatting you decided on once.

## Commands

| Command                        | Mode    | What it does                                                                                                             |
| ------------------------------ | ------- | ------------------------------------------------------------------------------------------------------------------------ |
| **Quick Capture to Note**      | no-view | Takes one text argument, renders it with your default template, appends to your default note. Bind a hotkey to this one. |
| **Add Templated Text to Note** | view    | Full form: pick note, folder, template, multi-line text, top/bottom, with a live preview.                                |
| **Manage Note Templates**      | view    | Create, edit, delete templates. Mark one as the Quick Capture default.                                                   |

## Templates and tokens

A template is plain text with `{{tokens}}` in it. For example:

```
<b>{{date:MMM d, yyyy 'at' h:mm a}}</b>
{{text}}
```

produces

> **Aug 24, 2026 at 3:04 PM**
> Whatever you typed

| Token              | Meaning                                   |
| ------------------ | ----------------------------------------- |
| `{{text}}`         | The text you typed in the prompt          |
| `{{date}}`         | Date, default `yyyy-MM-dd`                |
| `{{date:PATTERN}}` | Date in a specific pattern                |
| `{{time}}`         | Time, default `HH:mm`                     |
| `{{time:PATTERN}}` | Time in a specific pattern                |
| `{{datetime}}`     | Date and time, default `yyyy-MM-dd HH:mm` |
| `{{note}}`         | Title of the note being written to        |
| `{{clipboard}}`    | Current clipboard contents                |

Token names are case-insensitive and tolerate inner whitespace (`{{ Text }}` works).

### Date patterns

Patterns use **Unicode / `date-fns`** syntax, not `strftime`:

|                   |                                  |
| ----------------- | -------------------------------- |
| `yyyy` `yy`       | year                             |
| `MMMM` `MMM` `MM` | month name / short name / number |
| `dd` `d`          | day of month                     |
| `EEEE` `EEE`      | weekday name / short name        |
| `HH` `H`          | hour, 24-hour                    |
| `hh` `h`          | hour, 12-hour                    |
| `mm`              | minute                           |
| `a`               | AM/PM                            |

Wrap literal words in single quotes so they aren't read as pattern letters:
`{{date:EEEE 'the' d}}` → `Monday the 24`.

> **The one real trap:** `YYYY` is the ISO _week-numbering_ year and `DD` is the _day of
> the year_. They are almost never what you want, and they diverge from `yyyy`/`dd` only
> a few days a year — which is exactly what makes the bug hard to spot. The extension
> rejects both with a message telling you to use lowercase.

### HTML in templates

Apple Notes stores note bodies as HTML, so templates may contain inline tags like
`<b>`, `<i>` and `<a href>`. Turn this off in preferences if you'd rather templates be
literal text.

Substituted **token values are always escaped**, whether or not HTML is allowed. A quote
containing `<script>` or `&` is inserted as visible text and can never inject markup into
your note.

Keep hand-written HTML _inline_. Newlines in a template already become separate blocks,
so adding your own `<div>` or `<p>` nests blocks and Notes renders it oddly.

## Behaviour worth knowing

- **The note is created if it doesn't exist**, in your default Notes account, with the
  note title as an `<h1>` first line.
- **"Add at the top" inserts below the first line, not above it.** Notes derives a note's
  displayed title from its first line, so a true prepend would silently rename the note
  every time you captured something.
- **Folders** are looked up in the default account and created if missing. Blank means the
  account root.
- The first run triggers a macOS **Automation** permission prompt for Notes. Approve it.
- Unlike the official Apple Notes extension, this one never reads `NoteStore.sqlite`, so
  it does **not** need Full Disk Access. The trade-off is that it talks to Notes over
  AppleScript, which is slower on large libraries.

## Development

```bash
npm install
npm run dev        # loads the extension into Raycast
npm run typecheck
npm run lint
```

`npm run dev` requires macOS with Raycast installed.

## License

MIT
