import React, { useEffect, useRef, useState } from 'react';
import { Calendar, ChevronDown, Filter, RotateCcw, Search, X } from 'lucide-react';
import type { DatasetAudit, FilterState } from '../types/sales';

interface MultiSelectDropdownProps {
  label: string;
  options: string[];
  selected: string[];
  onChange: (next: string[]) => void;
  disabled?: boolean;
}

const MultiSelectDropdown: React.FC<MultiSelectDropdownProps> = ({
  label,
  options,
  selected,
  onChange,
  disabled = false,
}) => {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    if (open) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [open]);

  const toggleOption = (option: string) => {
    if (selected.includes(option)) {
      onChange(selected.filter((item) => item !== option));
    } else {
      onChange([...selected, option]);
    }
  };

  const buttonText =
    selected.length === 0
      ? `All ${label}`
      : selected.length === 1
        ? selected[0]
        : `${selected.length} ${label}`;

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        disabled={disabled}
        onClick={() => setOpen((prev) => !prev)}
        className={`flex h-9 w-full items-center justify-between gap-2 rounded-lg border px-3 text-left text-xs font-medium transition-all duration-150 disabled:cursor-not-allowed disabled:opacity-45 ${
          selected.length > 0
            ? 'border-[#B8A6D9]/60 bg-[#B8A6D9]/12 text-[#F2F1F5]'
            : 'border-white/[0.08] bg-[#20232B] text-[#A6A8B2] hover:border-white/[0.16] hover:text-[#F2F1F5]'
        }`}
      >
        <span className="truncate">{buttonText}</span>
        <ChevronDown
          className={`h-3.5 w-3.5 shrink-0 text-[#A6A8B2] transition-transform duration-150 ${
            open ? 'rotate-180' : ''
          }`}
        />
      </button>

      {open && !disabled && (
        <div className="absolute left-0 top-10 z-40 w-60 rounded-lg border border-white/[0.12] bg-[#20232B] p-1.5 shadow-[0_16px_32px_-8px_rgba(0,0,0,0.65)]">
          <div className="flex items-center justify-between border-b border-white/[0.07] px-2 py-1.5">
            <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#A6A8B2]">
              {label}
            </span>
            {selected.length > 0 && (
              <button
                type="button"
                onClick={() => onChange([])}
                className="text-[11px] font-semibold text-[#D5BC87] hover:underline"
              >
                Clear
              </button>
            )}
          </div>
          <div className="mt-1 max-h-56 overflow-y-auto">
            {options.length === 0 ? (
              <p className="px-2 py-3 text-xs text-[#A6A8B2]/70">No options available</p>
            ) : (
              options.map((opt) => {
                const checked = selected.includes(opt);
                return (
                  <label
                    key={opt}
                    className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-xs text-[#F2F1F5] transition-colors hover:bg-white/[0.05]"
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleOption(opt)}
                      className="h-3.5 w-3.5 rounded border-white/20 bg-[#17191F] accent-[#B8A6D9]"
                    />
                    <span className="truncate">{opt}</span>
                  </label>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
};

interface GlobalFiltersProps {
  audit: DatasetAudit | null;
  filters: FilterState | null;
  availableProducts: string[];
  onChangeFilters: (updater: (prev: FilterState) => FilterState) => void;
  onResetFilters: () => void;
  hasActiveFilters: boolean;
}

const DEFAULT_STATUS_PREVIEW = ['Delivered', 'Shipped', 'Returned', 'Cancelled'];

export const GlobalFilters: React.FC<GlobalFiltersProps> = ({
  audit,
  filters,
  availableProducts,
  onChangeFilters,
  onResetFilters,
  hasActiveFilters,
}) => {
  const disabled = !audit || !filters;
  const statuses = audit?.orderStatuses ?? DEFAULT_STATUS_PREVIEW;

  return (
    <section
      aria-label="Global Dashboard Filters"
      className="rounded-xl border border-white/[0.08] bg-[#292D36] p-4 shadow-[0_8px_24px_-8px_rgba(0,0,0,0.45)]"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3">
        <div className="flex items-center gap-2">
          <Filter className="h-3.5 w-3.5 text-[#D5BC87]" />
          <h2 className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#A6A8B2]">
            Global Analysis Filters
          </h2>
        </div>

        <div className="flex items-center gap-2">
          {hasActiveFilters && !disabled && (
            <button
              type="button"
              onClick={onResetFilters}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#D9A6A6]/35 bg-[#D9A6A6]/10 px-3 py-1.5 text-xs font-semibold text-[#D9A6A6] transition-all duration-150 hover:border-[#D9A6A6]/60 hover:bg-[#D9A6A6]/18 whitespace-nowrap shrink-0"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset Filters
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-9">
        {/* Search */}
        <div className="relative xl:col-span-2">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#A6A8B2]/70" />
          <input
            type="text"
            disabled={disabled}
            value={filters?.searchQuery ?? ''}
            onChange={(e) =>
              onChangeFilters((prev) => ({ ...prev, searchQuery: e.target.value }))
            }
            placeholder={
              disabled ? 'Upload dataset to search records...' : 'Search Order ID, product, state...'
            }
            aria-label="Search records"
            className="h-9 w-full rounded-lg border border-white/[0.08] bg-[#20232B] pl-9 pr-8 text-xs text-[#F2F1F5] placeholder:text-[#A6A8B2]/60 transition-colors focus:border-[#B8A6D9]/65 focus:outline-none disabled:cursor-not-allowed disabled:opacity-45"
          />
          {filters?.searchQuery && !disabled && (
            <button
              type="button"
              onClick={() => onChangeFilters((prev) => ({ ...prev, searchQuery: '' }))}
              aria-label="Clear search"
              className="absolute right-2.5 top-2.5 text-[#A6A8B2] hover:text-[#F2F1F5]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {/* Start Date */}
        <div className="relative">
          <Calendar className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-[#A6A8B2]/70" />
          <input
            type="date"
            disabled={disabled}
            value={filters?.startDate ?? ''}
            min={audit?.minDate}
            max={filters?.endDate || audit?.maxDate}
            onChange={(e) =>
              onChangeFilters((prev) => ({ ...prev, startDate: e.target.value }))
            }
            aria-label="Start Date"
            title="Start Order Date"
            className="h-9 w-full rounded-lg border border-white/[0.08] bg-[#20232B] pl-8 pr-2 text-xs text-[#F2F1F5] tabular-nums transition-colors focus:border-[#B8A6D9]/65 focus:outline-none disabled:cursor-not-allowed disabled:opacity-45"
          />
        </div>

        {/* End Date */}
        <div className="relative">
          <Calendar className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-[#A6A8B2]/70" />
          <input
            type="date"
            disabled={disabled}
            value={filters?.endDate ?? ''}
            min={filters?.startDate || audit?.minDate}
            max={audit?.maxDate}
            onChange={(e) =>
              onChangeFilters((prev) => ({ ...prev, endDate: e.target.value }))
            }
            aria-label="End Date"
            title="End Order Date"
            className="h-9 w-full rounded-lg border border-white/[0.08] bg-[#20232B] pl-8 pr-2 text-xs text-[#F2F1F5] tabular-nums transition-colors focus:border-[#B8A6D9]/65 focus:outline-none disabled:cursor-not-allowed disabled:opacity-45"
          />
        </div>

        {/* Category */}
        <MultiSelectDropdown
          label="Categories"
          options={audit?.categories ?? []}
          selected={filters?.categories ?? []}
          disabled={disabled}
          onChange={(categories) =>
            onChangeFilters((prev) => ({ ...prev, categories, products: [] }))
          }
        />

        {/* Product */}
        <MultiSelectDropdown
          label="Products"
          options={availableProducts}
          selected={filters?.products ?? []}
          disabled={disabled}
          onChange={(products) => onChangeFilters((prev) => ({ ...prev, products }))}
        />

        {/* State */}
        <MultiSelectDropdown
          label="States"
          options={audit?.states ?? []}
          selected={filters?.states ?? []}
          disabled={disabled}
          onChange={(states) => onChangeFilters((prev) => ({ ...prev, states }))}
        />

        {/* Payment Method */}
        <MultiSelectDropdown
          label="Payments"
          options={audit?.paymentMethods ?? []}
          selected={filters?.paymentMethods ?? []}
          disabled={disabled}
          onChange={(paymentMethods) =>
            onChangeFilters((prev) => ({ ...prev, paymentMethods }))
          }
        />

        {/* Fulfillment */}
        <MultiSelectDropdown
          label="Fulfilment"
          options={audit?.fulfillments ?? []}
          selected={filters?.fulfillments ?? []}
          disabled={disabled}
          onChange={(fulfillments) =>
            onChangeFilters((prev) => ({ ...prev, fulfillments }))
          }
        />
      </div>

      {/* Quick Order Status Segmented Strip */}
      <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.07] pt-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#A6A8B2]">
            Order Status:
          </span>
          <button
            type="button"
            disabled={disabled}
            onClick={() => onChangeFilters((prev) => ({ ...prev, orderStatuses: [] }))}
            className={`rounded-md border px-2.5 py-1 text-xs font-medium transition-all duration-150 whitespace-nowrap disabled:cursor-not-allowed disabled:opacity-45 ${
              !disabled && filters.orderStatuses.length === 0
                ? 'border-[#D5BC87]/50 bg-[#D5BC87]/18 text-[#F2F1F5]'
                : 'border-white/[0.06] bg-[#20232B] text-[#A6A8B2] hover:border-white/[0.14] hover:text-[#F2F1F5]'
            }`}
          >
            All Statuses
          </button>
          {statuses.map((status) => {
            const active = Boolean(!disabled && filters.orderStatuses.includes(status));
            return (
              <button
                key={status}
                type="button"
                disabled={disabled}
                onClick={() =>
                  onChangeFilters((prev) => ({
                    ...prev,
                    orderStatuses: active
                      ? prev.orderStatuses.filter((s) => s !== status)
                      : [...prev.orderStatuses, status],
                  }))
                }
                className={`rounded-md border px-2.5 py-1 text-xs font-medium transition-all duration-150 whitespace-nowrap disabled:cursor-not-allowed disabled:opacity-45 ${
                  active
                    ? 'border-[#B8A6D9]/60 bg-[#B8A6D9]/20 font-semibold text-[#F2F1F5]'
                    : 'border-white/[0.06] bg-[#20232B] text-[#A6A8B2] hover:border-white/[0.14] hover:text-[#F2F1F5]'
                }`}
              >
                {status}
              </button>
            );
          })}
        </div>

        <p className="text-[11px] text-[#A6A8B2]/80">
          {disabled
            ? 'Upload an Excel or CSV dataset to activate filters'
            : 'Updates all charts, KPIs, and exports simultaneously'}
        </p>
      </div>
    </section>
  );
};
