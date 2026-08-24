/**
 * Inserts `entry` after the note's first block.
 *
 * Apple Notes derives a note's displayed title from the first line of its body,
 * so inserting at position zero silently renames the note. Skipping the first
 * block keeps the title intact and still puts new entries at the top.
 */
export function prependToBody(body: string, entry: string): string {
  const firstBlock = body.match(/^\s*(<div>[\s\S]*?<\/div>|<h1>[\s\S]*?<\/h1>)/i);
  if (firstBlock) {
    return body.slice(0, firstBlock[0].length) + entry + body.slice(firstBlock[0].length);
  }
  return entry + body;
}

/** Appends `entry` to the end of a note body. */
export function appendToBody(body: string, entry: string): string {
  return body + entry;
}
