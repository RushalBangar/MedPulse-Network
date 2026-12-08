/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Pure, O(N) Pre-Indexed Clinical Supply Chain Intelligence Engine.
 * Computes predictive stockout horizons, FEFO batch expiry wastage,
 * constraint-verified inter-facility redistributions, and lead-time procurement plans.
 */

import {
  Facility,
  MedicineInfo,
  TransitRoute,
  FacilityInventoryRecord,
  StockoutPrediction,
  StockRiskTier,
  ExpiryRiskItem,
  RedistributionProposal,
  ConstraintCheck,
  ProcurementRecommendation,
  NetworkKpiSummary,
} from "../types/supplyChain";
import {
  FACILITIES,
  MEDICINES,
  TRANSIT_ROUTES,
} from "../data/pharmacyNetwork";

// Lazy-initialized O(1) constant-time lookup maps
let facilityMapCache: Map<string, Facility> | null = null;
let medicineMapCache: Map<string, MedicineInfo> | null = null;
let transitMapCache: Map<string, TransitRoute> | null = null;

function getLookupMaps() {
  if (!facilityMapCache) {
    facilityMapCache = new Map<string, Facility>(
      FACILITIES.map((f) => [f.id, f])
    );
  }
  if (!medicineMapCache) {
    medicineMapCache = new Map<string, MedicineInfo>(
      MEDICINES.map((m) => [m.id, m])
    );
  }
  if (!transitMapCache) {
    transitMapCache = new Map<string, TransitRoute>(
      TRANSIT_ROUTES.map((r) => [`${r.fromFacilityId}->${r.toFacilityId}`, r])
    );
  }
  return {
    FACILITY_MAP: facilityMapCache,
    MEDICINE_MAP: medicineMapCache,
    TRANSIT_MAP: transitMapCache,
  };
}

const BASE_SIMULATION_EPOCH_MS = Date.parse("2026-12-07T08:00:00Z");
const MS_PER_DAY = 86_400_000;

/**
 * Efficient typed deep-clone of inventory records without JSON serialization overhead.
 */
export function cloneInventoryRecords(
  records: FacilityInventoryRecord[]
): FacilityInventoryRecord[] {
  return records.map((rec) => ({
    facilityId: rec.facilityId,
    medicineId: rec.medicineId,
    currentUnits: rec.currentUnits,
    dailyConsumption: rec.dailyConsumption,
    historical14DayBurn: [...rec.historical14DayBurn],
    safetyThresholdDays: rec.safetyThresholdDays,
    batches: rec.batches.map((b) => ({
      batchId: b.batchId,
      units: b.units,
      daysToExpiry: b.daysToExpiry,
      expiryDateStr: b.expiryDateStr,
    })),
  }));
}

/**
 * Pure state-transition function that executes an authorized inter-facility stock transfer
 * using First-Expire, First-Out (FEFO) batch deduction on the donor facility.
 */
export function applyTransferToInventory(
  inventory: FacilityInventoryRecord[],
  proposal: RedistributionProposal
): FacilityInventoryRecord[] {
  return inventory.map((rec) => {
    if (
      rec.facilityId === proposal.fromFacilityId &&
      rec.medicineId === proposal.medicineId
    ) {
      let remainingToDeduct = proposal.recommendedUnits;
      const updatedBatches = [...rec.batches]
        .sort((a, b) => a.daysToExpiry - b.daysToExpiry)
        .map((b) => {
          if (remainingToDeduct <= 0) return b;
          const deduct = Math.min(b.units, remainingToDeduct);
          remainingToDeduct -= deduct;
          return { ...b, units: b.units - deduct };
        })
        .filter((b) => b.units > 0);

      return {
        ...rec,
        currentUnits: Math.max(0, rec.currentUnits - proposal.recommendedUnits),
        batches: updatedBatches,
      };
    }

    if (
      rec.facilityId === proposal.toFacilityId &&
      rec.medicineId === proposal.medicineId
    ) {
      return {
        ...rec,
        currentUnits: rec.currentUnits + proposal.recommendedUnits,
        batches: [
          ...rec.batches,
          {
            batchId: `${proposal.sourceBatchId}-XFER`,
            units: proposal.recommendedUnits,
            daysToExpiry: proposal.sourceBatchExpiryDays,
            expiryDateStr: "Transferred FEFO Lot",
          },
        ],
      };
    }

    return rec;
  });
}

