/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Domain types and interfaces for MedPulse Network Clinical Supply Intelligence.
 */

export enum StockRiskTier {
  CRITICAL = "CRITICAL",
  WARNING = "WARNING",
  OPTIMAL = "OPTIMAL",
  SURPLUS = "SURPLUS",
}

export interface Facility {
  id: string;
  code: string;
  name: string;
  shortName: string;
  location: string;
  tier: string;
  beds: number;
  coldChainCertified: boolean;
}

export interface TransitRoute {
  fromFacilityId: string;
  toFacilityId: string;
  distanceKm: number;
  transitMinutes: number;
  transportMode: string;
}

export interface MedicineInfo {
  id: string;
  code: string;
  benchmarkLabel: string;
  clinicalName: string;
  therapeuticClass: string;
  unitType: string;
  unitCostUsd: number;
  coldChainRequired: boolean;
  supplierLeadTimeDays: number;
  minOrderQty: number;
  preferredSupplier: string;
  isCoreBenchmark: boolean;
}

export interface BatchRecord {
  batchId: string;
  units: number;
  daysToExpiry: number;
  expiryDateStr: string;
}

export interface FacilityInventoryRecord {
  facilityId: string;
  medicineId: string;
  currentUnits: number;
  dailyConsumption: number;
  historical14DayBurn: number[];
  safetyThresholdDays: number;
  batches: BatchRecord[];
}

export interface StockoutPrediction {
  facilityId: string;
  facilityName: string;
  facilityShortName: string;
  medicineId: string;
  medicineLabel: string;
  clinicalName: string;
  currentUnits: number;
  effectiveDailyBurn: number;
  historical14DayBurn: number[];
  daysToStockout: number;
  predictedStockoutDate: string;
  demand14DayForecast: number;
  netBalance14Day: number;
  riskTier: StockRiskTier;
  safetyThresholdDays: number;
  aiExplanation: string;
}

export interface ExpiryRiskItem {
  id: string;
  facilityId: string;
  facilityName: string;
  facilityShortName: string;
  medicineId: string;
  medicineLabel: string;
  clinicalName: string;
  batchId: string;
  batchUnits: number;
  daysToExpiry: number;
  expiryDateStr: string;
  facilityDailyBurn: number;
  expectedConsumedBeforeExpiry: number;
  unconsumedWastageUnits: number;
  financialRiskUsd: number;
  severity: "HIGH_WASTAGE" | "MODERATE_WATCH" | "SAFE_CONSUMPTION";
  recommendedAction: string;
}

export interface ConstraintCheck {
  label: string;
  passed: boolean;
  detail: string;
}

export interface RedistributionProposal {
  id: string;
  medicineId: string;
  medicineLabel: string;
  clinicalName: string;
  fromFacilityId: string;
  fromFacilityName: string;
  fromFacilityShort: string;
  toFacilityId: string;
  toFacilityName: string;
  toFacilityShort: string;
  recommendedUnits: number;
  sourceBatchId: string;
  sourceBatchExpiryDays: number;
  recipientCurrentUnits: number;
  recipientDaysBefore: number;
  recipientDaysAfter: number;
  donorCurrentUnits: number;
  donorDaysBefore: number;
  donorDaysAfter: number;
  distanceKm: number;
  transitMinutes: number;
  transportMode: string;
  wastagePreventedUnits: number;
  costSavingsUsd: number;
  priority: "URGENT" | "HIGH" | "OPTIMIZATION";
  constraints: ConstraintCheck[];
  decisionRationale: string;
  status: "PROPOSED" | "APPROVED_DISPATCHED";
  approvedTimestamp?: string;
}

export interface ProcurementRecommendation {
  id: string;
  medicineId: string;
  medicineLabel: string;
  clinicalName: string;
  targetFacilityId: string;
  targetFacilityName: string;
  currentNetworkUnits: number;
  facilityCurrentUnits: number;
  effectiveDailyBurn: number;
  daysToStockoutPostTransfer: number;
  supplierLeadTimeDays: number;
  recommendedOrderUnits: number;
  estimatedOrderCostUsd: number;
  preferredSupplier: string;
  orderTriggerReason: string;
  urgency: "IMMEDIATE_EXPEDITE" | "SCHEDULED_REORDER" | "BUFFER_REPLENISH";
  status: "RECOMMENDED" | "PO_ISSUED";
}

export interface NetworkKpiSummary {
  criticalStockouts: number;
  totalWastageRiskUnits: number;
  totalWastageRiskUsd: number;
  actionableTransfers: number;
  totalRedistributionUnits: number;
  urgentPoCount: number;
}

export interface AuthorizedTransferLog {
  id: string;
  timestamp: string;
  medicineLabel: string;
  clinicalName: string;
  fromFacilityShort: string;
  toFacilityShort: string;
  units: number;
  batchId: string;
  transitMinutes: number;
  wastageSavedUsd: number;
}
