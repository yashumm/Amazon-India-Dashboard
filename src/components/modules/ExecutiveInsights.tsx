import React from 'react';
import { AlertCircle, BookOpen, CheckCircle2, Lightbulb, ShieldCheck } from 'lucide-react';
import type { DashboardAnalytics, DatasetAudit } from '../../types/sales';
import { formatDateReadable, formatNumber } from '../../utils/formatters';
import { EmptyDatasetCard } from '../EmptyDatasetCard';

interface ExecutiveInsightsProps {
  hasDataset: boolean;
  analytics: DashboardAnalytics;
  audit: DatasetAudit | null;
  onUploadClick: () => void;
  onDropFile: (file: File) => void;
}

const KPI_FORMULAS: Array<{
  metric: string;
  formula: string;
  treatment: string;
}> = [
  {
    metric: 'Completed Sales (Delivered)',
    formula: 'SUM(Total_Sales_INR) WHERE Order_Status = "Delivered"',
    treatment: 'Excludes Cancelled, Returned, and in-transit Shipped orders.',
  },
  {
    metric: 'Active Pipeline Sales',
    formula: 'SUM(Total_Sales_INR) WHERE Order_Status IN ("Delivered", "Shipped")',
    treatment: 'Shows realized + in-transit orders while excluding Cancelled and Returned loss.',
  },
  {
    metric: 'Gross Recorded Order Value',
    formula: 'SUM(Total_Sales_INR) across all filtered rows',
    treatment: 'Provided only as gross checkout reconciliation; includes unrealized lost orders.',
  },
  {
    metric: 'Total Realized Profit (Del+Ship)',
    formula: 'SUM(Profit_INR) WHERE Order_Status IN ("Delivered", "Shipped")',
    treatment: 'Cancelled and Returned rows carry ₹0.00 profit; breakdown Delivered views use Delivered Profit strictly.',
  },
  {
    metric: 'Total Orders',
    formula: 'COUNT(DISTINCT Order_ID)',
    treatment: 'Deduplicates by unique Order_ID so multi-item orders are never double-counted.',
  },
  {
    metric: 'Units Sold (Active / Delivered)',
    formula: 'Active: SUM(Quantity) WHERE Order_Status IN ("Delivered", "Shipped"); Delivered: WHERE "Delivered"',
    treatment: 'Excludes Cancelled and Returned units from active units sold (gross units shown separately).',
  },
  {
    metric: 'Average Order Value (AOV)',
    formula: 'Completed Sales (Delivered) / Delivered Orders',
    treatment: 'Computed on completed Delivered orders to prevent Cancelled order distortion.',
  },
  {
    metric: 'Profit Margin % (Delivered)',
    formula: '(Delivered Profit / Delivered Sales) × 100',
    treatment: 'Measures net realized profitability strictly on completed Delivered revenue.',
  },
  {
    metric: 'Return Rate % & Cancellation Rate %',
    formula: '(Returned Orders / Total Orders) × 100; (Cancelled Orders / Total Orders) × 100',
    treatment: 'Evaluated on unique Order_ID outcomes across the active filter scope.',
  },
  {
    metric: 'Unrealized / Lost Order Value',
    formula: 'SUM(Total_Sales_INR) WHERE Order_Status IN ("Returned", "Cancelled")',
    treatment: 'Tracks gross checkout value lost to returns and cancellations.',
  },
];

const CATEGORY_ACCENT: Record<string, string> = {
  Growth: 'text-[#83B8B0]',
  Product: 'text-[#B8A6D9]',
  Loss: 'text-[#D9A6A6]',
  Channel: 'text-[#D5BC87]',
  Geography: 'text-[#9FB1D4]',
};