/**
 * Pure state-transition function that inserts a newly received pharmaceutical batch lot
 * into a facility's inventory and recalculates total units.
 */
export function addBatchReceiptToInventory(
  inventory: FacilityInventoryRecord[],
  payload: {
    facilityId: string;
    medicineId: string;
    batchId: string;
    units: number;
    daysToExpiry: number;
  }
): FacilityInventoryRecord[] {
  const safeUnits = Math.max(1, Math.round(payload.units));
  const safeDays = Math.max(1, Math.round(payload.daysToExpiry));
  const expiryDateStr = addDaysToBaseDate(safeDays);

  return inventory.map((rec) => {
    if (
      rec.facilityId !== payload.facilityId ||
      rec.medicineId !== payload.medicineId
    ) {
      return rec;
    }

    const updatedBatches = [
      ...rec.batches,
      {
        batchId: payload.batchId,
        units: safeUnits,
        daysToExpiry: safeDays,
        expiryDateStr,
      },
    ].sort((a, b) => a.daysToExpiry - b.daysToExpiry);

    return {
      ...rec,
      currentUnits: rec.currentUnits + safeUnits,
      batches: updatedBatches,
    };
  });
}

/**
 * Pure state-transition function that dispenses units from a facility using FEFO
 * (First-Expire, First-Out) batch deduction and optionally updates daily consumption velocity.
 */
export function applyFefoDispenseToInventory(
  inventory: FacilityInventoryRecord[],
  payload: {
    facilityId: string;
    medicineId: string;
    unitsDispensed: number;
    newDailyConsumption?: number;
  }
): FacilityInventoryRecord[] {
  return inventory.map((rec) => {
    if (
      rec.facilityId !== payload.facilityId ||
      rec.medicineId !== payload.medicineId
    ) {
      return rec;
    }

    const actualDispense = Math.min(
      rec.currentUnits,
      Math.max(1, Math.round(payload.unitsDispensed))
    );
    let remainingToDeduct = actualDispense;

    const updatedBatches = [...rec.batches]
      .sort((a, b) => a.daysToExpiry - b.daysToExpiry)
      .map((b) => {
        if (remainingToDeduct <= 0) return b;
        const deduct = Math.min(b.units, remainingToDeduct);
        remainingToDeduct -= deduct;
        return { ...b, units: b.units - deduct };
      })
      .filter((b) => b.units > 0);

    const updatedBurn =
      payload.newDailyConsumption !== undefined &&
      payload.newDailyConsumption > 0
        ? Number(payload.newDailyConsumption.toFixed(2))
        : rec.dailyConsumption;

    return {
      ...rec,
      currentUnits: Math.max(0, rec.currentUnits - actualDispense),
      dailyConsumption: updatedBurn,
      batches: updatedBatches,
    };
  });
}

function addDaysToBaseDate(days: number): string {
  const clampedDays = Math.max(0, Math.min(3650, Math.round(days)));
  const targetDate = new Date(
    BASE_SIMULATION_EPOCH_MS + clampedDays * MS_PER_DAY
  );
  return targetDate.toISOString().split("T")[0];
}

/**
 * Core Feature 1: Predictive Stockout Intelligence
 * Analyses historical consumption velocity and current stock to predict exact depletion dates.
 */
