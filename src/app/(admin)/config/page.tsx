"use client"

import { useEffect, useState } from "react";
import { Search } from "lucide-react";
import { toast } from "sonner";

import { ConfigSectionCard } from "@/features/configs/ConfigSectionCard";
import { ConfigDraft, ConfigResponse, ConfigSection } from "@/features/configs/types";
import { listConfigs } from "@/services/adminConfig.service";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

function matchingFields(section: ConfigSection, query: string) {
    if (!query || section.title.toLowerCase().includes(query)) return section.fields;
    return section.fields.filter((field) => `${field.label} ${field.key} ${field.description ?? ""}`.toLowerCase().includes(query));
}

export default function ConfigPage() {
    const [config, setConfig] = useState<ConfigResponse | null>(null);
    const [hasFailed, setHasFailed] = useState(false);
    const [search, setSearch] = useState("");
    const [draftBySection, setDraftBySection] = useState<Record<string, ConfigDraft>>({});
    const hasUnsavedChanges = Object.values(draftBySection).some((draft) => Object.keys(draft).length > 0);

    function load() {
        setHasFailed(false);
        listConfigs()
            .then(setConfig)
            .catch(() => {
                setHasFailed(true);
                toast.error("Failed to load config");
            });
    }

    useEffect(() => {
        load();
    }, []);

    useEffect(() => {
        if (!hasUnsavedChanges) return;
        const warn = (event: BeforeUnloadEvent) => event.preventDefault();
        window.addEventListener("beforeunload", warn);
        return () => window.removeEventListener("beforeunload", warn);
    }, [hasUnsavedChanges]);

    const query = search.trim().toLowerCase();
    const visibleSections = (config?.sections ?? [])
        .map((section) => ({ section, fields: matchingFields(section, query) }))
        .filter(({ fields }) => fields.length > 0);

    return (
        <div className="space-y-4">
            <div>
                <h1 className="text-2xl font-semibold">Config</h1>
                <p className="text-sm text-muted-foreground">
                    A value saved here wins over the server&apos;s ENV. Leave a field empty to use its default.
                </p>
            </div>

            <div className="relative max-w-sm">
                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                <Input
                    placeholder="Search config…"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="pl-8"
                />
            </div>

            {!config ? (
                <div className="text-muted-foreground">
                    {hasFailed ? <Button variant="outline" onClick={load}>Try again</Button> : "Loading…"}
                </div>
            ) : visibleSections.length === 0 ? (
                <div className="text-muted-foreground">No config found</div>
            ) : (
                <div className="flex items-start gap-8">
                    <div className="min-w-0 max-w-4xl flex-1 space-y-4">
                        {visibleSections.map(({ section, fields }) => (
                            <ConfigSectionCard
                                key={section.id}
                                section={section}
                                visibleFields={fields}
                                draft={draftBySection[section.id] ?? {}}
                                canStoreSecrets={config.can_store_secrets}
                                onDraftChange={(draft) => setDraftBySection((current) => ({ ...current, [section.id]: draft }))}
                                onSaved={(response) => {
                                    setConfig(response);
                                    setDraftBySection((current) => ({ ...current, [section.id]: {} }));
                                }}
                            />
                        ))}
                    </div>
                    <nav aria-label="Config sections" className="sticky top-6 hidden w-52 shrink-0 flex-col text-sm xl:flex">
                        {visibleSections.map(({ section }) => (
                            <a
                                key={section.id}
                                href={`#${section.id}`}
                                className="rounded-md px-2 py-1 text-muted-foreground hover:bg-muted hover:text-foreground"
                            >
                                {section.title}
                            </a>
                        ))}
                    </nav>
                </div>
            )}
        </div>
    );
}
