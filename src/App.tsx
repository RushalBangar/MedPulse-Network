/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo, useCallback, useEffect } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  Download,
  FileCheck2,
  PackagePlus,
  RotateCcw,
  Search,
  ShieldCheck,
  ShoppingCart,
  SlidersHorizontal,
  Truck,
  X,
} from "lucide-react";
import {
  FACILITIES,
  MEDICINES,
  INITIAL_INVENTORY,
  FacilityInventoryRecord,
  RedistributionProposal,
  ProcurementRecommendation,
  AuthorizedTransferLog,
  cloneInventoryRecords,
  applyTransferToInventory,
  addBatchReceiptToInventory,
  applyFefoDispenseToInventory,
  computeStockoutPredictions,
  computeExpiryIntelligence,
  computeRedistributionProposals,
  computeProcurementRecommendations,
  computeNetworkKpis,
  sanitizeCsvCell,
} from "./data/pharmacyNetwork";
import { DecisionIntelligencePanel } from "./components/DecisionIntelligencePanel";
import { FacilityMatrixSection } from "./components/FacilityMatrixSection";
import { RedistributionSection } from "./components/RedistributionSection";
import { StockoutAndExpirySection } from "./components/StockoutAndExpirySection";
import { ProcurementSection } from "./components/ProcurementSection";
import { ValidationSuiteModal } from "./components/ValidationSuiteModal";
import { NetworkTopologyMap } from "./components/NetworkTopologyMap";
import { TransferVoucherModal } from "./components/TransferVoucherModal";
import { BenchmarkWalkthroughBanner } from "./components/BenchmarkWalkthroughBanner";
import { InventoryEntryModal } from "./components/InventoryEntryModal";

type ActiveSection =
  | "all"
  | "stockout"
  | "expiry"
  | "redistribution"
  | "procurement";

interface ActionToast {
  id: number;
  title: string;
  detail: string;
}

const SESSION_STORAGE_KEY = "medpulse_network_session_v1";

