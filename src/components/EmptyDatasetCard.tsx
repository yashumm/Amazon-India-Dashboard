import React from 'react';
import { FileSpreadsheet, Upload } from 'lucide-react';

interface EmptyDatasetCardProps {
  moduleName: string;
  description?: string;
  onUploadClick: () => void;
  onDropFile?: (file: File) => void;
}

export const EmptyDatasetCard: React.FC<EmptyDatasetCardProps> = ({
  moduleName,
  description,
  onUploadClick,
  onDropFile,
}) => {
  const [dragOver, setDragOver] = React.useState(false);

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file && onDropFile) {
      onDropFile(file);
    }
  };

  return (
    <div
      onDragOver={(e) => {
        if (!onDropFile) return;
        e.preventDefault();
        setDragOver(true);
      }}
      onDragLeave={() => setDragOver(false)}
      onDrop={handleDrop}
      className={`flex flex-col items-center justify-center rounded-xl border px-6 py-14 text-center shadow-[0_8px_24px_-8px_rgba(0,0,0,0.45)] transition-all duration-200 ${
        dragOver
          ? 'border-[#D5BC87] bg-[#D5BC87]/10'
          : 'border-white/[0.08] bg-[#292D36]'
      }`}
    >
      <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-[#D5BC87]/30 bg-[#20232B] text-[#D5BC87]">
        <FileSpreadsheet className="h-5 w-5 stroke-[1.75]" />
      </div>

      <p className="mt-4 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#D5BC87]">
        No Dataset Loaded
      </p>
      <h3 className="mt-1.5 text-lg font-bold tracking-tight text-[#F2F1F5]">
        {moduleName} awaits your Excel or CSV dataset
      </h3>
      <p className="mt-2 max-w-lg text-xs leading-relaxed text-[#A6A8B2]">
        {description ??
          'Sapphire IQ never displays sample or fabricated business figures. Upload a valid Amazon India sales workbook (.xlsx, .xls, or .csv) to compute live KPIs, charts, and geographic insights.'}
      </p>

      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={onUploadClick}
          className="inline-flex items-center gap-2 rounded-lg bg-[#D5BC87] px-4 py-2.5 text-xs font-bold text-[#17191F] transition-colors duration-150 hover:bg-[#DFC99B]"
        >
          <Upload className="h-4 w-4" />
          Upload Your Excel Dataset
        </button>
      </div>

      <p className="mt-4 font-mono text-[11px] text-[#A6A8B2]/75">
        Supports .xlsx, .xls, and .csv • Drag &amp; drop supported
      </p>
    </div>
  );
};
