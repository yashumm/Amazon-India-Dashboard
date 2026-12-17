import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  CircleDashed,
  Download,
  FileSpreadsheet,
  Upload,
} from 'lucide-react';
import type { DatasetAudit, SalesRecord } from '../../types/sales';
import { REQUIRED_COLUMNS } from '../../utils/dataProcessor';
import { formatDateReadable, formatINR, formatNumber, formatPct } from '../../utils/formatters';
import { EmptyDatasetCard } from '../EmptyDatasetCard';

interface DataPreviewUploadProps {
  hasDataset: boolean;
  records: SalesRecord[];
  audit: DatasetAudit | null;
  onUploadFile: (file: File) => void;
  onUploadClick: () => void;
  onExportCsv: () => void;
}

const PAGE_SIZE = 25;

export const DataPreviewUpload: React.FC<DataPreviewUploadProps> = ({
  hasDataset,
  records,
  audit,
  onUploadFile,
  onUploadClick,
  onExportCsv,
}) => {
  const [page, setPage] = useState(1);
  const [dragOver, setDragOver] = useState(false);

  const totalPages = Math.max(1, Math.ceil(records.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);

  const pageRows = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return records.slice(start, start + PAGE_SIZE);
  }, [records, safePage]);

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) onUploadFile(file);
  };

  return (
    <div className="space-y-6">
      {/* Upload & Schema Validation Panel */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={handleDrop}
          className={`flex flex-col justify-between rounded-xl border border-dashed p-5 shadow-[0_8px_24px_-8px_rgba(0,0,0,0.45)] transition-colors ${
            dragOver
              ? 'border-[#D5BC87] bg-[#D5BC87]/10'
              : 'border-white/[0.16] bg-[#292D36]'
          }`}
        >
          <div>
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#B8A6D9]/30 bg-[#B8A6D9]/12 text-[#B8A6D9]">
                <FileSpreadsheet className="h-4 w-4" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-[#F2F1F5]">Upload Your Excel Dataset</h3>
                <p className="text-[11px] text-[#A6A8B2]">
                  Supports .xlsx, .xls, and .csv workbooks
                </p>
              </div>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-[#A6A8B2]">
              Drag and drop your Amazon India sales workbook here, or choose a file from your
              computer. All KPIs, charts, and maps calculate dynamically from your uploaded rows.
            </p>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2">
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#D5BC87] px-3.5 py-2 text-xs font-bold text-[#17191F] transition-colors hover:bg-[#DFC99B]">
              <Upload className="h-3.5 w-3.5" />
              Upload Your Excel Dataset
              <input
                type="file"
                accept=".xlsx,.xls,.csv"
                className="sr-only"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) onUploadFile(file);
                  e.target.value = '';
                }}
              />
            </label>
          </div>
        </div>

        {/* Column Schema Validation Summary */}
        <div className="rounded-xl border border-white/[0.08] bg-[#292D36] p-5 shadow-[0_8px_24px_-8px_rgba(0,0,0,0.45)] lg:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3">
            <div>
              <h3 className="text-sm font-bold text-[#F2F1F5]">
                Expected Schema &amp; Workbook Validation
              </h3>
              <p className="text-xs text-[#A6A8B2]">
                {hasDataset && audit ? (
                  <>
                    Dataset Loaded:{' '}
                    <span className="font-semibold text-[#D5BC87]">{audit.fileName}</span> (
                    {formatNumber(audit.validRows)} rows, {formatNumber(audit.uniqueOrders)} unique
                    orders)
                  </>
                ) : (
                  'No Dataset Loaded — upload an Excel or CSV file containing these 13 columns'
                )}
              </p>
            </div>
            {hasDataset && audit ? (
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#83B8B0]">
                <CheckCircle2 className="h-4 w-4" />
                All 13 Required Columns Validated
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#D5BC87]">
                <CircleDashed className="h-4 w-4" />
                Awaiting Upload
              </span>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4">
            {REQUIRED_COLUMNS.map((col) => (
              <div
                key={col}
                className="flex items-center gap-1.5 rounded-md border border-white/[0.07] bg-[#20232B] px-2.5 py-1.5 font-mono text-[11px] text-[#F2F1F5]/90"
              >
                {hasDataset ? (
                  <CheckCircle2 className="h-3 w-3 shrink-0 text-[#83B8B0]" />
                ) : (
                  <CircleDashed className="h-3 w-3 shrink-0 text-[#A6A8B2]/60" />
                )}
                <span className="truncate">{col}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Data Preview Table or Empty State */}
      {!hasDataset || !audit ? (
        <EmptyDatasetCard
          moduleName="Data Preview Table"
          description="No Dataset Loaded. Upload your Amazon India Excel or CSV workbook above to inspect individual order rows and export filtered CSV reports."
          onUploadClick={onUploadClick}
          onDropFile={onUploadFile}
        />
      ) : (
        <div className="rounded-xl border border-white/[0.08] bg-[#292D36] p-5 shadow-[0_8px_24px_-8px_rgba(0,0,0,0.45)]">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4">
            <div>
              <h3 className="text-base font-bold text-[#F2F1F5]">Filtered Dataset Preview</h3>
              <p className="text-xs text-[#A6A8B2] tabular-nums">
                Showing {formatNumber(records.length)} matching records (Page {safePage} of{' '}
                {formatNumber(totalPages)})
              </p>
            </div>
            <button
              type="button"
              onClick={onExportCsv}
              disabled={records.length === 0}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.12] bg-[#20232B] px-3 py-1.5 text-xs font-semibold text-[#F2F1F5] transition-colors hover:border-[#83B8B0]/50 disabled:opacity-40"
            >
              <Download className="h-3.5 w-3.5 text-[#83B8B0]" />
              Export Filtered CSV
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-white/[0.08] text-[10px] font-semibold uppercase tracking-[0.12em] text-[#A6A8B2]">
                  <th className="py-2.5 pr-3">Order ID</th>
                  <th className="py-2.5 px-2.5">Date</th>
                  <th className="py-2.5 px-2.5">Category</th>
                  <th className="py-2.5 px-2.5">Product</th>
                  <th className="py-2.5 px-2.5 text-right">Qty</th>
                  <th className="py-2.5 px-2.5 text-right">Unit Price</th>
                  <th className="py-2.5 px-2.5 text-right">Disc %</th>
                  <th className="py-2.5 px-2.5 text-right">Total Sales</th>
                  <th className="py-2.5 px-2.5 text-right">Profit</th>
                  <th className="py-2.5 px-2.5">Payment</th>
                  <th className="py-2.5 px-2.5">Fulfilment</th>
                  <th className="py-2.5 px-2.5">Status</th>
                  <th className="py-2.5 pl-2.5">State</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.05] tabular-nums">
                {pageRows.map((row, idx) => (
                  <tr
                    key={`${row.orderId}-${idx}`}
                    className="transition-colors hover:bg-white/[0.03]"
                  >
                    <td className="py-2 pr-3 font-mono text-[11px] font-semibold text-[#D5BC87] whitespace-nowrap">
                      {row.orderId}
                    </td>
                    <td className="py-2 px-2.5 text-[#A6A8B2] whitespace-nowrap">
                      {formatDateReadable(row.orderDate)}
                    </td>
                    <td className="py-2 px-2.5 text-[#F2F1F5]/90 whitespace-nowrap">
                      {row.category}
                    </td>
                    <td className="py-2 px-2.5 font-medium text-[#F2F1F5] whitespace-nowrap">
                      {row.product}
                    </td>
                    <td className="py-2 px-2.5 text-right text-[#F2F1F5]">{row.quantity}</td>
                    <td className="py-2 px-2.5 text-right text-[#A6A8B2]">
                      {formatINR(row.unitPriceInr, true)}
                    </td>
                    <td className="py-2 px-2.5 text-right text-[#A6A8B2]">
                      {formatPct(row.discountPct, 1)}
                    </td>
                    <td className="py-2 px-2.5 text-right font-medium text-[#F2F1F5]">
                      {formatINR(row.totalSalesInr, true)}
                    </td>
                    <td
                      className={`py-2 px-2.5 text-right font-semibold ${
                        row.profitInr > 0 ? 'text-[#83B8B0]' : 'text-[#A6A8B2]/45'
                      }`}
                    >
                      {formatINR(row.profitInr, true)}
                    </td>
                    <td className="py-2 px-2.5 text-[#A6A8B2] whitespace-nowrap">
                      {row.paymentMethod}
                    </td>
                    <td className="py-2 px-2.5 text-[#A6A8B2] whitespace-nowrap">
                      {row.fulfillment}
                    </td>
                    <td
                      className={`py-2 px-2.5 font-semibold whitespace-nowrap ${
                        row.orderStatus === 'Delivered'
                          ? 'text-[#83B8B0]'
                          : row.orderStatus === 'Shipped'
                            ? 'text-[#B8A6D9]'
                            : row.orderStatus === 'Returned'
                              ? 'text-[#D5BC87]'
                              : 'text-[#D9A6A6]'
                      }`}
                    >
                      {row.orderStatus}
                    </td>
                    <td className="py-2 pl-2.5 text-[#F2F1F5]/90 whitespace-nowrap">
                      {row.shipState}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div className="mt-4 flex items-center justify-between border-t border-white/[0.07] pt-3 text-xs">
            <span className="text-[#A6A8B2] tabular-nums">
              Showing {(safePage - 1) * PAGE_SIZE + 1}–
              {Math.min(safePage * PAGE_SIZE, records.length)} of {formatNumber(records.length)}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="inline-flex items-center gap-1 rounded-md border border-white/[0.10] bg-[#20232B] px-2.5 py-1 font-medium text-[#F2F1F5] transition-colors hover:border-white/[0.2] disabled:opacity-35"
              >
                <ChevronLeft className="h-3.5 w-3.5" /> Prev
              </button>
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="inline-flex items-center gap-1 rounded-md border border-white/[0.10] bg-[#20232B] px-2.5 py-1 font-medium text-[#F2F1F5] transition-colors hover:border-white/[0.2] disabled:opacity-35"
              >
                Next <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
