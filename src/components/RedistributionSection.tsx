/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Smart Resource Redistribution & Inter-Facility Transfer Proposals Module.
 */

import React from "react";
import {
  ArrowRight,
  CheckCircle2,
  FileCheck2,
  FileText,
  PackageCheck,
} from "lucide-react";
import {
  RedistributionProposal,
  AuthorizedTransferLog,
} from "../types/supplyChain";

interface RedistributionSectionProps {
  visibleProposals: RedistributionProposal[];
  transferHistory: AuthorizedTransferLog[];
  onApproveTransfer: (proposal: RedistributionProposal) => void;
  onInspectProposal: (proposal: RedistributionProposal) => void;
  onApproveAllProposals: () => void;
}

export const RedistributionSection: React.FC<RedistributionSectionProps> =
  React.memo(
    ({
      visibleProposals,
      transferHistory,
      onApproveTransfer,
      onInspectProposal,
      onApproveAllProposals,
    }) => {
      const pendingCount = visibleProposals.filter(
        (p) => p.status === "PROPOSED"
      ).length;

      return (
        <section
          aria-labelledby="redistribution-section-heading"
          className="bg-white border border-slate-200/90 rounded-xl shadow-[0_1px_2px_rgba(15,23,42,0.03)] p-6"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
            <div>
              <div className="text-xs font-medium text-teal-700 mb-1">
                Core Feature 03 · Smart Resource Redistribution & Constraint
                Engine
              </div>
              <h2
                id="redistribution-section-heading"
                className="text-lg font-bold text-slate-900"
              >
                Inter-Facility Stock Transfer Proposals
              </h2>
              <p className="text-xs text-slate-600 mt-0.5">
                Matches facilities facing predicted stockouts with partner hospitals holding surplus or expiring lots, verifying donor buffer, FEFO expiry consumption, and courier logistics.
              </p>
            </div>

            <div className="flex items-center flex-wrap gap-3 shrink-0">
              <div className="text-xs text-slate-600 font-mono tabular-nums">
                Active Proposals: {visibleProposals.length} · Dispatched:{" "}
                {transferHistory.length}
              </div>
              {pendingCount > 1 && (
                <button
                  type="button"
                  onClick={onApproveAllProposals}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-teal-800 bg-teal-50 border border-teal-200 hover:bg-teal-100 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <FileCheck2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Authorize All ({pendingCount})</span>
                </button>
              )}
            </div>
          </div>

          {visibleProposals.length === 0 ? (
            <div className="py-10 text-center space-y-2">
              <PackageCheck
                className="w-8 h-8 text-teal-700 mx-auto"
                aria-hidden="true"
              />
              <div className="text-sm font-semibold text-slate-900">
                All Inter-Facility Shortages Resolved
              </div>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                No active redistribution matches needed for the current filter. Adjust unit counts in the matrix above or switch to an ICU surge scenario to test new transfer proposals.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-200 mt-2">
              {visibleProposals.map((prop) => (
                <div
                  key={prop.id}
                  className="py-5 first:pt-3 last:pb-1 space-y-4"
                >
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                    <div className="space-y-1">
                      <div className="flex items-center flex-wrap gap-2 text-xs text-slate-500">
                        <span className="font-mono font-semibold text-slate-800">
                          {prop.id}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span
                          className={
                            prop.priority === "URGENT"
                              ? "text-red-700 font-semibold"
                              : "text-amber-700 font-semibold"
                          }
                        >
                          Priority: {prop.priority}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>Source Batch: {prop.sourceBatchId}</span>
                        <span aria-hidden="true">·</span>
                        <span>
                          Batch Expiry: {prop.sourceBatchExpiryDays} days
                          remaining
                        </span>
                      </div>

                      <h3 className="text-base font-bold text-slate-900 flex items-center flex-wrap gap-2">
                        <span>
                          {prop.medicineLabel} ({prop.clinicalName})
                        </span>
                        <span className="text-slate-400 font-normal">—</span>
                        <span className="text-teal-800 font-mono">
                          Transfer {prop.recommendedUnits} Units
                        </span>
                      </h3>

                      <div className="flex items-center flex-wrap gap-2 text-xs text-slate-700 pt-0.5">
                        <span className="font-semibold">
                          Donor: {prop.fromFacilityName}
                        </span>
                        <ArrowRight
                          className="w-3.5 h-3.5 text-teal-700 shrink-0"
                          aria-hidden="true"
                        />
                        <span className="font-semibold">
                          Recipient: {prop.toFacilityName}
                        </span>
                        <span aria-hidden="true" className="text-slate-400">
                          ·
                        </span>
                        <span className="font-mono text-slate-600">
                          {prop.distanceKm} km ({prop.transitMinutes} min
                          courier)
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center flex-wrap gap-2.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => onInspectProposal(prop)}
                        className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Inspect Transfer Manifest</span>
                      </button>

                      {prop.status === "PROPOSED" ? (
                        <button
                          type="button"
                          onClick={() => onApproveTransfer(prop)}
                          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          <FileCheck2 className="w-4 h-4" aria-hidden="true" />
                          <span>Approve & Dispatch Transfer</span>
                        </button>
                      ) : (
                        <div className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-teal-800 bg-teal-50 border border-teal-200 rounded-lg whitespace-nowrap shrink-0">
                          <CheckCircle2
                            className="w-4 h-4 text-teal-700"
                            aria-hidden="true"
                          />
                          <span>
                            Authorized & Dispatched at {prop.approvedTimestamp}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Quantitative Impact & Constraint Checks */}
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 pt-2">
                    <div className="lg:col-span-5 bg-slate-50 border border-slate-200 rounded-lg p-3.5 grid grid-cols-3 gap-3 text-xs">
                      <div>
                        <div className="text-slate-500">Recipient Coverage</div>
                        <div className="font-mono font-bold text-slate-900 mt-1">
                          <span className="text-red-700">
                            {prop.recipientDaysBefore}d
                          </span>{" "}
                          &rarr;{" "}
                          <span className="text-teal-700">
                            {prop.recipientDaysAfter}d
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-500 mt-0.5">
                          Stockout prevented
                        </div>
                      </div>

                      <div>
                        <div className="text-slate-500">
                          Donor Post-Transfer
                        </div>
                        <div className="font-mono font-bold text-slate-900 mt-1">
                          {prop.donorDaysBefore}d &rarr; {prop.donorDaysAfter}d
                        </div>
                        <div className="text-[11px] text-slate-500 mt-0.5">
                          Safe buffer retained
                        </div>
                      </div>

                      <div>
                        <div className="text-slate-500">Wastage Avoided</div>
                        <div className="font-mono font-bold text-teal-800 mt-1">
                          ${prop.costSavingsUsd.toLocaleString()}
                        </div>
                        <div className="text-[11px] text-slate-500 mt-0.5">
                          {prop.wastagePreventedUnits} expiring units saved
                        </div>
                      </div>
                    </div>

                    <div className="lg:col-span-7 bg-slate-50 border border-slate-200 rounded-lg p-3.5 space-y-1.5 text-xs">
                      <div className="font-semibold text-slate-800 mb-1">
                        Automated Supply-Chain Constraint Verification:
                      </div>
                      {prop.constraints.map((c, idx) => (
                        <div key={idx} className="flex items-start gap-2">
                          <CheckCircle2
                            className="w-3.5 h-3.5 text-teal-700 shrink-0 mt-0.5"
                            aria-hidden="true"
                          />
                          <div>
                            <span className="font-semibold text-slate-900">
                              {c.label}:
                            </span>{" "}
                            <span className="text-slate-600">{c.detail}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="text-xs text-slate-600 leading-relaxed">
                    <span className="font-semibold text-slate-800">
                      AI Decision Explanation:
                    </span>{" "}
                    {prop.decisionRationale}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Dispatched Transfer Audit Log */}
          {transferHistory.length > 0 && (
            <div className="mt-6 pt-5 border-t border-slate-200">
              <h3 className="text-xs font-bold text-slate-900 mb-3">
                Authorized Transfer Dispatch Manifest (Session Ledger)
              </h3>
              <div className="overflow-x-auto">
                <table
                  aria-label="Authorized Transfer Dispatch Manifest"
                  className="w-full text-left border-collapse text-xs"
                >
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500">
                      <th scope="col" className="py-2 pr-3">
                        Timestamp
                      </th>
                      <th scope="col" className="py-2 px-3">
                        Medicine
                      </th>
                      <th scope="col" className="py-2 px-3">
                        From Donor
                      </th>
                      <th scope="col" className="py-2 px-3">
                        To Recipient
                      </th>
                      <th scope="col" className="py-2 px-3 text-right">
                        Units
                      </th>
                      <th scope="col" className="py-2 px-3">
                        Batch Lot
                      </th>
                      <th scope="col" className="py-2 pl-3 text-right">
                        Expiry Savings
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 font-mono">
                    {transferHistory.map((item) => (
                      <tr key={item.id}>
                        <td className="py-2 pr-3 text-slate-600">
                          {item.timestamp}
                        </td>
                        <td className="py-2 px-3 font-sans font-semibold text-slate-900">
                          {item.medicineLabel} ({item.clinicalName})
                        </td>
                        <td className="py-2 px-3 font-sans text-slate-700">
                          {item.fromFacilityShort}
                        </td>
                        <td className="py-2 px-3 font-sans text-slate-700">
                          {item.toFacilityShort}
                        </td>
                        <td className="py-2 px-3 text-right font-semibold text-teal-800">
                          {item.units}
                        </td>
                        <td className="py-2 px-3 text-slate-600">
                          {item.batchId}
                        </td>
                        <td className="py-2 pl-3 text-right text-teal-800">
                          ${item.wastageSavedUsd.toLocaleString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </section>
      );
    }
  );
