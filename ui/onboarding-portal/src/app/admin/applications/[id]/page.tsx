"use client";

import { useEffect, useState, use } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Header } from "@/components/header";
import { Footer } from "@/components/footer";
import { StatusBadge } from "@/components/status-badge";
import { OnboardingApplication, AGREEMENTS } from "@/lib/types";

const ADMIN_KEY = "admin-secret";

export default function ApplicationReviewPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params);
  const router = useRouter();
  const [application, setApplication] = useState<OnboardingApplication | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notes, setNotes] = useState("");
  const [rejectionReason, setRejectionReason] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [showRejectForm, setShowRejectForm] = useState(false);

  useEffect(() => {
    const fetchApplication = async () => {
      try {
        const response = await fetch(`/api/admin/applications/${resolvedParams.id}`, {
          headers: { "x-admin-key": ADMIN_KEY },
        });
        
        if (response.ok) {
          const data = await response.json();
          setApplication(data);
          setNotes(data.notes || "");
        } else if (response.status === 404) {
          setError("Application not found");
        } else {
          setError("Failed to fetch application");
        }
      } catch {
        setError("Network error");
      } finally {
        setLoading(false);
      }
    };

    fetchApplication();
  }, [resolvedParams.id]);

  const handleAction = async (action: "approve" | "reject") => {
    if (action === "reject" && !rejectionReason.trim()) {
      setError("Please provide a rejection reason");
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      const response = await fetch(`/api/admin/applications/${resolvedParams.id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          "x-admin-key": ADMIN_KEY,
        },
        body: JSON.stringify({
          action,
          notes,
          rejectionReason: action === "reject" ? rejectionReason : undefined,
        }),
      });

      if (response.ok) {
        router.push("/admin");
        router.refresh();
      } else {
        const data = await response.json();
        setError(data.error || "Failed to update application");
      }
    } catch {
      setError("Network error");
    } finally {
      setSubmitting(false);
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const getAgreementName = (id: string) => {
    return AGREEMENTS.find(a => a.id === id)?.name || id;
  };

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col bg-navy-50">
        <Header />
        <main className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <div className="animate-spin w-10 h-10 border-4 border-navy-200 border-t-gold-500 rounded-full mx-auto" />
            <p className="mt-4 text-navy-600">Loading application...</p>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  if (error && !application) {
    return (
      <div className="min-h-screen flex flex-col bg-navy-50">
        <Header />
        <main className="flex-1 flex items-center justify-center">
          <div className="card p-10 text-center max-w-md">
            <div className="w-16 h-16 rounded-full bg-red-100 flex items-center justify-center mx-auto mb-4">
              <span className="text-2xl">⚠</span>
            </div>
            <h2 className="text-xl font-serif font-semibold text-navy-900 mb-2">
              {error}
            </h2>
            <Link href="/admin" className="btn-secondary mt-4 inline-block no-underline">
              ← Back to Dashboard
            </Link>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  if (!application) return null;

  const isPending = application.status === "pending" || application.status === "under_review";

  return (
    <div className="min-h-screen flex flex-col bg-navy-50">
      <Header />
      
      <main className="flex-1 px-6 py-8">
        <div className="max-w-4xl mx-auto">
          {/* Back Link */}
          <Link 
            href="/admin" 
            className="inline-flex items-center gap-2 text-sm text-navy-600 hover:text-navy-800 no-underline mb-6"
          >
            <span>←</span>
            Back to Dashboard
          </Link>

          {/* Header Card */}
          <div className="card overflow-hidden mb-6">
            <div className="p-6 bg-gradient-to-r from-navy-800 to-navy-900">
              <div className="flex items-start justify-between">
                <div>
                  <StatusBadge status={application.status} />
                  <h1 className="text-2xl font-serif font-bold text-white mt-3">
                    {application.organizationName}
                  </h1>
                  <p className="font-mono text-sm text-navy-300 mt-1">
                    {application.id}
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Main Info */}
            <div className="md:col-span-2 space-y-6">
              {/* Organization Details */}
              <div className="card p-6">
                <h2 className="text-lg font-serif font-semibold text-navy-900 mb-4 flex items-center gap-2">
                  <span className="text-gold-600">◆</span>
                  Organization Details
                </h2>
                <dl className="space-y-4">
                  <div>
                    <dt className="text-sm font-medium text-navy-500">Organization Name</dt>
                    <dd className="text-navy-900 mt-1">{application.organizationName}</dd>
                  </div>
                  <div>
                    <dt className="text-sm font-medium text-navy-500">DID Identifier</dt>
                    <dd className="font-mono text-navy-900 mt-1 text-sm bg-navy-50 px-3 py-2 rounded-lg">
                      {application.did}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-sm font-medium text-navy-500">Contact Email</dt>
                    <dd className="text-navy-900 mt-1">
                      <a href={`mailto:${application.contactEmail}`} className="text-gold-600 hover:text-gold-700">
                        {application.contactEmail}
                      </a>
                    </dd>
                  </div>
                  <div>
                    <dt className="text-sm font-medium text-navy-500">Submitted</dt>
                    <dd className="text-navy-900 mt-1">{formatDate(application.submittedAt)}</dd>
                  </div>
                </dl>
              </div>

              {/* Accepted Agreements */}
              <div className="card p-6">
                <h2 className="text-lg font-serif font-semibold text-navy-900 mb-4 flex items-center gap-2">
                  <span className="text-gold-600">◆</span>
                  Accepted Agreements
                </h2>
                <div className="space-y-2">
                  {application.acceptedAgreements.map(agreementId => (
                    <div 
                      key={agreementId}
                      className="flex items-center gap-3 p-3 bg-sage-50 rounded-lg"
                    >
                      <span className="text-sage-600">✓</span>
                      <span className="text-navy-800">{getAgreementName(agreementId)}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Admin Notes */}
              {isPending && (
                <div className="card p-6">
                  <h2 className="text-lg font-serif font-semibold text-navy-900 mb-4 flex items-center gap-2">
                    <span className="text-gold-600">◆</span>
                    Admin Notes
                  </h2>
                  <textarea
                    value={notes}
                    onChange={e => setNotes(e.target.value)}
                    placeholder="Add internal notes about this application..."
                    className="input-field min-h-[100px] resize-y"
                  />
                </div>
              )}
            </div>

            {/* Actions Sidebar */}
            <div className="space-y-6">
              {isPending ? (
                <div className="card p-6">
                  <h2 className="text-lg font-serif font-semibold text-navy-900 mb-4">
                    Review Actions
                  </h2>
                  
                  {error && (
                    <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700 mb-4">
                      {error}
                    </div>
                  )}

                  {!showRejectForm ? (
                    <div className="space-y-3">
                      <button
                        onClick={() => handleAction("approve")}
                        disabled={submitting}
                        className="btn-success w-full flex items-center justify-center gap-2"
                      >
                        {submitting ? "Processing..." : (
                          <>
                            <span>✓</span>
                            Approve & Activate
                          </>
                        )}
                      </button>
                      <button
                        onClick={() => setShowRejectForm(true)}
                        disabled={submitting}
                        className="btn-danger w-full flex items-center justify-center gap-2"
                      >
                        <span>✕</span>
                        Reject
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      <div>
                        <label className="block text-sm font-medium text-navy-700 mb-2">
                          Rejection Reason <span className="text-red-500">*</span>
                        </label>
                        <textarea
                          value={rejectionReason}
                          onChange={e => setRejectionReason(e.target.value)}
                          placeholder="Explain why this application is being rejected..."
                          className="input-field min-h-[100px] resize-y"
                        />
                      </div>
                      <div className="flex gap-2">
                        <button
                          onClick={() => setShowRejectForm(false)}
                          disabled={submitting}
                          className="btn-secondary flex-1"
                        >
                          Cancel
                        </button>
                        <button
                          onClick={() => handleAction("reject")}
                          disabled={submitting || !rejectionReason.trim()}
                          className="btn-danger flex-1"
                        >
                          {submitting ? "..." : "Confirm Reject"}
                        </button>
                      </div>
                    </div>
                  )}

                </div>
              ) : (
                <div className="card p-6">
                  <h2 className="text-lg font-serif font-semibold text-navy-900 mb-4">
                    Review Complete
                  </h2>
                  <div className={`p-4 rounded-lg ${
                    application.status === "approved" ? "bg-sage-50" : "bg-red-50"
                  }`}>
                    <p className={`font-medium ${
                      application.status === "approved" ? "text-sage-800" : "text-red-800"
                    }`}>
                      {application.status === "approved" 
                        ? "Application Approved"
                        : "Application Rejected"
                      }
                    </p>
                    {application.reviewedAt && (
                      <p className="text-sm text-navy-500 mt-1">
                        {formatDate(application.reviewedAt)}
                      </p>
                    )}
                    {application.reviewedBy && (
                      <p className="text-sm text-navy-500">
                        by {application.reviewedBy}
                      </p>
                    )}
                  </div>

                  {application.rejectionReason && (
                    <div className="mt-4 p-4 bg-red-50 border border-red-200 rounded-lg">
                      <p className="text-sm font-medium text-red-800 mb-1">Rejection Reason</p>
                      <p className="text-sm text-red-700">{application.rejectionReason}</p>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </main>
      
      <Footer />
    </div>
  );
}