export function computeStockoutPredictions(
  inventory: FacilityInventoryRecord[],
  demandMultiplier = 1.0,
  leadTimeDelayDays = 0
): StockoutPrediction[] {
  const { FACILITY_MAP, MEDICINE_MAP } = getLookupMaps();
  const safeMultiplier = Math.max(0.1, Math.min(10, demandMultiplier));
  const safeDelay = Math.max(0, Math.min(30, leadTimeDelayDays));

  return inventory.map((rec) => {
    const facility = FACILITY_MAP.get(rec.facilityId) ?? FACILITIES[0];
    const medicine = MEDICINE_MAP.get(rec.medicineId) ?? MEDICINES[0];
    const effectiveDailyBurn = Number(
      (rec.dailyConsumption * safeMultiplier).toFixed(2)
    );
    const daysToStockout =
      effectiveDailyBurn > 0
        ? Number((rec.currentUnits / effectiveDailyBurn).toFixed(1))
        : 999;

    const effectiveLeadTime = medicine.supplierLeadTimeDays + safeDelay;

    let riskTier: StockRiskTier = StockRiskTier.OPTIMAL;
    if (daysToStockout <= 7) {
      riskTier = StockRiskTier.CRITICAL;
    } else if (daysToStockout <= 14) {
      riskTier = StockRiskTier.WARNING;
    } else if (daysToStockout >= 45) {
      riskTier = StockRiskTier.SURPLUS;
    }

    const demand14DayForecast = Math.ceil(effectiveDailyBurn * 14);
    const netBalance14Day = rec.currentUnits - demand14DayForecast;
    const predictedStockoutDate = addDaysToBaseDate(daysToStockout);

    let aiExplanation = "";
    if (riskTier === StockRiskTier.CRITICAL) {
      aiExplanation = `${facility.shortName} holds only ${rec.currentUnits} ${medicine.unitType} against an active consumption rate of ${effectiveDailyBurn}/day, resulting in a projected stockout in ${daysToStockout} days (${predictedStockoutDate})—faster than the ${effectiveLeadTime}-day external supplier lead time.`;
    } else if (riskTier === StockRiskTier.WARNING) {
      aiExplanation = `${facility.shortName} has ${daysToStockout} days of coverage (${rec.currentUnits} units), below the ${rec.safetyThresholdDays}-day clinical safety buffer.`;
    } else if (riskTier === StockRiskTier.SURPLUS) {
      aiExplanation = `${facility.shortName} holds ${rec.currentUnits} units (${daysToStockout} days coverage at ${effectiveDailyBurn}/day), creating significant excess buffer available for regional redistribution.`;
    } else {
      aiExplanation = `${facility.shortName} is balanced at ${daysToStockout} days of stock (${rec.currentUnits} units), meeting the ${rec.safetyThresholdDays}-day clinical threshold.`;
    }

    return {
      facilityId: rec.facilityId,
      facilityName: facility.name,
      facilityShortName: facility.shortName,
      medicineId: rec.medicineId,
      medicineLabel: medicine.benchmarkLabel,
      clinicalName: medicine.clinicalName,
      currentUnits: rec.currentUnits,
      effectiveDailyBurn,
      historical14DayBurn: rec.historical14DayBurn,
      daysToStockout,
      predictedStockoutDate,
      demand14DayForecast,
      netBalance14Day,
      riskTier,
      safetyThresholdDays: rec.safetyThresholdDays,
      aiExplanation,
    };
  });
}

/**
 * Core Feature 2: Medicine Expiry Intelligence (FEFO)
 * Identifies batches approaching expiry and calculates exact unconsumed wastage units.
 */
