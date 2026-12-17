import React from 'react';
import {
  BarChart3,
  BookOpenCheck,
  CreditCard,
  Database,
  LayoutDashboard,
  MapPin,
  PackageX,
  TrendingUp,
  X,
} from 'lucide-react';
import type { DashboardModuleId } from '../types/sales';
import { formatNumber } from '../utils/formatters';

interface SidebarProps {
  activeModule: DashboardModuleId;
  onSelectModule: (id: DashboardModuleId) => void;
  hasDataset: boolean;
  fileName: string;
  totalRows: number;
  filteredRows: number;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const NAV_ITEMS: Array<{
  id: DashboardModuleId;
  label: string;
  subtitle: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  {
    id: 'overview',
    label: 'Executive Overview',
    subtitle: 'Sales, profit & monthly trends',
    icon: LayoutDashboard,
  },
  {
    id: 'categories',
    label: 'Category & Products',
    subtitle: 'Top SKUs & category mix',
    icon: BarChart3,
  },
  {
    id: 'orders',
    label: 'Order Status & Loss',
    subtitle: 'Returns, cancellations & leakage',
    icon: PackageX,
  },
  {
    id: 'payments',
    label: 'Payment & Fulfilment',
    subtitle: 'Checkout & logistics channels',
    icon: CreditCard,
  },
  {
    id: 'geography',
    label: 'Geographic & Map',
    subtitle: 'State performance across India',
    icon: MapPin,
  },
  {
    id: 'insights',
    label: 'Insights & Formulas',
    subtitle: 'Key findings & KPI audit',
    icon: BookOpenCheck,
  },
  {
    id: 'data',
    label: 'Data Preview & Upload',
    subtitle: 'Records table & workbook import',
    icon: Database,
  },
];

export const Sidebar: React.FC<SidebarProps> = ({
  activeModule,
  onSelectModule,
  hasDataset,
  fileName,
  totalRows,
  filteredRows,
  mobileOpen,
  onCloseMobile,
}) => {
  const content = (
    <div className="flex h-full flex-col border-r border-white/[0.07] bg-[#20232B] text-[#F2F1F5] select-none">
      {/* Brand Header */}
      <div className="flex items-center justify-between border-b border-white/[0.07] px-5 py-5">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#D5BC87]/35 bg-[#D5BC87]/12 text-[#D5BC87]">
            <TrendingUp className="h-4.5 w-4.5 stroke-[1.8]" />
          </div>
          <div>
            <div className="flex items-baseline gap-1.5">
              <span className="text-[15px] font-bold tracking-[0.06em] text-[#F2F1F5]">
                SAPPHIRE
              </span>
              <span className="text-[15px] font-bold tracking-[0.06em] text-[#D5BC87]">IQ</span>
            </div>
            <p className="text-[11px] font-medium tracking-wide text-[#A6A8B2]">
              Amazon India BI Suite
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close navigation menu"
          className="rounded-md p-1.5 text-[#A6A8B2] transition-colors hover:bg-white/[0.06] hover:text-[#F2F1F5] lg:hidden"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 space-y-1.5 overflow-y-auto px-3 py-5" aria-label="Dashboard Modules">
        <p className="px-3 pb-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#A6A8B2]/75">
          Analytics Modules
        </p>
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeModule === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onSelectModule(item.id);
                onCloseMobile();
              }}
              className={`group flex w-full items-start gap-3 rounded-lg border px-3 py-2.5 text-left transition-all duration-200 ${
                isActive
                  ? 'border-white/[0.10] bg-[#292D36] text-[#F2F1F5] shadow-[0_4px_16px_-6px_rgba(0,0,0,0.5)]'
                  : 'border-transparent text-[#A6A8B2] hover:border-white/[0.05] hover:bg-white/[0.03] hover:text-[#F2F1F5]'
              }`}
            >
              <Icon
                className={`mt-0.5 h-4 w-4 shrink-0 stroke-[1.75] transition-colors ${
                  isActive ? 'text-[#D5BC87]' : 'text-[#A6A8B2]/75 group-hover:text-[#B8A6D9]'
                }`}
              />
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className={`truncate text-sm ${isActive ? 'font-semibold' : 'font-medium'}`}>
                    {item.label}
                  </span>
                  {isActive && <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#D5BC87]" />}
                </div>
                <p className="truncate text-[11px] text-[#A6A8B2]/75">{item.subtitle}</p>
              </div>
            </button>
          );
        })}
      </nav>

      {/* Active Dataset Summary Footer */}
      <div className="border-t border-white/[0.07] bg-[#1C1E25] px-4 py-4">
        <div className="flex items-center justify-between gap-2">
          <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#A6A8B2]/75">
            {hasDataset ? 'Dataset Loaded' : 'Workspace State'}
          </p>
          <span
            className={`text-[10px] font-semibold ${
              hasDataset ? 'text-[#83B8B0]' : 'text-[#D5BC87]'
            }`}
          >
            {hasDataset ? 'Ready' : 'Empty'}
          </span>
        </div>
        <p className="mt-1 truncate text-xs font-medium text-[#F2F1F5]" title={fileName}>
          {hasDataset ? fileName : 'No Dataset Loaded'}
        </p>
        <div className="mt-2 flex items-center justify-between text-xs text-[#A6A8B2] tabular-nums">
          <span>Showing rows</span>
          <span
            className={`font-mono font-semibold ${
              hasDataset ? 'text-[#83B8B0]' : 'text-[#A6A8B2]/60'
            }`}
          >
            {hasDataset ? `${formatNumber(filteredRows)} / ${formatNumber(totalRows)}` : '—'}
          </span>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 lg:block">{content}</aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-[2px]"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-72 max-w-[85vw]">{content}</aside>
        </div>
      )}
    </>
  );
};
