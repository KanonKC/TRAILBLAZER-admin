"use client"

import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { toast } from "sonner";

import { revealConfigSecret } from "@/services/adminConfig.service";
import { ConfigField, RevealedSecret } from "./types";
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from "@/components/ui/input-group";
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/components/ui/alert-dialog";

const MASK = "••••••••••••";

function RevealedValue({ label, value }: { label: string; value: string }) {
    return (
        <div className="flex gap-2">
            <span className="w-16 shrink-0 text-muted-foreground">{label}</span>
            <span className="font-mono break-all">{value}</span>
        </div>
    );
}

/** Starts masked. Every reveal asks for confirmation again, and hiding forgets the value. */
export function SecretInput({
    field,
    value,
    isReset,
    canStore,
    isInvalid,
    onChange,
}: {
    field: ConfigField;
    value: string;
    isReset: boolean;
    canStore: boolean;
    isInvalid: boolean;
    onChange: (value: string) => void;
}) {
    const [isConfirming, setIsConfirming] = useState(false);
    const [isRevealing, setIsRevealing] = useState(false);
    const [revealed, setRevealed] = useState<RevealedSecret | null>(null);
    const hasStoredValue = field.is_overridden || field.has_default;

    async function reveal() {
        setIsRevealing(true);
        try {
            setRevealed(await revealConfigSecret(field.key));
        } catch {
            toast.error(`Failed to show ${field.label}`);
        } finally {
            setIsRevealing(false);
        }
    }

    const usesSavedValue = field.is_overridden && !isReset;
    return (
        <div className="space-y-2">
            <InputGroup>
                <InputGroupInput
                    id={field.key}
                    type="password"
                    autoComplete="new-password"
                    value={value}
                    onChange={(event) => onChange(event.target.value)}
                    placeholder={usesSavedValue || field.has_default ? MASK : "Not set"}
                    disabled={!canStore}
                    aria-invalid={isInvalid}
                    className="font-mono"
                />
                <InputGroupAddon align="inline-end">
                    <InputGroupButton
                        size="icon-xs"
                        disabled={!hasStoredValue || isRevealing}
                        onClick={() => (revealed ? setRevealed(null) : setIsConfirming(true))}
                        aria-label={revealed ? `Hide ${field.label}` : `Show ${field.label}`}
                    >
                        {revealed ? <EyeOff /> : <Eye />}
                    </InputGroupButton>
                </InputGroupAddon>
            </InputGroup>

            {revealed && (
                <div className="space-y-1 rounded-md border bg-muted/40 p-2 text-xs">
                    {field.is_overridden && (
                        <RevealedValue label="Saved" value={revealed.override_value ?? "Cannot be decrypted"} />
                    )}
                    <RevealedValue label="Default" value={revealed.default_value || "Not set"} />
                </div>
            )}

            <AlertDialog open={isConfirming} onOpenChange={setIsConfirming}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Show this secret?</AlertDialogTitle>
                        <AlertDialogDescription>
                            <span className="font-mono">{field.key}</span> will be readable on your screen until you hide
                            it. The server logs that your account opened it.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction onClick={reveal}>Show secret</AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </div>
    );
}
