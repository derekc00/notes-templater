import {
  Action,
  ActionPanel,
  Alert,
  Color,
  Form,
  Icon,
  Keyboard,
  List,
  confirmAlert,
  useNavigation,
} from "@raycast/api";
import { FormValidation, showFailureToast, useForm } from "@raycast/utils";
import { useEffect, useState } from "react";

import { TOKEN_REFERENCE, TemplateError, renderToText } from "./lib/template";
import {
  NoteTemplate,
  deleteTemplate,
  loadTemplates,
  newTemplateId,
  setDefaultTemplate,
  upsertTemplate,
} from "./lib/templates";

function previewOf(template: NoteTemplate): string {
  try {
    return renderToText(template.body, {
      text: "Sample text",
      note: "Quick Notes",
      now: new Date(),
      clipboard: "clipboard",
    });
  } catch (error) {
    return error instanceof TemplateError ? `⚠︎ ${error.message}` : "⚠︎ Invalid template";
  }
}

function tokenCheatSheet(): string {
  const rows = TOKEN_REFERENCE.map((t) => `| \`${t.token}\` | ${t.description} |`).join("\n");
  return [
    "## Tokens",
    "",
    "| Token | Meaning |",
    "| --- | --- |",
    rows,
    "",
    "## Date patterns",
    "",
    "Patterns use Unicode / `date-fns` syntax:",
    "",
    "- `yyyy` year · `MM` month · `dd` day",
    "- `HH` 24-hour · `h` 12-hour · `mm` minute · `a` AM/PM",
    "- `EEEE` weekday name · `MMM` short month",
    "- Wrap literal words in single quotes: `{{date:MMM d 'at' h:mm a}}`",
    "",
    "`YYYY` is the ISO week-year and `DD` is the day of the year. Use `yyyy` and `dd`.",
  ].join("\n");
}

function TemplateForm({ template, onSaved }: { template?: NoteTemplate; onSaved: (t: NoteTemplate[]) => void }) {
  const { pop } = useNavigation();
  const isNew = !template;

  const { itemProps, handleSubmit, values } = useForm<{ name: string; body: string }>({
    async onSubmit(formValues) {
      try {
        const next = await upsertTemplate({
          id: template?.id ?? newTemplateId(),
          name: formValues.name.trim(),
          body: formValues.body,
          isDefault: template?.isDefault ?? false,
        });
        onSaved(next);
        pop();
      } catch (error) {
        await showFailureToast(error, { title: "Could not save template" });
      }
    },
    initialValues: { name: template?.name ?? "", body: template?.body ?? "{{date}}\n{{text}}\n" },
    validation: { name: FormValidation.Required, body: FormValidation.Required },
  });

  let livePreview: string;
  try {
    livePreview = renderToText(values.body ?? "", {
      text: "Sample text",
      note: "Quick Notes",
      now: new Date(),
      clipboard: "clipboard",
    });
  } catch (error) {
    livePreview = error instanceof TemplateError ? `⚠︎ ${error.message}` : "⚠︎ Invalid template";
  }

  return (
    <Form
      actions={
        <ActionPanel>
          <Action.SubmitForm
            onSubmit={handleSubmit}
            title={isNew ? "Create Template" : "Save Template"}
            icon={Icon.Check}
          />
        </ActionPanel>
      }
    >
      <Form.TextField {...itemProps.name} title="Name" placeholder="Timestamped" />
      <Form.TextArea {...itemProps.body} title="Template" placeholder="{{date}}\n{{text}}" />
      <Form.Separator />
      <Form.Description title="Preview" text={livePreview} />
      <Form.Description
        title="Reference"
        text={TOKEN_REFERENCE.map((t) => `${t.token} — ${t.description}`).join("\n")}
      />
    </Form>
  );
}

export default function ManageTemplates() {
  const [templates, setTemplates] = useState<NoteTemplate[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showingDetail, setShowingDetail] = useState(true);

  useEffect(() => {
    loadTemplates()
      .then(setTemplates)
      .finally(() => setIsLoading(false));
  }, []);

  async function confirmDelete(template: NoteTemplate) {
    const confirmed = await confirmAlert({
      title: `Delete “${template.name}”?`,
      message: "This cannot be undone.",
      primaryAction: { title: "Delete", style: Alert.ActionStyle.Destructive },
    });
    if (!confirmed) return;
    setTemplates(await deleteTemplate(template.id));
  }

  return (
    <List isLoading={isLoading} isShowingDetail={showingDetail} searchBarPlaceholder="Search templates">
      {templates.map((template) => (
        <List.Item
          key={template.id}
          title={template.name}
          icon={template.isDefault ? { source: Icon.Star, tintColor: Color.Yellow } : Icon.Text}
          accessories={template.isDefault ? [{ tag: { value: "Quick Capture", color: Color.Yellow } }] : undefined}
          detail={
            <List.Item.Detail
              markdown={[
                "## Preview",
                "",
                "```",
                previewOf(template),
                "```",
                "",
                "## Source",
                "",
                "```",
                template.body,
                "```",
                "",
                tokenCheatSheet(),
              ].join("\n")}
            />
          }
          actions={
            <ActionPanel>
              <ActionPanel.Section>
                <Action.Push
                  title="Edit Template"
                  icon={Icon.Pencil}
                  target={<TemplateForm template={template} onSaved={setTemplates} />}
                />
                <Action.Push
                  title="Create Template"
                  icon={Icon.Plus}
                  shortcut={Keyboard.Shortcut.Common.New}
                  target={<TemplateForm onSaved={setTemplates} />}
                />
                <Action
                  title="Use for Quick Capture"
                  icon={Icon.Star}
                  shortcut={{ modifiers: ["cmd"], key: "d" }}
                  onAction={async () => setTemplates(await setDefaultTemplate(template.id))}
                />
              </ActionPanel.Section>
              <ActionPanel.Section>
                <Action
                  title={showingDetail ? "Hide Detail" : "Show Detail"}
                  icon={Icon.Sidebar}
                  shortcut={{ modifiers: ["cmd", "shift"], key: "d" }}
                  onAction={() => setShowingDetail((v) => !v)}
                />
                <Action.CopyToClipboard title="Copy Template Source" content={template.body} />
                <Action
                  title="Delete Template"
                  icon={Icon.Trash}
                  style={Action.Style.Destructive}
                  shortcut={Keyboard.Shortcut.Common.Remove}
                  onAction={() => confirmDelete(template)}
                />
              </ActionPanel.Section>
            </ActionPanel>
          }
        />
      ))}
      <List.EmptyView
        title="No templates"
        description="Create one to get started."
        actions={
          <ActionPanel>
            <Action.Push title="Create Template" icon={Icon.Plus} target={<TemplateForm onSaved={setTemplates} />} />
          </ActionPanel>
        }
      />
    </List>
  );
}
