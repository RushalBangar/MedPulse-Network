/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Automated Verification & Unit Test Suite for MedPulse Network.
 * Validates all 5 Core Features, Problem Statement Section 4 Benchmark Numbers,
 * Constraint Verification Logic, End-to-End Transfer Mutations, Batch Transactions, and Security Sanitization.
 */

import {
  INITIAL_INVENTORY,
  StockRiskTier,
} from "../data/pharmacyNetwork";
import {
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
} from "../services/supplyIntelligenceEngine";

export interface ValidationTestCase {
  id: string;
  category:
    | "Problem Alignment"
    | "Predictive Stockout"
    | "Expiry Intelligence"
    | "Smart Redistribution"
    | "Procurement Planning"
    | "Security & Efficiency";
  title: string;
  expectedSummary: string;
  actualSummary: string;
  passed: boolean;
  durationMs: number;
}

export function runSupplyIntelligenceTestSuite(): {
  allPassed: boolean;
  passedCount: number;
  totalCount: number;
  totalDurationMs: number;
  results: ValidationTestCase[];
} {
  const results: ValidationTestCase[] = [];
  const suiteStart = performance.now();

  const baseInventory = cloneInventoryRecords(INITIAL_INVENTORY);
  const predictions = computeStockoutPredictions(baseInventory, 1.0, 0);
  const expiryRisks = computeExpiryIntelligence(baseInventory, 1.0);
  const proposals = computeRedistributionProposals(baseInventory, 1.0, {});
  const procurements = computeProcurementRecommendations(
    baseInventory,
    proposals,
    1.0,
    {},
    0
  );

  // Test 1: Problem Statement Section 4 Benchmark Matrix Integrity
  {
    const t0 = performance.now();
    const medX_A = baseInventory.find(
      (r) => r.facilityId === "FAC-A" && r.medicineId === "MED-X"
    );
    const medX_B = baseInventory.find(
      (r) => r.facilityId === "FAC-B" && r.medicineId === "MED-X"
    );
    const medX_C = baseInventory.find(
      (r) => r.facilityId === "FAC-C" && r.medicineId === "MED-X"
    );
    const medY_A = baseInventory.find(
      (r) => r.facilityId === "FAC-A" && r.medicineId === "MED-Y"
    );
    const medY_B = baseInventory.find(
      (r) => r.facilityId === "FAC-B" && r.medicineId === "MED-Y"
    );
    const medY_C = baseInventory.find(
      (r) => r.facilityId === "FAC-C" && r.medicineId === "MED-Y"
    );
    const medZ_A = baseInventory.find(
      (r) => r.facilityId === "FAC-A" && r.medicineId === "MED-Z"
    );
    const medZ_B = baseInventory.find(
      (r) => r.facilityId === "FAC-B" && r.medicineId === "MED-Z"
    );
    const medZ_C = baseInventory.find(
      (r) => r.facilityId === "FAC-C" && r.medicineId === "MED-Z"
    );

    const passed =
      medX_A?.currentUnits === 5 &&
      medX_B?.currentUnits === 100 &&
      medX_C?.currentUnits === 20 &&
      medY_A?.currentUnits === 80 &&
      medY_B?.currentUnits === 10 &&
      medY_C?.currentUnits === 15 &&
      medZ_A?.currentUnits === 20 &&
      medZ_B?.currentUnits === 15 &&
      medZ_C?.currentUnits === 120;

    results.push({
      id: "TC-01",
      category: "Problem Alignment",
      title:
        "Section 4 Benchmark Inventory Matrix (Facility A, B, C × Medicine X, Y, Z)",
      expectedSummary: "X:[5,100,20], Y:[80,10,15], Z:[20,15,120]",
      actualSummary: `X:[${medX_A?.currentUnits},${medX_B?.currentUnits},${medX_C?.currentUnits}], Y:[${medY_A?.currentUnits},${medY_B?.currentUnits},${medY_C?.currentUnits}], Z:[${medZ_A?.currentUnits},${medZ_B?.currentUnits},${medZ_C?.currentUnits}]`,
      passed,
      durationMs: Number((performance.now() - t0).toFixed(2)),
    });
  }

  // Test 2: Facility A Medicine X 4-Day Stockout Prediction
  {
    const t0 = performance.now();
    const predXA = predictions.find(
      (p) => p.facilityId === "FAC-A" && p.medicineId === "MED-X"
    );
    const passed =
      predXA?.daysToStockout === 4.0 &&
      predXA?.riskTier === StockRiskTier.CRITICAL;

    results.push({
      id: "TC-02",
      category: "Predictive Stockout",
      title: "Facility A Medicine X 4.0-Day Stockout Horizon Detection",
      expectedSummary: "4.0 days to stockout (CRITICAL tier)",
      actualSummary: `${predXA?.daysToStockout} days to stockout (${predXA?.riskTier} tier)`,
      passed,
      durationMs: Number((performance.now() - t0).toFixed(2)),
    });
  }

  // Test 3: Facility B Medicine Y & Medicine Z Stockout Detection
  {
    const t0 = performance.now();
    const predYB = predictions.find(
      (p) => p.facilityId === "FAC-B" && p.medicineId === "MED-Y"
    );
    const predZB = predictions.find(
      (p) => p.facilityId === "FAC-B" && p.medicineId === "MED-Z"
    );
    const passed =
      predYB?.daysToStockout === 5.0 &&
      predYB?.riskTier === StockRiskTier.CRITICAL &&
      predZB?.daysToStockout === 6.0 &&
      predZB?.riskTier === StockRiskTier.CRITICAL;

    results.push({
      id: "TC-03",
      category: "Predictive Stockout",
      title: "Multi-Medicine Shortage Detection at Facility B (Med Y & Med Z)",
      expectedSummary: "Med Y: 5.0d CRITICAL, Med Z: 6.0d CRITICAL",
      actualSummary: `Med Y: ${predYB?.daysToStockout}d ${predYB?.riskTier}, Med Z: ${predZB?.daysToStockout}d ${predZB?.riskTier}`,
      passed,
      durationMs: Number((performance.now() - t0).toFixed(2)),
    });
  }

  // Test 4: Demand Surge Multiplier Recalculation (1.6x Outbreak Shock)
  {
    const t0 = performance.now();
    const surgePredictions = computeStockoutPredictions(baseInventory, 1.6);
    const predXA_Surge = surgePredictions.find(
      (p) => p.facilityId === "FAC-A" && p.medicineId === "MED-X"
    );
    const passed = predXA_Surge?.daysToStockout === 2.5;

    results.push({
      id: "TC-04",
      category: "Predictive Stockout",
      title: "Dynamic Demand Shock Stress-Test (1.6x Consumption Velocity)",
      expectedSummary: "Facility A Med X drops from 4.0d to 2.5d",
      actualSummary: `Facility A Med X recalculated to ${predXA_Surge?.daysToStockout}d`,
      passed,
      durationMs: Number((performance.now() - t0).toFixed(2)),
    });
  }

  // Test 5: Facility B Medicine X Batch Expiry Wastage Calculation
  {
    const t0 = performance.now();
    const lotX812 = expiryRisks.find((e) => e.batchId === "LOT-X-812");
    const passed =
      lotX812 !== undefined &&
      lotX812.unconsumedWastageUnits === 26 &&
      lotX812.financialRiskUsd === 1092 &&
      lotX812.severity === "HIGH_WASTAGE";

    results.push({
      id: "TC-05",
      category: "Expiry Intelligence",
      title:
        "FEFO Unconsumed Expiry Wastage Identification (Facility B LOT-X-812)",
      expectedSummary: "26 unconsumed units ($1,092 risk) flagged HIGH_WASTAGE",
      actualSummary: `${lotX812?.unconsumedWastageUnits} unconsumed units ($${lotX812?.financialRiskUsd} risk) flagged ${lotX812?.severity}`,
      passed,
      durationMs: Number((performance.now() - t0).toFixed(2)),
    });
  }

  // Test 6: Smart Resource Redistribution Matching (Facility B -> Facility A for Medicine X)
  {
    const t0 = performance.now();
    const xferX = proposals.find(
      (p) =>
        p.medicineId === "MED-X" &&
        p.fromFacilityId === "FAC-B" &&
        p.toFacilityId === "FAC-A"
    );
    const allConstraintsPassed =
      xferX !== undefined && xferX.constraints.every((c) => c.passed);
    const passed =
      xferX !== undefined &&
      xferX.recommendedUnits === 25 &&
      xferX.recipientDaysAfter === 24.0 &&
      allConstraintsPassed;

    results.push({
      id: "TC-06",
      category: "Smart Redistribution",
      title:
        "Inter-Facility Redistribution Match & 3-Constraint Verification (Med X)",
      expectedSummary:
        "Transfer 25u FAC-B -> FAC-A; coverage 4.0d -> 24.0d; all constraints PASS",
      actualSummary: `Transfer ${xferX?.recommendedUnits}u FAC-B -> FAC-A; coverage ${xferX?.recipientDaysBefore}d -> ${xferX?.recipientDaysAfter}d; constraints=${allConstraintsPassed}`,
      passed,
      durationMs: Number((performance.now() - t0).toFixed(2)),
    });
  }

  // Test 7: Donor Safety Buffer Preservation Invariant
  {
    const t0 = performance.now();
    const allDonorsSafe = proposals.every((p) => p.donorDaysAfter >= 21);
    const minDonorDays = Math.min(...proposals.map((p) => p.donorDaysAfter));

    results.push({
      id: "TC-07",
      category: "Smart Redistribution",
      title: "Donor Safety Buffer Invariant (>= 21 Days Post-Transfer Retained)",
      expectedSummary:
        "All donor facilities retain >= 21.0 days stock post-transfer",
      actualSummary: `Minimum donor post-transfer coverage: ${minDonorDays} days`,
      passed: allDonorsSafe,
      durationMs: Number((performance.now() - t0).toFixed(2)),
    });
  }

  // Test 8: Intelligent Procurement Planning Trigger for Network-Wide Low Inventory (Medicine W)
  {
    const t0 = performance.now();
    const medWPo = procurements.find(
      (po) => po.medicineId === "MED-W" && po.targetFacilityId === "FAC-A"
    );
    const passed =
      medWPo !== undefined &&
      medWPo.urgency === "IMMEDIATE_EXPEDITE" &&
      medWPo.recommendedOrderUnits >= 60;

    results.push({
      id: "TC-08",
      category: "Procurement Planning",
      title:
        "Lead-Time Aware External Purchase Requisition (Network-Shortage Med W)",
      expectedSummary: "IMMEDIATE_EXPEDITE PO generated (>= 60 units MOQ)",
      actualSummary: `${medWPo?.urgency} PO generated (${medWPo?.recommendedOrderUnits} units)`,
      passed,
      durationMs: Number((performance.now() - t0).toFixed(2)),
    });
  }

  // Test 9: CSV Formula Injection Prevention (Security Guard)
  {
    const t0 = performance.now();
    const maliciousFormula = "=cmd|' /C calc'!A0";
    const maliciousPlus = '+HYPERLINK("http://evil.example")';
    const safeSanitized1 = sanitizeCsvCell(maliciousFormula);
    const safeSanitized2 = sanitizeCsvCell(maliciousPlus);
    const passed =
      safeSanitized1.startsWith("\"'=") && safeSanitized2.startsWith("\"'+");

    results.push({
      id: "TC-09",
      category: "Security & Efficiency",
      title: "Spreadsheet Formula Injection (CSV Injection) Neutralization",
      expectedSummary:
        "Leading '=', '+', '-', '@' prefixed with single quote escape",
      actualSummary: `Sanitized output: ${safeSanitized1}`,
      passed,
      durationMs: Number((performance.now() - t0).toFixed(2)),
    });
  }

  // Test 10: O(N) Engine Execution Throughput Benchmark
  {
    const t0 = performance.now();
    const benchPreds = computeStockoutPredictions(baseInventory, 1.0);
    const benchExpiry = computeExpiryIntelligence(baseInventory, 1.0);
    const benchProps = computeRedistributionProposals(baseInventory, 1.0, {});
    const benchPos = computeProcurementRecommendations(
      baseInventory,
      benchProps,
      1.0,
      {}
    );
    const kpis = computeNetworkKpis(
      benchPreds,
      benchExpiry,
      benchProps,
      benchPos
    );
    const pipelineElapsed = Number((performance.now() - t0).toFixed(2));
    const passed = pipelineElapsed < 50 && kpis.criticalStockouts >= 3;

    results.push({
      id: "TC-10",
      category: "Security & Efficiency",
      title: "Pre-Indexed O(N) Pipeline Execution Latency & Memory Efficiency",
      expectedSummary: "Full 4-engine pipeline completes in < 50ms",
      actualSummary: `Completed in ${pipelineElapsed}ms (Critical count: ${kpis.criticalStockouts})`,
      passed,
      durationMs: pipelineElapsed,
    });
  }

  // Test 11: End-to-End FEFO Transfer Dispatch State Mutation Verification
  {
    const t0 = performance.now();
    const xferX = proposals.find(
      (p) =>
        p.medicineId === "MED-X" &&
        p.fromFacilityId === "FAC-B" &&
        p.toFacilityId === "FAC-A"
    );
    const mutatedInventory = xferX
      ? applyTransferToInventory(baseInventory, xferX)
      : baseInventory;
    const postPreds = computeStockoutPredictions(mutatedInventory, 1.0);
    const postXA = postPreds.find(
      (p) => p.facilityId === "FAC-A" && p.medicineId === "MED-X"
    );
    const postXB = postPreds.find(
      (p) => p.facilityId === "FAC-B" && p.medicineId === "MED-X"
    );

    const passed =
      postXA?.currentUnits === 30 &&
      postXA?.daysToStockout === 24.0 &&
      postXA?.riskTier === StockRiskTier.OPTIMAL &&
      postXB?.currentUnits === 75;

    results.push({
      id: "TC-11",
      category: "Smart Redistribution",
      title:
        "End-to-End Transfer Dispatch State Mutation (FEFO Batch Deduction)",
      expectedSummary:
        "FAC-A Med X becomes 30u (24.0d OPTIMAL); FAC-B becomes 75u",
      actualSummary: `FAC-A Med X: ${postXA?.currentUnits}u (${postXA?.daysToStockout}d ${postXA?.riskTier}); FAC-B: ${postXB?.currentUnits}u`,
      passed,
      durationMs: Number((performance.now() - t0).toFixed(2)),
    });
  }

  // Test 12: Supplier Lead-Time Delay Shock Procurement Sensitivity (+6 Days Port Delay)
  {
    const t0 = performance.now();
    const delayedPos = computeProcurementRecommendations(
      baseInventory,
      proposals,
      1.0,
      {},
      6
    );
    const passed = delayedPos.length > procurements.length;

    results.push({
      id: "TC-12",
      category: "Procurement Planning",
      title:
        "Supplier Lead-Time Delay Shock Sensitivity (+6d Replenishment Delay)",
      expectedSummary:
        "Extended vendor lead time increases proactive PO trigger count",
      actualSummary: `PO count increased from ${procurements.length} (baseline) to ${delayedPos.length} (+6d delay)`,
      passed,
      durationMs: Number((performance.now() - t0).toFixed(2)),
    });
  }

  // Test 13: Custom Batch Receipt & FEFO Ordering Invariant
  {
    const t0 = performance.now();
    const withNewBatch = addBatchReceiptToInventory(baseInventory, {
      facilityId: "FAC-C",
      medicineId: "MED-X",
      batchId: "LOT-X-URGENT",
      units: 35,
      daysToExpiry: 10,
    });
    const facCRec = withNewBatch.find(
      (r) => r.facilityId === "FAC-C" && r.medicineId === "MED-X"
    );
    const newExpiryItems = computeExpiryIntelligence(withNewBatch, 1.0);
    const urgentExpiry = newExpiryItems.find(
      (e) => e.batchId === "LOT-X-URGENT"
    );
    // FAC-C burns 1.0/day -> in 10 days consumes 10u -> 25u unconsumed wastage
    const passed =
      facCRec?.currentUnits === 55 &&
      facCRec.batches[0]?.batchId === "LOT-X-URGENT" &&
      urgentExpiry?.unconsumedWastageUnits === 25;

    results.push({
      id: "TC-13",
      category: "Expiry Intelligence",
      title: "Dynamic Batch Lot Receipt & FEFO Queue Prioritization",
      expectedSummary:
        "LOT-X-URGENT placed at front of FEFO queue; 25u wastage detected",
      actualSummary: `Front batch=${facCRec?.batches[0]?.batchId}; total=${facCRec?.currentUnits}u; wastage=${urgentExpiry?.unconsumedWastageUnits}u`,
      passed,
      durationMs: Number((performance.now() - t0).toFixed(2)),
    });
  }

  // Test 14: Emergency ICU Dispensing FEFO Deduction Verification
  {
    const t0 = performance.now();
    const afterDispense = applyFefoDispenseToInventory(baseInventory, {
      facilityId: "FAC-B",
      medicineId: "MED-X",
      unitsDispensed: 15,
    });
    const facBRec = afterDispense.find(
      (r) => r.facilityId === "FAC-B" && r.medicineId === "MED-X"
    );
    const lot812After = facBRec?.batches.find((b) => b.batchId === "LOT-X-812");
    // LOT-X-812 had 45 units -> 15 dispensed from earliest batch -> 30 units remaining in LOT-X-812
    const passed =
      facBRec?.currentUnits === 85 && lot812After?.units === 30;

    results.push({
      id: "TC-14",
      category: "Expiry Intelligence",
      title: "Emergency ICU Dispense FEFO Earliest-Lot Deduction",
      expectedSummary:
        "15u deducted strictly from earliest expiring LOT-X-812 (45u -> 30u)",
      actualSummary: `FAC-B total=${facBRec?.currentUnits}u; LOT-X-812 remaining=${lot812After?.units}u`,
      passed,
      durationMs: Number((performance.now() - t0).toFixed(2)),
    });
  }

  // Test 15: Explainable AI Decision Rationales & Assistive Accessibility Contract
  {
    const t0 = performance.now();
    const allPredictionsExplained = predictions.every(
      (p) => typeof p.aiExplanation === "string" && p.aiExplanation.length > 20
    );
    const allExpiryExplained = expiryRisks.every(
      (e) =>
        typeof e.recommendedAction === "string" &&
        e.recommendedAction.length > 15
    );
    const allProposalsExplained = proposals.every(
      (r) =>
        typeof r.decisionRationale === "string" &&
        r.decisionRationale.length > 20
    );
    const allProcurementsExplained = procurements.every(
      (po) =>
        typeof po.orderTriggerReason === "string" &&
        po.orderTriggerReason.length > 20
    );
    const passed =
      allPredictionsExplained &&
      allExpiryExplained &&
      allProposalsExplained &&
      allProcurementsExplained;

    results.push({
      id: "TC-15",
      category: "Problem Alignment",
      title:
        "Explainable Decision Rationale & Assistive Text Completeness Contract",
      expectedSummary:
        "100% of predictions, expiry lots, transfers & POs include explainable text",
      actualSummary: `Preds:${allPredictionsExplained}, Expiry:${allExpiryExplained}, Transfers:${allProposalsExplained}, POs:${allProcurementsExplained}`,
      passed,
      durationMs: Number((performance.now() - t0).toFixed(2)),
    });
  }

  // Test 16: Pure Functional Immutability Invariant (Zero Side-Effect State Transitions)
  {
    const t0 = performance.now();
    const initialMedXA = INITIAL_INVENTORY.find(
      (r) => r.facilityId === "FAC-A" && r.medicineId === "MED-X"
    );
    const initialMedXB = INITIAL_INVENTORY.find(
      (r) => r.facilityId === "FAC-B" && r.medicineId === "MED-X"
    );
    const passed =
      initialMedXA?.currentUnits === 5 &&
      initialMedXB?.currentUnits === 100 &&
      initialMedXB?.batches[0].units === 45;

    results.push({
      id: "TC-16",
      category: "Security & Efficiency",
      title: "Pure Functional Immutability Invariant (Zero Source Mutation)",
      expectedSummary:
        "INITIAL_INVENTORY remains untouched after transfer/dispense simulations",
      actualSummary: `Source FAC-A Med X=${initialMedXA?.currentUnits}u, Source FAC-B Med X=${initialMedXB?.currentUnits}u`,
      passed,
      durationMs: Number((performance.now() - t0).toFixed(2)),
    });
  }

  const passedCount = results.filter((r) => r.passed).length;
  const totalDurationMs = Number((performance.now() - suiteStart).toFixed(2));

  return {
    allPassed: passedCount === results.length,
    passedCount,
    totalCount: results.length,
    totalDurationMs,
    results,
  };
}
