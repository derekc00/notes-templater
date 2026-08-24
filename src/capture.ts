import { Clipboard, LaunchProps, Toast, getPreferenceValues, open, showHUD, showToast } from "@raycast/api";
import { showFailureToast } from "@raycast/utils";

import { writeEntry } from "./lib/notes";
import { TemplateError, renderToHtml } from "./lib/template";
import { getDefaultTemplate, loadTemplates } from "./lib/templates";

type Preferences = {
  defaultNote: string;
  defaultFolder: string;
  allowHtml: boolean;
};

type Arguments = { text: string };

export default async function QuickCapture(props: LaunchProps<{ arguments: Arguments }>) {
  const { defaultNote, defaultFolder, allowHtml } = getPreferenceValues<Preferences>();
  const text = props.arguments.text.trim();
  const noteTitle = (defaultNote || "Quick Notes").trim();

  if (text.length === 0) {
    await showToast({ style: Toast.Style.Failure, title: "Nothing to add" });
    return;
  }

  try {
    const templates = await loadTemplates();
    const template = getDefaultTemplate(templates);
    const clipboard = template.body.includes("{{clipboard") ? ((await Clipboard.readText()) ?? "") : undefined;

    const entryHtml = renderToHtml(template.body, { text, note: noteTitle, now: new Date(), clipboard }, allowHtml);

    const id = await writeEntry({ noteTitle, folder: defaultFolder.trim(), entryHtml, prepend: false });
    await showHUD(`Added to “${noteTitle}”`);
    // Surface the note so a mistake is one ⌘Z away in Notes itself.
    void id;
  } catch (error) {
    if (error instanceof TemplateError) {
      await showFailureToast(error, {
        title: "Template error",
        primaryAction: {
          title: "Manage Templates",
          onAction: () => open("raycast://extensions/derekchang/notes-templater/manage-templates"),
        },
      });
      return;
    }
    await showFailureToast(error, { title: `Failed adding text to “${noteTitle}”` });
  }
}
