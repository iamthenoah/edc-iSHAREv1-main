"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ThemeToggleCompact } from "@/components/theme-toggle";
import { ParticipantInfoDropdown } from "@/components/participant-info-dropdown";

type NavLinkProps = {
  href: string;
  children: React.ReactNode;
  isActive: boolean;
};

function NavLink({ href, children, isActive }: NavLinkProps) {
  return (
    <Link
      href={href}
      className={`rounded-lg px-3 py-2 text-sm font-medium transition ${
        isActive
          ? "bg-slate-900 text-white dark:bg-white dark:text-slate-900"
          : "text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-white/10"
      }`}
      aria-current={isActive ? "page" : undefined}
    >
      {children}
    </Link>
  );
}

export function TopNav() {
  const pathname = usePathname();

  const isActive = (path: string) => {
    if (path === "/") {
      return pathname === "/";
    }
    return pathname.startsWith(path);
  };

  return (
    <nav className="border-b border-slate-200 bg-white dark:border-white/10 dark:bg-slate-900">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-6 py-4">
        <div className="flex items-center gap-6">
          <div className="hidden items-center gap-1 md:flex">
            <NavLink href="/" isActive={isActive("/")}>
              Home
            </NavLink>
            <NavLink href="/dataspace" isActive={isActive("/dataspace")}>
              Space
            </NavLink>
            <NavLink href="/catalog" isActive={isActive("/catalog")}>
              Catalog
            </NavLink>
            <NavLink href="/contracts" isActive={isActive("/contracts")}>
              Contracts & Transfers
            </NavLink>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <ParticipantInfoDropdown participantId="did:web:pa1.test" />
          <ThemeToggleCompact />
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-1 border-t border-slate-200 px-6 py-2 dark:border-white/10 md:hidden">
        <NavLink href="/" isActive={isActive("/")}>
          Home
        </NavLink>
        <NavLink href="/dataspace" isActive={isActive("/dataspace")}>
          Space
        </NavLink>
        <NavLink href="/catalog" isActive={isActive("/catalog")}>
          Catalog
        </NavLink>
        <NavLink href="/contracts" isActive={isActive("/contracts")}>
          Contracts & Transfers
        </NavLink>
      </div>
    </nav>
  );
}

