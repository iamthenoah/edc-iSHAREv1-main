export type ApplicationStatus = 
  | "pending" 
  | "under_review" 
  | "approved" 
  | "rejected";

export interface OnboardingApplication {
  id: string;
  organizationName: string;
  did: string;
  contactEmail: string;
  acceptedAgreements: string[];
  status: ApplicationStatus;
  submittedAt: string;
  reviewedAt?: string;
  reviewedBy?: string;
  rejectionReason?: string;
  notes?: string;
}

export interface CreateApplicationRequest {
  organizationName: string;
  did: string;
  contactEmail: string;
  acceptedAgreements: string[];
}

export interface ReviewApplicationRequest {
  action: "approve" | "reject";
  notes?: string;
  rejectionReason?: string;
}

export const AGREEMENTS = [
  {
    id: "terms-of-use",
    name: "General Terms of Use",
    description: "Standard terms governing your participation in the iSHARE framework",
    required: true,
  },
  {
    id: "accession-agreement", 
    name: "Accession Agreement for Adhering Parties",
    description: "Framework participation agreement for certified organizations",
    required: true,
  },
] as const;

