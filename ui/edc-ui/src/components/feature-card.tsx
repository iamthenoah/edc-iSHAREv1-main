"use client";

import Link from "next/link";
import clsx from "clsx";

type Props = {
  title: string;
  description: string;
  icon: string;
  href: string;
  color: "purple" | "blue" | "emerald" | "sky";
  features: string[];
};

/**
 * FeatureCard component - Card for ecosystem features
 *
 * Shows:
 * - Feature title and description
 * - Icon and color theming
 * - List of key features
 * - Navigation link
 */
export function FeatureCard({ title, description, icon, href, color, features }: Props) {
  const colorClasses = {
    purple: {
      card: "border-purple-200 bg-purple-50 hover:border-purple-300 dark:border-purple-800/30 dark:bg-purple-900/10",
      icon: "text-purple-600 dark:text-purple-400",
      button: "bg-purple-600 hover:bg-purple-700 hover:text-white focus:ring-purple-500",
      features: "text-purple-800 dark:text-purple-200",
    },
    blue: {
      card: "border-blue-200 bg-blue-50 hover:border-blue-300 dark:border-blue-800/30 dark:bg-blue-900/10",
      icon: "text-blue-600 dark:text-blue-400",
      button: "bg-blue-600 hover:bg-blue-700 hover:text-white focus:ring-blue-500",
      features: "text-blue-800 dark:text-blue-200",
    },
    emerald: {
      card: "border-emerald-200 bg-emerald-50 hover:border-emerald-300 dark:border-emerald-800/30 dark:bg-emerald-900/10",
      icon: "text-emerald-600 dark:text-emerald-400",
      button: "bg-emerald-600 hover:bg-emerald-700 hover:text-white focus:ring-emerald-500",
      features: "text-emerald-800 dark:text-emerald-200",
    },
    sky: {
      card: "border-sky-200 bg-sky-50 hover:border-sky-300 dark:border-sky-800/30 dark:bg-sky-900/10",
      icon: "text-sky-600 dark:text-sky-400",
      button: "bg-sky-600 hover:bg-sky-700 hover:text-white focus:ring-sky-500",
      features: "text-sky-800 dark:text-sky-200",
    },
  };

  const classes = colorClasses[color];

  return (
    <div className={clsx(
      "group relative overflow-hidden rounded-xl border bg-white p-6 shadow-sm transition-all hover:shadow-md dark:bg-white/5",
      classes.card
    )}>
      <div className="space-y-4">
        {/* Header */}
        <div className="flex items-start gap-4">
          <div className={clsx("flex h-12 w-12 items-center justify-center rounded-lg", classes.icon)}>
            <span className="text-2xl">{icon}</span>
          </div>
          <div className="flex-1">
            <h3 className="text-xl font-semibold text-slate-900 dark:text-white">
              {title}
            </h3>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              {description}
            </p>
          </div>
        </div>

        {/* Features List */}
        <ul className="space-y-2">
          {features.map((feature, index) => (
            <li key={index} className="flex items-center gap-2 text-sm">
              <span className="text-emerald-500">✓</span>
              <span className={classes.features}>{feature}</span>
            </li>
          ))}
        </ul>

        {/* Action Button */}
        <div className="pt-2">
          <Link
            href={href}
            className={clsx(
              "inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium text-white transition focus:ring-2 focus:ring-offset-2",
              classes.button
            )}
          >
            Explore {title}
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </Link>
        </div>
      </div>

      {/* Hover Effect */}
      <div className="pointer-events-none absolute inset-0 rounded-xl border border-transparent transition-colors group-hover:border-current" />
    </div>
  );
}
