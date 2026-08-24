import { LocalStorage } from "@raycast/api";

export type NoteTemplate = {
  id: string;
  name: string;
  /** Template body containing {{tokens}}. */
  body: string;
  /** The template Quick Capture uses. Exactly one template holds this. */
  isDefault: boolean;
};

const STORAGE_KEY = "templates";

export const BUILT_IN_TEMPLATES: NoteTemplate[] = [
  {
    id: "timestamped",
    name: "Timestamped",
    body: "<b>{{date:MMM d, yyyy 'at' h:mm a}}</b>\n{{text}}\n",
    isDefault: true,
  },
  {
    id: "quote",
    name: "Quote",
    body: "<i>“{{text}}”</i>\n— {{date:yyyy-MM-dd}}\n",
    isDefault: false,
  },
  {
    id: "bullet",
    name: "Bullet",
    body: "• {{text}}",
    isDefault: false,
  },
  {
    id: "plain",
    name: "Plain",
    body: "{{text}}",
    isDefault: false,
  },
];

export async function loadTemplates(): Promise<NoteTemplate[]> {
  const raw = await LocalStorage.getItem<string>(STORAGE_KEY);
  if (!raw) {
    await saveTemplates(BUILT_IN_TEMPLATES);
    return BUILT_IN_TEMPLATES;
  }
  try {
    const parsed = JSON.parse(raw) as NoteTemplate[];
    if (!Array.isArray(parsed) || parsed.length === 0) return BUILT_IN_TEMPLATES;
    return parsed;
  } catch {
    // Corrupt storage should not brick the command.
    return BUILT_IN_TEMPLATES;
  }
}

export async function saveTemplates(templates: NoteTemplate[]): Promise<void> {
  await LocalStorage.setItem(STORAGE_KEY, JSON.stringify(templates));
}

export function getDefaultTemplate(templates: NoteTemplate[]): NoteTemplate {
  return templates.find((t) => t.isDefault) ?? templates[0];
}

export async function upsertTemplate(template: NoteTemplate): Promise<NoteTemplate[]> {
  const templates = await loadTemplates();
  const index = templates.findIndex((t) => t.id === template.id);
  const next = index === -1 ? [...templates, template] : templates.map((t) => (t.id === template.id ? template : t));
  await saveTemplates(next);
  return next;
}

export async function deleteTemplate(id: string): Promise<NoteTemplate[]> {
  const templates = await loadTemplates();
  const remaining = templates.filter((t) => t.id !== id);
  if (remaining.length === 0) {
    await saveTemplates(BUILT_IN_TEMPLATES);
    return BUILT_IN_TEMPLATES;
  }
  // Never leave the set without a default, or Quick Capture has nothing to use.
  if (!remaining.some((t) => t.isDefault)) {
    remaining[0] = { ...remaining[0], isDefault: true };
  }
  await saveTemplates(remaining);
  return remaining;
}

export async function setDefaultTemplate(id: string): Promise<NoteTemplate[]> {
  const templates = await loadTemplates();
  const next = templates.map((t) => ({ ...t, isDefault: t.id === id }));
  await saveTemplates(next);
  return next;
}

export function newTemplateId(): string {
  return `tpl_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}
