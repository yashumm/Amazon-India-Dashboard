export type OrderStatus = 'Delivered' | 'Shipped' | 'Cancelled' | 'Returned' | string;

export interface SalesRecord {
  orderId: string;
  orderDate: string; // ISO YYYY-MM-DD
  yearMonth: string; // YYYY-MM
  category: string;
  product: string;
  quantity: number;
  unitPriceInr: number;
  discountPct: number;
  totalSalesInr: number;
  profitInr: number;
  paymentMethod: string;
  fulfillment: string;
  orderStatus: OrderStatus;
  shipState: string;
}

export interface FilterState {
  startDate: string;
  endDate: string;
  categories: string[];
  products: string[];
  states: string[];
  paymentMethods: string[];
  fulfillments: string[];
  orderStatuses: string[];
  searchQuery: string;
}

export type DashboardModuleId =
  | 'overview'
  | 'categories'
  | 'orders'
  | 'payments'
  | 'geography'
  | 'insights'
  | 'data';

export interface DatasetAudit {
  fileName: string;
  sheetNames: string[];
  activeSheet: string;
  totalRawRows: number;
  validRows: number;
  skippedInvalidRows: number;
  uniqueOrders: number;
  duplicateOrderIdRows: number;
  missingFieldCount: number;
  minDate: string;
  maxDate: string;
  categories: string[];
  products: string[];
  states: string[];
  paymentMethods: string[];
  fulfillments: string[];
  orderStatuses: string[];
  returnedZeroProfitCount: number;
  returnedTotalCount: number;
  cancelledZeroProfitCount: number;
  cancelledTotalCount: number;
}

export interface KPISummary {
  // Sales distinctions
  deliveredSales: number;
  shippedSales: number;
  activeSales: number; // Delivered + Shipped
  returnedSales: number;
  cancelledSales: number;
  grossRecordedSales: number; // All statuses combined
  lostSales: number; // Returned + Cancelled

  // Profit distinctions
  deliveredProfit: number;
  shippedProfit: number;
  realizedProfit: number; // Delivered + Shipped profit (excludes cancelled/returned loss)
  grossProfit: number; // Sum of Profit_INR across all rows

  // Order counts (unique Order_ID)
  totalOrders: number;
  deliveredOrders: number;
  shippedOrders: number;
  activeOrders: number;
  returnedOrders: number;
  cancelledOrders: number;

  // Units sold
  deliveredUnits: number;
  activeUnits: number;
  grossUnits: number;

  // Ratios
  aovDelivered: number; // deliveredSales / deliveredOrders
  aovActive: number; // activeSales / activeOrders
  profitMarginDeliveredPct: number; // (deliveredProfit / deliveredSales) * 100
  profitMarginActivePct: number; // (realizedProfit / activeSales) * 100
  returnRatePct: number; // (returnedOrders / totalOrders) * 100
  cancellationRatePct: number; // (cancelledOrders / totalOrders) * 100
  fulfillmentSuccessRatePct: number; // (deliveredOrders / totalOrders) * 100
  avgDiscountPct: number;
}

export interface MonthlyMetric {
  yearMonth: string;
  label: string;
  deliveredSales: number;
  activeSales: number;
  grossSales: number;
  profit: number;
  deliveredProfit: number;
  orders: number;
  deliveredOrders: number;
  returnedOrders: number;
  cancelledOrders: number;
  units: number;
  profitMarginPct: number;
}

export interface CategoryMetric {
  category: string;
  deliveredSales: number;
  activeSales: number;
  grossSales: number;
  deliveredProfit: number;
  profit: number;
  units: number;
  orders: number;
  deliveredOrders: number;
  shippedOrders: number;
  returnedOrders: number;
  cancelledOrders: number;
  returnRatePct: number;
  cancellationRatePct: number;
  lostValue: number;
  deliveredMarginPct: number;
  profitMarginPct: number;
}

export interface ProductMetric {
  product: string;
  category: string;
  deliveredSales: number;
  activeSales: number;
  grossSales: number;
  deliveredProfit: number;
  profit: number;
  units: number;
  orders: number;
  returnedOrders: number;
  cancelledOrders: number;
  returnRatePct: number;
  cancellationRatePct: number;
  deliveredMarginPct: number;
  profitMarginPct: number;
  avgUnitPrice: number;
}

export interface PaymentMetric {
  paymentMethod: string;
  deliveredSales: number;
  activeSales: number;
  grossSales: number;
  deliveredProfit: number;
  profit: number;
  orders: number;
  deliveredOrders: number;
  returnedOrders: number;
  cancelledOrders: number;
  shareOfOrdersPct: number;
  deliveredMarginPct: number;
  profitMarginPct: number;
}

export interface FulfillmentMetric {
  fulfillment: string;
  deliveredSales: number;
  activeSales: number;
  grossSales: number;
  deliveredProfit: number;
  profit: number;
  orders: number;
  deliveredOrders: number;
  shippedOrders: number;
  returnedOrders: number;
  cancelledOrders: number;
  shareOfOrdersPct: number;
  returnRatePct: number;
  cancellationRatePct: number;
  deliveredMarginPct: number;
  profitMarginPct: number;
}

export interface StateMetric {
  state: string;
  deliveredSales: number;
  activeSales: number;
  grossSales: number;
  deliveredProfit: number;
  profit: number;
  orders: number;
  deliveredOrders: number;
  returnedOrders: number;
  cancelledOrders: number;
  units: number;
  deliveredMarginPct: number;
  profitMarginPct: number;
  shareOfSalesPct: number;
}

export interface StatusDistributionItem {
  status: string;
  orders: number;
  sharePct: number;
  salesValue: number;
  profitValue: number;
  units: number;
}

export interface BusinessInsight {
  id: string;
  category: 'Growth' | 'Product' | 'Loss' | 'Channel' | 'Geography';
  title: string;
  summary: string;
  metricLabel: string;
  metricValue: string;
  recommendation: string;
}

export interface DashboardAnalytics {
  kpis: KPISummary;
  monthly: MonthlyMetric[];
  categories: CategoryMetric[];
  products: ProductMetric[];
  topProductsBySales: ProductMetric[];
  topProductsByProfit: ProductMetric[];
  payments: PaymentMetric[];
  fulfillments: FulfillmentMetric[];
  states: StateMetric[];
  statusDistribution: StatusDistributionItem[];
  insights: BusinessInsight[];
}
