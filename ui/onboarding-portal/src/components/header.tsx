import Link from "next/link";
import { CertificateSeal } from "./certificate-seal";

interface HeaderProps {
  showAdminLink?: boolean;
}

export function Header({ showAdminLink = false }: HeaderProps) {
  return (
    <header className="border-b border-navy-200 bg-white/80 backdrop-blur-sm sticky top-0 z-50">
      <div className="max-w-6xl mx-auto px-6 py-4">
        <div className="flex items-center justify-between">
          <Link href="/" className="flex items-center gap-3 no-underline group">
            <CertificateSeal size="sm" />
            <div>
              <h1 className="text-lg font-serif font-semibold text-navy-900 group-hover:text-navy-700 transition-colors">
                iSHARE Framework
              </h1>
              <p className="text-xs text-navy-500 tracking-wide uppercase">
                Compliance Certification
              </p>
            </div>
          </Link>
          
          <nav className="flex items-center gap-6">
            <Link 
              href="/" 
              className="text-sm font-medium text-navy-600 hover:text-navy-900 no-underline transition-colors"
            >
              Apply
            </Link>
            <Link 
              href="/status/check" 
              className="text-sm font-medium text-navy-600 hover:text-navy-900 no-underline transition-colors"
            >
              Check Status
            </Link>
            {showAdminLink && (
              <Link 
                href="/admin" 
                className="text-sm font-medium text-navy-600 hover:text-navy-900 no-underline transition-colors"
              >
                Admin
              </Link>
            )}
          </nav>
        </div>
      </div>
    </header>
  );
}

