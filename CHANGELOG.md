# Notes Templater Changelog

## [Initial Version] - 2026-08-24

- Quick Capture command with a text argument, for binding to a hotkey
- Full form command with note, folder, template, prepend/append and a live preview
- Template manager with create, edit, delete and a Quick Capture default
- Token engine: `{{text}}`, `{{note}}`, `{{clipboard}}`, `{{date}}`, `{{time}}`, `{{datetime}}`,
  each date token accepting a Unicode/`date-fns` pattern
- Token values are HTML-escaped on insertion; templates may opt into inline HTML
- Prepend inserts below the note's first line so the note title is preserved
