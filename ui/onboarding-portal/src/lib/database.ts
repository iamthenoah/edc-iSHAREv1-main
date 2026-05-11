import { OnboardingApplication, ApplicationStatus } from "./types";

// In-memory database for demo purposes
// In production, this would be a real database

class ApplicationDatabase {
  private applications: Map<string, OnboardingApplication> = new Map();

  constructor() {
    // Seed some demo data
    this.seedDemoData();
  }

  private seedDemoData() {
    const now = new Date();
    
    // Recently approved application
    this.applications.set("demo-approved-1", {
      id: "demo-approved-1",
      organizationName: "AlpineCare Medical Center",
      did: "did:web:pa0.test",
      contactEmail: "admin@alpinecare.example",
      acceptedAgreements: ["terms-of-use", "accession-agreement"],
      status: "approved",
      submittedAt: new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000).toISOString(),
      reviewedAt: new Date(now.getTime() - 3 * 24 * 60 * 60 * 1000).toISOString(),
      reviewedBy: "Dataspace Administrator",
    });

    // Pending application
    this.applications.set("demo-pending-1", {
      id: "demo-pending-1", 
      organizationName: "MedTech Solutions GmbH",
      did: "did:web:medtech.example",
      contactEmail: "compliance@medtech.example",
      acceptedAgreements: ["terms-of-use", "accession-agreement"],
      status: "pending",
      submittedAt: new Date(now.getTime() - 1 * 24 * 60 * 60 * 1000).toISOString(),
    });
  }

  generateId(): string {
    return `app-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
  }

  create(application: OnboardingApplication): OnboardingApplication {
    this.applications.set(application.id, application);
    return application;
  }

  findById(id: string): OnboardingApplication | undefined {
    return this.applications.get(id);
  }

  findAll(): OnboardingApplication[] {
    return Array.from(this.applications.values())
      .sort((a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime());
  }

  findByStatus(status: ApplicationStatus): OnboardingApplication[] {
    return this.findAll().filter(app => app.status === status);
  }

  update(id: string, updates: Partial<OnboardingApplication>): OnboardingApplication | undefined {
    const existing = this.applications.get(id);
    if (!existing) return undefined;
    
    const updated = { ...existing, ...updates };
    this.applications.set(id, updated);
    return updated;
  }

  delete(id: string): boolean {
    return this.applications.delete(id);
  }
}

// Singleton instance
export const db = new ApplicationDatabase();

