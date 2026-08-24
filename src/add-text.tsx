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

import { listNoteTitles, writeEntry } from "./lib/notes";
import { TemplateError, renderToText, renderToHtml } from "./lib/template";
import { NoteTemplate, getDefaultTemplate, loadTemplates } from "./lib/templates";

type Preferences = {
  defaultNote: string;
  defaultFolder: string;
  allowHtml: boolean;
};

type FormValues = {
  noteSelection: string;
  newNoteTitle: string;
  folder: string;
  templateId: string;
  text: string;
  prepend: boolean;
};

/** Dropdown sentinel that reveals the "new note title" field. */
const CREATE_NEW = "__create_new__";

export default function AddTemplatedText() {
  const { defaultNote, defaultFolder, allowHtml } = getPreferenceValues<Preferences>();
  const [templates, setTemplates] = useState<NoteTemplate[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [noteTitles, setNoteTitles] = useState<string[]>([]);
  const [notesLoading, setNotesLoading] = useState(true);
  const [previewText, setPreviewText] = useState("");
  const [previewTemplateId, setPreviewTemplateId] = useState("");

  useEffect(() => {
    loadTemplates()
      .then((loaded) => {
        setTemplates(loaded);
        setPreviewTemplateId(getDefaultTemplate(loaded).id);
      })
      .finally(() => setIsLoading(false));
  }, []);

  const { itemProps, handleSubmit, values, setValue } = useForm<FormValues>({
    async onSubmit(values) {
      const noteTitle = (values.noteSelection === CREATE_NEW ? values.newNoteTitle : values.noteSelection).trim();
      if (!noteTitle) {
        await showFailureToast(new Error("Enter a title for the new note"), { title: "Name the note" });
        return;
      }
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
        setValue("text", "");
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
      noteSelection: defaultNote,
      newNoteTitle: "",
      folder: defaultFolder,
      templateId: "",
      text: "",
      prepend: false,
    },
    validation: {
      text: FormValidation.Required,
      templateId: FormValidation.Required,
    },
  });

  const selectedNoteTitle = values.noteSelection === CREATE_NEW ? values.newNoteTitle : values.noteSelection;

  // (Re)load the list of existing notes whenever the folder changes, keeping the
  // dropdown selection valid — falls back to the default note or "Create new".
  useEffect(() => {
    let cancelled = false;
    setNotesLoading(true);
    listNoteTitles(values.folder.trim())
      .then((titles) => {
        if (cancelled) return;
        setNoteTitles(titles);
        if (values.noteSelection !== CREATE_NEW && !titles.includes(values.noteSelection)) {
          if (defaultNote && titles.includes(defaultNote)) {
            setValue("noteSelection", defaultNote);
          } else {
            setValue("noteSelection", CREATE_NEW);
            if (!values.newNoteTitle) setValue("newNoteTitle", defaultNote);
          }
        }
      })
      .catch((error) => {
        if (!cancelled) showFailureToast(error, { title: "Could not list notes" });
      })
      .finally(() => {
        if (!cancelled) setNotesLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [values.folder]);

  const preview = useMemo(() => {
    const template = templates.find((t) => t.id === previewTemplateId);
    if (!template) return "";
    try {
      return renderToText(template.body, {
        text: previewText || "…",
        note: selectedNoteTitle || defaultNote,
        now: new Date(),
        clipboard: "…",
      });
    } catch (error) {
      return error instanceof TemplateError ? `⚠︎ ${error.message}` : "⚠︎ Template could not be rendered.";
    }
  }, [templates, previewTemplateId, previewText, selectedNoteTitle, defaultNote]);

  return (
    <Form
      isLoading={isLoading || notesLoading}
      enableDrafts
      actions={
        <ActionPanel>
          <Action.SubmitForm onSubmit={handleSubmit} title="Add to Note" icon={Icon.Plus} />
        </ActionPanel>
      }
    >
      <Form.Dropdown {...itemProps.noteSelection} title="Note">
        {noteTitles.map((title) => (
          <Form.Dropdown.Item key={title} value={title} title={title} icon={Icon.Document} />
        ))}
        <Form.Dropdown.Item value={CREATE_NEW} title="Create new note…" icon={Icon.Plus} />
      </Form.Dropdown>

      {values.noteSelection === CREATE_NEW && (
        <Form.TextField
          {...itemProps.newNoteTitle}
          title="New Note Title"
          placeholder="Quick Notes"
          info="Created in your default Notes account if it does not already exist."
        />
      )}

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
