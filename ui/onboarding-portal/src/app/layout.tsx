import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "iSHARE Framework Compliance | Certification Portal",
  description: "Apply for framework compliance certification to join the iSHARE trusted data ecosystem",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="pattern-overlay">
        {children}
      </body>
    </html>
  );
}

