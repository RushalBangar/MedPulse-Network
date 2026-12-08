/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Simulated Hospital Network Dataset & Benchmark Scenario Constants.
 */

import {
  Facility,
  TransitRoute,
  MedicineInfo,
  FacilityInventoryRecord,
} from "../types/supplyChain";

export * from "../types/supplyChain";
export * from "../services/supplyIntelligenceEngine";

export const FACILITIES: Facility[] = [
  {
    id: "FAC-A",
    code: "Facility A",
    name: "Facility A — St. Jude Metropolitan Hospital",
    shortName: "Facility A (St. Jude)",
    location: "Downtown Clinical District",
    tier: "Level I Trauma & Acute Care",
    beds: 640,
    coldChainCertified: true,
  },
  {
    id: "FAC-B",
    code: "Facility B",
    name: "Facility B — Mercy Regional Medical Center",
    shortName: "Facility B (Mercy Regional)",
    location: "Northgate Medical Corridor",
    tier: "Regional Teaching Hospital",
    beds: 520,
    coldChainCertified: true,
  },
  {
    id: "FAC-C",
    code: "Facility C",
    name: "Facility C — Central Valley General Hospital",
    shortName: "Facility C (Central Valley)",
    location: "Eastside Healthcare Campus",
    tier: "Acute & Surgical Center",
    beds: 410,
    coldChainCertified: true,
  },
];

export const TRANSIT_ROUTES: TransitRoute[] = [
  {
    fromFacilityId: "FAC-B",
    toFacilityId: "FAC-A",
    distanceKm: 14.2,
    transitMinutes: 24,
    transportMode: "Medical Courier Van (Temp-Controlled)",
  },
  {
    fromFacilityId: "FAC-A",
    toFacilityId: "FAC-B",
    distanceKm: 14.2,
    transitMinutes: 24,
    transportMode: "Medical Courier Van (Temp-Controlled)",
  },
  {
    fromFacilityId: "FAC-A",
    toFacilityId: "FAC-C",
    distanceKm: 19.8,
    transitMinutes: 32,
    transportMode: "Medical Courier Van (Temp-Controlled)",
  },
  {
    fromFacilityId: "FAC-C",
    toFacilityId: "FAC-A",
    distanceKm: 19.8,
    transitMinutes: 32,
    transportMode: "Medical Courier Van (Temp-Controlled)",
  },
  {
    fromFacilityId: "FAC-C",
    toFacilityId: "FAC-B",
    distanceKm: 16.5,
    transitMinutes: 28,
    transportMode: "Medical Courier Van (Temp-Controlled)",
  },
  {
    fromFacilityId: "FAC-B",
    toFacilityId: "FAC-C",
    distanceKm: 16.5,
    transitMinutes: 28,
    transportMode: "Medical Courier Van (Temp-Controlled)",
  },
];

export const MEDICINES: MedicineInfo[] = [
  {
    id: "MED-X",
    code: "Medicine X",
    benchmarkLabel: "Medicine X",
    clinicalName: "Amoxicillin-Clavulanate 1.2g IV",
    therapeuticClass: "Broad-Spectrum Beta-Lactam Antibiotic",
    unitType: "vials",
    unitCostUsd: 42,
    coldChainRequired: false,
    supplierLeadTimeDays: 7,
    minOrderQty: 60,
    preferredSupplier: "McKesson Clinical Therapeutics",
    isCoreBenchmark: true,
  },
  {
    id: "MED-Y",
    code: "Medicine Y",
    benchmarkLabel: "Medicine Y",
    clinicalName: "Epinephrine 1mg/mL Emergency Ampoule",
    therapeuticClass: "Critical Care Vasopressor / Anaphylaxis",
    unitType: "ampoules",
    unitCostUsd: 68,
    coldChainRequired: false,
    supplierLeadTimeDays: 6,
    minOrderQty: 50,
    preferredSupplier: "Cardinal Health Acute Supply",
    isCoreBenchmark: true,
  },
  {
    id: "MED-Z",
    code: "Medicine Z",
    benchmarkLabel: "Medicine Z",
    clinicalName: "Vancomycin Hydrochloride 500mg IV",
    therapeuticClass: "Glycopeptide MRSA Antibiotic",
    unitType: "vials",
    unitCostUsd: 55,
    coldChainRequired: true,
    supplierLeadTimeDays: 8,
    minOrderQty: 80,
    preferredSupplier: "AmerisourceBergen Biopharma",
    isCoreBenchmark: true,
  },
  {
    id: "MED-W",
    code: "Medicine W",
    benchmarkLabel: "Medicine W",
    clinicalName: "Norepinephrine Bitartrate 4mg/4mL",
    therapeuticClass: "ICU Septic Shock Vasopressor",
    unitType: "vials",
    unitCostUsd: 95,
    coldChainRequired: false,
    supplierLeadTimeDays: 9,
    minOrderQty: 60,
    preferredSupplier: "Cardinal Health Acute Supply",
    isCoreBenchmark: false,
  },
  {
    id: "MED-V",
    code: "Medicine V",
    benchmarkLabel: "Medicine V",
    clinicalName: "Meropenem 1g Lyophilized IV",
    therapeuticClass: "Carbapenem Reserve Antibiotic",
    unitType: "vials",
    unitCostUsd: 78,
    coldChainRequired: true,
    supplierLeadTimeDays: 10,
    minOrderQty: 75,
    preferredSupplier: "McKesson Clinical Therapeutics",
    isCoreBenchmark: false,
  },
];

