"use client";

import { useParams } from "next/navigation";
import { TopNav } from "@/components/top-nav";
import { FullParticipantCard } from "@/components/participant-card";
import Link from "next/link";

export default function ParticipantDetailPage() {
  const params = useParams();
  const participantId = decodeURIComponent(params.id as string);

  return (
    <main className="flex min-h-screen flex-col">
      <TopNav />
      <div className="bg-white dark:bg-slate-900">
      <div className="mx-auto max-w-4xl px-6 py-8">
        {/* Back Link */}
        <Link
          href="/dataspace"
          className="mb-6 inline-flex items-center gap-2 text-sm text-slate-600 transition-colors hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
        >
          <span>←</span>
          <span>Back to Dataspace</span>
        </Link>

        {/* Header */}
        <header className="mb-8">
          <h1 className="text-3xl font-bold text-slate-900 dark:text-white">
            Participant Details
          </h1>
          <p className="mt-2 font-mono text-sm text-slate-600 dark:text-slate-400">
            {participantId}
          </p>
        </header>

        {/* Full Participant Card */}
        <FullParticipantCard participantId={participantId} />
      </div>
      </div>
    </main>
  );
}

