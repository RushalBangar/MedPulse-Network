/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Pure Export & SEO Utility Helpers (CSV Report Export & Canonical Meta Tag Sync).
 */

import { StockoutPrediction } from "../types/supplyChain";
import { sanitizeCsvCell } from "../services/inventoryMutations";

/**
 * Generates and downloads a CWE-1236 sanitized CSV supply intelligence report.
 */
export function downloadSupplyCsvReport(
  predictions: StockoutPrediction[]
): void {
  const headers = [
    "Facility",
    "Medicine Code",
    "Clinical Name",
    "Current Units",
    "Daily Burn (Units/Day)",
    "Days To Stockout",
    "Risk Status",
    "Recommended Action",
  ];
  const rows = predictions.map((p) => [
    sanitizeCsvCell(p.facilityShortName),
    sanitizeCsvCell(p.medicineLabel),
    sanitizeCsvCell(p.clinicalName),
    sanitizeCsvCell(p.currentUnits),
    sanitizeCsvCell(p.effectiveDailyBurn),
    sanitizeCsvCell(p.daysToStockout),
    sanitizeCsvCell(p.riskTier),
    sanitizeCsvCell(p.aiExplanation),
  ]);

  const csvString = [
    headers.map(sanitizeCsvCell).join(","),
    ...rows.map((r) => r.join(",")),
  ].join("\n");

  const blob = new Blob([csvString], { type: "text/csv;charset=utf-8;" });
  const objectUrl = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.setAttribute("href", objectUrl);
  link.setAttribute("download", "medpulse_supply_intelligence_report.csv");
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(objectUrl);
}

/**
 * Synchronizes canonical and og:url tags in document.head with the current origin.
 */
export function syncCanonicalMetaTags(): void {
  const canonicalUrl = window.location.origin + window.location.pathname;
  let linkCanonical = document.querySelector<HTMLLinkElement>(
    'link[rel="canonical"]'
  );
  if (!linkCanonical) {
    linkCanonical = document.createElement("link");
    linkCanonical.setAttribute("rel", "canonical");
    document.head.appendChild(linkCanonical);
  }
  linkCanonical.setAttribute("href", canonicalUrl);

  let metaOgUrl = document.querySelector<HTMLMetaElement>(
    'meta[property="og:url"]'
  );
  if (!metaOgUrl) {
    metaOgUrl = document.createElement("meta");
    metaOgUrl.setAttribute("property", "og:url");
    document.head.appendChild(metaOgUrl);
  }
  metaOgUrl.setAttribute("content", canonicalUrl);
}
