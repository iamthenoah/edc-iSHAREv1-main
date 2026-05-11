"use client";

import type { ReactNode } from "react";

type ActionCardProps = {
    title: string;
    description: ReactNode;
    buttonLabel: string;
    onAction: () => void;
    disabled?: boolean;
    loading?: boolean;
    status?: string;
    successMessage?: string;
    errorMessage?: string | undefined;
};

export function ActionCard({
    title,
    description,
    buttonLabel,
    onAction,
    disabled,
    loading,
    status,
    successMessage,
    errorMessage,
}: ActionCardProps) {
    return (
        <article className="w-full min-w-0 space-y-4 rounded-2xl border border-slate-200 bg-slate-50 p-6 dark:border-white/10 dark:bg-black/30">
            <div className="space-y-1">
                <h3 className="text/base font-semibold text-slate-900 dark:text-white">{title}</h3>
                <p className="text-sm text-slate-600 dark:text-slate-300">{description}</p>
            </div>
            <button
                type="button"
                onClick={onAction}
                disabled={disabled}
                className="inline-flex min-w-[200px] items-center justify-center gap-2 rounded-full bg-slate-900 px-5 py-2 text-xs font-semibold uppercase tracking-wide text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-500 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white dark:disabled:bg-slate-600 dark:disabled:text-slate-300"
            >
                {loading ? "Processing…" : buttonLabel}
            </button>
            <div className="min-w-0 space-y-1 text-xs text-slate-600 dark:text-slate-300">
                {status ? (
                    <p>
                        Current state: <span className="font-semibold text-slate-900 dark:text-white">{status}</span>
                    </p>
                ) : null}
                {successMessage ? <p className="break-words text-xs text-emerald-700 dark:text-emerald-300">{successMessage}</p> : null}
                {errorMessage ? <p className="break-words text-xs text-red-700 dark:text-red-300">{errorMessage}</p> : null}
            </div>
        </article>
    );
}


