# Notes Templater

Add templated text to an Apple Note from Raycast.

The extension puts your text into a template first. Each entry then gets the timestamp, the prefix, and the format that you set one time. The built-in Apple Notes extension adds only your raw text to the end of a note.

## Install from GitHub

Use these steps to install the extension as a developer extension. You do not need a Raycast Store account.

1. Install Raycast on macOS.
2. Install Node.js.
3. Clone the repository:
   ```bash
   git clone https://github.com/derekc00/notes-templater.git
   cd notes-templater
   ```
4. Install the dependencies and start the extension:
   ```bash
   npm install
   npm run dev
   ```

The extension then appears in Raycast. The `npm run dev` command must run while you use the extension. To stop the command, press `Ctrl+C`.

## Commands

| Command                        | Mode    | Function                                                                                                          |
| ------------------------------ | ------- | ---------------------------------------------------------------------------------------------------------------- |
| **Quick Capture to Note**      | no-view | The command takes one text argument. It renders the text with your default template. It adds the result to your default note. Assign a hotkey to this command. |
| **Add Templated Text to Note** | view    | The command shows a form. Select the note, the folder, the template, and the position. Type the text. See a live preview. |
| **Manage Note Templates**      | view    | Create, edit, and delete templates. Set one template as the Quick Capture default.                               |

## Select the note

The **Add Templated Text to Note** command has these controls for the note:

- **Select a note from the dropdown.** The dropdown shows the notes in the selected folder.
- **Make a new note.** Select **Create new note…** in the dropdown. A new field appears. Type the title of the new note. The extension creates the note when you submit the form.
- **The extension remembers the last note that you wrote to.** The dropdown opens to that note the next time.
  1. If the last note does not exist, the dropdown opens to the default note.
  2. If the default note does not exist, the dropdown shows **Create new note…**.
- **The cursor starts in the Text field.** Type the text immediately. You do not have to click or press Tab.

## Templates and tokens

A template is plain text with `{{tokens}}` in it. For example:

```
<b>{{date:MMM d, yyyy 'at' h:mm a}}</b>
{{text}}
```

The template makes this result:

> **Aug 24, 2026 at 3:04 PM**
> Whatever you typed

| Token              | Function                                   |
| ------------------ | ------------------------------------------ |
| `{{text}}`         | The text that you type in the prompt       |
| `{{date}}`         | The date. The default is `yyyy-MM-dd`.     |
| `{{date:PATTERN}}` | The date in a specified pattern            |
| `{{time}}`         | The time. The default is `HH:mm`.          |
| `{{time:PATTERN}}` | The time in a specified pattern            |
| `{{datetime}}`     | The date and the time. The default is `yyyy-MM-dd HH:mm`. |
| `{{note}}`         | The title of the note                      |
| `{{clipboard}}`    | The current contents of the clipboard      |

Token names are not case-sensitive. Token names allow inner spaces. For example, `{{ Text }}` is correct.

### Date patterns

Patterns use **Unicode** syntax from `date-fns`. Patterns do not use `strftime`.

|                   |                                      |
| ----------------- | ------------------------------------ |
| `yyyy` `yy`       | The year                             |
| `MMMM` `MMM` `MM` | The month name, short name, or number |
| `dd` `d`          | The day of the month                 |
| `EEEE` `EEE`      | The weekday name or short name       |
| `HH` `H`          | The hour, in 24-hour format          |
| `hh` `h`          | The hour, in 12-hour format          |
| `mm`              | The minute                           |
| `a`               | AM or PM                             |

Put literal words in single quotes. Then the extension does not read the words as pattern letters. For example, `{{date:EEEE 'the' d}}` makes `Monday the 24`.

> **Caution:** Do not use `YYYY` or `DD`. `YYYY` is the ISO week-numbering year. `DD` is the day of the year. These values are almost never correct. These values are different from `yyyy` and `dd` on only a few days each year. This makes the error difficult to find. The extension rejects both patterns. It shows a message that tells you to use lowercase letters.

### HTML in templates

Apple Notes stores note bodies as HTML. Thus a template can contain inline tags such as `<b>`, `<i>`, and `<a href>`. To make templates use literal text, turn off this option in the preferences.

The extension always escapes the token values. This is true when HTML is on and when HTML is off. A quote that contains `<script>` or `&` becomes visible text. The quote can never add markup to your note.

Keep hand-written HTML _inline_. A newline in a template becomes a separate block. If you add a `<div>` tag or a `<p>` tag, the blocks nest and Notes shows them incorrectly.

## Important behavior

- **The extension creates the note if the note does not exist.** The extension uses your default Notes account. The extension puts the note title on the first line as an `<h1>` heading.
- **"Add at the top" puts the text below the first line. It does not put the text above the first line.** Notes uses the first line of a note as the title. A true prepend renames the note each time that you capture text.
- **The extension looks for the folder in the default account. The extension creates the folder if the folder does not exist.** A blank folder means the account root.
- **Approve the macOS Automation permission.** macOS shows this prompt for Notes on the first run.
- **The extension does not need Full Disk Access.** The official Apple Notes extension reads `NoteStore.sqlite`, but this extension does not. This extension uses AppleScript to talk to Notes. AppleScript is slower on large libraries.

## Development

```bash
npm install
npm run dev        # This loads the extension into Raycast.
npm run typecheck
npm run lint
```

The `npm run dev` command needs macOS with Raycast installed.

## License

MIT
