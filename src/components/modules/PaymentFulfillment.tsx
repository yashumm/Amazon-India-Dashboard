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
import type { DashboardAnalytics } from '../../types/sales';
import { formatINR, formatINRCompact, formatNumber, formatPct } from '../../utils/formatters';
import { EmptyDatasetCard } from '../EmptyDatasetCard';

interface PaymentFulfillmentProps {
  hasDataset: boolean;
  analytics: DashboardAnalytics;
  onUploadClick: () => void;
  onDropFile: (file: File) => void;
}

const FULFILLMENT_COLORS = ['#B8A6D9', '#83B8B0', '#D5BC87', '#D9A6A6'];

const DARK_TOOLTIP_STYLE = {
  backgroundColor: '#20232B',
  borderColor: 'rgba(255,255,255,0.14)',
  borderRadius: '8px',
  fontSize: '12px',
  color: '#F2F1F5',
  boxShadow: '0 12px 24px -8px rgba(0,0,0,0.65)',
};

export const PaymentFulfillment: React.FC<PaymentFulfillmentProps> = ({
  hasDataset,
  analytics,
  onUploadClick,
  onDropFile,
}) => {
  if (!hasDataset) {
    return (
      <EmptyDatasetCard
        moduleName="Payment & Fulfilment Analysis"
        description="Upload your Amazon India dataset to compare sales, profit, and order volume across UPI, Credit/Debit Cards, COD, and FBA / Seller Flex / Merchant fulfilment channels."
        onUploadClick={onUploadClick}
        onDropFile={onDropFile}
      />
    );
  }

  const { payments, fulfillments } = analytics;

  return (
    <div className="space-y-6">
      {/* Payment Method Section */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-white/[0.08] bg-[#292D36] p-5 shadow-[0_8px_24px_-8px_rgba(0,0,0,0.45)] transition-colors duration-200 hover:border-white/[0.13]">
          <div className="pb-4">
            <h3 className="text-base font-bold text-[#F2F1F5]">
              Sales &amp; Profit by Payment Method
            </h3>
            <p className="text-xs text-[#A6A8B2]">
              Completed (Delivered) revenue and delivered profit per payment channel
            </p>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={payments} margin={{ top: 8, right: 12, left: 4, bottom: 20 }}>
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="rgba(255,255,255,0.07)"
                  vertical={false}
                />
                <XAxis
                  dataKey="paymentMethod"
                  tick={{ fontSize: 11, fill: '#A6A8B2' }}
                  axisLine={{ stroke: 'rgba(255,255,255,0.12)' }}
                  tickLine={false}
                  interval={0}
                  angle={-12}
                  textAnchor="end"
                  height={50}
                />
                <YAxis
                  tickFormatter={(v) => formatINRCompact(Number(v))}
                  tick={{ fontSize: 11, fill: '#A6A8B2' }}
                  axisLine={false}
                  tickLine={false}
                  width={68}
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
                  radius={[4, 4, 0, 0]}
                />
                <Bar
                  dataKey="deliveredProfit"
                  name="Delivered Profit"
                  fill="#83B8B0"
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-xl border border-white/[0.08] bg-[#292D36] p-5 shadow-[0_8px_24px_-8px_rgba(0,0,0,0.45)] transition-colors duration-200 hover:border-white/[0.13]">
          <div className="pb-4">
            <h3 className="text-base font-bold text-[#F2F1F5]">Orders by Payment Method</h3>
            <p className="text-xs text-[#A6A8B2]">
              Customer checkout preference by unique order volume
            </p>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={payments}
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
                  tick={{ fontSize: 11, fill: '#A6A8B2' }}
                  axisLine={{ stroke: 'rgba(255,255,255,0.12)' }}
                  tickLine={false}
                />
                <YAxis
                  type="category"
                  dataKey="paymentMethod"
                  width={150}
                  tick={{ fontSize: 11, fill: '#E5E4EC' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={DARK_TOOLTIP_STYLE}
                  itemStyle={{ color: '#F2F1F5' }}
                  labelStyle={{ color: '#D5BC87', fontWeight: 600 }}
                  cursor={{ fill: 'rgba(255,255,255,0.04)' }}
                  formatter={(val) => [formatNumber(Number(val ?? 0)), 'Orders']}
                />
                <Bar dataKey="orders" name="Orders" fill="#D5BC87" radius={[0, 4, 4, 0]} barSize={22} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Fulfillment Section */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-white/[0.08] bg-[#292D36] p-5 shadow-[0_8px_24px_-8px_rgba(0,0,0,0.45)] transition-colors duration-200 hover:border-white/[0.13]">
          <div className="pb-4">
            <h3 className="text-base font-bold text-[#F2F1F5]">
              Sales &amp; Profit by Fulfilment Method
            </h3>
            <p className="text-xs text-[#A6A8B2]">
              Delivered revenue and delivered profit across Amazon (FBA), Seller Flex, and Merchant (FBM)
            </p>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={fulfillments} margin={{ top: 8, right: 12, left: 4, bottom: 10 }}>
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="rgba(255,255,255,0.07)"
                  vertical={false}
                />
                <XAxis
                  dataKey="fulfillment"
                  tick={{ fontSize: 11, fill: '#A6A8B2' }}
                  axisLine={{ stroke: 'rgba(255,255,255,0.12)' }}
                  tickLine={false}
                />
                <YAxis
                  tickFormatter={(v) => formatINRCompact(Number(v))}
                  tick={{ fontSize: 11, fill: '#A6A8B2' }}
                  axisLine={false}
                  tickLine={false}
                  width={68}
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
                  radius={[4, 4, 0, 0]}
                  barSize={38}
                />
                <Bar
                  dataKey="deliveredProfit"
                  name="Delivered Profit"
                  fill="#83B8B0"
                  radius={[4, 4, 0, 0]}
                  barSize={38}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-xl border border-white/[0.08] bg-[#292D36] p-5 shadow-[0_8px_24px_-8px_rgba(0,0,0,0.45)] transition-colors duration-200 hover:border-white/[0.13]">
          <div className="pb-4">
            <h3 className="text-base font-bold text-[#F2F1F5]">
              Order Distribution by Fulfilment
            </h3>
            <p className="text-xs text-[#A6A8B2]">
              Order volume share and cancellation/return exposure
            </p>
          </div>
          <div className="grid grid-cols-1 items-center gap-4 sm:grid-cols-2">
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={fulfillments}
                    dataKey="orders"
                    nameKey="fulfillment"
                    innerRadius={52}
                    outerRadius={86}
                    paddingAngle={2.5}
                    stroke="#292D36"
                    strokeWidth={2}
                  >
                    {fulfillments.map((entry, idx) => (
                      <Cell
                        key={entry.fulfillment}
                        fill={FULFILLMENT_COLORS[idx % FULFILLMENT_COLORS.length]}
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
              {fulfillments.map((f, idx) => (
                <div
                  key={f.fulfillment}
                  className="rounded-lg border border-white/[0.07] bg-[#20232B] px-3 py-2 text-xs transition-colors hover:border-white/[0.14]"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span
                        className="h-2.5 w-2.5 rounded-sm"
                        style={{
                          backgroundColor: FULFILLMENT_COLORS[idx % FULFILLMENT_COLORS.length],
                        }}
                      />
                      <span className="font-semibold text-[#F2F1F5]">{f.fulfillment}</span>
                    </div>
                    <span className="font-bold text-[#F2F1F5] tabular-nums">
                      {formatPct(f.shareOfOrdersPct, 1)}
                    </span>
                  </div>
                  <div className="mt-1 flex items-center justify-between text-[11px] text-[#A6A8B2] tabular-nums">
                    <span>{formatNumber(f.orders)} orders</span>
                    <span>
                      Ret: {formatPct(f.returnRatePct, 1)} | Can: {formatPct(f.cancellationRatePct, 1)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Combined Reference Tables */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-white/[0.08] bg-[#292D36] p-5 shadow-[0_8px_24px_-8px_rgba(0,0,0,0.45)]">
          <h3 className="pb-3 text-base font-bold text-[#F2F1F5]">Payment Method Metrics</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-white/[0.08] text-[10px] font-semibold uppercase tracking-[0.12em] text-[#A6A8B2]">
                  <th className="py-2.5 pr-3">Payment Method</th>
                  <th className="py-2.5 px-2 text-right">Orders</th>
                  <th className="py-2.5 px-2 text-right">Share</th>
                  <th className="py-2.5 px-2 text-right">Delivered Sales</th>
                  <th className="py-2.5 pl-2 text-right">Delivered Profit</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.05] tabular-nums">
                {payments.map((p) => (
                  <tr key={p.paymentMethod} className="transition-colors hover:bg-white/[0.03]">
                    <td className="py-2.5 pr-3 font-semibold text-[#F2F1F5]">{p.paymentMethod}</td>
                    <td className="py-2.5 px-2 text-right text-[#F2F1F5]">
                      {formatNumber(p.orders)}
                    </td>
                    <td className="py-2.5 px-2 text-right text-[#A6A8B2]">
                      {formatPct(p.shareOfOrdersPct, 1)}
                    </td>
                    <td className="py-2.5 px-2 text-right font-medium text-[#F2F1F5]">
                      {formatINR(p.deliveredSales)}
                    </td>
                    <td className="py-2.5 pl-2 text-right font-semibold text-[#83B8B0]">
                      {formatINR(p.deliveredProfit)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="rounded-xl border border-white/[0.08] bg-[#292D36] p-5 shadow-[0_8px_24px_-8px_rgba(0,0,0,0.45)]">
          <h3 className="pb-3 text-base font-bold text-[#F2F1F5]">Fulfilment Channel Metrics</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-white/[0.08] text-[10px] font-semibold uppercase tracking-[0.12em] text-[#A6A8B2]">
                  <th className="py-2.5 pr-3">Fulfilment</th>
                  <th className="py-2.5 px-2 text-right">Orders</th>
                  <th className="py-2.5 px-2 text-right">Delivered Sales</th>
                  <th className="py-2.5 px-2 text-right">Delivered Profit</th>
                  <th className="py-2.5 pl-2 text-right">Margin %</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.05] tabular-nums">
                {fulfillments.map((f) => (
                  <tr key={f.fulfillment} className="transition-colors hover:bg-white/[0.03]">
                    <td className="py-2.5 pr-3 font-semibold text-[#F2F1F5]">{f.fulfillment}</td>
                    <td className="py-2.5 px-2 text-right text-[#F2F1F5]">
                      {formatNumber(f.orders)}
                    </td>
                    <td className="py-2.5 px-2 text-right font-medium text-[#F2F1F5]">
                      {formatINR(f.deliveredSales)}
                    </td>
                    <td className="py-2.5 px-2 text-right font-semibold text-[#83B8B0]">
                      {formatINR(f.deliveredProfit)}
                    </td>
                    <td className="py-2.5 pl-2 text-right text-[#D5BC87]">
                      {formatPct(f.deliveredMarginPct, 1)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
