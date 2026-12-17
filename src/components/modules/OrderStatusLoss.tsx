import React from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AlertTriangle, CheckCircle2, RotateCcw, Truck, XCircle } from 'lucide-react';
import type { DashboardAnalytics } from '../../types/sales';
import { formatINR, formatINRCompact, formatNumber, formatPct } from '../../utils/formatters';
import { EmptyDatasetCard } from '../EmptyDatasetCard';
import { KpiCard } from '../KpiCard';

interface OrderStatusLossProps {
  hasDataset: boolean;
  analytics: DashboardAnalytics;
  onUploadClick: () => void;
  onDropFile: (file: File) => void;
}

const STATUS_COLORS: Record<string, string> = {
  Delivered: '#83B8B0',
  Shipped: '#B8A6D9',
  Returned: '#D5BC87',
  Cancelled: '#D9A6A6',
};

const DARK_TOOLTIP_STYLE = {
  backgroundColor: '#20232B',
  borderColor: 'rgba(255,255,255,0.14)',
  borderRadius: '8px',
  fontSize: '12px',
  color: '#F2F1F5',
  boxShadow: '0 12px 24px -8px rgba(0,0,0,0.65)',
};

export const OrderStatusLoss: React.FC<OrderStatusLossProps> = ({
  hasDataset,
  analytics,
  onUploadClick,
  onDropFile,
}) => {
  const { kpis, statusDistribution, categories } = analytics;

  return (
    <div className="space-y-6">
      {/* KPI Strip — shows dashes (—) until a dataset is loaded */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6">
        <KpiCard
          label="Delivered Orders"
          value={hasDataset ? formatNumber(kpis.deliveredOrders) : '—'}
          secondaryLine={hasDataset ? `${formatPct(kpis.fulfillmentSuccessRatePct, 2)} of total` : '—'}
          tertiaryLine={hasDataset ? `Sales: ${formatINRCompact(kpis.deliveredSales)}` : 'No dataset loaded'}
          icon={CheckCircle2}
          tone="teal"
        />
        <KpiCard
          label="Shipped Orders"
          value={hasDataset ? formatNumber(kpis.shippedOrders) : '—'}
          secondaryLine={
            hasDataset
              ? `${formatPct(kpis.totalOrders > 0 ? (kpis.shippedOrders / kpis.totalOrders) * 100 : 0, 2)} in transit`
              : '—'
          }
          tertiaryLine={hasDataset ? `Value: ${formatINRCompact(kpis.shippedSales)}` : 'No dataset loaded'}
          icon={Truck}
          tone="lavender"
        />
        <KpiCard
          label="Cancelled Orders"
          value={hasDataset ? formatNumber(kpis.cancelledOrders) : '—'}
          secondaryLine={hasDataset ? `Lost Value: ${formatINRCompact(kpis.cancelledSales)}` : '—'}
          tertiaryLine={hasDataset ? 'Profit Impact: ₹0 realized' : 'No dataset loaded'}
          icon={XCircle}
          tone="rose"
        />
        <KpiCard
          label="Returned Orders"
          value={hasDataset ? formatNumber(kpis.returnedOrders) : '—'}
          secondaryLine={hasDataset ? `Returned Value: ${formatINRCompact(kpis.returnedSales)}` : '—'}
          tertiaryLine={hasDataset ? 'Profit Impact: ₹0 realized' : 'No dataset loaded'}
          icon={RotateCcw}
          tone="gold"
        />
        <KpiCard
          label="Return Rate %"
          value={hasDataset ? formatPct(kpis.returnRatePct, 2) : '—'}
          secondaryLine={
            hasDataset
              ? `${formatNumber(kpis.returnedOrders)} / ${formatNumber(kpis.totalOrders)} orders`
              : '—'
          }
          tertiaryLine={hasDataset ? 'Returned / Total Orders' : 'No dataset loaded'}
          icon={AlertTriangle}
          tone="periwinkle"
        />
        <KpiCard
          label="Cancellation Rate %"
          value={hasDataset ? formatPct(kpis.cancellationRatePct, 2) : '—'}
          secondaryLine={
            hasDataset
              ? `${formatNumber(kpis.cancelledOrders)} / ${formatNumber(kpis.totalOrders)} orders`
              : '—'
          }
          tertiaryLine={
            hasDataset ? `Combined Loss: ${formatINRCompact(kpis.lostSales)}` : 'No dataset loaded'
          }
          icon={XCircle}
          tone="sage"
        />
      </div>

      {!hasDataset ? (
        <EmptyDatasetCard
          moduleName="Order Status & Revenue Loss"
          description="Upload your Amazon India dataset to track delivered orders, in-transit shipments, return rates, cancellation rates, and category-level revenue leakage."
          onUploadClick={onUploadClick}
          onDropFile={onDropFile}
        />
      ) : (
        <>

      {/* Accounting Disclosure */}
      <div className="rounded-xl border border-white/[0.08] bg-[#292D36] px-4 py-3 text-xs text-[#A6A8B2] shadow-[0_8px_24px_-8px_rgba(0,0,0,0.45)]">
        <span className="font-semibold text-[#D5BC87]">Dataset Accounting Treatment: </span>
        In the uploaded records, Cancelled and Returned orders retain their gross{' '}
        <span className="font-mono text-[#F2F1F5]">Total_Sales_INR</span> value while recording{' '}
        <span className="font-mono font-semibold text-[#F2F1F5]">Profit_INR = ₹0.00</span>. Sapphire
        IQ isolates these{' '}
        <span className="font-mono font-semibold text-[#D9A6A6] tabular-nums">
          {formatINR(kpis.lostSales, true)}
        </span>{' '}
        as unrealized/lost order value and never counts them as completed revenue.
      </div>

      {/* Distribution & Category Returns/Cancellations Charts */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-white/[0.08] bg-[#292D36] p-5 shadow-[0_8px_24px_-8px_rgba(0,0,0,0.45)] transition-colors duration-200 hover:border-white/[0.13]">
          <div className="pb-4">
            <h3 className="text-base font-bold text-[#F2F1F5]">Order Status Distribution</h3>
            <p className="text-xs text-[#A6A8B2]">
              Share of unique Order IDs across fulfillment outcomes
            </p>
          </div>
          <div className="grid grid-cols-1 items-center gap-4 sm:grid-cols-2">
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={statusDistribution}
                    dataKey="orders"
                    nameKey="status"
                    innerRadius={55}
                    outerRadius={88}
                    paddingAngle={2.5}
                    stroke="#292D36"
                    strokeWidth={2}
                  >
                    {statusDistribution.map((entry) => (
                      <Cell
                        key={entry.status}
                        fill={STATUS_COLORS[entry.status] || '#A6A8B2'}
                      />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={DARK_TOOLTIP_STYLE}
                    itemStyle={{ color: '#F2F1F5' }}
                    labelStyle={{ color: '#D5BC87', fontWeight: 600 }}
                    formatter={(val, name) => [formatNumber(Number(val ?? 0)), String(name)]}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="space-y-2.5">
              {statusDistribution.map((st) => (
                <div
                  key={st.status}
                  className="flex items-center justify-between rounded-lg border border-white/[0.07] bg-[#20232B] px-3 py-2 text-xs transition-colors hover:border-white/[0.14]"
                >
                  <div className="flex items-center gap-2">
                    <span
                      className="h-2.5 w-2.5 rounded-sm"
                      style={{ backgroundColor: STATUS_COLORS[st.status] || '#A6A8B2' }}
                    />
                    <span className="font-semibold text-[#F2F1F5]">{st.status}</span>
                  </div>
                  <div className="text-right tabular-nums">
                    <p className="font-bold text-[#F2F1F5]">{formatNumber(st.orders)}</p>
                    <p className="text-[11px] text-[#A6A8B2]">{formatPct(st.sharePct, 2)}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Category-wise Returns & Cancellations */}
        <div className="rounded-xl border border-white/[0.08] bg-[#292D36] p-5 shadow-[0_8px_24px_-8px_rgba(0,0,0,0.45)] transition-colors duration-200 hover:border-white/[0.13]">
          <div className="pb-4">
            <h3 className="text-base font-bold text-[#F2F1F5]">
              Category-wise Returns &amp; Cancellations
            </h3>
            <p className="text-xs text-[#A6A8B2]">
              Order volume lost by category (Returned vs. Cancelled)
            </p>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={categories} margin={{ top: 8, right: 12, left: 0, bottom: 18 }}>
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="rgba(255,255,255,0.07)"
                  vertical={false}
                />
                <XAxis
                  dataKey="category"
                  tick={{ fontSize: 11, fill: '#A6A8B2' }}
                  axisLine={{ stroke: 'rgba(255,255,255,0.12)' }}
                  tickLine={false}
                  interval={0}
                  angle={-12}
                  textAnchor="end"
                  height={48}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: '#A6A8B2' }}
                  axisLine={false}
                  tickLine={false}
                  width={40}
                />
                <Tooltip
                  contentStyle={DARK_TOOLTIP_STYLE}
                  itemStyle={{ color: '#F2F1F5' }}
                  labelStyle={{ color: '#D5BC87', fontWeight: 600 }}
                  cursor={{ fill: 'rgba(255,255,255,0.04)' }}
                  formatter={(val, name) => [formatNumber(Number(val ?? 0)), String(name)]}
                />
                <Legend wrapperStyle={{ fontSize: '12px', color: '#A6A8B2' }} />
                <Bar
                  dataKey="returnedOrders"
                  name="Returned Orders"
                  fill="#D5BC87"
                  radius={[4, 4, 0, 0]}
                />
                <Bar
                  dataKey="cancelledOrders"
                  name="Cancelled Orders"
                  fill="#D9A6A6"
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Detailed Category Loss Matrix */}
      <div className="rounded-xl border border-white/[0.08] bg-[#292D36] p-5 shadow-[0_8px_24px_-8px_rgba(0,0,0,0.45)]">
        <h3 className="pb-3 text-base font-bold text-[#F2F1F5]">
          Category Revenue Loss &amp; Fulfillment Reliability
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-white/[0.08] text-[10px] font-semibold uppercase tracking-[0.12em] text-[#A6A8B2]">
                <th className="py-2.5 pr-4">Category</th>
                <th className="py-2.5 px-3 text-right">Total Orders</th>
                <th className="py-2.5 px-3 text-right">Delivered</th>
                <th className="py-2.5 px-3 text-right">Shipped</th>
                <th className="py-2.5 px-3 text-right">Returned</th>
                <th className="py-2.5 px-3 text-right">Return Rate %</th>
                <th className="py-2.5 px-3 text-right">Cancelled</th>
                <th className="py-2.5 px-3 text-right">Cancel Rate %</th>
                <th className="py-2.5 pl-3 text-right">Unrealized Order Value</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.05] tabular-nums">
              {categories.map((c) => (
                <tr key={c.category} className="transition-colors hover:bg-white/[0.03]">
                  <td className="py-2.5 pr-4 font-semibold text-[#F2F1F5]">{c.category}</td>
                  <td className="py-2.5 px-3 text-right text-[#F2F1F5]">
                    {formatNumber(c.orders)}
                  </td>
                  <td className="py-2.5 px-3 text-right font-medium text-[#83B8B0]">
                    {formatNumber(c.deliveredOrders)}
                  </td>
                  <td className="py-2.5 px-3 text-right text-[#B8A6D9]">
                    {formatNumber(c.shippedOrders)}
                  </td>
                  <td className="py-2.5 px-3 text-right font-medium text-[#D5BC87]">
                    {formatNumber(c.returnedOrders)}
                  </td>
                  <td className="py-2.5 px-3 text-right text-[#A6A8B2]">
                    {formatPct(c.returnRatePct, 2)}
                  </td>
                  <td className="py-2.5 px-3 text-right font-medium text-[#D9A6A6]">
                    {formatNumber(c.cancelledOrders)}
                  </td>
                  <td className="py-2.5 px-3 text-right text-[#A6A8B2]">
                    {formatPct(c.cancellationRatePct, 2)}
                  </td>
                  <td className="py-2.5 pl-3 text-right font-semibold text-[#D9A6A6]">
                    {formatINR(c.lostValue)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
        </>
      )}
    </div>
  );
};
