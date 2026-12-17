import React, { useMemo, useState } from 'react';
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
import { ArrowUpDown } from 'lucide-react';
import type { DashboardAnalytics } from '../../types/sales';
import { formatINR, formatINRCompact, formatNumber, formatPct } from '../../utils/formatters';
import { EmptyDatasetCard } from '../EmptyDatasetCard';

interface CategoryPerformanceProps {
  hasDataset: boolean;
  analytics: DashboardAnalytics;
  onUploadClick: () => void;
  onDropFile: (file: File) => void;
}

type SortKey = 'deliveredSales' | 'deliveredProfit' | 'units' | 'deliveredMarginPct' | 'orders';

const DARK_TOOLTIP_STYLE = {
  backgroundColor: '#20232B',
  borderColor: 'rgba(255,255,255,0.14)',
  borderRadius: '8px',
  fontSize: '12px',
  color: '#F2F1F5',
  boxShadow: '0 12px 24px -8px rgba(0,0,0,0.65)',
};

export const CategoryPerformance: React.FC<CategoryPerformanceProps> = ({
  hasDataset,
  analytics,
  onUploadClick,
  onDropFile,
}) => {
  const { categories, products, topProductsBySales, topProductsByProfit } = analytics;
  const [sortKey, setSortKey] = useState<SortKey>('deliveredSales');
  const [sortAsc, setSortAsc] = useState(false);

  const sortedProducts = useMemo(() => {
    return [...products].sort((a, b) => {
      const diff = a[sortKey] - b[sortKey];
      return sortAsc ? diff : -diff;
    });
  }, [products, sortKey, sortAsc]);

  if (!hasDataset) {
    return (
      <EmptyDatasetCard
        moduleName="Category & Product Performance"
        description="Upload your Amazon India dataset to inspect category-wise sales, profit, units sold, Top 10 products by sales and profit, and SKU margin rankings."
        onUploadClick={onUploadClick}
        onDropFile={onDropFile}
      />
    );
  }

  const handleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortAsc((prev) => !prev);
    } else {
      setSortKey(key);
      setSortAsc(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Category Charts Row */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Category-wise Sales & Profit */}
        <div className="rounded-xl border border-white/[0.08] bg-[#292D36] p-5 shadow-[0_8px_24px_-8px_rgba(0,0,0,0.45)] transition-colors duration-200 hover:border-white/[0.13]">
          <div className="pb-4">
            <h3 className="text-base font-bold text-[#F2F1F5]">Category-wise Sales &amp; Profit</h3>
            <p className="text-xs text-[#A6A8B2]">
              Completed (Delivered) sales vs. delivered net profit by product category
            </p>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={categories} margin={{ top: 8, right: 12, left: 4, bottom: 18 }}>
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

        {/* Category-wise Units Sold */}
        <div className="rounded-xl border border-white/[0.08] bg-[#292D36] p-5 shadow-[0_8px_24px_-8px_rgba(0,0,0,0.45)] transition-colors duration-200 hover:border-white/[0.13]">
          <div className="pb-4">
            <h3 className="text-base font-bold text-[#F2F1F5]">Category-wise Units Sold</h3>
            <p className="text-xs text-[#A6A8B2]">
              Active units (Delivered + Shipped) and total unique orders per category
            </p>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={categories} margin={{ top: 8, right: 12, left: 4, bottom: 18 }}>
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
                  width={52}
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
                  dataKey="units"
                  name="Active Units Sold"
                  fill="#D5BC87"
                  radius={[4, 4, 0, 0]}
                />
                <Bar dataKey="orders" name="Total Orders" fill="#9FB1D4" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Category Summary Table */}
      <div className="rounded-xl border border-white/[0.08] bg-[#292D36] p-5 shadow-[0_8px_24px_-8px_rgba(0,0,0,0.45)]">
        <h3 className="pb-3 text-base font-bold text-[#F2F1F5]">Category Financial Breakdown</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-white/[0.08] text-[10px] font-semibold uppercase tracking-[0.12em] text-[#A6A8B2]">
                <th className="py-2.5 pr-4">Category</th>
                <th className="py-2.5 px-3 text-right">Delivered Sales</th>
                <th className="py-2.5 px-3 text-right">Delivered Profit</th>
                <th className="py-2.5 px-3 text-right">Delivered Margin %</th>
                <th className="py-2.5 px-3 text-right">Active Sales (Del+Ship)</th>
                <th className="py-2.5 px-3 text-right">Active Units</th>
                <th className="py-2.5 pl-3 text-right">Total Orders</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.05] tabular-nums">
              {categories.map((c) => (
                <tr key={c.category} className="transition-colors hover:bg-white/[0.03]">
                  <td className="py-2.5 pr-4 font-semibold text-[#F2F1F5]">{c.category}</td>
                  <td className="py-2.5 px-3 text-right font-medium text-[#F2F1F5]">
                    {formatINR(c.deliveredSales)}
                  </td>
                  <td className="py-2.5 px-3 text-right font-semibold text-[#83B8B0]">
                    {formatINR(c.deliveredProfit)}
                  </td>
                  <td className="py-2.5 px-3 text-right text-[#F2F1F5]">
                    {formatPct(c.deliveredMarginPct, 2)}
                  </td>
                  <td className="py-2.5 px-3 text-right text-[#A6A8B2]">
                    {formatINR(c.activeSales)}
                  </td>
                  <td className="py-2.5 px-3 text-right text-[#F2F1F5]">
                    {formatNumber(c.units)}
                  </td>
                  <td className="py-2.5 pl-3 text-right text-[#A6A8B2]">
                    {formatNumber(c.orders)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Top 10 Products by Sales & Top 10 Products by Profit */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-white/[0.08] bg-[#292D36] p-5 shadow-[0_8px_24px_-8px_rgba(0,0,0,0.45)] transition-colors duration-200 hover:border-white/[0.13]">
          <div className="pb-4">
            <h3 className="text-base font-bold text-[#F2F1F5]">
              Top 10 Products by Delivered Sales
            </h3>
            <p className="text-xs text-[#A6A8B2]">Highest revenue-generating SKUs (completed orders)</p>
          </div>
          <div className="h-80 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={topProductsBySales}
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
                  dataKey="product"
                  width={155}
                  tick={{ fontSize: 11, fill: '#E5E4EC' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={DARK_TOOLTIP_STYLE}
                  itemStyle={{ color: '#F2F1F5' }}
                  labelStyle={{ color: '#D5BC87', fontWeight: 600 }}
                  cursor={{ fill: 'rgba(255,255,255,0.04)' }}
                  formatter={(val) => [formatINR(Number(val ?? 0), true), 'Delivered Sales']}
                />
                <Bar dataKey="deliveredSales" fill="#B8A6D9" radius={[0, 4, 4, 0]} barSize={18} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-xl border border-white/[0.08] bg-[#292D36] p-5 shadow-[0_8px_24px_-8px_rgba(0,0,0,0.45)] transition-colors duration-200 hover:border-white/[0.13]">
          <div className="pb-4">
            <h3 className="text-base font-bold text-[#F2F1F5]">
              Top 10 Products by Delivered Profit
            </h3>
            <p className="text-xs text-[#A6A8B2]">Most profitable SKUs on completed orders</p>
          </div>
          <div className="h-80 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={topProductsByProfit}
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
                  dataKey="product"
                  width={155}
                  tick={{ fontSize: 11, fill: '#E5E4EC' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={DARK_TOOLTIP_STYLE}
                  itemStyle={{ color: '#F2F1F5' }}
                  labelStyle={{ color: '#D5BC87', fontWeight: 600 }}
                  cursor={{ fill: 'rgba(255,255,255,0.04)' }}
                  formatter={(val) => [formatINR(Number(val ?? 0), true), 'Delivered Profit']}
                />
                <Bar dataKey="deliveredProfit" fill="#83B8B0" radius={[0, 4, 4, 0]} barSize={18} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Product Comparison Matrix */}
      <div className="rounded-xl border border-white/[0.08] bg-[#292D36] p-5 shadow-[0_8px_24px_-8px_rgba(0,0,0,0.45)]">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3">
          <div>
            <h3 className="text-base font-bold text-[#F2F1F5]">Product Comparison Table</h3>
            <p className="text-xs text-[#A6A8B2]">
              Click any metric header to rank all {sortedProducts.length} products
            </p>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-white/[0.08] text-[10px] font-semibold uppercase tracking-[0.12em] text-[#A6A8B2]">
                <th className="py-2.5 pr-3">Product</th>
                <th className="py-2.5 px-3">Category</th>
                <th className="py-2.5 px-3 text-right">
                  <button
                    type="button"
                    onClick={() => handleSort('deliveredSales')}
                    className="inline-flex items-center gap-1 font-semibold transition-colors hover:text-[#D5BC87]"
                  >
                    Delivered Sales <ArrowUpDown className="h-3 w-3" />
                  </button>
                </th>
                <th className="py-2.5 px-3 text-right">
                  <button
                    type="button"
                    onClick={() => handleSort('deliveredProfit')}
                    className="inline-flex items-center gap-1 font-semibold transition-colors hover:text-[#D5BC87]"
                  >
                    Delivered Profit <ArrowUpDown className="h-3 w-3" />
                  </button>
                </th>
                <th className="py-2.5 px-3 text-right">
                  <button
                    type="button"
                    onClick={() => handleSort('deliveredMarginPct')}
                    className="inline-flex items-center gap-1 font-semibold transition-colors hover:text-[#D5BC87]"
                  >
                    Margin % <ArrowUpDown className="h-3 w-3" />
                  </button>
                </th>
                <th className="py-2.5 px-3 text-right">
                  <button
                    type="button"
                    onClick={() => handleSort('units')}
                    className="inline-flex items-center gap-1 font-semibold transition-colors hover:text-[#D5BC87]"
                  >
                    Units <ArrowUpDown className="h-3 w-3" />
                  </button>
                </th>
                <th className="py-2.5 px-3 text-right">
                  <button
                    type="button"
                    onClick={() => handleSort('orders')}
                    className="inline-flex items-center gap-1 font-semibold transition-colors hover:text-[#D5BC87]"
                  >
                    Orders <ArrowUpDown className="h-3 w-3" />
                  </button>
                </th>
                <th className="py-2.5 pl-3 text-right">Return %</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.05] tabular-nums">
              {sortedProducts.map((p) => (
                <tr key={p.product} className="transition-colors hover:bg-white/[0.03]">
                  <td className="py-2.5 pr-3 font-semibold text-[#F2F1F5]">{p.product}</td>
                  <td className="py-2.5 px-3 text-[#A6A8B2]">{p.category}</td>
                  <td className="py-2.5 px-3 text-right font-medium text-[#F2F1F5]">
                    {formatINR(p.deliveredSales)}
                  </td>
                  <td className="py-2.5 px-3 text-right font-semibold text-[#83B8B0]">
                    {formatINR(p.deliveredProfit)}
                  </td>
                  <td className="py-2.5 px-3 text-right text-[#F2F1F5]">
                    {formatPct(p.deliveredMarginPct, 1)}
                  </td>
                  <td className="py-2.5 px-3 text-right text-[#F2F1F5]">
                    {formatNumber(p.units)}
                  </td>
                  <td className="py-2.5 px-3 text-right text-[#A6A8B2]">
                    {formatNumber(p.orders)}
                  </td>
                  <td className="py-2.5 pl-3 text-right text-[#D5BC87]">
                    {formatPct(p.returnRatePct, 1)}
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