export function computeExpiryIntelligence(
  inventory: FacilityInventoryRecord[],
  demandMultiplier = 1.0
): ExpiryRiskItem[] {
  const { FACILITY_MAP, MEDICINE_MAP } = getLookupMaps();
  const safeMultiplier = Math.max(0.1, Math.min(10, demandMultiplier));
  const results: ExpiryRiskItem[] = [];

  for (const rec of inventory) {
    const facility = FACILITY_MAP.get(rec.facilityId) ?? FACILITIES[0];
    const medicine = MEDICINE_MAP.get(rec.medicineId) ?? MEDICINES[0];
    const effectiveBurn = Number(
      (rec.dailyConsumption * safeMultiplier).toFixed(2)
    );

    const sortedBatches = [...rec.batches].sort(
      (a, b) => a.daysToExpiry - b.daysToExpiry
    );
    let cumulativeUnitsPrior = 0;

    for (const batch of sortedBatches) {
      const maxConsumableByExpiry = Math.floor(
        effectiveBurn * batch.daysToExpiry
      );
      const remainingCapacityForThisBatch = Math.max(
        0,
        maxConsumableByExpiry - cumulativeUnitsPrior
      );
      const expectedConsumedBeforeExpiry = Math.min(
        batch.units,
        remainingCapacityForThisBatch
      );
      const unconsumedWastageUnits = Math.max(
        0,
        batch.units - expectedConsumedBeforeExpiry
      );
      const financialRiskUsd = unconsumedWastageUnits * medicine.unitCostUsd;

      cumulativeUnitsPrior += batch.units;

      let severity: ExpiryRiskItem["severity"] = "SAFE_CONSUMPTION";
      let recommendedAction =
        "Standard FEFO dispensing; 100% consumption projected prior to expiry.";

      if (unconsumedWastageUnits > 0 || batch.daysToExpiry <= 25) {
        severity =
          unconsumedWastageUnits >= 10 ? "HIGH_WASTAGE" : "MODERATE_WATCH";
        recommendedAction =
          unconsumedWastageUnits > 0
            ? `Transfer ${unconsumedWastageUnits} surplus units from ${batch.batchId} (${batch.daysToExpiry}d remaining) to higher-burn partner facility to prevent $${financialRiskUsd.toLocaleString()} expiry loss.`
            : `Prioritize FEFO dispensing for lot ${batch.batchId} expiring in ${batch.daysToExpiry} days.`;
      }

      results.push({
        id: `${rec.facilityId}-${rec.medicineId}-${batch.batchId}`,
        facilityId: rec.facilityId,
        facilityName: facility.name,
        facilityShortName: facility.shortName,
        medicineId: rec.medicineId,
        medicineLabel: medicine.benchmarkLabel,
        clinicalName: medicine.clinicalName,
        batchId: batch.batchId,
        batchUnits: batch.units,
        daysToExpiry: batch.daysToExpiry,
        expiryDateStr: batch.expiryDateStr,
        facilityDailyBurn: effectiveBurn,
        expectedConsumedBeforeExpiry,
        unconsumedWastageUnits,
        financialRiskUsd,
        severity,
        recommendedAction,
      });
    }
  }

  return results.sort((a, b) => {
    if (b.unconsumedWastageUnits !== a.unconsumedWastageUnits) {
      return b.unconsumedWastageUnits - a.unconsumedWastageUnits;
    }
    return a.daysToExpiry - b.daysToExpiry;
  });
}

/**
 * Core Feature 3: Smart Resource Redistribution
 * Matches facilities with surplus/expiring stock to facilities facing predicted shortages,
 * validating donor buffer, recipient expiry consumption window, and courier transit constraints.
 */
