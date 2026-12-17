import Link from "next/link";
import { Fragment, type ReactNode } from "react";

export interface Crumb {
  label: string;
  href?: string;
}

/** Breadcrumb, title and subtitle on the left; the page's main action on the right. */
export function AdminPageHeader({
  title,
  subtitle,
  breadcrumbs,
  action,
}: {
  title: string;
  subtitle?: string;
  breadcrumbs?: Crumb[];
  action?: ReactNode;
}) {
  return (
    <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
      <div>
        {breadcrumbs && breadcrumbs.length > 0 && (
          <nav className="mb-2 flex items-center gap-1" aria-label="Breadcrumb">
            <Link
              href="/ops-console"
              aria-label="Overview"
              className="text-zinc-400 transition-colors hover:text-zinc-600"
            >
              <svg viewBox="0 0 24 24" fill="none" className="h-3.5 w-3.5">
                <path
                  d="M3 11l9-8 9 8M5 9.5V21h5v-6h4v6h5V9.5"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </Link>
            {breadcrumbs.map((crumb, index) => (
              <Fragment key={crumb.label}>
                <svg viewBox="0 0 24 24" fill="none" className="h-3 w-3 text-zinc-300" aria-hidden="true">
                  <path d="M9 6l6 6-6 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                {crumb.href && index < breadcrumbs.length - 1 ? (
                  <Link
                    href={crumb.href}
                    className="text-xs font-semibold uppercase tracking-widest text-zinc-400 transition-colors hover:text-zinc-600"
                  >
                    {crumb.label}
                  </Link>
                ) : (
                  <span className="text-xs font-semibold uppercase tracking-widest text-zinc-500">
                    {crumb.label}
                  </span>
                )}
              </Fragment>
            ))}
          </nav>
        )}
        <h1 className="text-2xl font-extrabold tracking-tight text-black">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-zinc-400">{subtitle}</p>}
      </div>
      {action && <div className="shrink-0 sm:mt-1">{action}</div>}
    </div>
  );
}
