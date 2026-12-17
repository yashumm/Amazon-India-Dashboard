import React, { useState } from 'react';
import {
  Area,
  Bar,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  IndianRupee,
  Layers,
  Percent,
  ShoppingBag,
  ShoppingCart,
  TrendingUp,
} from 'lucide-react';
import type { DashboardAnalytics } from '../../types/sales';
import { formatINR, formatINRCompact, formatNumber, formatPct } from '../../utils/formatters';
import { EmptyDatasetCard } from '../EmptyDatasetCard';
import { KpiCard } from '../KpiCard';

interface ExecutiveOverviewProps {
  hasDataset: boolean;
  analytics: DashboardAnalytics;
  onNavigateModule: (module: 'categories' | 'orders' | 'geography') => void;
  onUploadClick: () => void;
  onDropFile: (file: File) => void;
}

type TrendScope = 'delivered' | 'active' | 'gross';

const DARK_TOOLTIP_STYLE = {
  backgroundColor: '#20232B',
  borderColor: 'rgba(255,255,255,0.14)',
  borderRadius: '8px',
  fontSize: '12px',
  color: '#F2F1F5',
  boxShadow: '0 12px 24px -8px rgba(0,0,0,0.65)',
};

export const ExecutiveOverview: React.FC<ExecutiveOverviewProps> = ({
  hasDataset,
  analytics,
  onNavigateModule,
  onUploadClick,
  onDropFile,
}) => {
  const [trendScope, setTrendScope] = useState<TrendScope>('delivered');
  const { kpis, monthly, categories, states, statusDistribution } = analytics;

  const chartData = monthly.map((m) => ({
    label: m.label,
    yearMonth: m.yearMonth,
    sales:
      trendScope === 'delivered'
        ? m.deliveredSales
        : trendScope === 'active'
          ? m.activeSales
          : m.grossSales,
    profit: trendScope === 'delivered' ? m.deliveredProfit : m.profit,
    orders: m.orders,
    marginPct: Number(m.profitMarginPct.toFixed(2)),
  }));

  return (
    <div className="space-y-6">
      {/* KPI Row — shows dashes (—) until a valid dataset is uploaded */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6">
        <KpiCard
          label="Completed Sales (Delivered)"
          value={hasDataset ? formatINRCompact(kpis.deliveredSales) : '—'}
          secondaryLine={hasDataset ? `Exact: ${formatINR(kpis.deliveredSales)}` : '—'}
          tertiaryLine={
            hasDataset
              ? `Active: ${formatINRCompact(kpis.activeSales)} · Gross: ${formatINRCompact(kpis.grossRecordedSales)}`
              : 'No dataset loaded'
          }
          icon={IndianRupee}
          tone="gold"
        />
        <KpiCard
          label="Total Realized Profit"
          value={hasDataset ? formatINRCompact(kpis.realizedProfit) : '—'}
          secondaryLine={hasDataset ? `Delivered Profit: ${formatINRCompact(kpis.deliveredProfit)}` : '—'}
          tertiaryLine={
            hasDataset
              ? `Shipped: ${formatINRCompact(kpis.shippedProfit)} (Can/Ret: ₹0)`
              : 'No dataset loaded'
          }
          icon={TrendingUp}
          tone="teal"
        />
        <KpiCard
          label="Total Orders"
          value={hasDataset ? formatNumber(kpis.totalOrders) : '—'}
          secondaryLine={
            hasDataset
              ? `Delivered: ${formatNumber(kpis.deliveredOrders)} (${formatPct(kpis.fulfillmentSuccessRatePct, 1)})`
              : '—'
          }
          tertiaryLine={
            hasDataset
              ? `Lost (Ret+Can): ${formatNumber(kpis.returnedOrders + kpis.cancelledOrders)}`
              : 'No dataset loaded'
          }
          icon={ShoppingBag}
          tone="lavender"
        />
        <KpiCard
          label="Active Units Sold"
          value={hasDataset ? formatNumber(kpis.activeUnits) : '—'}
          secondaryLine={hasDataset ? `Delivered Units: ${formatNumber(kpis.deliveredUnits)}` : '—'}
          tertiaryLine={
            hasDataset ? `Gross Recorded: ${formatNumber(kpis.grossUnits)} units` : 'No dataset loaded'
          }
          icon={Layers}
          tone="rose"
        />
        <KpiCard
          label="Avg Order Value (Delivered)"
          value={hasDataset ? formatINR(kpis.aovDelivered, false) : '—'}
          secondaryLine={hasDataset ? `Active AOV: ${formatINR(kpis.aovActive, false)}` : '—'}
          tertiaryLine={
            hasDataset ? `Avg Discount: ${formatPct(kpis.avgDiscountPct, 1)}` : 'No dataset loaded'
          }
          icon={ShoppingCart}
          tone="periwinkle"
        />
        <KpiCard
          label="Profit Margin % (Delivered)"
          value={hasDataset ? formatPct(kpis.profitMarginDeliveredPct, 2) : '—'}
          secondaryLine={
            hasDataset ? `Active Margin: ${formatPct(kpis.profitMarginActivePct, 2)}` : '—'
          }
          tertiaryLine={
            hasDataset ? `Return Rate: ${formatPct(kpis.returnRatePct, 2)}` : 'No dataset loaded'
          }
          icon={Percent}
          tone="sage"
        />
      </div>

      {!hasDataset ? (
        <EmptyDatasetCard
          moduleName="Executive Overview"
          description="Upload your Amazon India Excel or CSV sales workbook to calculate completed sales, realized profit, order volume, AOV, profit margin, and chronological monthly trends."
          onUploadClick={onUploadClick}
          onDropFile={onDropFile}
        />
      ) : (
        <>

      {/* Revenue Accounting Clarification Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/[0.08] bg-[#292D36] px-4 py-3 text-xs text-[#A6A8B2] shadow-[0_8px_24px_-8px_rgba(0,0,0,0.45)]">
        <div>
          <span className="font-semibold text-[#D5BC87]">Revenue Distinction: </span>
          <span>
            Headline Sales count only <strong className="text-[#F2F1F5]">Delivered</strong> orders (
            <span className="font-mono text-[#F2F1F5] tabular-nums">
              {formatINR(kpis.deliveredSales)}
            </span>
            ). Cancelled ({formatNumber(kpis.cancelledOrders)}) and Returned (
            {formatNumber(kpis.returnedOrders)}) orders total{' '}
            <span className="font-mono font-semibold text-[#D9A6A6] tabular-nums">
              {formatINRCompact(kpis.lostSales)}
            </span>{' '}
            with ₹0 realized profit and are excluded from completed sales.
          </span>
        </div>
        <button
          type="button"
          onClick={() => onNavigateModule('orders')}
          className="font-semibold text-[#D5BC87] underline decoration-[#D5BC87]/60 decoration-1 underline-offset-4 transition-colors hover:text-[#F2F1F5] whitespace-nowrap shrink-0"
        >
          Inspect Loss Breakdown
        </button>
      </div>

      {/* Monthly Sales & Profit Trend Chart */}
      <div className="rounded-xl border border-white/[0.08] bg-[#292D36] p-5 shadow-[0_8px_24px_-8px_rgba(0,0,0,0.45)] transition-colors duration-200 hover:border-white/[0.13]">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4">
          <div>
            <h3 className="text-base font-bold text-[#F2F1F5]">Monthly Sales &amp; Profit Trend</h3>
            <p className="text-xs text-[#A6A8B2]">
              Chronological monthly performance across {monthly.length} active months
            </p>
          </div>
          <div className="flex items-center gap-1 rounded-lg border border-white/[0.08] bg-[#20232B] p-1">
            {(
              [
                { id: 'delivered', label: 'Delivered Only' },
                { id: 'active', label: 'Delivered + Shipped' },
                { id: 'gross', label: 'Gross Recorded' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setTrendScope(tab.id)}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition-all duration-150 whitespace-nowrap ${
                  trendScope === tab.id
                    ? 'bg-[#B8A6D9]/22 font-semibold text-[#F2F1F5] border border-[#B8A6D9]/45'
                    : 'border border-transparent text-[#A6A8B2] hover:text-[#F2F1F5]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="h-80 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={chartData} margin={{ top: 10, right: 16, left: 8, bottom: 5 }}>
              <defs>
                <linearGradient id="salesFillGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#B8A6D9" stopOpacity={0.28} />
                  <stop offset="95%" stopColor="#B8A6D9" stopOpacity={0.0} />
                </linearGradient>
              </defs>
              <CartesianGrid
                strokeDasharray="3 3"
                stroke="rgba(255,255,255,0.07)"
                vertical={false}
              />
              <XAxis
                dataKey="label"
                tick={{ fontSize: 11, fill: '#A6A8B2' }}
                axisLine={{ stroke: 'rgba(255,255,255,0.12)' }}
                tickLine={false}
              />
              <YAxis
                yAxisId="inr"
                tickFormatter={(v) => formatINRCompact(Number(v))}
                tick={{ fontSize: 11, fill: '#A6A8B2' }}
                axisLine={false}
                tickLine={false}
                width={72}
              />
              <YAxis
                yAxisId="orders"
                orientation="right"
                tick={{ fontSize: 11, fill: '#888C99' }}
                axisLine={false}
                tickLine={false}
                width={45}
              />
              <Tooltip
                contentStyle={DARK_TOOLTIP_STYLE}
                itemStyle={{ color: '#F2F1F5' }}
                labelStyle={{ color: '#D5BC87', fontWeight: 600, marginBottom: '2px' }}
                cursor={{ fill: 'rgba(255,255,255,0.04)' }}
                formatter={(value, name) => {
                  const num = Number(value ?? 0);
                  if (name === 'Orders') return [formatNumber(num), name];
                  return [formatINR(num, true), String(name)];
                }}
              />
              <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '8px', color: '#A6A8B2' }} />
              <Area
                yAxisId="inr"
                type="monotone"
                dataKey="sales"
                name="Sales (INR)"
                stroke="#B8A6D9"
                strokeWidth={2.25}
                fill="url(#salesFillGradient)"
              />
              <Line
                yAxisId="inr"
                type="monotone"
                dataKey="profit"
                name="Profit (INR)"
                stroke="#83B8B0"
                strokeWidth={2.25}
                dot={{ r: 2.5, fill: '#83B8B0', strokeWidth: 0 }}
                activeDot={{ r: 5, fill: '#83B8B0', stroke: '#17191F', strokeWidth: 2 }}
              />
              <Bar
                yAxisId="orders"
                dataKey="orders"
                name="Orders"
                fill="#D5BC87"
                opacity={0.28}
                barSize={12}
                radius={[3, 3, 0, 0]}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Business Performance Summary Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Order Status Accounting Summary */}
        <div className="rounded-xl border border-white/[0.08] bg-[#292D36] p-5 shadow-[0_8px_24px_-8px_rgba(0,0,0,0.45)] transition-colors duration-200 hover:border-white/[0.13]">
          <div className="flex items-center justify-between pb-3">
            <div>
              <h3 className="text-base font-bold text-[#F2F1F5]">Business Performance Summary</h3>
              <p className="text-xs text-[#A6A8B2]">
                Order reconciliation across fulfillment lifecycle
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigateModule('orders')}
              className="text-xs font-semibold text-[#D5BC87] transition-colors hover:text-[#F2F1F5]"
            >
              View Details
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-white/[0.08] text-[10px] font-semibold uppercase tracking-[0.12em] text-[#A6A8B2]">
                  <th className="py-2.5 pr-3">Status</th>
                  <th className="py-2.5 px-3 text-right">Orders</th>
                  <th className="py-2.5 px-3 text-right">Share</th>
                  <th className="py-2.5 px-3 text-right">Order Value</th>
                  <th className="py-2.5 pl-3 text-right">Profit</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.05] tabular-nums">
                {statusDistribution.map((row) => (
                  <tr key={row.status} className="transition-colors hover:bg-white/[0.03]">
                    <td className="py-2.5 pr-3 font-semibold text-[#F2F1F5]">{row.status}</td>
                    <td className="py-2.5 px-3 text-right text-[#F2F1F5]">
                      {formatNumber(row.orders)}
                    </td>
                    <td className="py-2.5 px-3 text-right text-[#A6A8B2]">
                      {formatPct(row.sharePct, 2)}
                    </td>
                    <td className="py-2.5 px-3 text-right font-medium text-[#F2F1F5]">
                      {formatINRCompact(row.salesValue)}
                    </td>
                    <td
                      className={`py-2.5 pl-3 text-right font-semibold ${
                        row.profitValue > 0 ? 'text-[#83B8B0]' : 'text-[#A6A8B2]/50'
                      }`}
                    >
                      {formatINRCompact(row.profitValue)}
                    </td>
                  </tr>
                ))}
                <tr className="border-t border-white/[0.12] bg-[#20232B] font-bold text-[#D5BC87]">
                  <td className="py-2.5 pr-3 pl-2 rounded-l-md">Gross Recorded Total</td>
                  <td className="py-2.5 px-3 text-right">{formatNumber(kpis.totalOrders)}</td>
                  <td className="py-2.5 px-3 text-right">100.00%</td>
                  <td className="py-2.5 px-3 text-right">
                    {formatINRCompact(kpis.grossRecordedSales)}
                  </td>
                  <td className="py-2.5 pl-3 pr-2 text-right rounded-r-md">
                    {formatINRCompact(kpis.grossProfit)}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        {/* Category & Top State Snapshot */}
        <div className="rounded-xl border border-white/[0.08] bg-[#292D36] p-5 shadow-[0_8px_24px_-8px_rgba(0,0,0,0.45)] transition-colors duration-200 hover:border-white/[0.13]">
          <div className="flex items-center justify-between pb-3">
            <div>
              <h3 className="text-base font-bold text-[#F2F1F5]">Category &amp; Regional Leaders</h3>
              <p className="text-xs text-[#A6A8B2]">Top revenue drivers in current filter selection</p>
            </div>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => onNavigateModule('categories')}
                className="text-xs font-semibold text-[#B8A6D9] transition-colors hover:text-[#F2F1F5]"
              >
                Categories
              </button>
              <button
                type="button"
                onClick={() => onNavigateModule('geography')}
                className="text-xs font-semibold text-[#83B8B0] transition-colors hover:text-[#F2F1F5]"
              >
                States
              </button>
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <p className="mb-2.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#A6A8B2]">
                Top Categories (Delivered Sales)
              </p>
              <div className="space-y-2.5">
                {categories.slice(0, 5).map((cat, idx) => {
                  const pct =
                    kpis.deliveredSales > 0 ? (cat.deliveredSales / kpis.deliveredSales) * 100 : 0;
                  const barColors = ['#B8A6D9', '#83B8B0', '#D5BC87', '#D9A6A6', '#9FB1D4'];
                  return (
                    <div key={cat.category} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-[#F2F1F5]">{cat.category}</span>
                        <span className="font-mono font-semibold text-[#A6A8B2] tabular-nums">
                          {formatINRCompact(cat.deliveredSales)} ({formatPct(pct, 1)})
                        </span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#20232B]">
                        <div
                          className="h-full rounded-full transition-all duration-300"
                          style={{
                            width: `${Math.min(100, Math.max(2, pct))}%`,
                            backgroundColor: barColors[idx % barColors.length],
                          }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="border-t border-white/[0.07] pt-3.5">
              <p className="mb-2.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#A6A8B2]">
                Top 3 States (Delivered Sales)
              </p>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                {states.slice(0, 3).map((st, idx) => (
                  <div
                    key={st.state}
                    className="rounded-lg border border-white/[0.07] bg-[#20232B] p-3 transition-colors hover:border-[#D5BC87]/35"
                  >
                    <p className="text-[11px] font-semibold text-[#D5BC87]">
                      #{idx + 1} {st.state}
                    </p>
                    <p className="mt-0.5 text-sm font-bold text-[#F2F1F5] tabular-nums">
                      {formatINRCompact(st.deliveredSales)}
                    </p>
                    <p className="text-[11px] text-[#A6A8B2] tabular-nums">
                      {formatNumber(st.orders)} orders
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
        </>
      )}
    </div>
  );
};
