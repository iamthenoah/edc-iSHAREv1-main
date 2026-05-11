"use client";

import { useState } from "react";
import { Header } from "@/components/header";
import { Footer } from "@/components/footer";
import { CertificateSeal } from "@/components/certificate-seal";
import { AGREEMENTS } from "@/lib/types";
import Link from "next/link";

interface FormData {
  organizationName: string;
  did: string;
  contactEmail: string;
  acceptedAgreements: string[];
}

interface FormErrors {
  organizationName?: string;
  did?: string;
  contactEmail?: string;
  agreements?: string;
}

export default function OnboardingPage() {
  const [formData, setFormData] = useState<FormData>({
    organizationName: "",
    did: "",
    contactEmail: "",
    acceptedAgreements: [],
  });
  const [errors, setErrors] = useState<FormErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedId, setSubmittedId] = useState<string | null>(null);

  const validateForm = (): boolean => {
    const newErrors: FormErrors = {};

    if (!formData.organizationName.trim()) {
      newErrors.organizationName = "Organization name is required";
    }

    if (!formData.did.trim()) {
      newErrors.did = "DID is required";
    } else if (!formData.did.startsWith("did:web:")) {
      newErrors.did = "DID must be in did:web format (e.g., did:web:example.com)";
    }

    if (!formData.contactEmail.trim()) {
      newErrors.contactEmail = "Contact email is required";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.contactEmail)) {
      newErrors.contactEmail = "Please enter a valid email address";
    }

    const requiredAgreements = AGREEMENTS.filter(a => a.required).map(a => a.id);
    const missingAgreements = requiredAgreements.filter(
      id => !formData.acceptedAgreements.includes(id)
    );
    if (missingAgreements.length > 0) {
      newErrors.agreements = "You must accept all required agreements";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm()) return;
    
    setIsSubmitting(true);
    try {
      const response = await fetch("/api/applications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });

      if (response.ok) {
        const result = await response.json();
        setSubmittedId(result.id);
      } else {
        const error = await response.json();
        setErrors({ agreements: error.error || "Submission failed" });
      }
    } catch {
      setErrors({ agreements: "Network error. Please try again." });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleAgreementChange = (agreementId: string, checked: boolean) => {
    setFormData(prev => ({
      ...prev,
      acceptedAgreements: checked
        ? [...prev.acceptedAgreements, agreementId]
        : prev.acceptedAgreements.filter(id => id !== agreementId),
    }));
  };

  if (submittedId) {
    return (
      <div className="min-h-screen flex flex-col">
        <Header showAdminLink />
        <main className="flex-1 flex items-center justify-center px-6 py-12">
          <div className="card p-10 max-w-lg text-center animate-fade-in">
            <div className="flex justify-center mb-6">
              <div className="w-20 h-20 rounded-full bg-sage-100 flex items-center justify-center">
                <svg className="w-10 h-10 text-sage-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
              </div>
            </div>
            
            <h2 className="text-2xl font-serif font-semibold text-navy-900 mb-3">
              Application Submitted
            </h2>
            <p className="text-navy-600 mb-6">
              Your application for iSHARE Framework compliance has been received and is pending review.
            </p>
            
            <div className="bg-navy-50 rounded-lg p-4 mb-6">
              <p className="text-xs text-navy-500 uppercase tracking-wide mb-1">
                Application Reference
              </p>
              <p className="font-mono text-lg text-navy-800 font-medium">
                {submittedId}
              </p>
            </div>
            
            <p className="text-sm text-navy-500 mb-6">
              Save this reference to check your application status at any time.
            </p>
            
            <div className="flex gap-3 justify-center">
              <Link href={`/status/${submittedId}`} className="btn-primary no-underline">
                View Status
              </Link>
              <button 
                onClick={() => {
                  setSubmittedId(null);
                  setFormData({ organizationName: "", did: "", contactEmail: "", acceptedAgreements: [] });
                }}
                className="btn-secondary"
              >
                New Application
              </button>
            </div>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Header showAdminLink />
      
      <main className="flex-1 px-6 py-12">
        <div className="max-w-4xl mx-auto">
          {/* Hero Section */}
          <div className="text-center mb-12 animate-fade-in">
            <div className="flex justify-center mb-6">
              <CertificateSeal size="lg" />
            </div>
            <h1 className="text-4xl md:text-5xl font-serif font-bold text-navy-900 mb-4">
              Framework Compliance
              <span className="block text-gold-600 mt-2">Certification</span>
            </h1>
            <p className="text-lg text-navy-600 max-w-2xl mx-auto">
              Join the iSHARE trusted data ecosystem. Apply for framework compliance 
              certification to enable secure, authorized data exchange with verified participants.
            </p>
          </div>

          {/* Application Form */}
          <div className="card p-8 md:p-10 animate-slide-up">
            <div className="flex items-center gap-3 mb-8 pb-6 border-b border-navy-100">
              <div className="w-10 h-10 rounded-full bg-gold-100 flex items-center justify-center">
                <span className="text-gold-700 text-lg">✦</span>
              </div>
              <div>
                <h2 className="text-xl font-serif font-semibold text-navy-900">
                  Compliance Application
                </h2>
                <p className="text-sm text-navy-500">
                  Complete all required fields to submit your application
                </p>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Organization Name */}
              <div>
                <label htmlFor="organizationName" className="block text-sm font-medium text-navy-700 mb-2">
                  Organization Name <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  id="organizationName"
                  value={formData.organizationName}
                  onChange={e => setFormData(prev => ({ ...prev, organizationName: e.target.value }))}
                  className="input-field"
                  placeholder="e.g., Nordic Healthcare Solutions"
                />
                {errors.organizationName && (
                  <p className="mt-1 text-sm text-red-600">{errors.organizationName}</p>
                )}
              </div>

              {/* DID */}
              <div>
                <label htmlFor="did" className="block text-sm font-medium text-navy-700 mb-2">
                  DID:WEB Identifier <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  id="did"
                  value={formData.did}
                  onChange={e => setFormData(prev => ({ ...prev, did: e.target.value }))}
                  className="input-field font-mono"
                  placeholder="did:web:your-domain.example"
                />
                <p className="mt-1 text-xs text-navy-500">
                  Your organization&apos;s decentralized identifier for the dataspace
                </p>
                {errors.did && (
                  <p className="mt-1 text-sm text-red-600">{errors.did}</p>
                )}
              </div>

              {/* Contact Email */}
              <div>
                <label htmlFor="contactEmail" className="block text-sm font-medium text-navy-700 mb-2">
                  Contact Email <span className="text-red-500">*</span>
                </label>
                <input
                  type="email"
                  id="contactEmail"
                  value={formData.contactEmail}
                  onChange={e => setFormData(prev => ({ ...prev, contactEmail: e.target.value }))}
                  className="input-field"
                  placeholder="compliance@your-organization.example"
                />
                {errors.contactEmail && (
                  <p className="mt-1 text-sm text-red-600">{errors.contactEmail}</p>
                )}
              </div>

              {/* Agreements */}
              <div className="pt-4 border-t border-navy-100">
                <h3 className="text-sm font-medium text-navy-700 mb-4">
                  Framework Agreements <span className="text-red-500">*</span>
                </h3>
                <div className="space-y-4">
                  {AGREEMENTS.map(agreement => (
                    <label 
                      key={agreement.id}
                      className="flex items-start gap-3 p-4 rounded-lg border-2 border-navy-100 hover:border-navy-200 cursor-pointer transition-colors"
                    >
                      <input
                        type="checkbox"
                        checked={formData.acceptedAgreements.includes(agreement.id)}
                        onChange={e => handleAgreementChange(agreement.id, e.target.checked)}
                        className="checkbox-custom mt-0.5"
                      />
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <span className="font-medium text-navy-800">{agreement.name}</span>
                          {agreement.required && (
                            <span className="text-xs bg-navy-100 text-navy-600 px-2 py-0.5 rounded">
                              Required
                            </span>
                          )}
                        </div>
                        <p className="text-sm text-navy-500 mt-1">{agreement.description}</p>
                      </div>
                    </label>
                  ))}
                </div>
                {errors.agreements && (
                  <p className="mt-2 text-sm text-red-600">{errors.agreements}</p>
                )}
              </div>

              {/* Submit */}
              <div className="pt-6">
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="btn-primary w-full flex items-center justify-center gap-2 text-lg py-4"
                >
                  {isSubmitting ? (
                    <>
                      <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                        <circle 
                          className="opacity-25" 
                          cx="12" cy="12" r="10" 
                          stroke="currentColor" 
                          strokeWidth="4"
                          fill="none"
                        />
                        <path 
                          className="opacity-75" 
                          fill="currentColor" 
                          d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                        />
                      </svg>
                      Submitting...
                    </>
                  ) : (
                    <>
                      <span>Submit Application</span>
                      <span>→</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      </main>
      
      <Footer />
    </div>
  );
}

