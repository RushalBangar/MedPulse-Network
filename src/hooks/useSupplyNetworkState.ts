/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Custom Hook: Encapsulates MedPulse Network inventory simulation state,
 * memoized O(1) engine selectors, sessionStorage persistence, and action handlers.
 */

import { useState, useMemo, useCallback, useEffect } from "react";
import {
  FACILITIES,
  MEDICINES,
  INITIAL_INVENTORY,
} from "../data/pharmacyNetwork";
import {
  FacilityInventoryRecord,
  RedistributionProposal,
  ProcurementRecommendation,
  AuthorizedTransferLog,
} from "../types/supplyChain";
import {
  cloneInventoryRecords,
  isValidInventoryArray,
  applyTransferToInventory,
  addBatchReceiptToInventory,
  applyFefoDispenseToInventory,
  computeStockoutPredictions,
  computeExpiryIntelligence,
  computeRedistributionProposals,
  computeProcurementRecommendations,
  computeNetworkKpis,
} from "../services/supplyIntelligenceEngine";
import {
  downloadSupplyCsvReport,
  syncCanonicalMetaTags,
} from "../utils/exportUtils";

export type ActiveSection =
  | "all"
  | "stockout"
  | "expiry"
  | "redistribution"
  | "procurement";

export interface ActionToast {
  id: number;
  title: string;
  detail: string;
}

export interface AIDecisionAnalysisState {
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
}

const SESSION_STORAGE_KEY = "medpulse_network_session_v1";

export function useSupplyNetworkState() {
  const [inventory, setInventory] = useState<FacilityInventoryRecord[]>(() => {
    try {
      const saved = sessionStorage.getItem(SESSION_STORAGE_KEY);
      if (saved) {
        const parsed: unknown = JSON.parse(saved);
        if (
          typeof parsed === "object" &&
          parsed !== null &&
          isValidInventoryArray(
            (parsed as Record<string, unknown>).inventory
          )
        ) {
          return (parsed as { inventory: FacilityInventoryRecord[] }).inventory;
        }
      }
    } catch {
      // Fall back to validated benchmark clone
    }
    return cloneInventoryRecords(INITIAL_INVENTORY);
  });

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

  const [approvedTransfers, setApprovedTransfers] = useState<
    Record<string, string>
  >({});
  const [transferHistory, setTransferHistory] = useState<
    AuthorizedTransferLog[]
  >([]);
  const [issuedPos, setIssuedPos] = useState<Record<string, string>>({});

  const [isTestSuiteOpen, setIsTestSuiteOpen] = useState<boolean>(false);
  const [isInventoryModalOpen, setIsInventoryModalOpen] =
    useState<boolean>(false);
  const [inspectedProposal, setInspectedProposal] =
    useState<RedistributionProposal | null>(null);
  const [toast, setToast] = useState<ActionToast | null>(null);

  const [aiAnalysis, setAiAnalysis] = useState<AIDecisionAnalysisState | null>(
    null
  );
  const [isGeneratingBrief, setIsGeneratingBrief] = useState<boolean>(false);
  const [briefError, setBriefError] = useState<string | null>(null);

  useEffect(() => {
    try {
      sessionStorage.setItem(
        SESSION_STORAGE_KEY,
        JSON.stringify({ inventory })
      );
    } catch {
      // Ignore storage quota exceptions
    }
  }, [inventory]);

  useEffect(() => {
    syncCanonicalMetaTags();
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 4200);
    return () => window.clearTimeout(timer);
  }, [toast]);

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

  const handleExportCsv = useCallback(() => {
    downloadSupplyCsvReport(visiblePredictions);
  }, [visiblePredictions]);

  return {
    activeSection,
    setActiveSection,
    formularyScope,
    setFormularyScope,
    demandScenario,
    setDemandScenario,
    leadTimeDelayDays,
    setLeadTimeDelayDays,
    selectedFacilityFilter,
    setSelectedFacilityFilter,
    searchQuery,
    setSearchQuery,
    transferHistory,
    issuedPos,
    isTestSuiteOpen,
    setIsTestSuiteOpen,
    isInventoryModalOpen,
    setIsInventoryModalOpen,
    inspectedProposal,
    setInspectedProposal,
    toast,
    setToast,
    aiAnalysis,
    isGeneratingBrief,
    briefError,
    visibleMedicines,
    allPredictions,
    visiblePredictions,
    allExpiryRisks,
    visibleExpiryRisks,
    allRedistributionProposals,
    visibleProposals,
    allProcurements,
    visibleProcurements,
    kpiStats,
    handleAdjustUnits,
    handleLogBatchReceipt,
    handleLogEmergencyConsumption,
    handleApproveTransfer,
    handleApproveAllProposals,
    handleIssuePo,
    handleResetSimulation,
    handleSwitchToFullFormulary,
    handleGenerateAIBrief,
    handleExportCsv,
  };
}
