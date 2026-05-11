"use client";

type StatusPanelProps = {
    negotiationId?: string;
    negotiationState?: string;
    negotiationError?: string;
    agreementId?: string;
    transferId?: string;
    transferState?: string;
    transferError?: string;
    edrEndpoint?: string;
    edrAuthPreview?: string;
    onDownload?: () => void;
};

export function StatusPanel({
    negotiationId,
    negotiationState,
    negotiationError,
    agreementId,
    transferId,
    transferState,
    transferError,
    edrEndpoint,
    edrAuthPreview,
    onDownload,
}: StatusPanelProps) {
    return (
        <aside className="min-w-0 space-y-4 rounded-2xl border border-slate-200 bg-slate-50 p-6 text-sm text-slate-700 dark:border-white/10 dark:bg-black/30 dark:text-slate-200">
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">Live status</h3>

            <dl className="space-y-3">
                <div>
                    <dt className="text-slate-500 dark:text-slate-400">Negotiation ID</dt>
                    <dd className="mt-1 font-mono text-[11px] text-slate-900 dark:text-slate-100">{negotiationId ?? "Not started"}</dd>
                </div>
                <div>
                    <dt className="text-slate-500 dark:text-slate-400">Negotiation state</dt>
                    <dd className="mt-1 text-slate-900 dark:text-slate-100">{negotiationState ?? "—"}</dd>
                </div>
                <div>
                    <dt className="text-slate-500 dark:text-slate-400">Agreement ID</dt>
                    <dd className="mt-1 font-mono text-[11px] text-emerald-700 dark:text-emerald-300">{agreementId ?? "Pending"}</dd>
                </div>
                {negotiationError ? (
                    <div className="min-w-0">
                        <dt className="text-slate-500 dark:text-slate-400">Negotiation error</dt>
                        <dd className="mt-1 break-all text-xs text-red-700 dark:text-red-300">{negotiationError}</dd>
                    </div>
                ) : null}
                <div className="pt-4">
                    <dt className="text-slate-500 dark:text-slate-400">Transfer ID</dt>
                    <dd className="mt-1 font-mono text-[11px] text-slate-900 dark:text-slate-100">{transferId ?? "Not started"}</dd>
                </div>
                <div>
                    <dt className="text-slate-500 dark:text-slate-400">Transfer state</dt>
                    <dd className="mt-1 text-slate-900 dark:text-slate-100">{transferState ?? "—"}</dd>
                </div>
                {transferError ? (
                    <div className="min-w-0">
                        <dt className="text-slate-500 dark:text-slate-400">Transfer error</dt>
                        <dd className="mt-1 break-all text-xs text-red-700 dark:text-red-300">{transferError}</dd>
                    </div>
                ) : null}
                {edrEndpoint ? (
                    <div className="pt-4 space-y-2">
                        <dt className="text-slate-500 dark:text-slate-400">EDR</dt>
                        <dd className="mt-1">
                            <div className="rounded-xl border border-slate-200 bg-white p-3 dark:border-white/5 dark:bg-black/20">
                                <div className="text-xs text-slate-500 dark:text-slate-400">Endpoint</div>
                                <div className="font-mono text-[11px] text-slate-900 break-all dark:text-slate-100">{edrEndpoint}</div>
                                {edrAuthPreview ? (
                                    <div className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                                        Authorization: <span className="font-mono text-[11px] text-slate-900 dark:text-slate-100">{edrAuthPreview}</span>
                                    </div>
                                ) : null}
                                {onDownload ? (
                                    <div className="mt-3">
                                        <button
                                            type="button"
                                            onClick={onDownload}
                                            className="inline-flex items-center justify-center gap-2 rounded-full bg-emerald-500 px-4 py-1.5 text-[11px] font-semibold uppercase tracking-wide text-white hover:bg-emerald-600 dark:bg-emerald-400 dark:text-slate-900 dark:hover:bg-emerald-300"
                                        >
                                            Download data
                                        </button>
                                    </div>
                                ) : null}
                            </div>
                        </dd>
                    </div>
                ) : null}
            </dl>
        </aside>
    );
}