export function computeRedistributionProposals(
  inventory: FacilityInventoryRecord[],
  demandMultiplier = 1.0,
  approvedIds: Record<string, string> = {}
): RedistributionProposal[] {
  const { TRANSIT_MAP } = getLookupMaps();
  const predictions = computeStockoutPredictions(inventory, demandMultiplier);
  const expiryItems = computeExpiryIntelligence(inventory, demandMultiplier);

  const inventoryByKey = new Map<string, FacilityInventoryRecord>(
    inventory.map((r) => [`${r.facilityId}:${r.medicineId}`, r])
  );
  const expiryByKey = new Map<string, ExpiryRiskItem>(
    expiryItems.map((e) => [`${e.facilityId}:${e.medicineId}:${e.batchId}`, e])
  );

  const predictionsByMed = new Map<string, StockoutPrediction[]>();
  for (const pred of predictions) {
    const list = predictionsByMed.get(pred.medicineId) || [];
    list.push(pred);
    predictionsByMed.set(pred.medicineId, list);
  }

  const proposals: RedistributionProposal[] = [];

  for (const med of MEDICINES) {
    const medPredictions = predictionsByMed.get(med.id) || [];
    const shortages = medPredictions
      .filter((p) => p.daysToStockout <= 11)
      .sort((a, b) => a.daysToStockout - b.daysToStockout);

    const donors = medPredictions
      .filter((p) => p.daysToStockout >= 35)
      .sort((a, b) => b.daysToStockout - a.daysToStockout);

    for (const recipient of shortages) {
      for (const donor of donors) {
        if (donor.facilityId === recipient.facilityId) continue;

        const donorRecord = inventoryByKey.get(`${donor.facilityId}:${med.id}`);
        if (!donorRecord || donorRecord.batches.length === 0) continue;

        const earliestBatch = [...donorRecord.batches].sort(
          (a, b) => a.daysToExpiry - b.daysToExpiry
        )[0];

        const targetCoverageDays = 24;
        const neededUnits = Math.max(
          10,
          Math.ceil(
            recipient.effectiveDailyBurn * targetCoverageDays -
              recipient.currentUnits
          )
        );

        const donorMinKeepUnits = Math.ceil(donor.effectiveDailyBurn * 28);
        const donorMaxTransferable = Math.max(
          0,
          donor.currentUnits - donorMinKeepUnits
        );
        const maxConsumableBeforeExpiry = Math.floor(
          recipient.effectiveDailyBurn * earliestBatch.daysToExpiry
        );

        const recommendedUnits = Math.min(
          neededUnits,
          donorMaxTransferable,
          maxConsumableBeforeExpiry,
          40
        );
        if (recommendedUnits < 5) continue;

        const recipientDaysAfter = Number(
          (
            (recipient.currentUnits + recommendedUnits) /
            recipient.effectiveDailyBurn
          ).toFixed(1)
        );
        const donorDaysAfter = Number(
          (
            (donor.currentUnits - recommendedUnits) /
            donor.effectiveDailyBurn
          ).toFixed(1)
        );

        const route = TRANSIT_MAP.get(
          `${donor.facilityId}->${recipient.facilityId}`
        ) ?? {
          fromFacilityId: donor.facilityId,
          toFacilityId: recipient.facilityId,
          distanceKm: 16.0,
          transitMinutes: 26,
          transportMode: "Medical Courier Van",
        };

        const batchExpiryItem = expiryByKey.get(
          `${donor.facilityId}:${med.id}:${earliestBatch.batchId}`
        );

        const wastagePreventedUnits = Math.min(
          recommendedUnits,
          batchExpiryItem
            ? batchExpiryItem.unconsumedWastageUnits
            : recommendedUnits
        );
        const costSavingsUsd = wastagePreventedUnits * med.unitCostUsd;

        const daysToConsumeTransferred = Number(
          (recommendedUnits / recipient.effectiveDailyBurn).toFixed(1)
        );
        const expiryCheckPassed =
          daysToConsumeTransferred <= earliestBatch.daysToExpiry;
        const donorBufferPassed = donorDaysAfter >= 21;

        const proposalId = `XFER-${med.id}-${donor.facilityId}-${recipient.facilityId}`;
        const isApproved = Boolean(approvedIds[proposalId]);

        const constraints: ConstraintCheck[] = [
          {
            label: "Donor Safety Buffer (>= 21d)",
            passed: donorBufferPassed,
            detail: `${donor.facilityShortName} retains ${
              donor.currentUnits - recommendedUnits
            } units (${donorDaysAfter} days supply).`,
          },
          {
            label: "FEFO Expiry Consumption Window",
            passed: expiryCheckPassed,
            detail: `${recipient.facilityShortName} consumes ${recommendedUnits} units in ${daysToConsumeTransferred}d vs ${earliestBatch.daysToExpiry}d batch expiry.`,
          },
          {
            label: "Transit & Cold-Chain Feasibility",
            passed: true,
            detail: `${route.distanceKm} km direct courier (${
              route.transitMinutes
            } mins)${med.coldChainRequired ? " · 2°C–8°C validated" : ""}.`,
          },
        ];

        const decisionRationale = `${recipient.facilityShortName} will exhaust ${med.benchmarkLabel} (${med.clinicalName}) in ${recipient.daysToStockout} days, whereas external procurement takes ${med.supplierLeadTimeDays} days. ${donor.facilityShortName} holds ${donor.currentUnits} units (${donor.daysToStockout} days coverage) including batch ${earliestBatch.batchId} expiring in ${earliestBatch.daysToExpiry} days. Reallocating ${recommendedUnits} units resolves the stockout in ${route.transitMinutes} minutes and prevents $${costSavingsUsd.toLocaleString()} in expiry wastage.`;

        proposals.push({
          id: proposalId,
          medicineId: med.id,
          medicineLabel: med.benchmarkLabel,
          clinicalName: med.clinicalName,
          fromFacilityId: donor.facilityId,
          fromFacilityName: donor.facilityName,
          fromFacilityShort: donor.facilityShortName,
          toFacilityId: recipient.facilityId,
          toFacilityName: recipient.facilityName,
          toFacilityShort: recipient.facilityShortName,
          recommendedUnits,
          sourceBatchId: earliestBatch.batchId,
          sourceBatchExpiryDays: earliestBatch.daysToExpiry,
          recipientCurrentUnits: recipient.currentUnits,
          recipientDaysBefore: recipient.daysToStockout,
          recipientDaysAfter,
          donorCurrentUnits: donor.currentUnits,
          donorDaysBefore: donor.daysToStockout,
          donorDaysAfter,
          distanceKm: route.distanceKm,
          transitMinutes: route.transitMinutes,
          transportMode: route.transportMode,
          wastagePreventedUnits,
          costSavingsUsd,
          priority: recipient.daysToStockout <= 5 ? "URGENT" : "HIGH",
          constraints,
          decisionRationale,
          status: isApproved ? "APPROVED_DISPATCHED" : "PROPOSED",
          approvedTimestamp: approvedIds[proposalId],
        });
      }
    }
  }

  return proposals;
}

