import React, { useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowDownRight, ArrowUpRight } from 'lucide-react';
import type { DashboardAnalytics } from '../../types/sales';
import { formatINR, formatINRCompact, formatNumber, formatPct } from '../../utils/formatters';
import { EmptyDatasetCard } from '../EmptyDatasetCard';
import { IndiaMapSvg } from './IndiaMapSvg';

interface GeographicPerformanceProps {
  hasDataset: boolean;
  analytics: DashboardAnalytics;
  selectedStates: string[];
  onToggleStateFilter: (stateName: string) => void;
  onUploadClick: () => void;
  onDropFile: (file: File) => void;
}

const DARK_TOOLTIP_STYLE = {
  backgroundColor: '#20232B',
  borderColor: 'rgba(255,255,255,0.14)',
  borderRadius: '8px',
  fontSize: '12px',
  color: '#F2F1F5',
  boxShadow: '0 12px 24px -8px rgba(0,0,0,0.65)',
};

export const GeographicPerformance: React.FC<GeographicPerformanceProps> = ({
  hasDataset,
  analytics,
  selectedStates,
  onToggleStateFilter,
  onUploadClick,
  onDropFile,
}) => {
  const [mapMetric, setMapMetric] = useState<'deliveredSales' | 'deliveredProfit' | 'orders'>(
    'deliveredSales'
  );

  if (!hasDataset) {
    return (
      <EmptyDatasetCard
        moduleName="Geographic Performance & India Map"
        description="Upload your Amazon India dataset to explore state-wise sales, profit, order volume, top and lowest performing markets, and the interactive India choropleth map."
        onUploadClick={onUploadClick}
        onDropFile={onDropFile}
      />
    );
  }

  const { states } = analytics;

  const topStates = states.slice(0, 3);
  const lowestStates = states.length > 3 ? [...states].slice(-3).reverse() : [];

  return (
    <div className="space-y-6">
      {/* Top & Lowest Performing States Strip */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-white/[0.08] bg-[#292D36] p-5 shadow-[0_8px_24px_-8px_rgba(0,0,0,0.45)]">
          <div className="flex items-center justify-between pb-3">
            <div>
              <h3 className="text-base font-bold text-[#F2F1F5]">Top-Performing States</h3>
              <p className="text-xs text-[#A6A8B2]">Highest completed (delivered) revenue markets</p>
            </div>
            <ArrowUpRight className="h-5 w-5 text-[#83B8B0]" />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {topStates.map((st, idx) => (
              <button
                key={st.state}
                type="button"
                onClick={() => onToggleStateFilter(st.state)}
                className={`rounded-lg border p-3 text-left transition-all duration-150 ${
                  selectedStates.includes(st.state)
                    ? 'border-[#D5BC87]/70 bg-[#D5BC87]/12'
                    : 'border-white/[0.07] bg-[#20232B] hover:border-[#83B8B0]/45'
                }`}
              >
                <p className="text-[11px] font-semibold text-[#83B8B0]">Rank #{idx + 1}</p>
                <p className="mt-0.5 truncate text-sm font-bold text-[#F2F1F5]">{st.state}</p>
                <p className="mt-2 text-base font-bold text-[#F2F1F5] tabular-nums">
                  {formatINRCompact(st.deliveredSales)}
                </p>
                <p className="text-[11px] text-[#83B8B0] tabular-nums">
                  Delivered Profit: {formatINRCompact(st.deliveredProfit)}
                </p>
                <p className="text-[11px] text-[#A6A8B2] tabular-nums">
                  {formatNumber(st.orders)} orders ({formatPct(st.shareOfSalesPct, 1)})
                </p>
              </button>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-white/[0.08] bg-[#292D36] p-5 shadow-[0_8px_24px_-8px_rgba(0,0,0,0.45)]">
          <div className="flex items-center justify-between pb-3">
            <div>
              <h3 className="text-base font-bold text-[#F2F1F5]">Lowest-Performing Active States</h3>
              <p className="text-xs text-[#A6A8B2]">Markets with growth headroom among active states</p>
            </div>
            <ArrowDownRight className="h-5 w-5 text-[#D5BC87]" />
          </div>
          {lowestStates.length > 0 ? (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {lowestStates.map((st, idx) => (
                <button
                  key={st.state}
                  type="button"
                  onClick={() => onToggleStateFilter(st.state)}
                  className={`rounded-lg border p-3 text-left transition-all duration-150 ${
                    selectedStates.includes(st.state)
                      ? 'border-[#D5BC87]/70 bg-[#D5BC87]/12'
                      : 'border-white/[0.07] bg-[#20232B] hover:border-[#D5BC87]/45'
                  }`}
                >
                  <p className="text-[11px] font-semibold text-[#D5BC87]">
                    Rank #{states.length - idx}
                  </p>
                  <p className="mt-0.5 truncate text-sm font-bold text-[#F2F1F5]">{st.state}</p>
                  <p className="mt-2 text-base font-bold text-[#F2F1F5] tabular-nums">
                    {formatINRCompact(st.deliveredSales)}
                  </p>
                  <p className="text-[11px] text-[#83B8B0] tabular-nums">
                    Delivered Profit: {formatINRCompact(st.deliveredProfit)}
                  </p>
                  <p className="text-[11px] text-[#A6A8B2] tabular-nums">
                    {formatNumber(st.orders)} orders ({formatPct(st.shareOfSalesPct, 1)})
                  </p>
                </button>
              ))}
            </div>
          ) : (
            <p className="py-6 text-xs text-[#A6A8B2]">
              Select multiple states or clear the state filter to compare top and lowest markets.
            </p>
          )}
        </div>
      </div>

      {/* Interactive India Map + State Sales & Profit Bar Chart */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-5">
        <div className="rounded-xl border border-white/[0.08] bg-[#292D36] p-5 shadow-[0_8px_24px_-8px_rgba(0,0,0,0.45)] xl:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3">
            <div>
              <h3 className="text-base font-bold text-[#F2F1F5]">Interactive India Map</h3>
              <p className="text-xs text-[#A6A8B2]">
                {states.length} active {states.length === 1 ? 'state' : 'states'} in current view
              </p>
            </div>
            <div className="flex items-center gap-1 rounded-lg border border-white/[0.08] bg-[#20232B] p-1">
              {(
                [
                  { id: 'deliveredSales', label: 'Sales' },
                  { id: 'deliveredProfit', label: 'Profit' },
                  { id: 'orders', label: 'Orders' },
                ] as const
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setMapMetric(m.id)}
                  className={`rounded-md px-2 py-1 text-[11px] font-semibold transition-all duration-150 ${
                    mapMetric === m.id
                      ? 'border border-[#B8A6D9]/45 bg-[#B8A6D9]/22 text-[#F2F1F5]'
                      : 'border border-transparent text-[#A6A8B2] hover:text-[#F2F1F5]'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          <IndiaMapSvg
            states={states}
            metric={mapMetric}
            selectedStates={selectedStates}
            onToggleState={onToggleStateFilter}
          />
        </div>

        <div className="rounded-xl border border-white/[0.08] bg-[#292D36] p-5 shadow-[0_8px_24px_-8px_rgba(0,0,0,0.45)] xl:col-span-3">
          <div className="pb-4">
            <h3 className="text-base font-bold text-[#F2F1F5]">State-wise Sales &amp; Profit</h3>
            <p className="text-xs text-[#A6A8B2]">
              Completed (Delivered) sales and delivered net profit across Indian states
            </p>
          </div>
          <div className="h-[440px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={states}
                layout="vertical"
                margin={{ top: 4, right: 20, left: 10, bottom: 4 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="rgba(255,255,255,0.07)"
                  horizontal={false}
                />
                <XAxis
                  type="number"
                  tickFormatter={(v) => formatINRCompact(Number(v))}
                  tick={{ fontSize: 11, fill: '#A6A8B2' }}
                  axisLine={{ stroke: 'rgba(255,255,255,0.12)' }}
                  tickLine={false}
                />
                <YAxis
                  type="category"
                  dataKey="state"
                  width={110}
                  tick={{ fontSize: 11, fill: '#E5E4EC' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={DARK_TOOLTIP_STYLE}
                  itemStyle={{ color: '#F2F1F5' }}
                  labelStyle={{ color: '#D5BC87', fontWeight: 600 }}
                  cursor={{ fill: 'rgba(255,255,255,0.04)' }}
                  formatter={(val, name) => [formatINR(Number(val ?? 0), true), String(name)]}
                />
                <Legend wrapperStyle={{ fontSize: '12px', color: '#A6A8B2' }} />
                <Bar
                  dataKey="deliveredSales"
                  name="Delivered Sales"
                  fill="#B8A6D9"
                  radius={[0, 4, 4, 0]}
                  barSize={14}
                />
                <Bar
                  dataKey="deliveredProfit"
                  name="Delivered Profit"
                  fill="#83B8B0"
                  radius={[0, 4, 4, 0]}
                  barSize={14}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* State Performance Table */}
      <div className="rounded-xl border border-white/[0.08] bg-[#292D36] p-5 shadow-[0_8px_24px_-8px_rgba(0,0,0,0.45)]">
        <h3 className="pb-3 text-base font-bold text-[#F2F1F5]">State-wise Business Metrics</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-white/[0.08] text-[10px] font-semibold uppercase tracking-[0.12em] text-[#A6A8B2]">
                <th className="py-2.5 pr-4">State</th>
                <th className="py-2.5 px-3 text-right">Delivered Sales</th>
                <th className="py-2.5 px-3 text-right">Sales Share %</th>
                <th className="py-2.5 px-3 text-right">Delivered Profit</th>
                <th className="py-2.5 px-3 text-right">Margin %</th>
                <th className="py-2.5 px-3 text-right">Total Orders</th>
                <th className="py-2.5 px-3 text-right">Active Units</th>
                <th className="py-2.5 pl-3 text-right">Returned + Cancelled</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.05] tabular-nums">
              {states.map((s) => (
                <tr key={s.state} className="transition-colors hover:bg-white/[0.03]">
                  <td className="py-2.5 pr-4 font-semibold text-[#F2F1F5]">{s.state}</td>
                  <td className="py-2.5 px-3 text-right font-medium text-[#F2F1F5]">
                    {formatINR(s.deliveredSales)}
                  </td>
                  <td className="py-2.5 px-3 text-right text-[#A6A8B2]">
                    {formatPct(s.shareOfSalesPct, 2)}
                  </td>
                  <td className="py-2.5 px-3 text-right font-semibold text-[#83B8B0]">
                    {formatINR(s.deliveredProfit)}
                  </td>
                  <td className="py-2.5 px-3 text-right text-[#F2F1F5]">
                    {formatPct(s.deliveredMarginPct, 2)}
                  </td>
                  <td className="py-2.5 px-3 text-right text-[#F2F1F5]">
                    {formatNumber(s.orders)}
                  </td>
                  <td className="py-2.5 px-3 text-right text-[#A6A8B2]">
                    {formatNumber(s.units)}
                  </td>
                  <td className="py-2.5 pl-3 text-right text-[#D9A6A6]">
                    {formatNumber(s.returnedOrders + s.cancelledOrders)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
