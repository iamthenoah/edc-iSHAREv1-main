"use client";

type FieldLabelProps = {
    label: string;
    info: string;
};

export function FieldLabel({ label, info }: FieldLabelProps) {
    return (
        <span className="relative inline-flex items-center gap-1 group">
            {label}
            <span className="cursor-help text-slate-400 dark:text-slate-500">ⓘ</span>
            <span
                className="pointer-events-none absolute left-1/2 top-full z-50 mt-1 w-max max-w-xs -translate-x-1/2 rounded-md bg-slate-900 px-2 py-1 text-xs text-white opacity-0 shadow-lg transition-opacity group-hover:opacity-100 dark:bg-slate-900"
                role="tooltip"
            >
                {info}
            </span>
        </span>
    );
}


