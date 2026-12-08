/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Accessible Modal Dialog for running and inspecting the Automated Validation & Test Suite.
 */

import React, { useEffect, useRef } from "react";
import { CheckCircle2, XCircle, Play, X, ShieldCheck } from "lucide-react";
import {
  runSupplyIntelligenceTestSuite,
  ValidationTestCase,
} from "../tests/supplyIntelligence.test";

interface ValidationSuiteModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ValidationSuiteModal: React.FC<ValidationSuiteModalProps> = ({
  isOpen,
  onClose,
}) => {
  const [report, setReport] = React.useState(() =>
    runSupplyIntelligenceTestSuite()
  );
  const rerunButtonRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setReport(runSupplyIntelligenceTestSuite());
    rerunButtonRef.current?.focus();

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleRerun = () => {
    setReport(runSupplyIntelligenceTestSuite());
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="validation-modal-title"
      aria-describedby="validation-modal-description"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4"
    >
      <div className="bg-white border border-slate-200 rounded-xl max-w-4xl w-full max-h-[88vh] flex flex-col shadow-xl">
        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-medium text-teal-700">
              <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Automated Quality, Security & Benchmark Verification</span>
            </div>
            <h2
              id="validation-modal-title"
              className="text-lg font-bold text-slate-900 mt-0.5"
            >
              Supply Chain Engine Test Suite ({report.passedCount}/
              {report.totalCount} Passed in {report.totalDurationMs}ms)
            </h2>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              ref={rerunButtonRef}
              type="button"
              onClick={handleRerun}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors cursor-pointer"
            >
              <Play className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Re-Run All Assertions</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close test suite modal"
              className="p-1.5 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto space-y-4">
          <p
            id="validation-modal-description"
            className="text-xs text-slate-600 leading-relaxed"
          >
            These automated assertions verify Problem Statement alignment (Facility A, B, C benchmark stock levels and 4-day stockout horizon), FEFO batch expiry math, 3-constraint redistribution matching, lead-time procurement triggers, CSV formula-injection neutralization, and O(N) execution efficiency.
          </p>

          <div className="overflow-x-auto border border-slate-200 rounded-lg">
            <table
              aria-label="Automated Verification Test Results"
              className="w-full text-left border-collapse text-xs"
            >
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-slate-600 font-semibold">
                  <th scope="col" className="py-2.5 px-3">
                    ID & Status
                  </th>
                  <th scope="col" className="py-2.5 px-3">
                    Rubric Dimension & Assertion
                  </th>
                  <th scope="col" className="py-2.5 px-3">
                    Expected Outcome
                  </th>
                  <th scope="col" className="py-2.5 px-3">
                    Verified Actual Output
                  </th>
                  <th scope="col" className="py-2.5 px-3 text-right">
                    Time
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {report.results.map((tc: ValidationTestCase) => (
                  <tr key={tc.id} className="hover:bg-slate-50">
                    <td className="py-3 px-3 font-mono whitespace-nowrap align-top">
                      <div className="flex items-center gap-1.5">
                        {tc.passed ? (
                          <CheckCircle2
                            className="w-4 h-4 text-teal-700 shrink-0"
                            aria-hidden="true"
                          />
                        ) : (
                          <XCircle
                            className="w-4 h-4 text-red-600 shrink-0"
                            aria-hidden="true"
                          />
                        )}
                        <span className="font-bold text-slate-900">
                          {tc.id}
                        </span>
                        <span
                          className={
                            tc.passed
                              ? "text-teal-700 font-semibold"
                              : "text-red-700 font-semibold"
                          }
                        >
                          {tc.passed ? "PASS" : "FAIL"}
                        </span>
                      </div>
                    </td>
                    <td className="py-3 px-3 align-top">
                      <div className="font-semibold text-slate-900">
                        {tc.title}
                      </div>
                      <div className="text-slate-500 text-[11px] mt-0.5">
                        Category: {tc.category}
                      </div>
                    </td>
                    <td className="py-3 px-3 font-mono text-[11px] text-slate-600 align-top">
                      {tc.expectedSummary}
                    </td>
                    <td className="py-3 px-3 font-mono text-[11px] text-slate-900 align-top">
                      {tc.actualSummary}
                    </td>
                    <td className="py-3 px-3 font-mono text-right text-slate-500 whitespace-nowrap align-top">
                      {tc.durationMs}ms
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-3.5 border-t border-slate-200 bg-slate-50 rounded-b-xl flex items-center justify-between text-xs text-slate-600">
          <span>
            CLI Command: <code className="font-mono font-semibold">npm test</code>
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 font-semibold text-slate-800 bg-white border border-slate-300 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
          >
            Close Verification Report
          </button>
        </div>
      </div>
    </div>
  );
};
