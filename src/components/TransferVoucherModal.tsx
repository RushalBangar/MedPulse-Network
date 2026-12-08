/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Formal Clinical Inter-Facility Transfer Proposal & Chain-of-Custody Voucher Modal.
 * Generates an auditable transfer document for authorized hospital pharmacy personnel.
 */

import React, { useEffect, useRef } from "react";
import {
  CheckCircle2,
  Download,
  FileCheck2,
  Printer,
  ShieldCheck,
  Truck,
  X,
} from "lucide-react";
import { RedistributionProposal } from "../types/supplyChain";

interface TransferVoucherModalProps {
  proposal: RedistributionProposal | null;
  onClose: () => void;
  onApproveTransfer: (proposal: RedistributionProposal) => void;
}

export const TransferVoucherModal: React.FC<TransferVoucherModalProps> = ({
  proposal,
  onClose,
  onApproveTransfer,
}) => {
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!proposal) return;
    closeButtonRef.current?.focus();
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [proposal, onClose]);

  if (!proposal) return null;

  const handleDownloadJsonManifest = () => {
    const manifestPayload = {
      documentType: "CLINICAL_INTER_FACILITY_TRANSFER_PROPOSAL",
      proposalId: proposal.id,
      generatedAt: new Date().toISOString(),
      authorizingOfficer: "Dr. Sarah Jenkins, PharmD (Regional Supply Officer)",
      medicine: {
        id: proposal.medicineId,
        benchmarkLabel: proposal.medicineLabel,
        clinicalName: proposal.clinicalName,
        sourceBatchId: proposal.sourceBatchId,
        batchExpiryDaysRemaining: proposal.sourceBatchExpiryDays,
      },
      transferDetails: {
        donorFacility: proposal.fromFacilityName,
        recipientFacility: proposal.toFacilityName,
        transferQuantityUnits: proposal.recommendedUnits,
        distanceKm: proposal.distanceKm,
        estimatedTransitMinutes: proposal.transitMinutes,
        transportMode: proposal.transportMode,
      },
      impactVerification: {
        recipientCoverageBeforeDays: proposal.recipientDaysBefore,
        recipientCoverageAfterDays: proposal.recipientDaysAfter,
        donorCoverageBeforeDays: proposal.donorDaysBefore,
        donorCoverageAfterDays: proposal.donorDaysAfter,
        expiryWastagePreventedUnits: proposal.wastagePreventedUnits,
        costSavingsUsd: proposal.costSavingsUsd,
      },
      constraintChecks: proposal.constraints,
      aiDecisionRationale: proposal.decisionRationale,
      authorizationStatus: proposal.status,
    };

    const blob = new Blob([JSON.stringify(manifestPayload, null, 2)], {
      type: "application/json;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `${proposal.id.toLowerCase()}_manifest.json`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handlePrintVoucher = () => {
    window.print();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="transfer-voucher-title"
      aria-describedby="transfer-voucher-subtitle"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4"
    >
      <div className="bg-white border border-slate-200 rounded-xl max-w-3xl w-full max-h-[90vh] flex flex-col shadow-xl">
        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <div>
            <div
              id="transfer-voucher-subtitle"
              className="flex items-center gap-2 text-xs font-medium text-teal-700"
            >
              <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>
                Clinical Chain-of-Custody · Authorized Personnel Transfer Proposal
              </span>
            </div>
            <h2
              id="transfer-voucher-title"
              className="text-lg font-bold text-slate-900 mt-0.5 font-mono"
            >
              Manifest {proposal.id}
            </h2>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleDownloadJsonManifest}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Export JSON</span>
            </button>
            <button
              type="button"
              onClick={handlePrintVoucher}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Print</span>
            </button>
            <button
              ref={closeButtonRef}
              type="button"
              onClick={onClose}
              aria-label="Close transfer manifest modal"
              className="p-1.5 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Voucher Body */}
        <div className="p-6 overflow-y-auto space-y-5 text-xs">
          {/* Donor & Recipient Custody Routing Box */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 bg-slate-50 border border-slate-200 rounded-lg">
            <div>
              <div className="text-slate-500 font-medium">
                Origin / Donor Healthcare Facility
              </div>
              <div className="text-sm font-bold text-slate-900 mt-0.5">
                {proposal.fromFacilityName}
              </div>
              <div className="font-mono text-slate-600 mt-1">
                Current Stock: {proposal.donorCurrentUnits} units (
                {proposal.donorDaysBefore}d coverage)
              </div>
              <div className="font-mono text-teal-800 font-semibold mt-0.5">
                Post-Transfer Retention:{" "}
                {proposal.donorCurrentUnits - proposal.recommendedUnits} units (
                {proposal.donorDaysAfter}d coverage)
              </div>
            </div>

            <div className="sm:border-l sm:border-slate-200 sm:pl-4">
              <div className="text-slate-500 font-medium">
                Destination / Recipient Healthcare Facility
              </div>
              <div className="text-sm font-bold text-slate-900 mt-0.5">
                {proposal.toFacilityName}
              </div>
              <div className="font-mono text-red-700 font-semibold mt-1">
                Pre-Transfer Stock: {proposal.recipientCurrentUnits} units (
                {proposal.recipientDaysBefore}d to stockout)
              </div>
              <div className="font-mono text-teal-800 font-semibold mt-0.5">
                Post-Transfer Coverage:{" "}
                {proposal.recipientCurrentUnits + proposal.recommendedUnits}{" "}
                units ({proposal.recipientDaysAfter}d coverage)
              </div>
            </div>
          </div>

          {/* Pharmaceutical Lot & Logistics Specification Table */}
          <div className="border border-slate-200 rounded-lg overflow-hidden">
            <table
              aria-label="Pharmaceutical Lot and Courier Specification"
              className="w-full text-left border-collapse"
            >
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                  <th scope="col" className="py-2.5 px-3">
                    Medicine & Formulary Name
                  </th>
                  <th scope="col" className="py-2.5 px-3">
                    FEFO Source Lot
                  </th>
                  <th scope="col" className="py-2.5 px-3 text-right">
                    Transfer Qty
                  </th>
                  <th scope="col" className="py-2.5 px-3">
                    Courier Mode & Transit
                  </th>
                  <th scope="col" className="py-2.5 px-3 text-right">
                    Wastage Saved
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                <tr>
                  <td className="py-3 px-3 font-semibold text-slate-900">
                    {proposal.medicineLabel} ({proposal.clinicalName})
                  </td>
                  <td className="py-3 px-3 font-mono text-slate-700">
                    {proposal.sourceBatchId} ({proposal.sourceBatchExpiryDays}d
                    to expiry)
                  </td>
                  <td className="py-3 px-3 text-right font-mono font-bold text-teal-800">
                    {proposal.recommendedUnits} units
                  </td>
                  <td className="py-3 px-3 text-slate-700">
                    <div className="flex items-center gap-1.5">
                      <Truck
                        className="w-3.5 h-3.5 text-slate-500 shrink-0"
                        aria-hidden="true"
                      />
                      <span>
                        {proposal.distanceKm} km · {proposal.transitMinutes}{" "}
                        mins
                      </span>
                    </div>
                  </td>
                  <td className="py-3 px-3 text-right font-mono font-semibold text-teal-800">
                    ${proposal.costSavingsUsd.toLocaleString()} (
                    {proposal.wastagePreventedUnits}u)
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* 3-Constraint Compliance Checklist */}
          <div className="space-y-2">
            <h3 className="font-bold text-slate-900">
              Pre-Dispatch Regulatory & Stock Constraint Checks
            </h3>
            <div className="divide-y divide-slate-200 border border-slate-200 rounded-lg">
              {proposal.constraints.map((c, idx) => (
                <div
                  key={idx}
                  className="p-3 flex items-center justify-between gap-4"
                >
                  <div className="flex items-start gap-2">
                    <CheckCircle2
                      className="w-4 h-4 text-teal-700 shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <div>
                      <div className="font-semibold text-slate-900">
                        {c.label}
                      </div>
                      <div className="text-slate-600 mt-0.5">{c.detail}</div>
                    </div>
                  </div>
                  <span className="font-mono font-semibold text-teal-700 shrink-0">
                    VERIFIED
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* AI Clinical Decision Explanation */}
          <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-lg space-y-1">
            <div className="font-semibold text-slate-900">
              AI Supply Chain Decision Justification
            </div>
            <p className="text-slate-700 leading-relaxed">
              {proposal.decisionRationale}
            </p>
          </div>

          {/* Sign-Off Block */}
          <div className="pt-2 grid grid-cols-1 sm:grid-cols-2 gap-4 text-slate-600">
            <div className="p-3 border border-slate-200 rounded-lg">
              <div className="text-[11px] text-slate-500">
                Authorizing Regional Supply Officer
              </div>
              <div className="font-semibold text-slate-900 mt-0.5">
                Dr. Sarah Jenkins, PharmD
              </div>
              <div className="font-mono text-[11px] text-slate-500 mt-0.5">
                License #RPH-44910-CA · MedPulse Clinical Command
              </div>
            </div>
            <div className="p-3 border border-slate-200 rounded-lg">
              <div className="text-[11px] text-slate-500">
                Dispatch & Custody Status
              </div>
              <div className="font-semibold text-slate-900 mt-0.5">
                {proposal.status === "APPROVED_DISPATCHED"
                  ? `Authorized & Dispatched (${proposal.approvedTimestamp})`
                  : "Pending Officer Authorization"}
              </div>
              <div className="font-mono text-[11px] text-slate-500 mt-0.5">
                Courier Protocol: {proposal.transportMode}
              </div>
            </div>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-4 border-t border-slate-200 bg-slate-50 rounded-b-xl flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
          >
            Close Manifest
          </button>

          {proposal.status === "PROPOSED" ? (
            <button
              type="button"
              onClick={() => {
                onApproveTransfer(proposal);
                onClose();
              }}
              className="inline-flex items-center gap-2 px-5 py-2 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors cursor-pointer"
            >
              <FileCheck2 className="w-4 h-4" aria-hidden="true" />
              <span>Authorize & Dispatch Transfer Now</span>
            </button>
          ) : (
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-800">
              <CheckCircle2 className="w-4 h-4 text-teal-700" />
              <span>Dispatched at {proposal.approvedTimestamp}</span>
            </span>
          )}
        </div>
      </div>
    </div>
  );
};
