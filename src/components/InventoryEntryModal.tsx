/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Interactive Clinical Inventory Transaction Modal.
 * Allows pharmacy officers to log new incoming batch lots (with custom expiry horizons)
 * or simulate acute emergency dispensing events across any facility.
 */

import React, { useState, useEffect, useRef } from "react";
import { PackagePlus, Activity, X } from "lucide-react";
import { Facility, MedicineInfo } from "../types/supplyChain";

interface InventoryEntryModalProps {
  isOpen: boolean;
  facilities: Facility[];
  medicines: MedicineInfo[];
  onClose: () => void;
  onLogBatchReceipt: (payload: {
    facilityId: string;
    medicineId: string;
    batchId: string;
    units: number;
    daysToExpiry: number;
  }) => void;
  onLogEmergencyConsumption: (payload: {
    facilityId: string;
    medicineId: string;
    unitsDispensed: number;
    newDailyConsumption?: number;
  }) => void;
}

export const InventoryEntryModal: React.FC<InventoryEntryModalProps> = ({
  isOpen,
  facilities,
  medicines,
  onClose,
  onLogBatchReceipt,
  onLogEmergencyConsumption,
}) => {
  const [mode, setMode] = useState<"batch" | "dispense">("batch");
  const [facilityId, setFacilityId] = useState<string>("FAC-B");
  const [medicineId, setMedicineId] = useState<string>("MED-X");
  const [batchId, setBatchId] = useState<string>("LOT-X-940");
  const [units, setUnits] = useState<number>(30);
  const [daysToExpiry, setDaysToExpiry] = useState<number>(16);
  const [updatedBurnRate, setUpdatedBurnRate] = useState<string>("");
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    closeBtnRef.current?.focus();
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const clampedUnits = Math.max(1, Math.min(500, Math.round(units)));

    if (mode === "batch") {
      const cleanBatchId =
        batchId.trim().toUpperCase().slice(0, 24) || `LOT-${Date.now() % 1000}`;
      const clampedExpiry = Math.max(1, Math.min(365, Math.round(daysToExpiry)));
      onLogBatchReceipt({
        facilityId,
        medicineId,
        batchId: cleanBatchId,
        units: clampedUnits,
        daysToExpiry: clampedExpiry,
      });
    } else {
      const parsedBurn = updatedBurnRate.trim()
        ? Math.max(0.1, Math.min(50, Number(updatedBurnRate)))
        : undefined;
      onLogEmergencyConsumption({
        facilityId,
        medicineId,
        unitsDispensed: clampedUnits,
        newDailyConsumption: parsedBurn,
      });
    }
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="inventory-entry-modal-title"
      aria-describedby="inventory-entry-modal-subtitle"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4"
    >
      <div className="bg-white border border-slate-200 rounded-xl max-w-lg w-full shadow-xl overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <div>
            <div
              id="inventory-entry-modal-subtitle"
              className="text-xs font-medium text-teal-700"
            >
              Live Digital Inventory & Telemetry Transaction
            </div>
            <h2
              id="inventory-entry-modal-title"
              className="text-lg font-bold text-slate-900 mt-0.5"
            >
              Log Batch Receipt or Clinical Dispensing Event
            </h2>
          </div>
          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            aria-label="Close transaction modal"
            className="p-1.5 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Mode Switcher */}
        <div className="px-6 pt-4">
          <div
            role="group"
            aria-label="Transaction Type"
            className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-lg text-xs font-medium"
          >
            <button
              type="button"
              aria-pressed={mode === "batch"}
              onClick={() => {
                setMode("batch");
                setUnits(30);
              }}
              className={`py-2 px-3 rounded-md flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                mode === "batch"
                  ? "bg-white text-slate-900 font-semibold shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <PackagePlus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Receive New Batch Lot</span>
            </button>
            <button
              type="button"
              aria-pressed={mode === "dispense"}
              onClick={() => {
                setMode("dispense");
                setUnits(8);
              }}
              className={`py-2 px-3 rounded-md flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                mode === "dispense"
                  ? "bg-white text-slate-900 font-semibold shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <Activity className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Emergency ICU Dispense</span>
            </button>
          </div>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="tx-facility-select"
                className="block font-semibold text-slate-800 mb-1"
              >
                Target Healthcare Facility
              </label>
              <select
                id="tx-facility-select"
                value={facilityId}
                onChange={(e) => setFacilityId(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:border-teal-700"
              >
                {facilities.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.shortName}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="tx-medicine-select"
                className="block font-semibold text-slate-800 mb-1"
              >
                Formulary Medicine
              </label>
              <select
                id="tx-medicine-select"
                value={medicineId}
                onChange={(e) => setMedicineId(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:border-teal-700"
              >
                {medicines.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.benchmarkLabel} — {m.clinicalName}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {mode === "batch" ? (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label
                  htmlFor="tx-batch-id"
                  className="block font-semibold text-slate-800 mb-1"
                >
                  Batch Lot Number
                </label>
                <input
                  id="tx-batch-id"
                  type="text"
                  required
                  value={batchId}
                  onChange={(e) => setBatchId(e.target.value)}
                  placeholder="LOT-X-940"
                  className="w-full px-3 py-2 font-mono bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:border-teal-700"
                />
              </div>

              <div>
                <label
                  htmlFor="tx-batch-units"
                  className="block font-semibold text-slate-800 mb-1"
                >
                  Quantity (Units)
                </label>
                <input
                  id="tx-batch-units"
                  type="number"
                  min={1}
                  max={500}
                  required
                  value={units}
                  onChange={(e) => setUnits(Number(e.target.value))}
                  className="w-full px-3 py-2 font-mono bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:border-teal-700"
                />
              </div>

              <div>
                <label
                  htmlFor="tx-batch-expiry"
                  className="block font-semibold text-slate-800 mb-1"
                >
                  Days Until Expiry
                </label>
                <input
                  id="tx-batch-expiry"
                  type="number"
                  min={1}
                  max={365}
                  required
                  value={daysToExpiry}
                  onChange={(e) => setDaysToExpiry(Number(e.target.value))}
                  className="w-full px-3 py-2 font-mono bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:border-teal-700"
                />
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="tx-dispense-units"
                  className="block font-semibold text-slate-800 mb-1"
                >
                  Units Dispensed Immediately (FEFO)
                </label>
                <input
                  id="tx-dispense-units"
                  type="number"
                  min={1}
                  max={500}
                  required
                  value={units}
                  onChange={(e) => setUnits(Number(e.target.value))}
                  className="w-full px-3 py-2 font-mono bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:border-teal-700"
                />
              </div>

              <div>
                <label
                  htmlFor="tx-updated-burn"
                  className="block font-semibold text-slate-800 mb-1"
                >
                  New Daily Burn Rate (Optional)
                </label>
                <input
                  id="tx-updated-burn"
                  type="number"
                  step="0.05"
                  min={0.1}
                  max={50}
                  value={updatedBurnRate}
                  onChange={(e) => setUpdatedBurnRate(e.target.value)}
                  placeholder="Keep current burn rate"
                  className="w-full px-3 py-2 font-mono bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:border-teal-700"
                />
              </div>
            </div>
          )}

          <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg text-slate-600 leading-relaxed">
            {mode === "batch"
              ? "Adding a short-expiry batch (e.g., <= 20 days) will immediately trigger the FEFO Medicine Expiry Intelligence engine to calculate unconsumed wastage risk and propose inter-facility transfers."
              : "Dispensing units deducts from the earliest-expiring batch first (FEFO) and immediately recalculates Days-to-Stockout and redistribution proposals."}
          </div>

          <div className="pt-2 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors cursor-pointer"
            >
              {mode === "batch"
                ? "Record Batch Lot in Inventory"
                : "Execute FEFO Dispense"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
