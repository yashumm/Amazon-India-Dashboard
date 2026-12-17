import { useCallback, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Menu,
  RotateCcw,
  Upload,
} from 'lucide-react';
import { GlobalFilters } from './components/GlobalFilters';
import { Sidebar } from './components/Sidebar';
import { CategoryPerformance } from './components/modules/CategoryPerformance';
import { DataPreviewUpload } from './components/modules/DataPreviewUpload';
import { ExecutiveInsights } from './components/modules/ExecutiveInsights';
import { ExecutiveOverview } from './components/modules/ExecutiveOverview';
import { GeographicPerformance } from './components/modules/GeographicPerformance';
import { OrderStatusLoss } from './components/modules/OrderStatusLoss';
import { PaymentFulfillment } from './components/modules/PaymentFulfillment';
import type {
  DashboardModuleId,
  DatasetAudit,
  FilterState,
  SalesRecord,
} from './types/sales';
import {
  computeDashboardAnalytics,
  createInitialFilterState,
  filterRecords,
  parseWorkbookBuffer,
} from './utils/dataProcessor';
import { exportExecutiveSummaryReport, exportFilteredRecordsCsv } from './utils/exportUtils';
import { formatDateReadable, formatNumber } from './utils/formatters';

const MODULE_TITLES: Record<DashboardModuleId, { title: string; subtitle: string }> = {
  overview: {
    title: 'Executive Overview',
    subtitle: 'Overall sales, profit, order volume, and monthly performance trends',
  },
  categories: {
    title: 'Category & Product Performance',
    subtitle: 'Category revenue mix, units sold, and Top 10 SKU rankings',
  },
  orders: {
    title: 'Order Status & Revenue Loss',
    subtitle: 'Completed fulfillment, return rates, cancellation rates, and unrealized value',
  },
  payments: {
    title: 'Payment & Fulfilment Analysis',
    subtitle: 'Customer payment methods and Amazon FBA / Seller Flex / FBM logistics',
  },
  geography: {
    title: 'Geographic Performance',
    subtitle: 'State-level sales, profit, orders, and interactive India distribution map',
  },
  insights: {
    title: 'Executive Insights & KPI Formulas',
    subtitle: 'Automated plain-English findings, KPI formulas, and dataset audit',
  },
  data: {
    title: 'Data Preview & Workbook Upload',
    subtitle: 'Inspect filtered transaction records or upload a new Excel / CSV file',
  },
};

