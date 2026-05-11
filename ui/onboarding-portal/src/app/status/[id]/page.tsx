"use client";

import { useEffect, useState, use } from "react";
import { Header } from "@/components/header";
import { Footer } from "@/components/footer";
import { StatusBadge } from "@/components/status-badge";
import { ApplicationStatus } from "@/lib/types";
import Link from "next/link";

interface ApplicationInfo {
  id: string;
  organizationName: string;
  status: ApplicationStatus;
  submittedAt: string;
  reviewedAt?: string;
  rejectionReason?: string;
}

export default function StatusPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params);
  const [application, setApplication] = useState<ApplicationInfo | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStatus = async () => {
      try {
        const response = await fetch(`/api/applications/${resolvedParams.id}`);
        if (response.ok) {
          const data = await response.json();
          setApplication(data);
        } else if (response.status === 404) {
          setError("Application not found. Please check your reference ID.");
        } else {
          setError("Failed to fetch application status.");
        }
      } catch {
        setError("Network error. Please try again.");
      } finally {
        setLoading(false);
      }
    };

    fetchStatus();
  }, [resolvedParams.id]);

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Header showAdminLink />
      
      <main className="flex-1 px-6 py-12">
        <div className="max-w-2xl mx-auto">
          <div className="text-center mb-8">
            <h1 className="text-3xl font-serif font-bold text-navy-900 mb-2">
              Application Status
            </h1>
            <p className="text-navy-600">
              Track the progress of your compliance application
            </p>
          </div>

          {loading ? (
            <div className="card p-10 text-center">
              <div className="animate-spin w-10 h-10 border-4 border-navy-200 border-t-gold-500 rounded-full mx-auto" />
              <p className="mt-4 text-navy-600">Loading application status...</p>
            </div>
          ) : error ? (
            <div className="card p-10 text-center">
              <div className="w-16 h-16 rounded-full bg-red-100 flex items-center justify-center mx-auto mb-4">
                <span className="text-2xl">⚠</span>
              </div>
              <h2 className="text-xl font-serif font-semibold text-navy-900 mb-2">
                Unable to Load Status
              </h2>
              <p className="text-navy-600 mb-6">{error}</p>
              <Link href="/status/check" className="btn-secondary no-underline">
                Try Another ID
              </Link>
            </div>
          ) : application ? (
            <div className="card overflow-hidden animate-fade-in">
              {/* Status Header */}
              <div className={`p-6 ${
                application.status === "approved" ? "bg-sage-50" :
                application.status === "rejected" ? "bg-red-50" :
                "bg-amber-50"
              }`}>
                <div className="flex items-center justify-between mb-4">
                  <StatusBadge status={application.status} size="md" />
                  <span className="font-mono text-sm text-navy-500">
                    {application.id}
                  </span>
                </div>
                <h2 className="text-2xl font-serif font-semibold text-navy-900">
                  {application.organizationName}
                </h2>
              </div>

              {/* Status Timeline */}
              <div className="p-6 space-y-4">
                <div className="flex items-start gap-4">
                  <div className="w-8 h-8 rounded-full bg-sage-100 flex items-center justify-center flex-shrink-0">
                    <span className="text-sage-600">✓</span>
                  </div>
                  <div className="flex-1">
                    <p className="font-medium text-navy-800">Application Submitted</p>
                    <p className="text-sm text-navy-500">{formatDate(application.submittedAt)}</p>
                  </div>
                </div>

                <div className="flex items-start gap-4">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${
                    application.status === "pending" 
                      ? "bg-navy-100 animate-pulse-subtle" 
                      : "bg-sage-100"
                  }`}>
                    <span className={application.status === "pending" ? "text-navy-400" : "text-sage-600"}>
                      {application.status === "pending" ? "○" : "✓"}
                    </span>
                  </div>
                  <div className="flex-1">
                    <p className={`font-medium ${application.status === "pending" ? "text-navy-400" : "text-navy-800"}`}>
                      Review in Progress
                    </p>
                    <p className="text-sm text-navy-500">
                      {application.status === "pending" 
                        ? "Waiting for administrator review"
                        : "Review completed"
                      }
                    </p>
                  </div>
                </div>

                {(application.status === "approved" || application.status === "rejected") && (
                  <div className="flex items-start gap-4">
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${
                      application.status === "approved" ? "bg-sage-100" : "bg-red-100"
                    }`}>
                      <span className={application.status === "approved" ? "text-sage-600" : "text-red-600"}>
                        {application.status === "approved" ? "✓" : "✕"}
                      </span>
                    </div>
                    <div className="flex-1">
                      <p className="font-medium text-navy-800">
                        {application.status === "approved" ? "Certification Approved" : "Application Rejected"}
                      </p>
                      {application.reviewedAt && (
                        <p className="text-sm text-navy-500">{formatDate(application.reviewedAt)}</p>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Rejection Reason */}
              {application.status === "rejected" && application.rejectionReason && (
                <div className="px-6 pb-6">
                  <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
                    <p className="text-sm font-medium text-red-800 mb-1">Reason for Rejection</p>
                    <p className="text-sm text-red-700">{application.rejectionReason}</p>
                  </div>
                </div>
              )}

              {/* Next Steps */}
              <div className="p-6 bg-navy-50 border-t border-navy-100">
                <h3 className="text-sm font-semibold text-navy-800 uppercase tracking-wide mb-2">
                  {application.status === "approved" ? "Next Steps" : 
                   application.status === "rejected" ? "What Now?" : "While You Wait"}
                </h3>
                <p className="text-sm text-navy-600 mb-4">
                  {application.status === "approved" 
                    ? "Your organization is now certified for iSHARE Framework compliance. You can now request your compliance credential using the details below."
                    : application.status === "rejected"
                    ? "Review the rejection reason above and consider reapplying with the necessary corrections."
                    : "Our team is reviewing your application. You'll receive an email notification when the review is complete."
                  }
                </p>
                
                {application.status === "approved" && (
                  <div className="mt-4 p-4 bg-white border border-navy-200 rounded-lg">
                    <h4 className="text-xs font-semibold text-navy-800 uppercase tracking-wide mb-3">
                      Request Your Compliance Credential
                    </h4>
                    <p className="text-xs text-navy-600 mb-3">
                      Use the following details to request your iSHARE Framework Compliance Credential:
                    </p>
                    <div className="space-y-2">
                      <div>
                        <span className="text-xs font-medium text-navy-700">Issuer DID:</span>
                        <p className="font-mono text-xs text-navy-900 mt-0.5 break-all">
                          did:web:issuer.test
                        </p>
                      </div>
                      <div>
                        <span className="text-xs font-medium text-navy-700">Credential Type:</span>
                        <p className="font-mono text-xs text-navy-900 mt-0.5 break-all">
                          IshareFrameworkComplianceCredential
                        </p>
                      </div>
                      <div>
                        <span className="text-xs font-medium text-navy-700">Format:</span>
                        <p className="font-mono text-xs text-navy-900 mt-0.5 break-all">
                          VC1_0_JWT
                        </p>
                      </div>
                      <div>
                        <span className="text-xs font-medium text-navy-700">Credential Definition ID:</span>
                        <p className="font-mono text-xs text-navy-900 mt-0.5 break-all">
                          ishare-framework-compliance-def
                        </p>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          ) : null}

          <div className="mt-6 text-center">
            <Link href="/" className="text-sm text-navy-600 hover:text-navy-800 no-underline">
              ← Back to Application Form
            </Link>
          </div>
        </div>
      </main>
      
      <Footer />
    </div>
  );
}

