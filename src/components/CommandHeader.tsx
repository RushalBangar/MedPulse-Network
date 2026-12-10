/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Strict 3-Zone Clinical Top Bar & Responsive Mobile Navigation Strip.
 */

import React from "react";
import { ActiveSection } from "../hooks/useSupplyNetworkState";

interface CommandHeaderProps {
  activeSection: ActiveSection;
  isGeneratingBrief: boolean;
  onSelectSection: (section: ActiveSection) => void;
  onRunAiAudit: () => void;
}

const NAV_ITEMS: { id: ActiveSection; label: string }[] = [
  { id: "all", label: "Command Overview" },
  { id: "stockout", label: "Stockout Intelligence" },
  { id: "expiry", label: "Expiry Watch" },
  { id: "redistribution", label: "Smart Redistribution" },
  { id: "procurement", label: "Procurement Plan" },
];

export const CommandHeader: React.FC<CommandHeaderProps> = React.memo(
  ({ activeSection, isGeneratingBrief, onSelectSection, onRunAiAudit }) => {
    return (
      <>
        <header
          role="banner"
          className="sticky top-0 z-30 bg-white/95 backdrop-blur-xs border-b border-slate-200 px-6 py-3.5 flex items-center justify-between gap-8"
        >
          {/* Zone 1: Single brand element with custom precision SVG emblem + wordmark */}
          <a
            href="#main-content"
            onClick={(e) => {
              e.preventDefault();
              onSelectSection("all");
            }}
            className="inline-flex items-center gap-2.5 text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            <svg
              width="26"
              height="26"
              viewBox="0 0 64 64"
              fill="none"
              aria-hidden="true"
              className="shrink-0"
            >
              <rect width="64" height="64" rx="14" fill="#0F172A" />
              <path
                d="M26 14H38V26H50V38H38V50H26V38H14V26H26V14Z"
                fill="#0D9488"
                fillOpacity="0.22"
                stroke="#14B8A6"
                strokeWidth="2.5"
                strokeLinejoin="round"
              />
              <path
                d="M17 32H25L29 22L35 42L39 32H47"
                stroke="#F8FAFC"
                strokeWidth="3.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <circle cx="17" cy="32" r="2.8" fill="#2DD4BF" />
              <circle cx="47" cy="32" r="2.8" fill="#2DD4BF" />
            </svg>
            <span>MedPulse Network</span>
          </a>

          {/* Zone 2: 5 concise single-line text navigation links */}
          <nav
            aria-label="Primary Intelligence Modules"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600"
          >
            {NAV_ITEMS.map((navItem) => (
              <button
                key={navItem.id}
                type="button"
                aria-current={
                  activeSection === navItem.id ? "page" : undefined
                }
                onClick={() => onSelectSection(navItem.id)}
                className={`hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer pb-0.5 ${
                  activeSection === navItem.id
                    ? "text-slate-900 border-b-2 border-teal-700 font-semibold"
                    : ""
                }`}
              >
                {navItem.label}
              </button>
            ))}
          </nav>

          {/* Zone 3: 1 primary action */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={onRunAiAudit}
              disabled={isGeneratingBrief}
              className="px-4 py-2 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 active:scale-[0.98] disabled:opacity-60 rounded-lg transition-all whitespace-nowrap shrink-0 cursor-pointer shadow-xs"
            >
              {isGeneratingBrief
                ? "Running AI Audit..."
                : "Run AI Network Audit"}
            </button>
          </div>
        </header>

        {/* Responsive Mobile/Tablet Navigation Strip (< md viewports) */}
        <nav
          aria-label="Mobile Primary Intelligence Modules"
          className="md:hidden bg-white border-b border-slate-200 px-4 py-2 flex items-center gap-2 overflow-x-auto"
        >
          {NAV_ITEMS.map((navItem) => (
            <button
              key={navItem.id}
              type="button"
              aria-current={activeSection === navItem.id ? "page" : undefined}
              onClick={() => onSelectSection(navItem.id)}
              className={`px-2.5 py-1 text-xs rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeSection === navItem.id
                  ? "bg-teal-700 text-white font-semibold"
                  : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              {navItem.label}
            </button>
          ))}
        </nav>
      </>
    );
  }
);