export default function App() {
  // Always initialize empty — never display demo or fabricated figures before upload
  const [records, setRecords] = useState<SalesRecord[]>([]);
  const [audit, setAudit] = useState<DatasetAudit | null>(null);
  const [filters, setFilters] = useState<FilterState | null>(null);
  const [activeModule, setActiveModule] = useState<DashboardModuleId>('overview');
  const [loading, setLoading] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const triggerFilePicker = useCallback(() => {
    fileInputRef.current?.click();
  }, []);

  const handleFileUpload = useCallback(async (file: File) => {
    const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
    if (!['xlsx', 'xls', 'csv'].includes(ext)) {
      setErrorMessage(
        `Unsupported file format ".${ext}". Please upload an Excel (.xlsx, .xls) or CSV (.csv) workbook.`
      );
      return;
    }

    setLoading(true);
    setErrorMessage(null);
    setStatusNotice(null);
    try {
      const buffer = await file.arrayBuffer();
      const parsed = parseWorkbookBuffer(buffer, file.name);
      setRecords(parsed.records);
      setAudit(parsed.audit);
      setFilters(createInitialFilterState(parsed.audit));
      setStatusNotice(
        `Dataset Loaded: "${file.name}" (${formatNumber(parsed.audit.validRows)} rows, ${formatNumber(parsed.audit.uniqueOrders)} unique orders).`
      );
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Failed to parse the uploaded workbook.';
      setErrorMessage(message);
    } finally {
      setLoading(false);
    }
  }, []);

  const availableProducts = useMemo(() => {
    if (!audit) return [];
    if (!filters || filters.categories.length === 0) return audit.products;
    const catSet = new Set(filters.categories);
    const filteredProds = new Set<string>();
    for (const r of records) {
      if (catSet.has(r.category)) filteredProds.add(r.product);
    }
    return Array.from(filteredProds).sort();
  }, [audit, filters, records]);

  const filteredRecords = useMemo(() => {
    if (!filters) return records;
    return filterRecords(records, filters);
  }, [records, filters]);

  const analytics = useMemo(() => {
    return computeDashboardAnalytics(filteredRecords);
  }, [filteredRecords]);

  const hasDataset = Boolean(audit && filters && records.length > 0);

  const hasActiveFilters = useMemo(() => {
    if (!audit || !filters) return false;
    return (
      filters.startDate !== audit.minDate ||
      filters.endDate !== audit.maxDate ||
      filters.categories.length > 0 ||
      filters.products.length > 0 ||
      filters.states.length > 0 ||
      filters.paymentMethods.length > 0 ||
      filters.fulfillments.length > 0 ||
      filters.orderStatuses.length > 0 ||
      filters.searchQuery.trim() !== ''
    );
  }, [audit, filters]);

  const handleResetFilters = useCallback(() => {
    if (!audit) return;
    setFilters(createInitialFilterState(audit));
  }, [audit]);

  const handleToggleStateFilter = useCallback((stateName: string) => {
    setFilters((prev) => {
      if (!prev) return prev;
      const exists = prev.states.includes(stateName);
      return {
        ...prev,
        states: exists
          ? prev.states.filter((s) => s !== stateName)
          : [...prev.states, stateName],
      };
    });
  }, []);

  const moduleMeta = MODULE_TITLES[activeModule];

  return (
    <div className="flex min-h-screen bg-[#17191F] text-[#F2F1F5]">
      {/* Hidden shared file input for Top Bar & Empty-State uploads */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".xlsx,.xls,.csv"
        className="sr-only"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) void handleFileUpload(file);
          e.target.value = '';
        }}
      />

      <Sidebar
        activeModule={activeModule}
        onSelectModule={setActiveModule}
        hasDataset={hasDataset}
        fileName={audit?.fileName ?? 'No Dataset Loaded'}
        totalRows={audit?.validRows ?? 0}
        filteredRows={filteredRecords.length}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 border-b border-white/[0.08] bg-[#17191F]/90 backdrop-blur-md">
          <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-7">
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                aria-label="Open navigation menu"
                className="rounded-lg border border-white/[0.09] bg-[#20232B] p-2 text-[#A6A8B2] transition-colors hover:border-white/[0.18] hover:text-[#F2F1F5] lg:hidden"
              >
                <Menu className="h-4 w-4" />
              </button>
              <div className="min-w-0">
                <div className="flex items-center gap-2 text-[11px] font-medium text-[#A6A8B2]">
                  <span>Sapphire IQ</span>
                  <span className="text-white/25">/</span>
                  <span className="truncate font-semibold text-[#D5BC87]">{moduleMeta.title}</span>
                </div>
                <h1 className="truncate text-lg font-bold tracking-tight text-[#F2F1F5]">
                  {moduleMeta.title}
                </h1>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={triggerFilePicker}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-all duration-150 whitespace-nowrap shrink-0 ${
                  hasDataset
                    ? 'border border-white/[0.10] bg-[#20232B] text-[#F2F1F5] hover:border-[#B8A6D9]/50 hover:bg-[#292D36]'
                    : 'bg-[#D5BC87] font-bold text-[#17191F] hover:bg-[#DFC99B]'
                }`}
              >
                <Upload className={`h-3.5 w-3.5 ${hasDataset ? 'text-[#B8A6D9]' : ''}`} />
                {hasDataset ? 'Upload Excel / CSV' : 'Upload Your Excel Dataset'}
              </button>
              <button
                type="button"
                disabled={!hasDataset || filteredRecords.length === 0 || loading}
                onClick={() => exportFilteredRecordsCsv(filteredRecords)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.10] bg-[#20232B] px-3 py-2 text-xs font-semibold text-[#F2F1F5] transition-all duration-150 hover:border-[#83B8B0]/50 hover:bg-[#292D36] disabled:opacity-40 whitespace-nowrap shrink-0"
              >
                <FileSpreadsheet className="h-3.5 w-3.5 text-[#83B8B0]" />
                Export CSV
              </button>
              <button
                type="button"
                disabled={!hasDataset || !audit || !filters || filteredRecords.length === 0 || loading}
                onClick={() => {
                  if (audit && filters) {
                    exportExecutiveSummaryReport(analytics, audit, filters, filteredRecords.length);
                  }
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.10] bg-[#292D36] px-3.5 py-2 text-xs font-semibold text-[#D5BC87] transition-all duration-150 hover:border-[#D5BC87]/50 hover:bg-[#313641] disabled:opacity-40 whitespace-nowrap shrink-0"
              >
                <Download className="h-3.5 w-3.5" />
                Download Report
              </button>
            </div>
          </div>
        </header>

        {/* Main Workspace */}
        <main className="mx-auto w-full max-w-[1600px] flex-1 space-y-6 px-4 py-6 sm:px-7">
          {/* Context Subtitle + Dataset Loaded / No Dataset Indicator */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#A6A8B2]">
            <p>{moduleMeta.subtitle}</p>
            {hasDataset && audit && filters ? (
              <div className="flex flex-wrap items-center gap-2 tabular-nums">
                <span className="inline-flex items-center gap-1.5 font-semibold text-[#83B8B0]">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Dataset Loaded: <span className="text-[#F2F1F5]">{audit.fileName}</span>
                </span>
                <span className="text-white/20">|</span>
                <span>
                  Period:{' '}
                  <span className="font-semibold text-[#F2F1F5]">
                    {formatDateReadable(filters.startDate)} – {formatDateReadable(filters.endDate)}
                  </span>
                </span>
                <span className="text-white/20">|</span>
                <span>
                  Matching Orders:{' '}
                  <span className="font-mono font-semibold text-[#83B8B0]">
                    {formatNumber(analytics.kpis.totalOrders)}
                  </span>
                </span>
              </div>
            ) : (
              <p className="font-semibold text-[#D5BC87]">No Dataset Loaded</p>
            )}
          </div>

          {/* Error Banner */}
          {errorMessage && (
            <div
              role="alert"
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#D9A6A6]/35 bg-[#D9A6A6]/10 px-4 py-3 text-xs text-[#F2F1F5]"
            >
              <div className="flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 shrink-0 text-[#D9A6A6]" />
                <span>{errorMessage}</span>
              </div>
              <button
                type="button"
                onClick={() => setErrorMessage(null)}
                className="font-semibold text-[#D9A6A6] underline hover:text-[#F2F1F5]"
              >
                Dismiss
              </button>
            </div>
          )}

          {/* Upload Notice Banner */}
          {statusNotice && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#83B8B0]/35 bg-[#83B8B0]/10 px-4 py-2.5 text-xs text-[#F2F1F5]">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-[#83B8B0]" />
                <span>{statusNotice}</span>
              </div>
              <button
                type="button"
                onClick={() => setStatusNotice(null)}
                className="font-semibold text-[#83B8B0] underline hover:text-[#F2F1F5]"
              >
                Dismiss
              </button>
            </div>
          )}

          {/* Loading Skeleton */}
          {loading ? (
            <div className="space-y-5" aria-busy="true" aria-label="Processing uploaded dataset">
              <div className="h-28 animate-pulse rounded-xl border border-white/[0.06] bg-[#292D36]" />
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-6">
                {Array.from({ length: 6 }).map((_, idx) => (
                  <div
                    key={idx}
                    className="h-32 animate-pulse rounded-xl border border-white/[0.06] bg-[#292D36]"
                  />
                ))}
              </div>
              <div className="h-80 animate-pulse rounded-xl border border-white/[0.06] bg-[#292D36]" />
            </div>
          ) : (
            <>
              <GlobalFilters
                audit={audit}
                filters={filters}
                availableProducts={availableProducts}
                onChangeFilters={(updater) => setFilters((prev) => (prev ? updater(prev) : prev))}
                onResetFilters={handleResetFilters}
                hasActiveFilters={hasActiveFilters}
              />

              {hasDataset && filteredRecords.length === 0 ? (
                <div className="flex flex-col items-center justify-center rounded-xl border border-white/[0.08] bg-[#292D36] px-6 py-16 text-center shadow-[0_8px_24px_-8px_rgba(0,0,0,0.45)]">
                  <p className="text-base font-bold text-[#F2F1F5]">
                    No orders match your current filter selection
                  </p>
                  <p className="mt-1 max-w-md text-xs text-[#A6A8B2]">
                    Try widening the date range, clearing the search query, or resetting one or more
                    category, product, state, or status filters.
                  </p>
                  <button
                    type="button"
                    onClick={handleResetFilters}
                    className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-[#D5BC87] px-4 py-2 text-xs font-bold text-[#17191F] transition-colors hover:bg-[#DFC99B]"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Reset All Filters
                  </button>
                </div>
              ) : (
                <>
                  {activeModule === 'overview' && (
                    <ExecutiveOverview
                      hasDataset={hasDataset}
                      analytics={analytics}
                      onNavigateModule={(mod) => setActiveModule(mod)}
                      onUploadClick={triggerFilePicker}
                      onDropFile={(file) => void handleFileUpload(file)}
                    />
                  )}
                  {activeModule === 'categories' && (
                    <CategoryPerformance
                      hasDataset={hasDataset}
                      analytics={analytics}
                      onUploadClick={triggerFilePicker}
                      onDropFile={(file) => void handleFileUpload(file)}
                    />
                  )}
                  {activeModule === 'orders' && (
                    <OrderStatusLoss
                      hasDataset={hasDataset}
                      analytics={analytics}
                      onUploadClick={triggerFilePicker}
                      onDropFile={(file) => void handleFileUpload(file)}
                    />
                  )}
                  {activeModule === 'payments' && (
                    <PaymentFulfillment
                      hasDataset={hasDataset}
                      analytics={analytics}
                      onUploadClick={triggerFilePicker}
                      onDropFile={(file) => void handleFileUpload(file)}
                    />
                  )}
                  {activeModule === 'geography' && (
                    <GeographicPerformance
                      hasDataset={hasDataset}
                      analytics={analytics}
                      selectedStates={filters?.states ?? []}
                      onToggleStateFilter={handleToggleStateFilter}
                      onUploadClick={triggerFilePicker}
                      onDropFile={(file) => void handleFileUpload(file)}
                    />
                  )}
                  {activeModule === 'insights' && (
                    <ExecutiveInsights
                      hasDataset={hasDataset}
                      analytics={analytics}
                      audit={audit}
                      onUploadClick={triggerFilePicker}
                      onDropFile={(file) => void handleFileUpload(file)}
                    />
                  )}
                  {activeModule === 'data' && (
                    <DataPreviewUpload
                      hasDataset={hasDataset}
                      records={filteredRecords}
                      audit={audit}
                      onUploadFile={(file) => void handleFileUpload(file)}
                      onUploadClick={triggerFilePicker}
                      onExportCsv={() => exportFilteredRecordsCsv(filteredRecords)}
                    />
                  )}
                </>
              )}
            </>
          )}
        </main>
      </div>
    </div>
  );
}