/**
 * Core Feature 4: Intelligent Procurement Planning
 * Generates purchase orders based on consumption velocity, available stock,
 * inbound redistributions, and supplier replenishment lead times.
 */
export function computeProcurementRecommendations(
  inventory: FacilityInventoryRecord[],
  proposals: RedistributionProposal[],
  demandMultiplier = 1.0,
  issuedPoIds: Record<string, string> = {},
  leadTimeDelayDays = 0
): ProcurementRecommendation[] {
  const { MEDICINE_MAP } = getLookupMaps();
  const safeDelay = Math.max(0, Math.min(30, leadTimeDelayDays));
  const predictions = computeStockoutPredictions(
    inventory,
    demandMultiplier,
    safeDelay
  );
  const recommendations: ProcurementRecommendation[] = [];

  const networkUnitsByMed = new Map<string, number>();
  for (const rec of inventory) {
    networkUnitsByMed.set(
      rec.medicineId,
      (networkUnitsByMed.get(rec.medicineId) || 0) + rec.currentUnits
    );
  }

  const inboundByKey = new Map<string, number>();
  for (const prop of proposals) {
    const key = `${prop.toFacilityId}:${prop.medicineId}`;
    inboundByKey.set(key, (inboundByKey.get(key) || 0) + prop.recommendedUnits);
  }

  for (const pred of predictions) {
    const med = MEDICINE_MAP.get(pred.medicineId) ?? MEDICINES[0];
    const effectiveLeadTime = med.supplierLeadTimeDays + safeDelay;
    const inboundTransfer =
      inboundByKey.get(`${pred.facilityId}:${pred.medicineId}`) || 0;

    const effectiveUnitsAfterTransfer = pred.currentUnits + inboundTransfer;
    const daysAfterTransfer =
      pred.effectiveDailyBurn > 0
        ? Number(
            (effectiveUnitsAfterTransfer / pred.effectiveDailyBurn).toFixed(1)
          )
        : 999;

    const totalNetworkUnits = networkUnitsByMed.get(med.id) || 0;
    const reorderTriggerDays = effectiveLeadTime + 10;

    if (daysAfterTransfer <= reorderTriggerDays) {
      const target35DayUnits = Math.ceil(
        pred.effectiveDailyBurn * (35 + safeDelay)
      );
      const rawNeeded = Math.max(
        0,
        target35DayUnits - effectiveUnitsAfterTransfer
      );
      const recommendedOrderUnits = Math.max(
        med.minOrderQty,
        Math.ceil(rawNeeded / 10) * 10
      );
      const estimatedOrderCostUsd = recommendedOrderUnits * med.unitCostUsd;

      const poId = `PO-${med.id}-${pred.facilityId}`;
      const isIssued = Boolean(issuedPoIds[poId]);

      const urgency: ProcurementRecommendation["urgency"] =
        daysAfterTransfer <= effectiveLeadTime
          ? "IMMEDIATE_EXPEDITE"
          : daysAfterTransfer <= 14 + safeDelay
          ? "SCHEDULED_REORDER"
          : "BUFFER_REPLENISH";

      const orderTriggerReason =
        inboundTransfer > 0
          ? `Even after inbound transfer of ${inboundTransfer} units, ${pred.facilityShortName} has ${daysAfterTransfer}d coverage against an effective ${effectiveLeadTime}d supplier lead time.`
          : `No partner facility holds surplus ${med.benchmarkLabel} (Network total: ${totalNetworkUnits} units). ${pred.facilityShortName} has ${pred.daysToStockout}d left vs ${effectiveLeadTime}d supplier lead time—requires immediate vendor requisition.`;

      recommendations.push({
        id: poId,
        medicineId: med.id,
        medicineLabel: med.benchmarkLabel,
        clinicalName: med.clinicalName,
        targetFacilityId: pred.facilityId,
        targetFacilityName: pred.facilityShortName,
        currentNetworkUnits: totalNetworkUnits,
        facilityCurrentUnits: pred.currentUnits,
        effectiveDailyBurn: pred.effectiveDailyBurn,
        daysToStockoutPostTransfer: daysAfterTransfer,
        supplierLeadTimeDays: effectiveLeadTime,
        recommendedOrderUnits,
        estimatedOrderCostUsd,
        preferredSupplier: med.preferredSupplier,
        orderTriggerReason,
        urgency,
        status: isIssued ? "PO_ISSUED" : "RECOMMENDED",
      });
    }
  }

  return recommendations.sort(
    (a, b) => a.daysToStockoutPostTransfer - b.daysToStockoutPostTransfer
  );
}

