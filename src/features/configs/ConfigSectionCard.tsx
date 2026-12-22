"use client"

import { useState } from "react";
import { isAxiosError } from "axios";
import { toast } from "sonner";

import { updateConfigs } from "@/services/adminConfig.service";
import { ConfigFieldRow } from "./ConfigFieldRow";
import { ConfigDraft, ConfigField, ConfigResponse, ConfigSection } from "./types";
import { withEdit, withReset } from "./utils";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";

interface SaveErrorBody {
    message?: string;
    field_errors?: { key: string; message: string }[];
}

export function ConfigSectionCard({
    section,
    visibleFields,
    draft,
    canStoreSecrets,
    onDraftChange,
    onSaved,
}: {
    section: ConfigSection;
    /** The fields that match the search; saving still covers the whole section. */
    visibleFields: ConfigField[];
    draft: ConfigDraft;
    canStoreSecrets: boolean;
    onDraftChange: (draft: ConfigDraft) => void;
    onSaved: (response: ConfigResponse) => void;
}) {
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [isSaving, setIsSaving] = useState(false);

    const changes = Object.entries(draft).map(([key, value]) => ({ key, value }));
    const isDirty = changes.length > 0;
    const hasCronFields = section.fields.some((field) => field.needs_cron_restart);
    const isWaitingForRestart = section.fields.some((field) => field.is_waiting_for_restart);
    const hasSecrets = section.fields.some((field) => field.type === "secret");

    function changeDraft(field: ConfigField, next: ConfigDraft) {
        onDraftChange(next);
        setErrors((current) => {
            const rest = { ...current };
            delete rest[field.key];
            return rest;
        });
    }

    async function save(restartCron: boolean) {
        setIsSaving(true);
        try {
            const response = await updateConfigs(changes, restartCron);
            setErrors({});
            onSaved(response);
            toast.success(restartCron ? `${section.title} saved, scheduled jobs restarted` : `${section.title} saved`);
        } catch (error) {
            const body = isAxiosError<SaveErrorBody>(error) ? error.response?.data : undefined;
            setErrors(Object.fromEntries((body?.field_errors ?? []).map((fieldError) => [fieldError.key, fieldError.message])));
            toast.error(body?.message ?? "Failed to save config");
        } finally {
            setIsSaving(false);
        }
    }

    return (
        <Card id={section.id} className="scroll-mt-6">
            <CardHeader>
                <CardTitle>{section.title}</CardTitle>
                {section.description && <CardDescription>{section.description}</CardDescription>}
            </CardHeader>
            <CardContent>
                {hasSecrets && !canStoreSecrets && (
                    <p className="mb-4 rounded-md border p-3 text-sm text-muted-foreground">
                        Secrets cannot be changed here yet. Set <span className="font-mono">CONFIG_ENCRYPTION_KEY</span> on
                        the backend first.
                    </p>
                )}
                {visibleFields.map((field) => (
                    <ConfigFieldRow
                        key={field.key}
                        field={field}
                        draft={draft}
                        error={errors[field.key]}
                        canStoreSecrets={canStoreSecrets}
                        onEdit={(edited, text) => changeDraft(edited, withEdit(draft, edited, text))}
                        onReset={(reset) => changeDraft(reset, withReset(draft, reset))}
                    />
                ))}
            </CardContent>
            {(isDirty || isWaitingForRestart) && (
                <CardFooter className="flex-wrap justify-between gap-3">
                    <p className="text-sm text-muted-foreground">
                        {isDirty && hasCronFields && "Save keeps the running schedule. Save & restart applies the new one now."}
                        {!isDirty && isWaitingForRestart && "Saved, but the running schedule still uses the old values."}
                    </p>
                    <div className="flex flex-wrap gap-2">
                        {isDirty && (
                            <>
                                <Button variant="ghost" disabled={isSaving} onClick={() => { onDraftChange({}); setErrors({}); }}>
                                    Discard
                                </Button>
                                <Button variant={hasCronFields ? "outline" : "default"} disabled={isSaving} onClick={() => save(false)}>
                                    Save
                                </Button>
                            </>
                        )}
                        {hasCronFields && (
                            <Button disabled={isSaving} onClick={() => save(true)}>
                                {isDirty ? "Save & restart" : "Restart now"}
                            </Button>
                        )}
                    </div>
                </CardFooter>
            )}
        </Card>
    );
}
