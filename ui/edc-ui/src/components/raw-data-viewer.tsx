"use client";

import { useState } from "react";
import clsx from "clsx";

type RawDataViewerProps = {
  data: unknown;
  title?: string;
  className?: string;
  defaultExpanded?: boolean;
  compact?: boolean;
};

function syntaxHighlight(json: string): string {
  return json
    .replace(/("(\\u[a-zA-Z0-9]{4}|\\[^u]|[^\\"])*"(\s*:)?|\b(true|false|null)\b|-?\d+(?:\.\d*)?(?:[eE][+\-]?\d+)?)/g, (match) => {
      let cls = 'text-slate-600 dark:text-slate-400'; // default

      if (/^"/.test(match)) {
        if (/:$/.test(match)) {
          cls = 'text-sky-700 dark:text-sky-300'; // keys
        } else {
          cls = 'text-emerald-700 dark:text-emerald-300'; // string values
        }
      } else if (/true|false/.test(match)) {
        cls = 'text-purple-700 dark:text-purple-300'; // booleans
      } else if (/null/.test(match)) {
        cls = 'text-slate-500 dark:text-slate-400'; // null
      } else if (/\d/.test(match)) {
        cls = 'text-amber-700 dark:text-amber-300'; // numbers
      }

      return `<span class="${cls}">${match}</span>`;
    });
}

export function RawDataViewer({
  data,
  title = "Raw Data",
  className,
  defaultExpanded = false,
  compact = false
}: RawDataViewerProps) {
  const [isExpanded, setIsExpanded] = useState(defaultExpanded);

  const jsonString = JSON.stringify(data, null, 2);
  const highlightedJson = syntaxHighlight(jsonString);

  if (compact) {
    return (
      <details className={clsx("group", className)}>
        <summary className="cursor-pointer list-none">
          <div className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors">
            <span className="text-xs group-open:rotate-90 transition-transform">▶</span>
            <span>{title}</span>
            <span className="text-xs opacity-60">
              ({jsonString.length.toLocaleString()} chars)
            </span>
          </div>
        </summary>
        <div className="mt-2 ml-4">
          <pre className="overflow-x-auto rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs dark:border-white/10 dark:bg-black/30">
            <code dangerouslySetInnerHTML={{ __html: highlightedJson }} />
          </pre>
        </div>
      </details>
    );
  }

  return (
    <section className={clsx("space-y-3 rounded-xl border border-slate-200 bg-white p-6 dark:border-white/10 dark:bg-white/5", className)}>
      <header className="flex items-center justify-between">
        <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
          {title}
        </h3>
        <div className="flex items-center gap-3">
          <span className="text-xs text-slate-500 dark:text-slate-400">
            {jsonString.length.toLocaleString()} characters
          </span>
          <button
            onClick={() => setIsExpanded(!isExpanded)}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50 dark:border-white/20 dark:bg-white/10 dark:text-slate-300 dark:hover:bg-white/20"
          >
            <span className="text-xs">{isExpanded ? "▼" : "▶"}</span>
            <span>{isExpanded ? "Collapse" : "Expand"}</span>
          </button>
        </div>
      </header>

      {isExpanded && (
        <div className="relative">
          <pre className="max-h-96 overflow-y-auto rounded-lg border border-slate-200 bg-slate-50 p-4 text-xs font-mono dark:border-white/10 dark:bg-black/30">
            <code dangerouslySetInnerHTML={{ __html: highlightedJson }} />
          </pre>

          <div className="mt-3 flex gap-2">
            <button
              onClick={() => navigator.clipboard.writeText(jsonString)}
              className="inline-flex items-center gap-2 rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-200 dark:bg-slate-700 dark:text-slate-300 dark:hover:bg-slate-600"
            >
              📋 Copy JSON
            </button>

            <a
              href={`data:application/json;charset=utf-8,${encodeURIComponent(jsonString)}`}
              download={`${title.toLowerCase().replace(/\s+/g, '-')}.json`}
              className="inline-flex items-center gap-2 rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-200 dark:bg-slate-700 dark:text-slate-300 dark:hover:bg-slate-600"
            >
              💾 Download JSON
            </a>
          </div>
        </div>
      )}
    </section>
  );
}

// Compact version for inline use
export function RawDataToggle({
  data,
  label = "View Raw Data",
  className
}: {
  data: unknown;
  label?: string;
  className?: string;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const jsonString = JSON.stringify(data, null, 2);
  const highlightedJson = syntaxHighlight(jsonString);

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className={clsx(
          "inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-600 transition hover:bg-slate-50 dark:border-white/20 dark:bg-white/10 dark:text-slate-400 dark:hover:bg-white/20",
          className
        )}
      >
        <span>🔍</span>
        <span>{label}</span>
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="relative max-h-full max-w-4xl overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xl dark:border-white/10 dark:bg-slate-900">
            <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 p-4 dark:border-white/10 dark:bg-slate-800">
              <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
                Raw Data
              </h3>
              <button
                onClick={() => setIsOpen(false)}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-700 dark:hover:text-white"
              >
                ✕
              </button>
            </div>

            <div className="p-4">
              <div className="mb-4 flex items-center gap-3">
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  {jsonString.length.toLocaleString()} characters
                </span>
                <button
                  onClick={() => navigator.clipboard.writeText(jsonString)}
                  className="inline-flex items-center gap-2 rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-200 dark:bg-slate-700 dark:text-slate-300 dark:hover:bg-slate-600"
                >
                  📋 Copy
                </button>
                <a
                  href={`data:application/json;charset=utf-8,${encodeURIComponent(jsonString)}`}
                  download="raw-data.json"
                  className="inline-flex items-center gap-2 rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-200 dark:bg-slate-700 dark:text-slate-300 dark:hover:bg-slate-600"
                >
                  💾 Download
                </a>
              </div>

              <pre className="max-h-96 overflow-y-auto rounded-lg border border-slate-200 bg-slate-50 p-4 text-xs font-mono dark:border-white/10 dark:bg-black/30">
                <code dangerouslySetInnerHTML={{ __html: highlightedJson }} />
              </pre>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
