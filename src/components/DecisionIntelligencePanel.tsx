/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Core Feature 05: Explainable AI Decision Intelligence & Interactive Clinical Q&A.
 */

import React, { useState } from "react";
import {
  BrainCircuit,
  Sparkles,
  AlertTriangle,
  ArrowRight,
  RefreshCw,
  Send,
  ShieldCheck,
  Building2,
} from "lucide-react";
import {
  StockoutPrediction,
  ExpiryRiskItem,
  RedistributionProposal,
  ProcurementRecommendation,
} from "../types/supplyChain";

interface AIDecisionAnalysis {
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

interface AIQueryResult {
  directAnswer: string;
  affectedFacilities: string[];
  keyMetricsCited: string[];
  immediateNextStep: string;
}

interface DecisionIntelligencePanelProps {
  predictions: StockoutPrediction[];
  expiryRisks: ExpiryRiskItem[];
  proposals: RedistributionProposal[];
  procurements: ProcurementRecommendation[];
  activeScenarioName: string;
  aiAnalysis: AIDecisionAnalysis | null;
  isGeneratingBrief: boolean;
  briefError: string | null;
  onGenerateBrief: (focusMedicineId?: string) => void;
  onApproveTransfer: (proposal: RedistributionProposal) => void;
}

const PRESET_QUESTIONS = [
  "Why will Facility A run out of Medicine X in 4 days, and how does transferring from Facility B prevent expiry wastage?",
  "Which facility batches are at highest risk of expiring before consumption?",
  "Which medicines cannot be solved by redistribution alone and require external procurement?",
];

export const DecisionIntelligencePanel: React.FC<DecisionIntelligencePanelProps> =
  React.memo(
    ({
      predictions,
      expiryRisks,
      proposals,
      procurements,
      activeScenarioName,
      aiAnalysis,
      isGeneratingBrief,
      briefError,
      onGenerateBrief,
      onApproveTransfer,
    }) => {
      const [questionInput, setQuestionInput] = useState("");
      const [isQuerying, setIsQuerying] = useState(false);
      const [queryError, setQueryError] = useState<string | null>(null);
      const [queryResult, setQueryResult] = useState<AIQueryResult | null>(
        null
      );

      const criticalPredictions = predictions.filter(
        (p) => p.riskTier === "CRITICAL"
      );
      const topProposal =
        proposals.find((p) => p.status === "PROPOSED") || proposals[0];

      const handleAskQuestion = async (qText: string) => {
        const trimmed = qText.trim();
        if (!trimmed) return;
        setQuestionInput(trimmed);
        setIsQuerying(true);
        setQueryError(null);

        try {
          const networkSnapshot = {
            activeScenarioName,
            criticalShortages: criticalPredictions.map((p) => ({
              facility: p.facilityShortName,
              medicine: `${p.medicineLabel} (${p.clinicalName})`,
              currentUnits: p.currentUnits,
              dailyConsumption: p.effectiveDailyBurn,
              daysToStockout: p.daysToStockout,
              predictedStockoutDate: p.predictedStockoutDate,
            })),
            expiringBatchesAtRisk: expiryRisks
              .filter((e) => e.unconsumedWastageUnits > 0)
              .map((e) => ({
                facility: e.facilityShortName,
                medicine: e.medicineLabel,
                batchId: e.batchId,
                batchUnits: e.batchUnits,
                daysToExpiry: e.daysToExpiry,
                unconsumedWastageUnits: e.unconsumedWastageUnits,
                financialRiskUsd: e.financialRiskUsd,
              })),
            redistributionProposals: proposals.map((r) => ({
              id: r.id,
              medicine: r.medicineLabel,
              from: r.fromFacilityShort,
              to: r.toFacilityShort,
              recommendedUnits: r.recommendedUnits,
              recipientDaysBefore: r.recipientDaysBefore,
              recipientDaysAfter: r.recipientDaysAfter,
              wastagePreventedUnits: r.wastagePreventedUnits,
              costSavingsUsd: r.costSavingsUsd,
              status: r.status,
            })),
            procurementPlans: procurements.map((p) => ({
              medicine: p.medicineLabel,
              facility: p.targetFacilityName,
              recommendedOrderUnits: p.recommendedOrderUnits,
              supplierLeadTimeDays: p.supplierLeadTimeDays,
              urgency: p.urgency,
            })),
          };

          const response = await fetch("/api/ai/query", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              question: trimmed,
              networkSnapshot,
            }),
          });

          const data = await response.json();
          if (!response.ok || !data.success) {
            throw new Error(
              data.error || "Unable to complete AI decision query."
            );
          }
          setQueryResult(data.result);
        } catch (err: unknown) {
          setQueryError(
            err instanceof Error ? err.message : "Failed to query AI advisor."
          );
        } finally {
          setIsQuerying(false);
        }
      };

      return (
        <section
          aria-labelledby="decision-intelligence-heading"
          className="bg-white border border-slate-200 rounded-xl p-6"
        >
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 pb-5 border-b border-slate-200">
            <div>
              <div className="flex items-center gap-2 text-xs font-medium text-teal-700 mb-1">
                <BrainCircuit
                  className="w-4 h-4 shrink-0"
                  aria-hidden="true"
                />
                <span>
                  Core Feature 05 · Explainable AI Decision Intelligence
                </span>
                <span aria-hidden="true">·</span>
                <span>Scenario: {activeScenarioName}</span>
              </div>
              <h2
                id="decision-intelligence-heading"
                className="text-xl font-bold text-slate-900 tracking-tight"
              >
                Root-Cause Shortage Diagnostics & Action Rationale
              </h2>
              <p className="text-sm text-slate-600 mt-0.5">
                Synthesizes consumption velocity, batch expiry horizons, and
                courier lead times into auditable clinical supply explanations.
              </p>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() => onGenerateBrief()}
                disabled={isGeneratingBrief}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {isGeneratingBrief ? (
                  <>
                    <RefreshCw
                      className="w-3.5 h-3.5 animate-spin"
                      aria-hidden="true"
                    />
                    <span>Synthesizing Network Telemetry...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Run Live Gemini Network Audit</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {briefError && (
            <div
              role="alert"
              className="mt-4 p-4 bg-red-50 border border-red-200 rounded-lg text-xs text-red-800 flex items-center justify-between gap-4"
            >
              <div className="flex items-center gap-2">
                <AlertTriangle
                  className="w-4 h-4 text-red-600 shrink-0"
                  aria-hidden="true"
                />
                <span>AI Service Alert: {briefError}</span>
              </div>
              <button
                type="button"
                onClick={() => onGenerateBrief()}
                className="px-3 py-1.5 font-medium bg-white border border-red-200 rounded-md hover:bg-red-50 whitespace-nowrap shrink-0 cursor-pointer"
              >
                Retry Audit
              </button>
            </div>
          )}

          {/* Primary Explainable Decision Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mt-6">
            {/* Left Column: Live AI Briefing or Deterministic Clinical Reasoning */}
            <div className="lg:col-span-7 space-y-5" aria-live="polite">
              {isGeneratingBrief ? (
                <div className="space-y-4 py-2">
                  <div className="h-5 bg-slate-100 rounded w-3/4 animate-pulse" />
                  <div className="h-20 bg-slate-100 rounded w-full animate-pulse" />
                  <div className="h-24 bg-slate-100 rounded w-full animate-pulse" />
                </div>
              ) : aiAnalysis ? (
                <div className="space-y-4">
                  <div>
                    <div className="text-xs font-medium text-teal-700 mb-1">
                      Live Gemini Decision Synthesis · Verified against Network
                      Ledger
                    </div>
                    <h3 className="text-base font-bold text-slate-900">
                      {aiAnalysis.headline}
                    </h3>
                    <p className="text-sm text-slate-700 mt-1.5 leading-relaxed">
                      {aiAnalysis.rootCauseExplanation}
                    </p>
                  </div>

                  <div className="pt-4 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <h4 className="text-xs font-semibold text-slate-900 mb-1">
                        Redistribution Optimization Rationale
                      </h4>
                      <p className="text-xs text-slate-600 leading-relaxed">
                        {aiAnalysis.redistributionRationale}
                      </p>
                    </div>
                    <div>
                      <h4 className="text-xs font-semibold text-slate-900 mb-1">
                        External Procurement Directive
                      </h4>
                      <p className="text-xs text-slate-600 leading-relaxed">
                        {aiAnalysis.procurementDirective}
                      </p>
                    </div>
                  </div>

                  {aiAnalysis.facilityImpacts &&
                    aiAnalysis.facilityImpacts.length > 0 && (
                      <div className="pt-4 border-t border-slate-200">
                        <h4 className="text-xs font-semibold text-slate-900 mb-2.5">
                          Facility-Specific Risk & Mitigation Matrix
                        </h4>
                        <div className="divide-y divide-slate-200 border border-slate-200 rounded-lg">
                          {aiAnalysis.facilityImpacts.map((item, idx) => (
                            <div
                              key={idx}
                              className="p-3 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                            >
                              <div>
                                <span className="font-semibold text-slate-900">
                                  {item.facilityName}
                                </span>
                                <span
                                  className="mx-1.5 text-slate-400"
                                  aria-hidden="true"
                                >
                                  ·
                                </span>
                                <span className="font-medium text-teal-700">
                                  {item.medicineName}
                                </span>
                                <p className="text-slate-600 mt-0.5">
                                  {item.riskSummary}
                                </p>
                              </div>
                              <div className="text-slate-800 font-medium sm:text-right shrink-0">
                                Action: {item.recommendedAction}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                </div>
              ) : (
                <div className="space-y-4">
                  <div>
                    <div className="text-xs font-medium text-slate-500 mb-1">
                      Automated Diagnostic Reasoning · Real-Time Telemetry Trace
                    </div>
                    <h3 className="text-base font-bold text-slate-900">
                      Why Shortages Are Occurring & How Inter-Facility
                      Reallocation Prevents Stockout
                    </h3>
                    <p className="text-sm text-slate-700 mt-1.5 leading-relaxed">
                      Across the 3-facility network, medicine shortages are
                      driven by localized consumption spikes coupled with
                      fragmented inventory visibility—not an aggregate lack of
                      supply. While external supplier replenishment requires{" "}
                      <span className="font-mono font-semibold">
                        6–10 days
                      </span>{" "}
                      lead time, partner hospitals within a{" "}
                      <span className="font-mono font-semibold">
                        24–32 minute
                      </span>{" "}
                      courier radius hold surplus lots approaching expiration.
                    </p>
                  </div>

                  <div className="divide-y divide-slate-200 border border-slate-200 rounded-lg">
                    {criticalPredictions.slice(0, 3).map((pred) => {
                      const matchingProposal = proposals.find(
                        (p) =>
                          p.toFacilityId === pred.facilityId &&
                          p.medicineId === pred.medicineId
                      );
                      return (
                        <div
                          key={`${pred.facilityId}-${pred.medicineId}`}
                          className="p-3.5 text-xs space-y-1.5"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="font-semibold text-slate-900">
                              {pred.facilityShortName} · {pred.medicineLabel} (
                              {pred.clinicalName})
                            </div>
                            <div className="font-mono font-semibold text-red-700 shrink-0">
                              Stockout in {pred.daysToStockout}d (
                              {pred.currentUnits} units left)
                            </div>
                          </div>
                          <p className="text-slate-600 leading-relaxed">
                            <span className="font-medium text-slate-800">
                              Why it occurs:
                            </span>{" "}
                            {pred.aiExplanation}
                          </p>
                          {matchingProposal ? (
                            <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-teal-800">
                              <span>
                                <span className="font-semibold">
                                  Recommended Mitigation:
                                </span>{" "}
                                Transfer{" "}
                                <span className="font-mono font-semibold">
                                  {matchingProposal.recommendedUnits} units
                                </span>{" "}
                                from {matchingProposal.fromFacilityShort} (Batch{" "}
                                {matchingProposal.sourceBatchId}, expires in{" "}
                                {matchingProposal.sourceBatchExpiryDays}d) to
                                extend coverage to{" "}
                                <span className="font-mono font-semibold">
                                  {matchingProposal.recipientDaysAfter} days
                                </span>
                                .
                              </span>
                              {matchingProposal.status === "PROPOSED" && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    onApproveTransfer(matchingProposal)
                                  }
                                  className="inline-flex items-center gap-1 font-semibold text-teal-700 hover:text-teal-900 underline underline-offset-2 whitespace-nowrap shrink-0 cursor-pointer"
                                >
                                  <span>Authorize Transfer</span>
                                  <ArrowRight
                                    className="w-3 h-3"
                                    aria-hidden="true"
                                  />
                                </button>
                              )}
                            </div>
                          ) : (
                            <div className="pt-1 text-amber-800">
                              <span className="font-semibold">
                                Recommended Mitigation:
                              </span>{" "}
                              No regional facility holds surplus buffer. Issue
                              immediate emergency purchase requisition to
                              external vendor.
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {topProposal && (
                    <div className="pt-2 flex items-center justify-between text-xs text-slate-600">
                      <span>
                        Click{" "}
                        <strong className="text-slate-900">
                          Run Live Gemini Network Audit
                        </strong>{" "}
                        above for a full generative clinical synthesis.
                      </span>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Right Column: Interactive Clinical Supply Advisor Q&A */}
            <div className="lg:col-span-5 lg:border-l lg:border-slate-200 lg:pl-6 flex flex-col justify-between space-y-4">
              <div className="space-y-3">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    Interactive AI Supply Chain Query
                  </h3>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Ask Gemini to explain specific stockout forecasts, batch
                    expiry math, or redistribution constraints.
                  </p>
                </div>

                <div className="space-y-1.5">
                  <div className="text-xs font-medium text-slate-500">
                    Quick Diagnostic Prompts:
                  </div>
                  <div className="flex flex-col gap-1.5">
                    {PRESET_QUESTIONS.map((q, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => handleAskQuestion(q)}
                        disabled={isQuerying}
                        className="text-left text-xs text-slate-700 hover:text-teal-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg px-3 py-2 transition-colors cursor-pointer"
                      >
                        {q}
                      </button>
                    ))}
                  </div>
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleAskQuestion(questionInput);
                  }}
                  className="flex items-center gap-2 pt-1"
                >
                  <label htmlFor="ai-clinical-query-input" className="sr-only">
                    Ask a clinical supply-chain question
                  </label>
                  <input
                    id="ai-clinical-query-input"
                    type="text"
                    value={questionInput}
                    onChange={(e) => setQuestionInput(e.target.value)}
                    placeholder="Ask why a shortage occurs or test a transfer..."
                    className="flex-1 text-xs bg-white border border-slate-300 rounded-lg px-3 py-2 text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-teal-700"
                  />
                  <button
                    type="submit"
                    disabled={isQuerying || !questionInput.trim()}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Ask AI</span>
                  </button>
                </form>

                {isQuerying && (
                  <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-lg space-y-2">
                    <div className="h-4 bg-slate-200 rounded w-2/3 animate-pulse" />
                    <div className="h-12 bg-slate-200 rounded w-full animate-pulse" />
                  </div>
                )}

                {queryError && (
                  <div
                    role="alert"
                    className="p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-700"
                  >
                    {queryError}
                  </div>
                )}

                {queryResult && !isQuerying && (
                  <div
                    aria-live="polite"
                    className="p-4 bg-slate-50 border border-slate-200 rounded-lg space-y-2.5 text-xs"
                  >
                    <div className="flex items-center gap-1.5 font-semibold text-teal-800">
                      <ShieldCheck
                        className="w-4 h-4 shrink-0"
                        aria-hidden="true"
                      />
                      <span>AI Clinical Decision Response</span>
                    </div>
                    <p className="text-slate-800 leading-relaxed">
                      {queryResult.directAnswer}
                    </p>
                    {queryResult.affectedFacilities &&
                      queryResult.affectedFacilities.length > 0 && (
                        <div className="text-slate-600 flex items-center flex-wrap gap-1.5 pt-1 border-t border-slate-200">
                          <Building2
                            className="w-3.5 h-3.5 text-slate-400 shrink-0"
                            aria-hidden="true"
                          />
                          <span className="font-medium text-slate-700">
                            Affected Facilities:
                          </span>
                          <span>
                            {queryResult.affectedFacilities.join(" · ")}
                          </span>
                        </div>
                      )}
                    {queryResult.keyMetricsCited &&
                      queryResult.keyMetricsCited.length > 0 && (
                        <div className="text-slate-600 font-mono text-[11px]">
                          Metrics: {queryResult.keyMetricsCited.join(" · ")}
                        </div>
                      )}
                    {queryResult.immediateNextStep && (
                      <div className="pt-1.5 border-t border-slate-200 font-medium text-slate-900">
                        Recommended Action: {queryResult.immediateNextStep}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>
      );
    }
  );
