import { format as formatDate } from "date-fns";

/** Values a template can interpolate. */
export type TemplateContext = {
  /** The text the user typed in the prompt. */
  text: string;
  /** Title of the note being written to. */
  note: string;
  /** Timestamp used for every date/time token in a single render. */
  now: Date;
  clipboard?: string;
};

/** Thrown for anything the user can fix by editing their template. */
export class TemplateError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "TemplateError";
  }
}

/**
 * Matches `{{name}}` or `{{name:argument}}`.
 * The argument runs to the closing brace, so date patterns may contain
 * colons (`{{date:HH:mm}}`) but not `}`.
 */
const TOKEN_RE = /\{\{\s*([a-zA-Z][a-zA-Z0-9_]*)\s*(?::([^}]*))?\}\}/g;

export const TOKEN_REFERENCE: { token: string; description: string }[] = [
  { token: "{{text}}", description: "The text you typed in the prompt." },
  { token: "{{date}}", description: "Today's date. Defaults to yyyy-MM-dd." },
  { token: "{{date:PATTERN}}", description: "Date in a Unicode/date-fns pattern, e.g. {{date:MMM d, yyyy}}." },
  { token: "{{time}}", description: "Current time. Defaults to HH:mm." },
  { token: "{{time:PATTERN}}", description: "Time in a Unicode/date-fns pattern, e.g. {{time:h:mm a}}." },
  { token: "{{datetime}}", description: "Date and time. Defaults to yyyy-MM-dd HH:mm." },
  { token: "{{note}}", description: "Title of the note being written to." },
  { token: "{{clipboard}}", description: "Current clipboard contents." },
];

function safeFormat(now: Date, pattern: string, raw: string): string {
  try {
    return formatDate(now, pattern);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    // date-fns rejects YYYY (ISO week-year) and DD (day-of-year) by default,
    // because they are almost always a mistake for yyyy and dd.
    if (/week-numbering|day of year|Use `/i.test(message)) {
      throw new TemplateError(
        `${raw}: use lowercase "yyyy" for the year and "dd" for the day of the month. ` +
          `Uppercase YYYY is the ISO week-year and DD is the day of the year.`,
      );
    }
    throw new TemplateError(`${raw}: "${pattern}" is not a valid date pattern.`);
  }
}

function resolveToken(raw: string, name: string, argument: string | undefined, ctx: TemplateContext): string {
  const pattern = argument?.trim();
  switch (name.toLowerCase()) {
    case "text":
      return ctx.text;
    case "note":
      return ctx.note;
    case "clipboard":
      return ctx.clipboard ?? "";
    case "date":
      return safeFormat(ctx.now, pattern || "yyyy-MM-dd", raw);
    case "time":
      return safeFormat(ctx.now, pattern || "HH:mm", raw);
    case "datetime":
      return safeFormat(ctx.now, pattern || "yyyy-MM-dd HH:mm", raw);
    default:
      throw new TemplateError(
        `Unknown token ${raw}. Known tokens: ${TOKEN_REFERENCE.map((t) => t.token.replace(/:PATTERN/, "")).join(", ")}.`,
      );
  }
}

type Segment = { kind: "literal" | "value"; text: string };

function segment(template: string, ctx: TemplateContext): Segment[] {
  const segments: Segment[] = [];
  let cursor = 0;
  TOKEN_RE.lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = TOKEN_RE.exec(template)) !== null) {
    if (match.index > cursor) {
      segments.push({ kind: "literal", text: template.slice(cursor, match.index) });
    }
    segments.push({ kind: "value", text: resolveToken(match[0], match[1], match[2], ctx) });
    cursor = match.index + match[0].length;
  }
  if (cursor < template.length) {
    segments.push({ kind: "literal", text: template.slice(cursor) });
  }
  return segments;
}

/** Renders a template to plain text. Used for the live preview. */
export function renderToText(template: string, ctx: TemplateContext): string {
  return segment(template, ctx)
    .map((s) => s.text)
    .join("");
}

export function escapeHtml(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

/**
 * Renders a template to the HTML that Apple Notes stores as a note body.
 *
 * Token *values* are always escaped, so a quote containing `<` or `&` can never
 * inject markup. Literal template text is passed through untouched when
 * `allowHtml` is set, which is what makes `<b>{{date}}</b>` work.
 *
 * Newlines become separate `<div>` blocks, matching how Notes itself stores
 * paragraphs. Keep any hand-written HTML inline (`<b>`, `<i>`, `<a>`) rather
 * than block-level, or you will end up with nested blocks.
 */
export function renderToHtml(template: string, ctx: TemplateContext, allowHtml: boolean): string {
  const joined = segment(template, ctx)
    .map((s) => (s.kind === "literal" && allowHtml ? s.text : escapeHtml(s.text)))
    .join("");

  return joined
    .split("\n")
    .map((line) => (line.trim() === "" ? "<div><br></div>" : `<div>${line}</div>`))
    .join("");
}
