"use client";

import clsx from "clsx";

export interface Provider {
  id: string;
  name: string;
  dspEndpoint: string;
}

const AVAILABLE_PROVIDERS: Provider[] = [
  {
    id: "did:web:pa0.test",
    name: "PA0 - AlpineCare Medical Center",
    dspEndpoint: "https://pa0.test/api/dsp",
  },
];

interface ProviderSelectorProps {
  value: string;
  onChange: (provider: Provider) => void;
  disabled?: boolean;
}

export function ProviderSelector({ value, onChange, disabled = false }: ProviderSelectorProps) {
  const selectedProvider = AVAILABLE_PROVIDERS.find(p => p.dspEndpoint === value);

  return (
    <div className="flex flex-col gap-2">
      <label
        htmlFor="provider-select"
        className="text-sm font-medium text-slate-700 dark:text-slate-300"
      >
        Provider
      </label>
      <select
        id="provider-select"
        value={value}
        onChange={(e) => {
          const provider = AVAILABLE_PROVIDERS.find(p => p.dspEndpoint === e.target.value);
          if (provider) {
            onChange(provider);
          }
        }}
        disabled={disabled}
        className={clsx(
          "rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm",
          "focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20",
          "dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200",
          "dark:focus:border-sky-400 dark:focus:ring-sky-400/20",
          "disabled:cursor-not-allowed disabled:opacity-50"
        )}
      >
        {AVAILABLE_PROVIDERS.map((provider) => (
          <option key={provider.id} value={provider.dspEndpoint}>
            {provider.name}
          </option>
        ))}
      </select>
      {selectedProvider && (
        <div className="text-xs text-slate-500 dark:text-slate-400">
          DSP Endpoint: {selectedProvider.dspEndpoint}
        </div>
      )}
    </div>
  );
}