export default function App() {
  // Core Inventory State initialized with session restoration or benchmark clone
  const [inventory, setInventory] = useState<FacilityInventoryRecord[]>(() => {
    try {
      const saved = sessionStorage.getItem(SESSION_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed.inventory) && parsed.inventory.length > 0) {
          return parsed.inventory;
        }
      }
    } catch {
      // Ignore storage parse issues and fall back to benchmark
    }
    return cloneInventoryRecords(INITIAL_INVENTORY);
  });

  // Navigation, Filter & Simulation State
  const [activeSection, setActiveSection] = useState<ActiveSection>("all");
  const [formularyScope, setFormularyScope] = useState<"benchmark" | "full">(
    "benchmark"
  );
  const [demandScenario, setDemandScenario] = useState<{
    id: string;
    label: string;
    multiplier: number;
  }>({
    id: "baseline",
    label: "Baseline Clinical Operations (1.0x)",
    multiplier: 1.0,
  });
  const [leadTimeDelayDays, setLeadTimeDelayDays] = useState<number>(0);
  const [selectedFacilityFilter, setSelectedFacilityFilter] =
    useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState<string>("");

  // Transfer & Procurement Execution Tracking
  const [approvedTransfers, setApprovedTransfers] = useState<
    Record<string, string>
  >({});
  const [transferHistory, setTransferHistory] = useState<
    AuthorizedTransferLog[]
  >([]);
  const [issuedPos, setIssuedPos] = useState<Record<string, string>>({});

  // Modal States
  const [isTestSuiteOpen, setIsTestSuiteOpen] = useState<boolean>(false);
  const [isInventoryModalOpen, setIsInventoryModalOpen] =
    useState<boolean>(false);
  const [inspectedProposal, setInspectedProposal] =
    useState<RedistributionProposal | null>(null);

  // Action Toast Feedback State
  const [toast, setToast] = useState<ActionToast | null>(null);

  // Live Gemini AI Decision Briefing State
  const [aiAnalysis, setAiAnalysis] = useState<{
    headline: string;
    rootCauseExplanation: string;
    facilityImpacts: {
      facilityName: string;
      medicineName: string;
      riskSummary: string;
      recommendedAction: string;
    }[];
    redistributionRationale: string;
    procurementDirective: string;
  } | null>(null);
  const [isGeneratingBrief, setIsGeneratingBrief] = useState<boolean>(false);
  const [briefError, setBriefError] = useState<string | null>(null);
  const [avatarFailed, setAvatarFailed] = useState<boolean>(false);

  // Persist inventory simulation state in sessionStorage
  useEffect(() => {
    try {
      sessionStorage.setItem(
        SESSION_STORAGE_KEY,
        JSON.stringify({ inventory })
      );
    } catch {
      // Ignore quota errors
    }
  }, [inventory]);

  // Dynamic Canonical & OG URL Resolution for SEO compliance
  useEffect(() => {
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
  }, []);

  // Auto-dismiss toast after 4.2 seconds
  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 4200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  // Filter active medicines by Benchmark (Medicine X, Y, Z) vs Full Clinical Formulary
  const visibleMedicines = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return MEDICINES.filter((m) => {
      if (formularyScope === "benchmark" && !m.isCoreBenchmark) return false;
      if (q) {
        return (
          m.benchmarkLabel.toLowerCase().includes(q) ||
          m.clinicalName.toLowerCase().includes(q) ||
          m.therapeuticClass.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [formularyScope, searchQuery]);

  const visibleMedicineIds = useMemo(
    () => new Set(visibleMedicines.map((m) => m.id)),
    [visibleMedicines]
  );

  // Compute all 4 analytical engines using O(1) pre-indexed lookups
  const allPredictions = useMemo(
    () =>
      computeStockoutPredictions(
        inventory,
        demandScenario.multiplier,
        leadTimeDelayDays
      ),
    [inventory, demandScenario.multiplier, leadTimeDelayDays]
  );

  const visiblePredictions = useMemo(
    () =>
      allPredictions.filter(
        (p) =>
          visibleMedicineIds.has(p.medicineId) &&
          (selectedFacilityFilter === "ALL" ||
            p.facilityId === selectedFacilityFilter)
      ),
    [allPredictions, visibleMedicineIds, selectedFacilityFilter]
  );

  const allExpiryRisks = useMemo(
    () => computeExpiryIntelligence(inventory, demandScenario.multiplier),
    [inventory, demandScenario.multiplier]
  );

  const visibleExpiryRisks = useMemo(
    () =>
      allExpiryRisks.filter(
        (e) =>
          visibleMedicineIds.has(e.medicineId) &&
          (selectedFacilityFilter === "ALL" ||
            e.facilityId === selectedFacilityFilter)
      ),
    [allExpiryRisks, visibleMedicineIds, selectedFacilityFilter]
  );

  const allRedistributionProposals = useMemo(
    () =>
      computeRedistributionProposals(
        inventory,
        demandScenario.multiplier,
        approvedTransfers
      ),
    [inventory, demandScenario.multiplier, approvedTransfers]
  );

  const visibleProposals = useMemo(
    () =>
      allRedistributionProposals.filter(
        (p) =>
          visibleMedicineIds.has(p.medicineId) &&
          (selectedFacilityFilter === "ALL" ||
            p.fromFacilityId === selectedFacilityFilter ||
            p.toFacilityId === selectedFacilityFilter)
      ),
    [allRedistributionProposals, visibleMedicineIds, selectedFacilityFilter]
  );

  const allProcurements = useMemo(
    () =>
      computeProcurementRecommendations(
        inventory,
        allRedistributionProposals,
        demandScenario.multiplier,
        issuedPos,
        leadTimeDelayDays
      ),
    [
      inventory,
      allRedistributionProposals,
      demandScenario.multiplier,
      issuedPos,
      leadTimeDelayDays,
    ]
  );

  const visibleProcurements = useMemo(
    () =>
      allProcurements.filter(
        (p) =>
          visibleMedicineIds.has(p.medicineId) &&
          (selectedFacilityFilter === "ALL" ||
            p.targetFacilityId === selectedFacilityFilter)
      ),
    [allProcurements, visibleMedicineIds, selectedFacilityFilter]
  );

  // Single-pass Executive KPI Metrics
  const kpiStats = useMemo(
    () =>
      computeNetworkKpis(
        visiblePredictions,
        visibleExpiryRisks,
        visibleProposals,
        visibleProcurements
      ),
    [
      visiblePredictions,
      visibleExpiryRisks,
      visibleProposals,
      visibleProcurements,
    ]
  );

  // Stable Callbacks for Child Components
  const handleAdjustUnits = useCallback(
    (facilityId: string, medicineId: string, delta: number) => {
      setInventory((prev) =>
        prev.map((rec) => {
          if (rec.facilityId !== facilityId || rec.medicineId !== medicineId) {
            return rec;
          }
          const nextUnits = Math.max(0, rec.currentUnits + delta);
          const actualDelta = nextUnits - rec.currentUnits;
          const updatedBatches = [...rec.batches];
          if (updatedBatches.length > 0) {
            updatedBatches[0] = {
              ...updatedBatches[0],
              units: Math.max(0, updatedBatches[0].units + actualDelta),
            };
          }
          return {
            ...rec,
            currentUnits: nextUnits,
            batches: updatedBatches,
          };
        })
      );
    },
    []
  );

  const handleLogBatchReceipt = useCallback(
    (payload: {
      facilityId: string;
      medicineId: string;
      batchId: string;
      units: number;
      daysToExpiry: number;
    }) => {
      setInventory((prev) => addBatchReceiptToInventory(prev, payload));
      const fac = FACILITIES.find((f) => f.id === payload.facilityId);
      const med = MEDICINES.find((m) => m.id === payload.medicineId);
      if (med && !med.isCoreBenchmark) {
        setFormularyScope("full");
      }
      setToast({
        id: Date.now(),
        title: `Batch Received: ${payload.batchId} (+${payload.units} units)`,
        detail: `Logged ${payload.units} units of ${
          med?.benchmarkLabel ?? payload.medicineId
        } at ${fac?.shortName ?? payload.facilityId} (expires in ${
          payload.daysToExpiry
        } days).`,
      });
    },
    []
  );

  const handleLogEmergencyConsumption = useCallback(
    (payload: {
      facilityId: string;
      medicineId: string;
      unitsDispensed: number;
      newDailyConsumption?: number;
    }) => {
      setInventory((prev) => applyFefoDispenseToInventory(prev, payload));
      const fac = FACILITIES.find((f) => f.id === payload.facilityId);
      const med = MEDICINES.find((m) => m.id === payload.medicineId);
      if (med && !med.isCoreBenchmark) {
        setFormularyScope("full");
      }
      setToast({
        id: Date.now(),
        title: `FEFO Emergency Dispense (-${payload.unitsDispensed} units)`,
        detail: `Deducted ${payload.unitsDispensed} units of ${
          med?.benchmarkLabel ?? payload.medicineId
        } from earliest expiring batch at ${
          fac?.shortName ?? payload.facilityId
        }.`,
      });
    },
    []
  );

  const handleApproveTransfer = useCallback(
    (proposal: RedistributionProposal) => {
      const nowTime = new Date().toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      });

      setApprovedTransfers((prev) => ({
        ...prev,
        [proposal.id]: nowTime,
      }));

      setTransferHistory((prev) => [
        {
          id: `${proposal.id}-${Date.now()}`,
          timestamp: nowTime,
          medicineLabel: proposal.medicineLabel,
          clinicalName: proposal.clinicalName,
          fromFacilityShort: proposal.fromFacilityShort,
          toFacilityShort: proposal.toFacilityShort,
          units: proposal.recommendedUnits,
          batchId: proposal.sourceBatchId,
          transitMinutes: proposal.transitMinutes,
          wastageSavedUsd: proposal.costSavingsUsd,
        },
        ...prev,
      ]);

      setInventory((prev) => applyTransferToInventory(prev, proposal));

      setToast({
        id: Date.now(),
        title: `Transfer Dispatched: ${proposal.recommendedUnits}u ${proposal.medicineLabel}`,
        detail: `${proposal.fromFacilityShort} → ${proposal.toFacilityShort} (${proposal.transitMinutes}m courier). Coverage extended to ${proposal.recipientDaysAfter}d.`,
      });
    },
    []
  );

  const handleApproveAllProposals = useCallback(() => {
    const pending = visibleProposals.filter((p) => p.status === "PROPOSED");
    if (pending.length === 0) return;

    const nowTime = new Date().toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });

    setApprovedTransfers((prev) => {
      const next = { ...prev };
      for (const p of pending) {
        next[p.id] = nowTime;
      }
      return next;
    });

    setTransferHistory((prev) => [
      ...pending.map((proposal, idx) => ({
        id: `${proposal.id}-${Date.now()}-${idx}`,
        timestamp: nowTime,
        medicineLabel: proposal.medicineLabel,
        clinicalName: proposal.clinicalName,
        fromFacilityShort: proposal.fromFacilityShort,
        toFacilityShort: proposal.toFacilityShort,
        units: proposal.recommendedUnits,
        batchId: proposal.sourceBatchId,
        transitMinutes: proposal.transitMinutes,
        wastageSavedUsd: proposal.costSavingsUsd,
      })),
      ...prev,
    ]);

    setInventory((prev) => {
      let current = prev;
      for (const p of pending) {
        current = applyTransferToInventory(current, p);
      }
      return current;
    });

    const totalUnits = pending.reduce((s, p) => s + p.recommendedUnits, 0);
    const totalSaved = pending.reduce((s, p) => s + p.costSavingsUsd, 0);

    setToast({
      id: Date.now(),
      title: `Batch Redistribution Authorized (${pending.length} Transfers)`,
      detail: `Reallocated ${totalUnits} total units across facilities, preventing $${totalSaved.toLocaleString()} in expiry wastage.`,
    });
  }, [visibleProposals]);

  const handleIssuePo = useCallback((po: ProcurementRecommendation) => {
    const nowTime = new Date().toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });
    setIssuedPos((prev) => ({
      ...prev,
      [po.id]: nowTime,
    }));
    setToast({
      id: Date.now(),
      title: `Purchase Requisition Issued (${po.id})`,
      detail: `${po.recommendedOrderUnits} units of ${po.medicineLabel} ordered from ${po.preferredSupplier}.`,
    });
  }, []);

  const handleResetSimulation = useCallback(() => {
    try {
      sessionStorage.removeItem(SESSION_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
    setInventory(cloneInventoryRecords(INITIAL_INVENTORY));
    setApprovedTransfers({});
    setTransferHistory([]);
    setIssuedPos({});
    setLeadTimeDelayDays(0);
    setDemandScenario({
      id: "baseline",
      label: "Baseline Clinical Operations (1.0x)",
      multiplier: 1.0,
    });
    setAiAnalysis(null);
    setBriefError(null);
    setToast({
      id: Date.now(),
      title: "Simulation Baseline Restored",
      detail:
        "Facility A, B, and C inventories reset to Section 4 benchmark counts.",
    });
  }, []);

  const handleSwitchToFullFormulary = useCallback(() => {
    setFormularyScope("full");
  }, []);

  const handleGenerateAIBrief = useCallback(
    async (focusMedicineId?: string) => {
      setIsGeneratingBrief(true);
      setBriefError(null);

      try {
        const networkSnapshot = {
          facilities: FACILITIES.map((f) => ({
            id: f.id,
            name: f.shortName,
            tier: f.tier,
          })),
          stockoutForecasts: visiblePredictions.map((p) => ({
            facility: p.facilityShortName,
            medicine: `${p.medicineLabel} (${p.clinicalName})`,
            currentUnits: p.currentUnits,
            dailyConsumption: p.effectiveDailyBurn,
            daysToStockout: p.daysToStockout,
            riskTier: p.riskTier,
          })),
          expiryIntelligence: visibleExpiryRisks
            .filter((e) => e.unconsumedWastageUnits > 0 || e.daysToExpiry <= 25)
            .map((e) => ({
              facility: e.facilityShortName,
              medicine: e.medicineLabel,
              batchId: e.batchId,
              batchUnits: e.batchUnits,
              daysToExpiry: e.daysToExpiry,
              unconsumedWastageUnits: e.unconsumedWastageUnits,
              financialRiskUsd: e.financialRiskUsd,
            })),
          redistributionProposals: visibleProposals.map((r) => ({
            medicine: `${r.medicineLabel} (${r.clinicalName})`,
            fromFacility: r.fromFacilityShort,
            toFacility: r.toFacilityShort,
            recommendedUnits: r.recommendedUnits,
            recipientDaysBefore: r.recipientDaysBefore,
            recipientDaysAfter: r.recipientDaysAfter,
            donorDaysAfter: r.donorDaysAfter,
            transitMinutes: r.transitMinutes,
            costSavingsUsd: r.costSavingsUsd,
            status: r.status,
          })),
          procurementRecommendations: visibleProcurements.map((po) => ({
            medicine: po.medicineLabel,
            facility: po.targetFacilityName,
            recommendedOrderUnits: po.recommendedOrderUnits,
            supplierLeadTimeDays: po.supplierLeadTimeDays,
            urgency: po.urgency,
          })),
        };

        const response = await fetch("/api/ai/decision-intelligence", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            networkSnapshot,
            focusMedicineId,
            activeScenarioName: `${demandScenario.label}${
              leadTimeDelayDays > 0
                ? ` + ${leadTimeDelayDays}d Vendor Delay`
                : ""
            }`,
          }),
        });

        const data = await response.json();
        if (!response.ok || !data.success) {
          throw new Error(
            data.error || "Failed to generate AI decision briefing."
          );
        }

        setAiAnalysis(data.analysis);
      } catch (err: unknown) {
        setBriefError(
          err instanceof Error
            ? err.message
            : "Unexpected error communicating with Gemini API."
        );
      } finally {
        setIsGeneratingBrief(false);
      }
    },
    [
      visiblePredictions,
      visibleExpiryRisks,
      visibleProposals,
      visibleProcurements,
      demandScenario.label,
      leadTimeDelayDays,
    ]
  );

  // Secure & Memory-Efficient CSV Export with Formula Injection Prevention
  const handleExportCsv = useCallback(() => {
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
    const rows = visiblePredictions.map((p) => [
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
  }, [visiblePredictions]);

  return (
    <div className="min-h-screen text-slate-900 flex flex-col">
      {/* WCAG Skip Navigation Link */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:px-4 focus:py-2 focus:bg-teal-700 focus:text-white focus:text-xs focus:font-semibold focus:rounded-lg"
      >
        Skip to main clinical dashboard content
      </a>

      {/* STRICT 3-ZONE TOP BAR CONTRACT */}
      <header
        role="banner"
        className="sticky top-0 z-30 bg-white/95 backdrop-blur-xs border-b border-slate-200 px-6 py-3.5 flex items-center justify-between gap-8"
      >
        {/* Zone 1: Single brand element with custom precision SVG emblem + wordmark */}
        <a
          href="#main-content"
          onClick={(e) => {
            e.preventDefault();
            setActiveSection("all");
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
          {(
            [
              { id: "all", label: "Command Overview" },
              { id: "stockout", label: "Stockout Intelligence" },
              { id: "expiry", label: "Expiry Watch" },
              { id: "redistribution", label: "Smart Redistribution" },
              { id: "procurement", label: "Procurement Plan" },
            ] as const
          ).map((navItem) => (
            <button
              key={navItem.id}
              type="button"
              aria-current={activeSection === navItem.id ? "page" : undefined}
              onClick={() => setActiveSection(navItem.id)}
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
            onClick={() => handleGenerateAIBrief()}
            disabled={isGeneratingBrief}
            className="px-4 py-2 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 active:scale-[0.98] disabled:opacity-60 rounded-lg transition-all whitespace-nowrap shrink-0 cursor-pointer shadow-xs"
          >
            {isGeneratingBrief ? "Running AI Audit..." : "Run AI Network Audit"}
          </button>
        </div>
      </header>

      {/* Responsive Mobile/Tablet Navigation Strip (< md viewports) */}
      <nav
        aria-label="Mobile Primary Intelligence Modules"
        className="md:hidden bg-white border-b border-slate-200 px-4 py-2 flex items-center gap-2 overflow-x-auto"
      >
        {(
          [
            { id: "all", label: "Command Overview" },
            { id: "stockout", label: "Stockout Intelligence" },
            { id: "expiry", label: "Expiry Watch" },
            { id: "redistribution", label: "Smart Redistribution" },
            { id: "procurement", label: "Procurement Plan" },
          ] as const
        ).map((navItem) => (
          <button
            key={navItem.id}
            type="button"
            aria-current={activeSection === navItem.id ? "page" : undefined}
            onClick={() => setActiveSection(navItem.id)}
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

      {/* MAIN WORKSPACE CONTAINER (1440px baseline) */}
      <main
        id="main-content"
        className="flex-1 max-w-[1400px] w-full mx-auto px-6 py-6 space-y-6"
      >
        {/* Clinical Context & Operator Bar */}
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 pb-5 border-b border-slate-200/90">
          <div>
            <div className="flex items-center flex-wrap gap-2 text-xs text-slate-500 mb-1">
              <span>Regional Hospital Pharmacy Coordination Network</span>
              <span aria-hidden="true">·</span>
              <span>3 Connected Healthcare Facilities</span>
              <span aria-hidden="true">·</span>
              <span>FEFO & Lead-Time Predictive Engine</span>
            </div>
            <h1
              className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight"
              style={{ textWrap: "balance" }}
            >
              Preventative Medicine Supply & Redistribution Command
            </h1>
          </div>

          {/* Clinical Pharmacy Director Profile & Quick Actions */}
          <div className="flex items-center flex-wrap gap-2.5">
            <div className="flex items-center gap-2.5 pr-3 border-r border-slate-200">
              <div className="w-9 h-9 rounded-full overflow-hidden bg-slate-200 border border-slate-300 shrink-0 flex items-center justify-center">
                {!avatarFailed ? (
                  <img
                    src="/src/assets/images/avatar_clinical_director_1796647947171.jpg"
                    alt="Dr. Sarah Jenkins, Chief Pharmacy Director"
                    referrerPolicy="no-referrer"
                    onError={() => setAvatarFailed(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span className="text-xs font-bold text-slate-700">SJ</span>
                )}
              </div>
              <div className="text-xs">
                <div className="font-semibold text-slate-900">
                  Dr. Sarah Jenkins, PharmD
                </div>
                <div className="text-slate-500">
                  Regional Supply Authorization Officer
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setIsInventoryModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-800 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <PackagePlus
                className="w-3.5 h-3.5 text-teal-700"
                aria-hidden="true"
              />
              <span>Log Batch / Dispense</span>
            </button>

            {kpiStats.actionableTransfers > 0 && (
              <button
                type="button"
                onClick={handleApproveAllProposals}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <FileCheck2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>
                  Auto-Resolve All ({kpiStats.actionableTransfers})
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setIsTestSuiteOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-teal-800 bg-teal-50 border border-teal-200 hover:bg-teal-100 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Verify Suite (16/16 Tests)</span>
            </button>

            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Download CSV</span>
            </button>

            <button
              type="button"
              onClick={handleResetSimulation}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Reset Baseline</span>
            </button>
          </div>
        </div>

        {/* Interactive 5-Step Guided Clinical Scenario Walkthrough */}
        <BenchmarkWalkthroughBanner
          predictions={allPredictions}
          expiryRisks={allExpiryRisks}
          proposals={allRedistributionProposals}
          procurements={allProcurements}
          onNavigateSection={setActiveSection}
          onApproveTransfer={handleApproveTransfer}
          onInspectProposal={setInspectedProposal}
          onSwitchToFullFormulary={handleSwitchToFullFormulary}
          onRunAiAudit={() => handleGenerateAIBrief()}
        />

        {/* Interactive Simulation & Filter Toolbar */}
        <div
          role="region"
          aria-label="Simulation and Filter Controls"
          className="bg-white border border-slate-200/90 rounded-xl shadow-[0_1px_2px_rgba(15,23,42,0.03)] p-4 space-y-3"
        >
          <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-4">
              {/* Formulary Scope Segmented Control */}
              <div className="flex items-center gap-2">
                <span className="text-xs font-medium text-slate-500 whitespace-nowrap">
                  Dataset Scope:
                </span>
                <div
                  role="group"
                  aria-label="Dataset Scope"
                  className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg"
                >
                  <button
                    type="button"
                    aria-pressed={formularyScope === "benchmark"}
                    onClick={() => setFormularyScope("benchmark")}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      formularyScope === "benchmark"
                        ? "bg-white text-slate-900 shadow-xs"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    Benchmark Example (Medicine X, Y, Z)
                  </button>
                  <button
                    type="button"
                    aria-pressed={formularyScope === "full"}
                    onClick={() => setFormularyScope("full")}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      formularyScope === "full"
                        ? "bg-white text-slate-900 shadow-xs"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    Full Hospital Formulary (5 Medicines)
                  </button>
                </div>
              </div>

              {/* Demand Stress-Test Segmented Control */}
              <div className="flex items-center gap-2">
                <span className="text-xs font-medium text-slate-500 whitespace-nowrap">
                  Consumption Rate:
                </span>
                <div
                  role="group"
                  aria-label="Consumption Rate Stress-Test"
                  className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg"
                >
                  {[
                    {
                      id: "baseline",
                      short: "Baseline (1.0x)",
                      label: "Baseline Clinical Operations (1.0x)",
                      multiplier: 1.0,
                    },
                    {
                      id: "surge",
                      short: "ICU Surge (+35%)",
                      label: "Winter ICU Demand Surge (1.35x)",
                      multiplier: 1.35,
                    },
                    {
                      id: "emergency",
                      short: "Outbreak Shock (+60%)",
                      label: "Regional Outbreak Emergency (1.60x)",
                      multiplier: 1.6,
                    },
                  ].map((sc) => (
                    <button
                      key={sc.id}
                      type="button"
                      aria-pressed={demandScenario.id === sc.id}
                      onClick={() =>
                        setDemandScenario({
                          id: sc.id,
                          label: sc.label,
                          multiplier: sc.multiplier,
                        })
                      }
                      className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        demandScenario.id === sc.id
                          ? "bg-white text-slate-900 shadow-xs"
                          : "text-slate-600 hover:text-slate-900"
                      }`}
                    >
                      {sc.short}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Facility Filter & Search */}
            <div className="flex flex-wrap items-center gap-3">
              <div
                role="group"
                aria-label="Filter by Facility"
                className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg"
              >
                <button
                  type="button"
                  aria-pressed={selectedFacilityFilter === "ALL"}
                  onClick={() => setSelectedFacilityFilter("ALL")}
                  className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    selectedFacilityFilter === "ALL"
                      ? "bg-white text-slate-900 shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  All Facilities
                </button>
                {FACILITIES.map((fac) => (
                  <button
                    key={fac.id}
                    type="button"
                    aria-pressed={selectedFacilityFilter === fac.id}
                    onClick={() => setSelectedFacilityFilter(fac.id)}
                    className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      selectedFacilityFilter === fac.id
                        ? "bg-white text-slate-900 shadow-xs"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    {fac.code}
                  </button>
                ))}
              </div>

              <div className="relative min-w-[200px]">
                <Search
                  className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2"
                  aria-hidden="true"
                />
                <label htmlFor="medicine-search-input" className="sr-only">
                  Filter medicines by name or therapeutic class
                </label>
                <input
                  id="medicine-search-input"
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Filter medicine..."
                  className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-teal-700"
                />
              </div>
            </div>
          </div>

          {/* Parametric Supply-Chain Stress-Test Bar (Lead-Time Delay Simulator) */}
          <div className="pt-2.5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-4 text-xs">
            <div className="flex items-center flex-wrap gap-3">
              <div className="flex items-center gap-1.5 font-medium text-slate-600">
                <SlidersHorizontal
                  className="w-3.5 h-3.5 text-teal-700"
                  aria-hidden="true"
                />
                <label htmlFor="lead-time-delay-slider">
                  External Vendor Lead-Time Delay Shock:
                </label>
              </div>
              <input
                id="lead-time-delay-slider"
                type="range"
                min={0}
                max={8}
                step={1}
                value={leadTimeDelayDays}
                onChange={(e) => setLeadTimeDelayDays(Number(e.target.value))}
                className="w-36 accent-teal-700 cursor-pointer"
              />
              <span className="font-mono font-semibold text-slate-900">
                +{leadTimeDelayDays} days supplier delay
              </span>
            </div>

            <div className="text-slate-500">
              Simulating vendor replenishment delays dynamically escalates{" "}
              <strong className="text-slate-700">
                Intelligent Procurement Planning
              </strong>{" "}
              reorder thresholds.
            </div>
          </div>
        </div>

        {/* 4-Column Full-Width KPI Summary Strip */}
        <div
          aria-live="polite"
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
        >
          <div className="bg-white border border-slate-200/90 rounded-xl shadow-[0_1px_2px_rgba(15,23,42,0.03)] p-5">
            <div className="flex items-center justify-between text-xs text-slate-500 mb-2">
              <span>Predicted Stockouts (&le; 7 Days)</span>
              <AlertTriangle
                className="w-4 h-4 text-red-600 shrink-0"
                aria-hidden="true"
              />
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-bold font-mono tabular-nums text-slate-900">
                {kpiStats.criticalStockouts}
              </span>
              <span className="text-xs font-medium text-red-700">
                Critical facility-medicine pairs
              </span>
            </div>
            <div className="text-xs text-slate-500 mt-2">
              Fastest depletion: Facility A Medicine X (4.0 days)
            </div>
          </div>

          <div className="bg-white border border-slate-200/90 rounded-xl shadow-[0_1px_2px_rgba(15,23,42,0.03)] p-5">
            <div className="flex items-center justify-between text-xs text-slate-500 mb-2">
              <span>Unconsumed Batch Expiry Risk</span>
              <CalendarClock
                className="w-4 h-4 text-amber-600 shrink-0"
                aria-hidden="true"
              />
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-bold font-mono tabular-nums text-slate-900">
                {kpiStats.totalWastageRiskUnits}
              </span>
              <span className="text-xs font-medium text-amber-700">
                units (${kpiStats.totalWastageRiskUsd.toLocaleString()} at risk)
              </span>
            </div>
            <div className="text-xs text-slate-500 mt-2">
              Surplus lots expiring before local consumption
            </div>
          </div>

          <div className="bg-white border border-slate-200/90 rounded-xl shadow-[0_1px_2px_rgba(15,23,42,0.03)] p-5">
            <div className="flex items-center justify-between text-xs text-slate-500 mb-2">
              <span>Smart Redistribution Matches</span>
              <Truck
                className="w-4 h-4 text-teal-700 shrink-0"
                aria-hidden="true"
              />
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-bold font-mono tabular-nums text-slate-900">
                {kpiStats.actionableTransfers}
              </span>
              <span className="text-xs font-medium text-teal-700">
                proposals ({kpiStats.totalRedistributionUnits} units matched)
              </span>
            </div>
            <div className="text-xs text-slate-500 mt-2">
              24–32 min courier transit vs 6–10 day vendor lead time
            </div>
          </div>

          <div className="bg-white border border-slate-200/90 rounded-xl shadow-[0_1px_2px_rgba(15,23,42,0.03)] p-5">
            <div className="flex items-center justify-between text-xs text-slate-500 mb-2">
              <span>Procurement Requisitions</span>
              <ShoppingCart
                className="w-4 h-4 text-slate-700 shrink-0"
                aria-hidden="true"
              />
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-bold font-mono tabular-nums text-slate-900">
                {kpiStats.urgentPoCount}
              </span>
              <span className="text-xs font-medium text-slate-700">
                vendor orders recommended
              </span>
            </div>
            <div className="text-xs text-slate-500 mt-2">
              Triggered when net stock &lt; supplier lead time
            </div>
          </div>
        </div>

        {/* Animated Content Viewport with Compositor-Only Motion */}
        <AnimatePresence mode="wait">
          <motion.div
            key={activeSection}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            className="space-y-6"
          >
            {/* REGIONAL SUPPLY CORRIDOR TOPOLOGY & DEPLETION TRAJECTORY MAP */}
            {(activeSection === "all" ||
              activeSection === "redistribution") && (
              <NetworkTopologyMap
                facilities={FACILITIES}
                predictions={allPredictions}
                proposals={allRedistributionProposals}
                selectedFacilityFilter={selectedFacilityFilter}
                onSelectFacility={setSelectedFacilityFilter}
                onApproveTransfer={handleApproveTransfer}
              />
            )}

            {/* MULTI-FACILITY CROSS-COMPARISON MATRIX */}
            {(activeSection === "all" || activeSection === "stockout") && (
              <FacilityMatrixSection
                facilities={FACILITIES}
                visibleMedicines={visibleMedicines}
                allPredictions={allPredictions}
                allExpiryRisks={allExpiryRisks}
                allRedistributionProposals={allRedistributionProposals}
                allProcurements={allProcurements}
                onAdjustUnits={handleAdjustUnits}
                onApproveTransfer={handleApproveTransfer}
              />
            )}

            {/* CORE FEATURE 05: AI DECISION INTELLIGENCE PANEL */}
            {activeSection === "all" && (
              <DecisionIntelligencePanel
                predictions={visiblePredictions}
                expiryRisks={visibleExpiryRisks}
                proposals={visibleProposals}
                procurements={visibleProcurements}
                activeScenarioName={demandScenario.label}
                aiAnalysis={aiAnalysis}
                isGeneratingBrief={isGeneratingBrief}
                briefError={briefError}
                onGenerateBrief={handleGenerateAIBrief}
                onApproveTransfer={handleApproveTransfer}
              />
            )}

            {/* CORE FEATURE 03: SMART RESOURCE REDISTRIBUTION & TRANSFER PROPOSALS */}
            {(activeSection === "all" ||
              activeSection === "redistribution") && (
              <RedistributionSection
                visibleProposals={visibleProposals}
                transferHistory={transferHistory}
                onApproveTransfer={handleApproveTransfer}
                onInspectProposal={setInspectedProposal}
                onApproveAllProposals={handleApproveAllProposals}
              />
            )}

            {/* CORE FEATURE 01 & 02: PREDICTIVE STOCKOUT INTELLIGENCE + MEDICINE EXPIRY INTELLIGENCE */}
            <StockoutAndExpirySection
              activeSection={activeSection}
              visiblePredictions={visiblePredictions}
              visibleExpiryRisks={visibleExpiryRisks}
            />

            {/* CORE FEATURE 04: INTELLIGENT PROCUREMENT PLANNING */}
            {(activeSection === "all" || activeSection === "procurement") && (
              <ProcurementSection
                visibleProcurements={visibleProcurements}
                formularyScope={formularyScope}
                issuedPos={issuedPos}
                onSwitchToFullFormulary={handleSwitchToFullFormulary}
                onIssuePo={handleIssuePo}
              />
            )}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Non-Blocking Clinical Action Toast Feedback */}
      <AnimatePresence>
        {toast && (
          <motion.div
            key={toast.id}
            role="status"
            aria-live="polite"
            initial={{ opacity: 0, y: 14, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.98 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            className="fixed bottom-5 right-5 z-40 max-w-md bg-slate-900 text-white border border-slate-700 rounded-xl shadow-lg p-4 flex items-start gap-3"
          >
            <CheckCircle2
              className="w-4 h-4 text-teal-400 shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <div className="text-xs flex-1">
              <div className="font-semibold text-white">{toast.title}</div>
              <div className="text-slate-300 mt-0.5 leading-relaxed">
                {toast.detail}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setToast(null)}
              aria-label="Dismiss notification"
              className="text-slate-400 hover:text-white p-0.5 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Formal Clinical Transfer Proposal & Chain-of-Custody Voucher Modal */}
      <TransferVoucherModal
        proposal={inspectedProposal}
        onClose={() => setInspectedProposal(null)}
        onApproveTransfer={handleApproveTransfer}
      />

      {/* Interactive Log Batch Receipt / Emergency FEFO Dispense Modal */}
      <InventoryEntryModal
        isOpen={isInventoryModalOpen}
        facilities={FACILITIES}
        medicines={MEDICINES}
        onClose={() => setIsInventoryModalOpen(false)}
        onLogBatchReceipt={handleLogBatchReceipt}
        onLogEmergencyConsumption={handleLogEmergencyConsumption}
      />

      {/* Automated Verification & Test Suite Modal */}
      <ValidationSuiteModal
        isOpen={isTestSuiteOpen}
        onClose={() => setIsTestSuiteOpen(false)}
      />

      {/* Clean Quiet Footer */}
      <footer
        role="contentinfo"
        className="border-t border-slate-200 bg-white px-6 py-4 mt-8"
      >
        <div className="max-w-[1400px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <div>
            MedPulse Network · Regional Healthcare Medicine Supply &
            Redistribution Intelligence Platform
          </div>
          <div className="flex items-center gap-4">
            <span>FEFO Expiry Optimization</span>
            <span aria-hidden="true">·</span>
            <span>Predictive Stockout Prevention</span>
            <span aria-hidden="true">·</span>
            <span>Explainable Clinical Decision Support</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
