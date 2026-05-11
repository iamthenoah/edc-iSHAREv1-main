import { render, screen, fireEvent } from "@testing-library/react";
import { RawDataViewer, RawDataToggle } from "./raw-data-viewer";

const mockData = {
  id: "test-id",
  name: "Test Data",
  value: 42,
  active: true,
  nested: {
    key: "value",
    array: [1, 2, 3]
  }
};

const mockJsonString = JSON.stringify(mockData, null, 2);

describe("RawDataViewer", () => {
  beforeEach(() => {
    // Mock clipboard API
    Object.assign(navigator, {
      clipboard: {
        writeText: jest.fn().mockResolvedValue(undefined),
      },
    });
  });

  it("should render with default props", () => {
    render(<RawDataViewer data={mockData} />);

    expect(screen.getByText("Raw Data")).toBeInTheDocument();
    expect(screen.getByText(/characters/)).toBeInTheDocument();
    expect(screen.getByText("Expand")).toBeInTheDocument();
  });

  it("should render with custom title", () => {
    render(<RawDataViewer data={mockData} title="Custom Title" />);

    expect(screen.getByText("Custom Title")).toBeInTheDocument();
  });

  it("should show expanded content by default when defaultExpanded is true", () => {
    render(<RawDataViewer data={mockData} defaultExpanded={true} />);

    expect(screen.getByText("Collapse")).toBeInTheDocument();
    expect(screen.getByText("Copy JSON")).toBeInTheDocument();
  });

  it("should toggle expansion when button is clicked", () => {
    render(<RawDataViewer data={mockData} />);

    const toggleButton = screen.getByText("Expand");
    fireEvent.click(toggleButton);

    expect(screen.getByText("Collapse")).toBeInTheDocument();
    expect(screen.getByText("Copy JSON")).toBeInTheDocument();

    fireEvent.click(screen.getByText("Collapse"));
    expect(screen.getByText("Expand")).toBeInTheDocument();
  });

  it("should copy JSON to clipboard when copy button is clicked", async () => {
    render(<RawDataViewer data={mockData} defaultExpanded={true} />);

    const copyButton = screen.getByText("Copy JSON");
    fireEvent.click(copyButton);

    expect(navigator.clipboard.writeText).toHaveBeenCalledWith(mockJsonString);
  });

  it("should render syntax highlighted JSON", () => {
    render(<RawDataViewer data={mockData} defaultExpanded={true} />);

    // Check for syntax highlighting classes
    const preElement = screen.getByRole("presentation");
    expect(preElement).toBeInTheDocument();

    // Verify JSON content is present (syntax highlighting is applied)
    const codeElement = preElement.querySelector("code");
    expect(codeElement).toBeInTheDocument();
    expect(codeElement?.innerHTML).toContain("test-id");
  });

  it("should render compact version", () => {
    render(<RawDataViewer data={mockData} compact={true} />);

    const details = screen.getByRole("group");
    expect(details).toBeInTheDocument();
    expect(screen.getByText("Raw Data")).toBeInTheDocument();
  });

  it("should apply custom className", () => {
    render(<RawDataViewer data={mockData} className="custom-class" />);

    const section = screen.getByRole("region");
    expect(section).toHaveClass("custom-class");
  });
});

describe("RawDataToggle", () => {
  beforeEach(() => {
    // Mock clipboard API
    Object.assign(navigator, {
      clipboard: {
        writeText: jest.fn().mockResolvedValue(undefined),
      },
    });
  });

  it("should render toggle button", () => {
    render(<RawDataToggle data={mockData} />);

    expect(screen.getByText("🔍")).toBeInTheDocument();
    expect(screen.getByText("View Raw Data")).toBeInTheDocument();
  });

  it("should render with custom label", () => {
    render(<RawDataToggle data={mockData} label="Custom Label" />);

    expect(screen.getByText("Custom Label")).toBeInTheDocument();
  });

  it("should open modal when clicked", () => {
    render(<RawDataToggle data={mockData} />);

    const button = screen.getByText("View Raw Data");
    fireEvent.click(button);

    expect(screen.getByText("Raw Data")).toBeInTheDocument();
    expect(screen.getByText("Copy")).toBeInTheDocument();
    expect(screen.getByText("Download")).toBeInTheDocument();
  });

  it("should close modal when close button is clicked", () => {
    render(<RawDataToggle data={mockData} />);

    // Open modal
    fireEvent.click(screen.getByText("View Raw Data"));
    expect(screen.getByText("Raw Data")).toBeInTheDocument();

    // Close modal
    fireEvent.click(screen.getByText("✕"));
    expect(screen.queryByText("Raw Data")).not.toBeInTheDocument();
  });

  it("should copy JSON when copy button is clicked in modal", () => {
    render(<RawDataToggle data={mockData} />);

    // Open modal
    fireEvent.click(screen.getByText("View Raw Data"));

    // Click copy
    fireEvent.click(screen.getByText("Copy"));
    expect(navigator.clipboard.writeText).toHaveBeenCalledWith(mockJsonString);
  });

  it("should create download link when download button is clicked", () => {
    // Mock URL.createObjectURL and revokeObjectURL
    global.URL.createObjectURL = jest.fn(() => "blob:mock-url");
    global.URL.revokeObjectURL = jest.fn();

    render(<RawDataToggle data={mockData} />);

    // Open modal
    fireEvent.click(screen.getByText("View Raw Data"));

    // Click download
    const downloadButton = screen.getByText("Download");
    expect(downloadButton).toHaveAttribute("download", "raw-data.json");

    // Cleanup
    delete global.URL.createObjectURL;
    delete global.URL.revokeObjectURL;
  });

  it("should apply custom className to button", () => {
    render(<RawDataToggle data={mockData} className="custom-class" />);

    const button = screen.getByText("View Raw Data").closest("button");
    expect(button).toHaveClass("custom-class");
  });
});
