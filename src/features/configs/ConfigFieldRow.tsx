"use client"

import { RotateCcw } from "lucide-react";

import { ConfigDraft, ConfigField } from "./types";
import { BOOLEAN_LABELS, describeDefault, editedValue, formatDate, fromDateTimeInput, toDateTimeInput } from "./utils";
import { SecretInput } from "./SecretInput";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { InputGroup, InputGroupAddon, InputGroupInput, InputGroupText } from "@/components/ui/input-group";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

// Radix Select does not allow an empty item value
const USE_DEFAULT = "default";

function statusBadge(field: ConfigField, draft: ConfigDraft) {
    if (field.key in draft) return <Badge variant="outline">{draft[field.key] === null ? "Will reset" : "Unsaved"}</Badge>;
    if (field.is_unreadable) return <Badge variant="destructive">Unreadable</Badge>;
    if (field.is_overridden) return <Badge>Custom</Badge>;
    return null;
}

export function ConfigFieldRow({
    field,
    draft,
    error,
    canStoreSecrets,
    onEdit,
    onReset,
}: {
    field: ConfigField;
    draft: ConfigDraft;
    error?: string;
    canStoreSecrets: boolean;
    onEdit: (field: ConfigField, text: string) => void;
    onReset: (field: ConfigField) => void;
}) {
    const value = editedValue(field, draft);
    const isReset = draft[field.key] === null;
    const canReset = (field.is_overridden && !isReset) || typeof draft[field.key] === "string";

    function renderControl() {
        if (field.type === "secret") {
            return (
                <SecretInput
                    // A new saved value starts masked again
                    key={field.updated_at ?? USE_DEFAULT}
                    field={field}
                    value={value}
                    isReset={isReset}
                    canStore={canStoreSecrets}
                    isInvalid={!!error}
                    onChange={(text) => onEdit(field, text)}
                />
            );
        }
        if (field.type === "boolean") {
            return (
                <Select value={value || USE_DEFAULT} onValueChange={(next) => onEdit(field, next === USE_DEFAULT ? "" : next)}>
                    <SelectTrigger id={field.key} className="w-full"><SelectValue /></SelectTrigger>
                    <SelectContent>
                        <SelectItem value={USE_DEFAULT}>Default ({describeDefault(field)})</SelectItem>
                        <SelectItem value="true">{BOOLEAN_LABELS.true}</SelectItem>
                        <SelectItem value="false">{BOOLEAN_LABELS.false}</SelectItem>
                    </SelectContent>
                </Select>
            );
        }
        if (field.type === "datetime") {
            return (
                <InputGroup>
                    <InputGroupInput
                        id={field.key}
                        type="datetime-local"
                        // Without it the browser draws a black calendar icon on the dark theme
                        className="dark:[color-scheme:dark]"
                        value={toDateTimeInput(value)}
                        onChange={(event) => onEdit(field, fromDateTimeInput(event.target.value))}
                        aria-invalid={!!error}
                    />
                    <InputGroupAddon align="inline-end">
                        <InputGroupText>Thai time</InputGroupText>
                    </InputGroupAddon>
                </InputGroup>
            );
        }
        const isNumber = field.type === "integer" || field.type === "decimal";
        return (
            <InputGroup>
                <InputGroupInput
                    id={field.key}
                    // Not type="number": that hides invalid text from the form and changes on scroll
                    inputMode={isNumber ? "decimal" : undefined}
                    value={value}
                    onChange={(event) => onEdit(field, event.target.value)}
                    placeholder={field.has_default ? field.default_value ?? "" : "Not set"}
                    aria-invalid={!!error}
                    spellCheck={false}
                    className="font-mono"
                />
                {field.unit && (
                    <InputGroupAddon align="inline-end">
                        <InputGroupText>{field.unit}</InputGroupText>
                    </InputGroupAddon>
                )}
            </InputGroup>
        );
    }

    return (
        <div className="grid gap-x-8 gap-y-2 border-b py-4 first:pt-0 last:border-0 last:pb-0 lg:grid-cols-2">
            <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                    <Label htmlFor={field.key}>{field.label}</Label>
                    {statusBadge(field, draft)}
                </div>
                <p className="font-mono text-xs break-all text-muted-foreground">{field.key}</p>
                {field.description && <p className="text-sm text-muted-foreground">{field.description}</p>}
            </div>

            <div className="min-w-0 space-y-1.5">
                <div className="flex items-start gap-2">
                    <div className="min-w-0 flex-1">{renderControl()}</div>
                    <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        disabled={!canReset}
                        onClick={() => onReset(field)}
                        title="Use the default"
                        aria-label={`Use the default for ${field.label}`}
                    >
                        <RotateCcw />
                    </Button>
                </div>
                {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
                <div className="space-y-0.5 text-xs text-muted-foreground">
                    <p>
                        Default: <span className="font-mono break-all">{field.type === "secret" && field.has_default ? "set, hidden" : describeDefault(field)}</span>
                        {field.has_default && ` (from ${field.default_source === "env" ? "ENV" : "code"})`}
                    </p>
                    {field.is_unreadable && <p className="text-destructive">The saved value cannot be read, so the default is in use. Save it again or reset it.</p>}
                    {field.next_run_at && !field.is_waiting_for_restart && <p>Next run: {formatDate(field.next_run_at)}</p>}
                    {field.updated_at && <p>Changed {formatDate(field.updated_at)}{field.updated_by && ` by ${field.updated_by}`}</p>}
                </div>
            </div>
        </div>
    );
}
