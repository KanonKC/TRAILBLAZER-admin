export type ConfigFieldType = "string" | "url" | "secret" | "integer" | "decimal" | "boolean" | "cron" | "datetime";

export interface ConfigField {
    key: string;
    type: ConfigFieldType;
    label: string;
    description: string | null;
    unit: string | null;
    min: number | null;
    max: number | null;
    default_source: "env" | "code";
    /** Always null for a secret. */
    default_value: string | null;
    has_default: boolean;
    /** Always null for a secret. */
    override_value: string | null;
    is_overridden: boolean;
    /** Stored, but the server cannot read it, so the default is in use. */
    is_unreadable: boolean;
    needs_cron_restart: boolean;
    /** Saved, but the running schedule still uses the previous value. */
    is_waiting_for_restart: boolean;
    next_run_at: string | null;
    updated_at: string | null;
    updated_by: string | null;
}

export interface ConfigSection {
    id: string;
    title: string;
    description: string | null;
    fields: ConfigField[];
}

export interface ConfigResponse {
    can_store_secrets: boolean;
    sections: ConfigSection[];
}

export interface ConfigChange {
    key: string;
    /** null goes back to the default. */
    value: string | null;
}

export interface RevealedSecret {
    default_value: string;
    override_value: string | null;
}

/** Unsaved edits by key. A missing key is unchanged; null goes back to the default. */
export type ConfigDraft = Record<string, string | null>;
