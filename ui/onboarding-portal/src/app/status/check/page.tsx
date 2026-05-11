"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Header } from "@/components/header";
import { Footer } from "@/components/footer";

export default function StatusCheckPage() {
  const router = useRouter();
  const [applicationId, setApplicationId] = useState("");
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    const trimmedId = applicationId.trim();
    if (!trimmedId) {
      setError("Please enter an application ID");
      return;
    }

    router.push(`/status/${encodeURIComponent(trimmedId)}`);
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Header showAdminLink />
      
      <main className="flex-1 px-6 py-12">
        <div className="max-w-md mx-auto">
          <div className="text-center mb-8">
            <div className="w-16 h-16 rounded-full bg-navy-100 flex items-center justify-center mx-auto mb-4">
              <span className="text-2xl">🔍</span>
            </div>
            <h1 className="text-3xl font-serif font-bold text-navy-900 mb-2">
              Check Application Status
            </h1>
            <p className="text-navy-600">
              Enter your application reference ID to view the current status
            </p>
          </div>

          <div className="card p-8">
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label htmlFor="applicationId" className="block text-sm font-medium text-navy-700 mb-2">
                  Application Reference ID
                </label>
                <input
                  type="text"
                  id="applicationId"
                  value={applicationId}
                  onChange={e => {
                    setApplicationId(e.target.value);
                    setError(null);
                  }}
                  className="input-field font-mono"
                  placeholder="e.g., app-1234567890-abc1234"
                />
                {error && (
                  <p className="mt-1 text-sm text-red-600">{error}</p>
                )}
              </div>

              <button type="submit" className="btn-primary w-full">
                Check Status
              </button>
            </form>

            <div className="mt-6 pt-6 border-t border-navy-100 text-center">
              <p className="text-sm text-navy-500">
                Lost your reference ID? Contact{" "}
                <a href="mailto:support@ishare.example" className="text-gold-600 hover:text-gold-700">
                  support@ishare.example
                </a>
              </p>
            </div>
          </div>

          {/* Demo IDs */}
          <div className="mt-8 p-4 bg-navy-50 rounded-lg border border-navy-200">
            <p className="text-xs font-semibold text-navy-600 uppercase tracking-wide mb-2">
              Demo Application IDs
            </p>
            <div className="space-y-2">
              <button
                onClick={() => setApplicationId("demo-approved-1")}
                className="block w-full text-left px-3 py-2 bg-white rounded border border-navy-200 hover:border-gold-400 transition-colors"
              >
                <span className="font-mono text-sm text-navy-800">demo-approved-1</span>
                <span className="text-xs text-sage-600 ml-2">• Approved</span>
              </button>
              <button
                onClick={() => setApplicationId("demo-pending-1")}
                className="block w-full text-left px-3 py-2 bg-white rounded border border-navy-200 hover:border-gold-400 transition-colors"
              >
                <span className="font-mono text-sm text-navy-800">demo-pending-1</span>
                <span className="text-xs text-amber-600 ml-2">• Pending</span>
              </button>
            </div>
          </div>
        </div>
      </main>
      
      <Footer />
    </div>
  );
}

