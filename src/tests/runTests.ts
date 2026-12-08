/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * CLI Test Runner for MedPulse Network (`npm test`).
 */

import { runSupplyIntelligenceTestSuite } from "./supplyIntelligence.test";

const report = runSupplyIntelligenceTestSuite();

console.log("==================================================================");
console.log("MedPulse Network — Automated Supply Intelligence Verification Suite");
console.log("==================================================================");

for (const tc of report.results) {
  const statusLabel = tc.passed ? "[PASS]" : "[FAIL]";
  console.log(`${statusLabel} ${tc.id} (${tc.category}): ${tc.title}`);
  console.log(`       Expected: ${tc.expectedSummary}`);
  console.log(`       Actual:   ${tc.actualSummary} (${tc.durationMs}ms)`);
}

console.log("------------------------------------------------------------------");
console.log(
  `Summary: ${report.passedCount}/${report.totalCount} tests passed in ${report.totalDurationMs}ms.`
);
console.log("==================================================================");

if (!report.allPassed) {
  process.exit(1);
}
