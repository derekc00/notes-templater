import {
  Action,
  ActionPanel,
  Clipboard,
  Form,
  Icon,
  Toast,
  closeMainWindow,
  getPreferenceValues,
  showToast,
} from "@raycast/api";
import { FormValidation, showFailureToast, useForm } from "@raycast/utils";
import { useEffect, useMemo, useState } from "react";

import { writeEntry } from "./lib/notes";
import { TemplateError, renderToText, renderToHtml } from "./lib/template";
import { NoteTemplate, getDefaultTemplate, loadTemplates } from "./lib/templates";

type Preferences = {
  defaultNote: string;
  defaultFolder: string;
  allowHtml: boolean;
};

type FormValues = {
  noteTitle: string;
  folder: string;
  templateId: string;
  text: string;
  prepend: boolean;
};

export default function AddTemplatedText() {
  const { defaultNote, defaultFolder, allowHtml } = getPreferenceValues<Preferences>();
  const [templates, setTemplates] = useState<NoteTemplate[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [previewText, setPreviewText] = useState("");
  const [previewTemplateId, setPreviewTemplateId] = useState("");
  const [previewNote, setPreviewNote] = useState(defaultNote);

  useEffect(() => {
    loadTemplates()
      .then((loaded) => {
        setTemplates(loaded);
        setPreviewTemplateId(getDefaultTemplate(loaded).id);
      })
      .finally(() => setIsLoading(false));
  }, []);

  const preview = useMemo(() => {
    const template = templates.find((t) => t.id === previewTemplateId);
    if (!template) return "";
    try {
      return renderToText(template.body, {
        text: previewText || "…",
        note: previewNote || defaultNote,
        now: new Date(),
        clipboard: "…",
      });
    } catch (error) {
      return error instanceof TemplateError ? `⚠︎ ${error.message}` : "⚠︎ Template could not be rendered.";
    }
  }, [templates, previewTemplateId, previewText, previewNote, defaultNote]);

  const { itemProps, handleSubmit, reset } = useForm<FormValues>({
    async onSubmit(values) {
      const noteTitle = values.noteTitle.trim();
      const template = templates.find((t) => t.id === values.templateId);
      if (!template) {
        await showFailureToast(new Error("Template not found"), { title: "Pick a template" });
        return;
      }

      try {
        await showToast({ style: Toast.Style.Animated, title: `Adding text to “${noteTitle}”` });
        const clipboard = template.body.includes("{{clipboard") ? ((await Clipboard.readText()) ?? "") : undefined;
        const entryHtml = renderToHtml(
          template.body,
          { text: values.text, note: noteTitle, now: new Date(), clipboard },
          allowHtml,
        );
        await writeEntry({
          noteTitle,
          folder: values.folder.trim(),
          entryHtml,
          prepend: values.prepend,
        });
        await closeMainWindow();
        await showToast({ style: Toast.Style.Success, title: `Added text to “${noteTitle}”` });
        reset({ text: "" });
        setPreviewText("");
      } catch (error) {
        if (error instanceof TemplateError) {
          await showFailureToast(error, { title: "Template error" });
          return;
        }
        await showFailureToast(error, { title: `Failed adding text to “${noteTitle}”` });
      }
    },
    initialValues: {
      noteTitle: defaultNote,
      folder: defaultFolder,
      templateId: "",
      text: "",
      prepend: false,
    },
    validation: {
      noteTitle: FormValidation.Required,
      text: FormValidation.Required,
      templateId: FormValidation.Required,
    },
  });

  return (
    <Form
      isLoading={isLoading}
      enableDrafts
      actions={
        <ActionPanel>
          <Action.SubmitForm onSubmit={handleSubmit} title="Add to Note" icon={Icon.Plus} />
        </ActionPanel>
      }
    >
      <Form.TextField
        {...itemProps.noteTitle}
        title="Note"
        placeholder="Quick Notes"
        info="Created in your default Notes account if it does not already exist."
        onChange={(value) => {
          itemProps.noteTitle.onChange?.(value);
          setPreviewNote(value);
        }}
      />

      <Form.TextField
        {...itemProps.folder}
        title="Folder"
        placeholder="Leave blank for the account root"
        storeValue={false}
      />

      <Form.Dropdown
        {...itemProps.templateId}
        title="Template"
        storeValue
        onChange={(value) => {
          itemProps.templateId.onChange?.(value);
          setPreviewTemplateId(value);
        }}
      >
        {templates.map((template) => (
          <Form.Dropdown.Item
            key={template.id}
            value={template.id}
            title={template.isDefault ? `${template.name} (default)` : template.name}
            icon={Icon.Text}
          />
        ))}
      </Form.Dropdown>

      <Form.TextArea
        {...itemProps.text}
        title="Text"
        placeholder="Whatever {{text}} should expand to"
        onChange={(value) => {
          itemProps.text.onChange?.(value);
          setPreviewText(value);
        }}
      />

      <Form.Checkbox
        {...itemProps.prepend}
        label="Add at the top of the note"
        info="Inserts below the note's first line so the note keeps its title."
        storeValue
      />

      <Form.Separator />
      <Form.Description title="Preview" text={preview || "Pick a template to see a preview."} />
    </Form>
  );
}