/**
 * Initial dataset matching Problem Statement Section 4 Realistic Example:
 * Medicine X: Facility A = 5 units, Facility B = 100 units, Facility C = 20 units
 * Medicine Y: Facility A = 80 units, Facility B = 10 units, Facility C = 15 units
 * Medicine Z: Facility A = 20 units, Facility B = 15 units, Facility C = 120 units
 */
export const INITIAL_INVENTORY: FacilityInventoryRecord[] = [
  // MEDICINE X
  {
    facilityId: "FAC-A",
    medicineId: "MED-X",
    currentUnits: 5,
    dailyConsumption: 1.25, // 5 / 1.25 = 4.0 days to stockout
    historical14DayBurn: [1.1, 1.2, 1.3, 1.2, 1.4, 1.3, 1.2, 1.25, 1.3, 1.2, 1.3, 1.25, 1.3, 1.25],
    safetyThresholdDays: 14,
    batches: [
      { batchId: "LOT-X-901", units: 5, daysToExpiry: 64, expiryDateStr: "2027-02-09" },
    ],
  },
  {
    facilityId: "FAC-B",
    medicineId: "MED-X",
    currentUnits: 100,
    dailyConsumption: 0.9, // 100 / 0.9 = 111.1 days of stock (Surplus; LOT-X-812 has 45 units expiring in 18 days)
    historical14DayBurn: [0.9, 0.8, 1.0, 0.9, 0.85, 0.9, 0.95, 0.9, 0.8, 0.9, 1.0, 0.9, 0.85, 0.9],
    safetyThresholdDays: 14,
    batches: [
      { batchId: "LOT-X-812", units: 45, daysToExpiry: 22, expiryDateStr: "2026-12-29" },
      { batchId: "LOT-X-884", units: 55, daysToExpiry: 95, expiryDateStr: "2027-03-12" },
    ],
  },
  {
    facilityId: "FAC-C",
    medicineId: "MED-X",
    currentUnits: 20,
    dailyConsumption: 1.0, // 20.0 days supply
    historical14DayBurn: [1.0, 0.9, 1.1, 1.0, 1.0, 0.95, 1.05, 1.0, 1.0, 1.1, 0.9, 1.0, 1.0, 1.0],
    safetyThresholdDays: 14,
    batches: [
      { batchId: "LOT-X-890", units: 20, daysToExpiry: 78, expiryDateStr: "2027-02-23" },
    ],
  },

  // MEDICINE Y
  {
    facilityId: "FAC-A",
    medicineId: "MED-Y",
    currentUnits: 80,
    dailyConsumption: 0.85, // 94.1 days supply
    historical14DayBurn: [0.8, 0.9, 0.85, 0.8, 0.9, 0.85, 0.85, 0.8, 0.9, 0.85, 0.85, 0.9, 0.8, 0.85],
    safetyThresholdDays: 14,
    batches: [
      { batchId: "LOT-Y-304", units: 35, daysToExpiry: 21, expiryDateStr: "2026-12-28" },
      { batchId: "LOT-Y-359", units: 45, daysToExpiry: 110, expiryDateStr: "2027-03-27" },
    ],
  },
  {
    facilityId: "FAC-B",
    medicineId: "MED-Y",
    currentUnits: 10,
    dailyConsumption: 2.0, // 5.0 days to stockout
    historical14DayBurn: [1.8, 1.9, 2.0, 2.1, 2.0, 1.9, 2.1, 2.0, 2.2, 1.9, 2.0, 2.1, 2.0, 2.0],
    safetyThresholdDays: 14,
    batches: [
      { batchId: "LOT-Y-340", units: 10, daysToExpiry: 52, expiryDateStr: "2027-01-28" },
    ],
  },
  {
    facilityId: "FAC-C",
    medicineId: "MED-Y",
    currentUnits: 15,
    dailyConsumption: 1.5, // 10.0 days to stockout
    historical14DayBurn: [1.4, 1.5, 1.5, 1.6, 1.4, 1.5, 1.5, 1.6, 1.5, 1.4, 1.5, 1.5, 1.6, 1.5],
    safetyThresholdDays: 14,
    batches: [
      { batchId: "LOT-Y-342", units: 15, daysToExpiry: 60, expiryDateStr: "2027-02-05" },
    ],
  },

  // MEDICINE Z
  {
    facilityId: "FAC-A",
    medicineId: "MED-Z",
    currentUnits: 20,
    dailyConsumption: 1.25, // 16.0 days supply
    historical14DayBurn: [1.2, 1.3, 1.2, 1.25, 1.3, 1.2, 1.25, 1.3, 1.2, 1.25, 1.3, 1.2, 1.25, 1.25],
    safetyThresholdDays: 14,
    batches: [
      { batchId: "LOT-Z-501", units: 20, daysToExpiry: 72, expiryDateStr: "2027-02-17" },
    ],
  },
  {
    facilityId: "FAC-B",
    medicineId: "MED-Z",
    currentUnits: 15,
    dailyConsumption: 2.5, // 6.0 days to stockout
    historical14DayBurn: [2.3, 2.4, 2.5, 2.6, 2.5, 2.4, 2.5, 2.6, 2.5, 2.5, 2.4, 2.6, 2.5, 2.5],
    safetyThresholdDays: 14,
    batches: [
      { batchId: "LOT-Z-512", units: 15, daysToExpiry: 48, expiryDateStr: "2027-01-24" },
    ],
  },
  {
    facilityId: "FAC-C",
    medicineId: "MED-Z",
    currentUnits: 120,
    dailyConsumption: 1.1, // 109.1 days supply
    historical14DayBurn: [1.0, 1.1, 1.2, 1.1, 1.0, 1.1, 1.2, 1.1, 1.1, 1.0, 1.2, 1.1, 1.1, 1.1],
    safetyThresholdDays: 14,
    batches: [
      { batchId: "LOT-Z-440", units: 50, daysToExpiry: 15, expiryDateStr: "2026-12-22" },
      { batchId: "LOT-Z-498", units: 70, daysToExpiry: 104, expiryDateStr: "2027-03-21" },
    ],
  },

  // MEDICINE W (Network-wide low inventory requiring Intelligent Procurement Planning)
  {
    facilityId: "FAC-A",
    medicineId: "MED-W",
    currentUnits: 12,
    dailyConsumption: 2.4, // 5.0 days to stockout
    historical14DayBurn: [2.2, 2.3, 2.4, 2.5, 2.4, 2.3, 2.4, 2.5, 2.4, 2.4, 2.3, 2.5, 2.4, 2.4],
    safetyThresholdDays: 14,
    batches: [
      { batchId: "LOT-W-109", units: 12, daysToExpiry: 85, expiryDateStr: "2027-03-02" },
    ],
  },
  {
    facilityId: "FAC-B",
    medicineId: "MED-W",
    currentUnits: 18,
    dailyConsumption: 2.0, // 9.0 days to stockout
    historical14DayBurn: [1.9, 2.0, 2.1, 2.0, 1.9, 2.0, 2.0, 2.1, 2.0, 1.9, 2.0, 2.1, 2.0, 2.0],
    safetyThresholdDays: 14,
    batches: [
      { batchId: "LOT-W-112", units: 18, daysToExpiry: 90, expiryDateStr: "2027-03-07" },
    ],
  },
  {
    facilityId: "FAC-C",
    medicineId: "MED-W",
    currentUnits: 16,
    dailyConsumption: 1.6, // 10.0 days to stockout
    historical14DayBurn: [1.5, 1.6, 1.6, 1.7, 1.5, 1.6, 1.6, 1.6, 1.7, 1.5, 1.6, 1.6, 1.6, 1.6],
    safetyThresholdDays: 14,
    batches: [
      { batchId: "LOT-W-115", units: 16, daysToExpiry: 92, expiryDateStr: "2027-03-09" },
    ],
  },

  // MEDICINE V
  {
    facilityId: "FAC-A",
    medicineId: "MED-V",
    currentUnits: 28,
    dailyConsumption: 1.4, // 20.0 days
    historical14DayBurn: [1.3, 1.4, 1.5, 1.4, 1.4, 1.3, 1.5, 1.4, 1.4, 1.3, 1.5, 1.4, 1.4, 1.4],
    safetyThresholdDays: 14,
    batches: [
      { batchId: "LOT-V-702", units: 28, daysToExpiry: 65, expiryDateStr: "2027-02-10" },
    ],
  },
  {
    facilityId: "FAC-B",
    medicineId: "MED-V",
    currentUnits: 90,
    dailyConsumption: 1.0, // 90.0 days
    historical14DayBurn: [1.0, 0.9, 1.1, 1.0, 1.0, 0.9, 1.1, 1.0, 1.0, 1.1, 0.9, 1.0, 1.0, 1.0],
    safetyThresholdDays: 14,
    batches: [
      { batchId: "LOT-V-680", units: 30, daysToExpiry: 19, expiryDateStr: "2026-12-26" },
      { batchId: "LOT-V-719", units: 60, daysToExpiry: 115, expiryDateStr: "2027-04-01" },
    ],
  },
  {
    facilityId: "FAC-C",
    medicineId: "MED-V",
    currentUnits: 9,
    dailyConsumption: 1.8, // 5.0 days to stockout
    historical14DayBurn: [1.7, 1.8, 1.9, 1.8, 1.7, 1.8, 1.9, 1.8, 1.8, 1.7, 1.9, 1.8, 1.8, 1.8],
    safetyThresholdDays: 14,
    batches: [
      { batchId: "LOT-V-705", units: 9, daysToExpiry: 54, expiryDateStr: "2027-01-30" },
    ],
  },
];