export const ExecutiveInsights: React.FC<ExecutiveInsightsProps> = ({
  hasDataset,
  analytics,
  audit,
  onUploadClick,
  onDropFile,
}) => {
  const { insights } = analytics;

  return (
    <div className="space-y-6">
      {!hasDataset || !audit ? (
        <EmptyDatasetCard
          moduleName="Executive Insights & Dataset Audit"
          description="Upload your Amazon India dataset to generate live data-driven executive observations and inspect your workbook integrity audit."
          onUploadClick={onUploadClick}
          onDropFile={onDropFile}
        />
      ) : (
        /* Executive Insights Grid */
        <div className="rounded-xl border border-white/[0.08] bg-[#292D36] p-5 shadow-[0_8px_24px_-8px_rgba(0,0,0,0.45)]">
          <div className="flex items-start justify-between gap-3 border-b border-white/[0.07] pb-4">
            <div>
              <div className="flex items-center gap-2">
                <Lightbulb className="h-5 w-5 text-[#D5BC87]" />
                <h3 className="text-base font-bold text-[#F2F1F5]">Executive Business Insights</h3>
              </div>
              <p className="mt-1 text-xs text-[#A6A8B2]">
                Plain-English observations dynamically calculated from the active dataset selection
              </p>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
            {insights.map((item) => (
              <article
                key={item.id}
                className="flex flex-col justify-between rounded-xl border border-white/[0.07] bg-[#20232B] p-4 transition-colors duration-150 hover:border-white/[0.14]"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`text-[10px] font-bold uppercase tracking-[0.14em] ${
                        CATEGORY_ACCENT[item.category] || 'text-[#B8A6D9]'
                      }`}
                    >
                      {item.category}
                    </span>
                    <span className="font-mono text-xs font-semibold text-[#D5BC87] tabular-nums">
                      {item.metricLabel}: {item.metricValue}
                    </span>
                  </div>
                  <h4 className="mt-2 text-sm font-bold text-[#F2F1F5]">{item.title}</h4>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#A6A8B2]">{item.summary}</p>
                </div>
                <p className="mt-3 border-t border-white/[0.07] pt-2.5 text-[11px] font-medium text-[#F2F1F5]/85">
                  <span className="font-semibold text-[#83B8B0]">Action Focus: </span>
                  {item.recommendation}
                </p>
              </article>
            ))}
          </div>
        </div>
      )}

      {/* KPI Formula Documentation (always visible for formula transparency, contains zero sample figures) */}
      <div className="rounded-xl border border-white/[0.08] bg-[#292D36] p-5 shadow-[0_8px_24px_-8px_rgba(0,0,0,0.45)]">
        <div className="flex items-center gap-2 pb-3">
          <BookOpen className="h-5 w-5 text-[#B8A6D9]" />
          <div>
            <h3 className="text-base font-bold text-[#F2F1F5]">
              KPI Formula &amp; Accounting Reference
            </h3>
            <p className="text-xs text-[#A6A8B2]">
              Transparent metric definitions aligned with financial reporting standards
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-white/[0.08] text-[10px] font-semibold uppercase tracking-[0.12em] text-[#A6A8B2]">
                <th className="py-2.5 pr-4">KPI Metric</th>
                <th className="py-2.5 px-3">Calculation Formula</th>
                <th className="py-2.5 pl-3">Accounting &amp; Status Treatment</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.05]">
              {KPI_FORMULAS.map((row) => (
                <tr key={row.metric} className="transition-colors hover:bg-white/[0.03]">
                  <td className="py-2.5 pr-4 font-semibold text-[#F2F1F5] whitespace-nowrap">
                    {row.metric}
                  </td>
                  <td className="py-2.5 px-3 font-mono text-[11px] text-[#B8A6D9]">
                    {row.formula}
                  </td>
                  <td className="py-2.5 pl-3 text-[#A6A8B2]">{row.treatment}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Dataset Audit & Scope Boundary Disclosure */}
      {hasDataset && audit && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="rounded-xl border border-white/[0.08] bg-[#292D36] p-5 shadow-[0_8px_24px_-8px_rgba(0,0,0,0.45)]">
            <div className="flex items-center gap-2 pb-3">
              <ShieldCheck className="h-5 w-5 text-[#83B8B0]" />
              <h3 className="text-base font-bold text-[#F2F1F5]">Dataset Integrity Audit</h3>
            </div>
            <dl className="divide-y divide-white/[0.06] text-xs tabular-nums">
              <div className="flex justify-between py-2">
                <dt className="text-[#A6A8B2]">Loaded File</dt>
                <dd className="font-semibold text-[#F2F1F5]">{audit.fileName}</dd>
              </div>
              <div className="flex justify-between py-2">
                <dt className="text-[#A6A8B2]">Active Sheet / Total Sheets</dt>
                <dd className="font-semibold text-[#F2F1F5]">
                  {audit.activeSheet} ({audit.sheetNames.length})
                </dd>
              </div>
              <div className="flex justify-between py-2">
                <dt className="text-[#A6A8B2]">Valid Records / Raw Rows</dt>
                <dd className="font-semibold text-[#F2F1F5]">
                  {formatNumber(audit.validRows)} / {formatNumber(audit.totalRawRows)}
                </dd>
              </div>
              <div className="flex justify-between py-2">
                <dt className="text-[#A6A8B2]">Unique Order IDs</dt>
                <dd className="font-semibold text-[#F2F1F5]">
                  {formatNumber(audit.uniqueOrders)} ({audit.duplicateOrderIdRows} duplicate rows)
                </dd>
              </div>
              <div className="flex justify-between py-2">
                <dt className="text-[#A6A8B2]">Missing Cell Values</dt>
                <dd className="font-semibold text-[#83B8B0]">
                  {formatNumber(audit.missingFieldCount)}
                </dd>
              </div>
              <div className="flex justify-between py-2">
                <dt className="text-[#A6A8B2]">Date Span</dt>
                <dd className="font-semibold text-[#F2F1F5]">
                  {formatDateReadable(audit.minDate)} – {formatDateReadable(audit.maxDate)}
                </dd>
              </div>
              <div className="flex justify-between py-2">
                <dt className="text-[#A6A8B2]">Returned / Cancelled Profit Check</dt>
                <dd className="font-semibold text-[#F2F1F5]">
                  {audit.returnedZeroProfitCount}/{audit.returnedTotalCount} Ret &amp;{' '}
                  {audit.cancelledZeroProfitCount}/{audit.cancelledTotalCount} Can at ₹0
                </dd>
              </div>
            </dl>
          </div>

          <div className="rounded-xl border border-white/[0.08] bg-[#292D36] p-5 shadow-[0_8px_24px_-8px_rgba(0,0,0,0.45)]">
            <div className="flex items-center gap-2 pb-3">
              <AlertCircle className="h-5 w-5 text-[#D5BC87]" />
              <h3 className="text-base font-bold text-[#F2F1F5]">
                Data Scope &amp; Accounting Notes
              </h3>
            </div>
            <ul className="space-y-3 text-xs leading-relaxed text-[#A6A8B2]">
              <li className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#83B8B0]" />
                <span>
                  <strong className="text-[#F2F1F5]">100% Dataset-Driven Metrics:</strong> Overall
                  Sales &amp; Profit Trends, Category &amp; Top 10 Products, Order Status &amp;
                  Revenue Loss, Payment Methods, Fulfilment Channels, and State-wise Geographic
                  Performance are computed strictly from the 13 uploaded columns.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#D5BC87]" />
                <span>
                  <strong className="text-[#F2F1F5]">Unrecorded Dimensions Not Fabricated:</strong>{' '}
                  Fields absent from the workbook (such as Customer IDs, return reason codes, or
                  transit lead times) are never simulated.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#B8A6D9]" />
                <span>
                  <strong className="text-[#F2F1F5]">Geographic Coverage:</strong> Order shipping
                  data covers {audit.states.length} Indian states ({audit.states.join(', ')}).
                </span>
              </li>
            </ul>
          </div>
        </div>
      )}
    </div>
  );
};