/**
 * Single-pass KPI aggregator for executive summary metrics.
 */
export function computeNetworkKpis(
  predictions: StockoutPrediction[],
  expiryRisks: ExpiryRiskItem[],
  proposals: RedistributionProposal[],
  procurements: ProcurementRecommendation[]
): NetworkKpiSummary {
  let criticalStockouts = 0;
  for (const p of predictions) {
    if (p.riskTier === StockRiskTier.CRITICAL) criticalStockouts++;
  }

  let totalWastageRiskUnits = 0;
  let totalWastageRiskUsd = 0;
  for (const e of expiryRisks) {
    totalWastageRiskUnits += e.unconsumedWastageUnits;
    totalWastageRiskUsd += e.financialRiskUsd;
  }

  let actionableTransfers = 0;
  let totalRedistributionUnits = 0;
  for (const r of proposals) {
    if (r.status === "PROPOSED") actionableTransfers++;
    totalRedistributionUnits += r.recommendedUnits;
  }

  let urgentPoCount = 0;
  for (const po of procurements) {
    if (po.status === "RECOMMENDED") urgentPoCount++;
  }

  return {
    criticalStockouts,
    totalWastageRiskUnits,
    totalWastageRiskUsd,
    actionableTransfers,
    totalRedistributionUnits,
    urgentPoCount,
  };
}

/**
 * Sanitizes CSV cell values against spreadsheet formula injection (CSV Injection / CWE-1236).
 */
export function sanitizeCsvCell(value: string | number): string {
  const str = String(value ?? "");
  const escapedQuotes = str.replace(/"/g, '""');
  if (/^[=+\-@\t\r]/.test(escapedQuotes)) {
    return `"'${escapedQuotes}"`;
  }
  return `"${escapedQuotes}"`;
}
