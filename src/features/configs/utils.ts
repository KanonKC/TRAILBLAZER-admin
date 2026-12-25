import { ConfigDraft, ConfigField } from "./types";

export const BOOLEAN_LABELS: Record<string, string> = { true: "On", false: "Off" };

/** The server always writes a datetime in Thai time, such as 2027-01-01T00:00:00+07:00. */
export function toDateTimeInput(value: string): string {
    return value.slice(0, "2027-01-01T00:00".length);
}

export function fromDateTimeInput(text: string): string {
    return text && `${text}:00+07:00`;
}

export function formatDate(iso: string) {
    return new Date(iso).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Bangkok" });
}

/** What the form shows: the unsaved edit if there is one, else the saved value, else empty for "use the default". */
export function editedValue(field: ConfigField, draft: ConfigDraft): string {
    return field.key in draft ? draft[field.key] ?? "" : field.override_value ?? "";
}

/** Returns the draft after an edit. An edit that matches what is saved is dropped, so the section is not dirty for nothing. */
export function withEdit(draft: ConfigDraft, field: ConfigField, text: string): ConfigDraft {
    const rest = { ...draft };
    delete rest[field.key];
    if (field.type === "secret") {
        // The saved secret is not known here, so an emptied box means "unchanged" and never "reset"
        return text === "" ? rest : { ...rest, [field.key]: text };
    }
    // An unreadable value shows as empty although something is stored
    const isUnchanged = text === (field.override_value ?? "") && !field.is_unreadable;
    return isUnchanged ? rest : { ...rest, [field.key]: text === "" ? null : text };
}

export function withReset(draft: ConfigDraft, field: ConfigField): ConfigDraft {
    const rest = { ...draft };
    delete rest[field.key];
    return field.is_overridden ? { ...rest, [field.key]: null } : rest;
}

export function describeDefault(field: ConfigField): string {
    if (!field.has_default) return "not set";
    if (field.type === "boolean") return BOOLEAN_LABELS[field.default_value ?? ""] ?? "";
    if (field.type === "datetime" && field.default_value) return formatDate(field.default_value);
    return field.default_value ?? "";
}
