import { runAppleScript } from "@raycast/utils";

import { appendToBody, prependToBody } from "./body";

/**
 * Every AppleScript here is passed its inputs through `argv` rather than string
 * interpolation. Apple Note bodies contain quotes, backslashes and newlines, and
 * building a script by concatenation corrupts them.
 *
 * Notes.app can be slow to wake up and index, so reads and writes get 30s.
 */
const TIMEOUT = { timeout: 30_000 } as const;

const FIND_OR_CREATE = `
on run argv
  set noteTitle to item 1 of argv
  set folderName to item 2 of argv
  tell application "Notes"
    set acct to default account
    if folderName is "" then
      set targetContainer to acct
    else
      if not (exists folder folderName of acct) then
        tell acct to make new folder with properties {name:folderName}
      end if
      set targetContainer to folder folderName of acct
    end if
    set matches to (every note of targetContainer whose name is noteTitle)
    if (count of matches) is 0 then
      tell targetContainer
        set theNote to make new note with properties {name:noteTitle, body:"<div><h1>" & noteTitle & "</h1></div>"}
      end tell
    else
      set theNote to item 1 of matches
    end if
    return id of theNote
  end tell
end run
`;

const GET_BODY = `
on run argv
  tell application "Notes"
    return body of note id (item 1 of argv)
  end tell
end run
`;

const SET_BODY = `
on run argv
  tell application "Notes"
    set body of note id (item 1 of argv) to (item 2 of argv)
  end tell
end run
`;

const LIST_NOTES = `
on run argv
  set folderName to item 1 of argv
  tell application "Notes"
    set acct to default account
    if folderName is "" then
      set targetContainer to acct
    else
      if not (exists folder folderName of acct) then return ""
      set targetContainer to folder folderName of acct
    end if
    set titles to name of every note of targetContainer
    set AppleScript's text item delimiters to linefeed
    set out to titles as text
    set AppleScript's text item delimiters to ""
    return out
  end tell
end run
`;

export async function findOrCreateNote(title: string, folder: string): Promise<string> {
  return runAppleScript(FIND_OR_CREATE, [title, folder], TIMEOUT);
}

export async function getNoteBody(id: string): Promise<string> {
  return runAppleScript(GET_BODY, [id], TIMEOUT);
}

export async function setNoteBody(id: string, body: string): Promise<void> {
  await runAppleScript(SET_BODY, [id, body], TIMEOUT);
}

export async function listNoteTitles(folder: string): Promise<string[]> {
  const raw = await runAppleScript(LIST_NOTES, [folder], TIMEOUT);
  return raw
    .split("\n")
    .map((t) => t.trim())
    .filter((t) => t.length > 0);
}

export type WriteOptions = {
  noteTitle: string;
  folder: string;
  entryHtml: string;
  prepend: boolean;
};

/** Finds or creates the target note, then writes the rendered entry into it. */
export async function writeEntry({ noteTitle, folder, entryHtml, prepend }: WriteOptions): Promise<string> {
  const id = await findOrCreateNote(noteTitle, folder);
  const body = await getNoteBody(id);
  const next = prepend ? prependToBody(body, entryHtml) : appendToBody(body, entryHtml);
  await setNoteBody(id, next);
  return id;
}

export { appendToBody, prependToBody } from "./body";
