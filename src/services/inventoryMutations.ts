/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Pure Functional Inventory State Mutations, Deep-Cloning, Schema Guards & CSV Sanitization.
 */

import {
  FacilityInventoryRecord,
  RedistributionProposal,
} from "../types/supplyChain";

const BASE_SIMULATION_EPOCH_MS = Date.parse("2026-12-07T08:00:00Z");
const MS_PER_DAY = 86_400_000;

export function addDaysToBaseDate(days: number): string {
  const clampedDays = Math.max(0, Math.min(3650, Math.round(days)));
  const targetDate = new Date(
    BASE_SIMULATION_EPOCH_MS + clampedDays * MS_PER_DAY
  );
  return targetDate.toISOString().split("T")[0];
}

/**
 * Runtime schema validator for untrusted sessionStorage inventory records.
 */
export function isValidInventoryArray(
  candidate: unknown
): candidate is FacilityInventoryRecord[] {
  if (!Array.isArray(candidate) || candidate.length === 0) {
    return false;
  }
  return candidate.every((item: unknown) => {
    if (typeof item !== "object" || item === null || Array.isArray(item)) {
      return false;
    }
    const rec = item as Record<string, unknown>;
    return (
      typeof rec.facilityId === "string" &&
      typeof rec.medicineId === "string" &&
      typeof rec.currentUnits === "number" &&
      Number.isFinite(rec.currentUnits) &&
      rec.currentUnits >= 0 &&
      typeof rec.dailyConsumption === "number" &&
      Number.isFinite(rec.dailyConsumption) &&
      rec.dailyConsumption > 0 &&
      Array.isArray(rec.historical14DayBurn) &&
      Array.isArray(rec.batches)
    );
  });
}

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
