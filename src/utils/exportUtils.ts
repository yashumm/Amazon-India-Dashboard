import type { DashboardAnalytics, DatasetAudit, FilterState, SalesRecord } from '../types/sales';
import { formatINR, formatNumber, formatPct } from './formatters';

function escapeCsvCell(value: unknown): string {
  const str = String(value ?? '');
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function triggerDownload(content: string, fileName: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportFilteredRecordsCsv(records: SalesRecord[]): void {
  const headers = [
    'Order_ID',
    'Order_Date',
    'Category',
    'Product',
    'Quantity',
    'Unit_Price_INR',
    'Discount_Pct',
    'Total_Sales_INR',
    'Profit_INR',
    'Payment_Method',
    'Fulfillment',
    'Order_Status',
    'Ship_State',
  ];

  const lines = [headers.join(',')];
  for (const r of records) {
    lines.push(
      [
        r.orderId,
        r.orderDate,
        r.category,
        r.product,
        r.quantity,
        r.unitPriceInr.toFixed(2),
        r.discountPct.toFixed(1),
        r.totalSalesInr.toFixed(2),
        r.profitInr.toFixed(2),
        r.paymentMethod,
        r.fulfillment,
        r.orderStatus,
        r.shipState,
      ]
        .map(escapeCsvCell)
        .join(',')
    );
  }

  const stamp = new Date().toISOString().slice(0, 10);
  triggerDownload(lines.join('\n'), `Sapphire_IQ_Filtered_Sales_${stamp}.csv`, 'text/csv;charset=utf-8;');
}

export function exportExecutiveSummaryReport(
  analytics: DashboardAnalytics,
  audit: DatasetAudit,
  filters: FilterState,
  filteredRowCount: number
): void {
  const { kpis, categories, topProductsBySales, payments, fulfillments, states, insights } = analytics;
  const rows: string[][] = [
    ['SAPPHIRE IQ - AMAZON INDIA EXECUTIVE BUSINESS INTELLIGENCE REPORT'],
    ['Generated On', new Date().toLocaleString('en-IN')],
    ['Source Dataset', audit.fileName],
    ['Active Date Filter', `${filters.startDate || audit.minDate} to ${filters.endDate || audit.maxDate}`],
    ['Filtered Records', `${filteredRowCount} of ${audit.validRows} total rows`],
    [],
    ['1. EXECUTIVE KPI SUMMARY'],
    ['Metric', 'Value', 'Definition / Accounting Note'],
    ['Completed Sales (Delivered)', formatINR(kpis.deliveredSales, true), 'Sum of Total_Sales_INR for Delivered orders only'],
    ['In-Transit Pipeline Sales (Shipped)', formatINR(kpis.shippedSales, true), 'Sum of Total_Sales_INR for Shipped orders'],
    ['Active Non-Cancelled Sales', formatINR(kpis.activeSales, true), 'Delivered + Shipped sales (excludes Cancelled & Returned)'],
    ['Gross Recorded Order Value', formatINR(kpis.grossRecordedSales, true), 'All orders including Returned & Cancelled'],
    ['Lost / Unrealized Order Value', formatINR(kpis.lostSales, true), 'Returned + Cancelled order value'],
    ['Total Realized Profit', formatINR(kpis.realizedProfit, true), 'Sum of Profit_INR for Delivered + Shipped orders'],
    ['Delivered Profit', formatINR(kpis.deliveredProfit, true), 'Sum of Profit_INR for Delivered orders only'],
    ['Total Orders (Unique Order_ID)', formatNumber(kpis.totalOrders), 'Unique Order_ID count across filtered scope'],
    ['Delivered Orders', formatNumber(kpis.deliveredOrders), `${formatPct(kpis.fulfillmentSuccessRatePct)} completion rate`],
    ['Shipped Orders', formatNumber(kpis.shippedOrders), 'Currently in transit'],
    ['Returned Orders', formatNumber(kpis.returnedOrders), `${formatPct(kpis.returnRatePct)} return rate`],
    ['Cancelled Orders', formatNumber(kpis.cancelledOrders), `${formatPct(kpis.cancellationRatePct)} cancellation rate`],
    ['Units Sold (Completed + Active)', formatNumber(kpis.activeUnits), `${formatNumber(kpis.deliveredUnits)} delivered units`],
    ['Average Order Value (Delivered)', formatINR(kpis.aovDelivered, true), 'Completed Sales / Delivered Orders'],
    ['Profit Margin % (Delivered)', formatPct(kpis.profitMarginDeliveredPct), 'Delivered Profit / Delivered Sales'],
    [],
    ['2. CATEGORY PERFORMANCE'],
    ['Category', 'Delivered Sales (INR)', 'Delivered Profit (INR)', 'Delivered Margin %', 'Realized Profit Del+Ship (INR)', 'Active Units', 'Orders', 'Return Rate %', 'Cancellation Rate %'],
    ...categories.map((c) => [
      c.category,
      c.deliveredSales.toFixed(2),
      c.deliveredProfit.toFixed(2),
      c.deliveredMarginPct.toFixed(2),
      c.profit.toFixed(2),
      String(c.units),
      String(c.orders),
      c.returnRatePct.toFixed(2),
      c.cancellationRatePct.toFixed(2),
    ]),
    [],
    ['3. TOP 10 PRODUCTS BY DELIVERED SALES'],
    ['Product', 'Category', 'Delivered Sales (INR)', 'Delivered Profit (INR)', 'Units', 'Delivered Margin %'],
    ...topProductsBySales.map((p) => [
      p.product,
      p.category,
      p.deliveredSales.toFixed(2),
      p.deliveredProfit.toFixed(2),
      String(p.units),
      p.deliveredMarginPct.toFixed(2),
    ]),
    [],
    ['4. PAYMENT METHODS'],
    ['Payment Method', 'Orders', 'Share %', 'Delivered Sales (INR)', 'Delivered Profit (INR)'],
    ...payments.map((p) => [
      p.paymentMethod,
      String(p.orders),
      p.shareOfOrdersPct.toFixed(2),
      p.deliveredSales.toFixed(2),
      p.deliveredProfit.toFixed(2),
    ]),
    [],
    ['5. FULFILLMENT CHANNELS'],
    ['Fulfillment', 'Orders', 'Share %', 'Delivered Sales (INR)', 'Delivered Profit (INR)', 'Delivered Margin %', 'Return Rate %'],
    ...fulfillments.map((f) => [
      f.fulfillment,
      String(f.orders),
      f.shareOfOrdersPct.toFixed(2),
      f.deliveredSales.toFixed(2),
      f.deliveredProfit.toFixed(2),
      f.deliveredMarginPct.toFixed(2),
      f.returnRatePct.toFixed(2),
    ]),
    [],
    ['6. STATE PERFORMANCE'],
    ['State', 'Orders', 'Delivered Sales (INR)', 'Delivered Profit (INR)', 'Delivered Margin %', 'Sales Share %'],
    ...states.map((s) => [
      s.state,
      String(s.orders),
      s.deliveredSales.toFixed(2),
      s.deliveredProfit.toFixed(2),
      s.deliveredMarginPct.toFixed(2),
      s.shareOfSalesPct.toFixed(2),
    ]),
    [],
    ['7. EXECUTIVE INSIGHTS'],
    ['Topic', 'Finding', 'Summary'],
    ...insights.map((i) => [i.category, i.title, i.summary]),
  ];

  const csvContent = rows.map((row) => row.map(escapeCsvCell).join(',')).join('\n');
  const stamp = new Date().toISOString().slice(0, 10);
  triggerDownload(csvContent, `Sapphire_IQ_Executive_Report_${stamp}.csv`, 'text/csv;charset=utf-8;');
}
