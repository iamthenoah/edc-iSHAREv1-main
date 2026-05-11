import { render, screen, waitFor } from "@testing-library/react";
import { ParticipantOverviewCard } from "./participant-overview-card";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

// Mock the useParticipantInfo hook
jest.mock("@/lib/ishare-participant-api", () => ({
  useParticipantInfo: jest.fn(),
}));

const mockUseParticipantInfo = require("@/lib/ishare-participant-api").useParticipantInfo;

const createWrapper = () => {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
      },
    },
  });
  return ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
};

describe("ParticipantOverviewCard", () => {
  const mockParticipant = {
    id: "did:web:pa0.test",
    name: "PA0 - AlpineCare Medical Center",
    description: "Healthcare provider",
    role: "ServiceProvider",
    hasOfferCatalog: true,
    catalogUrl: "/?provider=https://pa0.test/api/dsp",
  };

  const mockParticipantInfo = {
    participantId: "did:web:pa0.test",
    name: "AlpineCare Medical Center",
    status: "Active" as const,
    roles: [{ role: "ServiceProvider", start_date: "2024-01-01" }],
    agreements: [
      {
        type: "AccessionAgreement",
        title: "Data Space Agreement",
        status: "Active",
        framework: "iSHARE",
        start_date: "2024-01-01",
      },
      {
        type: "TermsOfUse",
        title: "General Terms of Use",
        status: "Active",
        framework: "iSHARE",
        start_date: "2024-01-01",
      },
    ],
    adherence: {
      status: "Adherent",
      validUntil: "2026-01-01",
    },
    certificates: [],
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("should display participant info", async () => {
    mockUseParticipantInfo.mockReturnValue({
      data: mockParticipantInfo,
      isLoading: false,
      error: null,
    });

    render(<ParticipantOverviewCard participant={mockParticipant} />, {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(screen.getByText("AlpineCare Medical Center")).toBeInTheDocument();
      expect(screen.getByText("did:web:pa0.test")).toBeInTheDocument();
      expect(screen.getByText("Active")).toBeInTheDocument();
    });
  });

  it("should show View Catalog button for providers", async () => {
    mockUseParticipantInfo.mockReturnValue({
      data: mockParticipantInfo,
      isLoading: false,
      error: null,
    });

    render(<ParticipantOverviewCard participant={mockParticipant} />, {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(screen.getByText("View Catalog")).toBeInTheDocument();
    });
  });

  it("should not show View Catalog button for non-providers", async () => {
    mockUseParticipantInfo.mockReturnValue({
      data: mockParticipantInfo,
      isLoading: false,
      error: null,
    });

    const consumer = { ...mockParticipant, hasOfferCatalog: false };
    render(<ParticipantOverviewCard participant={consumer} />, {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(screen.queryByText("View Catalog")).not.toBeInTheDocument();
    });
  });

  it("should display loading skeleton", () => {
    mockUseParticipantInfo.mockReturnValue({
      data: null,
      isLoading: true,
      error: null,
    });

    const { container } = render(
      <ParticipantOverviewCard participant={mockParticipant} />,
      { wrapper: createWrapper() }
    );

    expect(container.querySelector(".animate-pulse")).toBeInTheDocument();
  });

  it("should handle error state", async () => {
    mockUseParticipantInfo.mockReturnValue({
      data: null,
      isLoading: false,
      error: new Error("Network error"),
    });

    render(<ParticipantOverviewCard participant={mockParticipant} />, {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(screen.getByText("Failed to load participant")).toBeInTheDocument();
    });
  });

  it("should display role badge with correct icon", async () => {
    mockUseParticipantInfo.mockReturnValue({
      data: mockParticipantInfo,
      isLoading: false,
      error: null,
    });

    render(<ParticipantOverviewCard participant={mockParticipant} />, {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(screen.getByText("🏥")).toBeInTheDocument();
      expect(screen.getByText("Service Provider")).toBeInTheDocument();
    });
  });

  it("should display correct stats", async () => {
    mockUseParticipantInfo.mockReturnValue({
      data: mockParticipantInfo,
      isLoading: false,
      error: null,
    });

    render(<ParticipantOverviewCard participant={mockParticipant} />, {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(screen.getByText("Roles")).toBeInTheDocument();
      expect(screen.getByText("1")).toBeInTheDocument();
      expect(screen.getByText("Agreements")).toBeInTheDocument();
      expect(screen.getByText("2")).toBeInTheDocument();
    });
  });
});

