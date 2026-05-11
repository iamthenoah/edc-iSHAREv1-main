"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Header } from "@/components/header";
import { Footer } from "@/components/footer";
import { StatusBadge } from "@/components/status-badge";
import { OnboardingApplication, ApplicationStatus } from "@/lib/types";

const ADMIN_KEY = "admin-secret";

export default function AdminDashboard() {
  const [applications, setApplications] = useState<OnboardingApplication[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<ApplicationStatus | "all">("all");

  const fetchApplications = async () => {
    try {
      const url = filter === "all" 
        ? "/api/admin/applications" 
        : `/api/admin/applications?status=${filter}`;
      
      const response = await fetch(url, {
        headers: { "x-admin-key": ADMIN_KEY },
      });
      
      if (response.ok) {
        const data = await response.json();
        setApplications(data);
      } else {
        setError("Failed to fetch applications");
      }
    } catch {
      setError("Network error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchApplications();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filter]);

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

    if (diffHours < 1) return "Just now";
    if (diffHours < 24) return `${diffHours} hour${diffHours > 1 ? "s" : ""} ago`;
    if (diffDays < 7) return `${diffDays} day${diffDays > 1 ? "s" : ""} ago`;
    
    return date.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

  const pendingCount = applications.filter(a => a.status === "pending").length;
  const approvedCount = applications.filter(a => a.status === "approved").length;

  return (
    <div className="min-h-screen flex flex-col bg-navy-50">
      <Header />
      
      <main className="flex-1 px-6 py-8">
        <div className="max-w-6xl mx-auto">
          {/* Header */}
          <div className="flex items-center justify-between mb-8">
            <div>
              <h1 className="text-3xl font-serif font-bold text-navy-900">
                Admin Dashboard
              </h1>
              <p className="text-navy-600 mt-1">
                Review and manage compliance applications
              </p>
            </div>
            <button 
              onClick={fetchApplications}
              className="btn-secondary flex items-center gap-2"
            >
              <span>↻</span>
              Refresh
            </button>
          </div>

          {/* Stats Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
            <div className="card p-6">
              <p className="text-sm font-medium text-navy-500 uppercase tracking-wide">
                Pending Review
              </p>
              <p className="text-3xl font-bold text-amber-600 mt-2">{pendingCount}</p>
            </div>
            <div className="card p-6">
              <p className="text-sm font-medium text-navy-500 uppercase tracking-wide">
                Approved
              </p>
              <p className="text-3xl font-bold text-sage-600 mt-2">{approvedCount}</p>
            </div>
            <div className="card p-6">
              <p className="text-sm font-medium text-navy-500 uppercase tracking-wide">
                Total Applications
              </p>
              <p className="text-3xl font-bold text-navy-800 mt-2">{applications.length}</p>
            </div>
          </div>

          {/* Filter Tabs */}
          <div className="flex gap-2 mb-6">
            {(["all", "pending", "approved", "rejected"] as const).map(status => (
              <button
                key={status}
                onClick={() => setFilter(status)}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                  filter === status
                    ? "bg-navy-800 text-white"
                    : "bg-white text-navy-600 hover:bg-navy-100"
                }`}
              >
                {status.charAt(0).toUpperCase() + status.slice(1)}
              </button>
            ))}
          </div>

          {/* Applications List */}
          {loading ? (
            <div className="card p-10 text-center">
              <div className="animate-spin w-10 h-10 border-4 border-navy-200 border-t-gold-500 rounded-full mx-auto" />
              <p className="mt-4 text-navy-600">Loading applications...</p>
            </div>
          ) : error ? (
            <div className="card p-10 text-center">
              <p className="text-red-600">{error}</p>
            </div>
          ) : applications.length === 0 ? (
            <div className="card p-10 text-center">
              <div className="w-16 h-16 rounded-full bg-navy-100 flex items-center justify-center mx-auto mb-4">
                <span className="text-2xl">📋</span>
              </div>
              <p className="text-navy-600">No applications found</p>
            </div>
          ) : (
            <div className="space-y-4">
              {applications.map(app => (
                <Link 
                  key={app.id}
                  href={`/admin/applications/${app.id}`}
                  className="card p-6 block hover:shadow-xl transition-shadow no-underline group"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <h3 className="text-lg font-semibold text-navy-900 group-hover:text-gold-700 transition-colors">
                          {app.organizationName}
                        </h3>
                        <StatusBadge status={app.status} size="sm" />
                      </div>
                      <p className="font-mono text-sm text-navy-500 mb-1">
                        {app.did}
                      </p>
                      <p className="text-sm text-navy-400">
                        Submitted {formatDate(app.submittedAt)} • {app.contactEmail}
                      </p>
                    </div>
                    <div className="text-navy-400 group-hover:text-gold-600 transition-colors">
                      →
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </main>
      
      <Footer />
    </div>
  );
}

