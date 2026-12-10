/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from "react";
import { AnimatePresence, motion } from "motion/react";
import { CheckCircle2, X } from "lucide-react";
import { FACILITIES, MEDICINES } from "./data/pharmacyNetwork";
import { useSupplyNetworkState } from "./hooks/useSupplyNetworkState";
import { CommandHeader } from "./components/CommandHeader";
import {
  OperatorCommandBar,
  SimulationFilterAndKpiStrip,
} from "./components/SimulationToolbar";
import { DecisionIntelligencePanel } from "./components/DecisionIntelligencePanel";
import { FacilityMatrixSection } from "./components/FacilityMatrixSection";
import { RedistributionSection } from "./components/RedistributionSection";
import { StockoutAndExpirySection } from "./components/StockoutAndExpirySection";
import { ProcurementSection } from "./components/ProcurementSection";
import { ValidationSuiteModal } from "./components/ValidationSuiteModal";
import { NetworkTopologyMap } from "./components/NetworkTopologyMap";
import { TransferVoucherModal } from "./components/TransferVoucherModal";
import { BenchmarkWalkthroughBanner } from "./components/BenchmarkWalkthroughBanner";
import { InventoryEntryModal } from "./components/InventoryEntryModal";

export default function App() {
  const {
    activeSection,
    setActiveSection,
    formularyScope,
    setFormularyScope,
    demandScenario,
    setDemandScenario,
    leadTimeDelayDays,
    setLeadTimeDelayDays,
    selectedFacilityFilter,
    setSelectedFacilityFilter,
    searchQuery,
    setSearchQuery,
    transferHistory,
    issuedPos,
    isTestSuiteOpen,
    setIsTestSuiteOpen,
    isInventoryModalOpen,
    setIsInventoryModalOpen,
    inspectedProposal,
    setInspectedProposal,
    toast,
    setToast,
    aiAnalysis,
    isGeneratingBrief,
    briefError,
    visibleMedicines,
    allPredictions,
    visiblePredictions,
    allExpiryRisks,
    visibleExpiryRisks,
    allRedistributionProposals,
    visibleProposals,
    allProcurements,
    visibleProcurements,
    kpiStats,
    handleAdjustUnits,
    handleLogBatchReceipt,
    handleLogEmergencyConsumption,
    handleApproveTransfer,
    handleApproveAllProposals,
    handleIssuePo,
    handleResetSimulation,
    handleSwitchToFullFormulary,
    handleGenerateAIBrief,
    handleExportCsv,
  } = useSupplyNetworkState();

  return (
    <div className="min-h-screen text-slate-900 flex flex-col">
      {/* WCAG Skip Navigation Link */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:px-4 focus:py-2 focus:bg-teal-700 focus:text-white focus:text-xs focus:font-semibold focus:rounded-lg"
      >
        Skip to main clinical dashboard content
      </a>

      {/* Strict 3-Zone Top Bar & Responsive Mobile Navigation */}
      <CommandHeader
        activeSection={activeSection}
        isGeneratingBrief={isGeneratingBrief}
        onSelectSection={setActiveSection}
        onRunAiAudit={() => handleGenerateAIBrief()}
      />

      {/* Main Workspace Container (1440px baseline) */}
      <main
        id="main-content"
        className="flex-1 max-w-[1400px] w-full mx-auto px-6 py-6 space-y-6"
      >
        <OperatorCommandBar
          actionableTransfers={kpiStats.actionableTransfers}
          onOpenInventoryModal={() => setIsInventoryModalOpen(true)}
          onApproveAllProposals={handleApproveAllProposals}
          onOpenTestSuiteModal={() => setIsTestSuiteOpen(true)}
          onExportCsv={handleExportCsv}
          onResetSimulation={handleResetSimulation}
        />

        <BenchmarkWalkthroughBanner
          predictions={allPredictions}
          expiryRisks={allExpiryRisks}
          proposals={allRedistributionProposals}
          procurements={allProcurements}
          onNavigateSection={setActiveSection}
          onApproveTransfer={handleApproveTransfer}
          onInspectProposal={setInspectedProposal}
          onSwitchToFullFormulary={handleSwitchToFullFormulary}
          onRunAiAudit={() => handleGenerateAIBrief()}
        />

        <SimulationFilterAndKpiStrip
          facilities={FACILITIES}
          formularyScope={formularyScope}
          demandScenario={demandScenario}
          leadTimeDelayDays={leadTimeDelayDays}
          selectedFacilityFilter={selectedFacilityFilter}
          searchQuery={searchQuery}
          kpiStats={kpiStats}
          onChangeFormularyScope={setFormularyScope}
          onChangeDemandScenario={setDemandScenario}
          onChangeLeadTimeDelay={setLeadTimeDelayDays}
          onSelectFacilityFilter={setSelectedFacilityFilter}
          onChangeSearchQuery={setSearchQuery}
        />

        {/* Animated Content Viewport with Compositor-Only Motion */}
        <AnimatePresence mode="wait">
          <motion.div
            key={activeSection}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            className="space-y-6"
          >
            {(activeSection === "all" ||
              activeSection === "redistribution") && (
              <NetworkTopologyMap
                facilities={FACILITIES}
                predictions={allPredictions}
                proposals={allRedistributionProposals}
                selectedFacilityFilter={selectedFacilityFilter}
                onSelectFacility={setSelectedFacilityFilter}
                onApproveTransfer={handleApproveTransfer}
              />
            )}

            {(activeSection === "all" || activeSection === "stockout") && (
              <FacilityMatrixSection
                facilities={FACILITIES}
                visibleMedicines={visibleMedicines}
                allPredictions={allPredictions}
                allExpiryRisks={allExpiryRisks}
                allRedistributionProposals={allRedistributionProposals}
                allProcurements={allProcurements}
                onAdjustUnits={handleAdjustUnits}
                onApproveTransfer={handleApproveTransfer}
              />
            )}

            {activeSection === "all" && (
              <DecisionIntelligencePanel
                predictions={visiblePredictions}
                expiryRisks={visibleExpiryRisks}
                proposals={visibleProposals}
                procurements={visibleProcurements}
                activeScenarioName={demandScenario.label}
                aiAnalysis={aiAnalysis}
                isGeneratingBrief={isGeneratingBrief}
                briefError={briefError}
                onGenerateBrief={handleGenerateAIBrief}
                onApproveTransfer={handleApproveTransfer}
              />
            )}

            {(activeSection === "all" ||
              activeSection === "redistribution") && (
              <RedistributionSection
                visibleProposals={visibleProposals}
                transferHistory={transferHistory}
                onApproveTransfer={handleApproveTransfer}
                onInspectProposal={setInspectedProposal}
                onApproveAllProposals={handleApproveAllProposals}
              />
            )}

            <StockoutAndExpirySection
              activeSection={activeSection}
              visiblePredictions={visiblePredictions}
              visibleExpiryRisks={visibleExpiryRisks}
            />

            {(activeSection === "all" || activeSection === "procurement") && (
              <ProcurementSection
                visibleProcurements={visibleProcurements}
                formularyScope={formularyScope}
                issuedPos={issuedPos}
                onSwitchToFullFormulary={handleSwitchToFullFormulary}
                onIssuePo={handleIssuePo}
              />
            )}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Non-Blocking Clinical Action Toast Feedback */}
      <AnimatePresence>
        {toast && (
          <motion.div
            key={toast.id}
            role="status"
            aria-live="polite"
            initial={{ opacity: 0, y: 14, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.98 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            className="fixed bottom-5 right-5 z-40 max-w-md bg-slate-900 text-white border border-slate-700 rounded-xl shadow-lg p-4 flex items-start gap-3"
          >
            <CheckCircle2
              className="w-4 h-4 text-teal-400 shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <div className="text-xs flex-1">
              <div className="font-semibold text-white">{toast.title}</div>
              <div className="text-slate-300 mt-0.5 leading-relaxed">
                {toast.detail}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setToast(null)}
              aria-label="Dismiss notification"
              className="text-slate-400 hover:text-white p-0.5 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      <TransferVoucherModal
        proposal={inspectedProposal}
        onClose={() => setInspectedProposal(null)}
        onApproveTransfer={handleApproveTransfer}
      />

      <InventoryEntryModal
        isOpen={isInventoryModalOpen}
        facilities={FACILITIES}
        medicines={MEDICINES}
        onClose={() => setIsInventoryModalOpen(false)}
        onLogBatchReceipt={handleLogBatchReceipt}
        onLogEmergencyConsumption={handleLogEmergencyConsumption}
      />

      <ValidationSuiteModal
        isOpen={isTestSuiteOpen}
        onClose={() => setIsTestSuiteOpen(false)}
      />

      <footer
        role="contentinfo"
        className="border-t border-slate-200 bg-white px-6 py-4 mt-8"
      >
        <div className="max-w-[1400px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <div>
            MedPulse Network · Regional Healthcare Medicine Supply &
            Redistribution Intelligence Platform
          </div>
          <div className="flex items-center gap-4">
            <span>FEFO Expiry Optimization</span>
            <span aria-hidden="true">·</span>
            <span>Predictive Stockout Prevention</span>
            <span aria-hidden="true">·</span>
            <span>Explainable Clinical Decision Support</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
