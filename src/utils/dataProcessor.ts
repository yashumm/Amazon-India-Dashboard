import * as XLSX from 'xlsx';
import type {
  BusinessInsight,
  CategoryMetric,
  DashboardAnalytics,
  DatasetAudit,
  FilterState,
  FulfillmentMetric,
  KPISummary,
  MonthlyMetric,
  PaymentMetric,
  ProductMetric,
  SalesRecord,
  StateMetric,
  StatusDistributionItem,
} from '../types/sales';
import { formatINRCompact, formatMonthLabel, formatNumber, formatPct } from './formatters';

export const REQUIRED_COLUMNS = [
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
] as const;

const COLUMN_ALIASES: Record<string, (typeof REQUIRED_COLUMNS)[number]> = {
  order_id: 'Order_ID',
  orderid: 'Order_ID',
  order_date: 'Order_Date',
  orderdate: 'Order_Date',
  date: 'Order_Date',
  category: 'Category',
  product: 'Product',
  product_name: 'Product',
  quantity: 'Quantity',
  qty: 'Quantity',
  unit_price_inr: 'Unit_Price_INR',
  unit_price: 'Unit_Price_INR',
  discount_pct: 'Discount_Pct',
  discount: 'Discount_Pct',
  total_sales_inr: 'Total_Sales_INR',
  total_sales: 'Total_Sales_INR',
  sales: 'Total_Sales_INR',
  profit_inr: 'Profit_INR',
  profit: 'Profit_INR',
  payment_method: 'Payment_Method',
  payment: 'Payment_Method',
  fulfillment: 'Fulfillment',
  fulfilment: 'Fulfillment',
  order_status: 'Order_Status',
  status: 'Order_Status',
  ship_state: 'Ship_State',
  state: 'Ship_State',
};

function parseNumeric(raw: unknown): number {
  if (typeof raw === 'number') {
    return Number.isFinite(raw) ? raw : 0;
  }
  if (raw === null || raw === undefined) return 0;
  const cleaned = String(raw).replace(/[^0-9.-]/g, '').trim();
  if (!cleaned || cleaned === '-' || cleaned === '.') return 0;
  const parsed = Number(cleaned);
  return Number.isFinite(parsed) ? parsed : 0;
}

function parseDiscountPct(raw: unknown): number {
  // SheetJS converts percentage strings (e.g. "25.0%") and Excel % cells into 0..1 decimals
  if (typeof raw === 'number') {
    if (!Number.isFinite(raw)) return 0;
    return Math.abs(raw) <= 1 ? raw * 100 : raw;
  }
  return parseNumeric(raw);
}

function normalizeDate(raw: unknown): string {
  if (raw === null || raw === undefined || raw === '') return '';
  if (raw instanceof Date && !Number.isNaN(raw.getTime())) {
    // Shift by +12h before UTC extraction so local-midnight SheetJS Dates never slip backward 1 day
    const safe = new Date(raw.getTime() + 12 * 60 * 60 * 1000);
    const y = safe.getUTCFullYear();
    const m = String(safe.getUTCMonth() + 1).padStart(2, '0');
    const d = String(safe.getUTCDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }
  if (typeof raw === 'number' && Number.isFinite(raw)) {
    const parsed = XLSX.SSF.parse_date_code(raw);
    if (parsed && parsed.y && parsed.m && parsed.d) {
      return `${parsed.y}-${String(parsed.m).padStart(2, '0')}-${String(parsed.d).padStart(2, '0')}`;
    }
  }
  const str = String(raw).trim();
  if (/^\d{4}[/-]\d{2}[/-]\d{2}/.test(str)) {
    return str.slice(0, 10).replace(/\//g, '-');
  }
  // Support DD-MM-YYYY or DD/MM/YYYY
  const dmy = str.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
  if (dmy) {
    const d = dmy[1].padStart(2, '0');
    const m = dmy[2].padStart(2, '0');
    const y = dmy[3];
    return `${y}-${m}-${d}`;
  }
  const fallback = new Date(str);
  if (!Number.isNaN(fallback.getTime())) {
    return fallback.toISOString().slice(0, 10);
  }
  return '';
}

function normalizeHeaderMap(headers: string[]): Record<string, string> {
  const map: Record<string, string> = {};
  for (const h of headers) {
    const trimmed = String(h).trim();
    const key = trimmed.toLowerCase().replace(/\s+/g, '_');
    const canonical = COLUMN_ALIASES[key];
    if (canonical) {
      map[canonical] = trimmed;
    } else if ((REQUIRED_COLUMNS as readonly string[]).includes(trimmed)) {
      map[trimmed] = trimmed;
    }
  }
  return map;
}

export interface ParsedDatasetResult {
  records: SalesRecord[];
  audit: DatasetAudit;
}

export function parseWorkbookBuffer(buffer: ArrayBuffer, fileName: string): ParsedDatasetResult {
  const isCsv = fileName.toLowerCase().endsWith('.csv');
  // Use cellDates: false so Excel numeric date serials parse cleanly via SSF.parse_date_code without timezone drift
  const workbook = isCsv
    ? XLSX.read(new TextDecoder('utf-8').decode(buffer), { type: 'string', cellDates: false })
    : XLSX.read(buffer, { type: 'array', cellDates: false });
  const sheetNames = workbook.SheetNames || [];
  if (sheetNames.length === 0) {
    throw new Error('The uploaded workbook does not contain any worksheets.');
  }

  const activeSheet = sheetNames[0];
  const worksheet = workbook.Sheets[activeSheet];
  const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(worksheet, {
    defval: '',
    raw: true,
  });

  if (rows.length === 0) {
    throw new Error(`Sheet "${activeSheet}" is empty. Please upload a dataset with sales records.`);
  }

  const rawHeaders = Object.keys(rows[0]);
  const headerMap = normalizeHeaderMap(rawHeaders);
  const missingCols = REQUIRED_COLUMNS.filter((col) => !headerMap[col]);

  if (missingCols.length > 0) {
    throw new Error(
      `Missing required columns: ${missingCols.join(', ')}. Expected columns: ${REQUIRED_COLUMNS.join(', ')}.`
    );
  }

  const records: SalesRecord[] = [];
  const seenOrderIds = new Set<string>();
  let duplicateOrderIdRows = 0;
  let missingFieldCount = 0;
  let skippedInvalidRows = 0;

  let minDate = '';
  let maxDate = '';
  const categoriesSet = new Set<string>();
  const productsSet = new Set<string>();
  const statesSet = new Set<string>();
  const paymentsSet = new Set<string>();
  const fulfillmentsSet = new Set<string>();
  const statusesSet = new Set<string>();

  let returnedZeroProfitCount = 0;
  let returnedTotalCount = 0;
  let cancelledZeroProfitCount = 0;
  let cancelledTotalCount = 0;

  for (const row of rows) {
    for (const col of REQUIRED_COLUMNS) {
      const val = row[headerMap[col]];
      if (val === '' || val === null || val === undefined) {
        missingFieldCount += 1;
      }
    }

    const orderId = String(row[headerMap.Order_ID] ?? '').trim();
    const orderDate = normalizeDate(row[headerMap.Order_Date]);
    const category = String(row[headerMap.Category] ?? '').trim() || 'Uncategorized';
    const product = String(row[headerMap.Product] ?? '').trim() || 'Unknown Product';
    const quantity = Math.max(0, Math.round(parseNumeric(row[headerMap.Quantity])));
    const unitPriceInr = parseNumeric(row[headerMap.Unit_Price_INR]);
    const discountPct = parseDiscountPct(row[headerMap.Discount_Pct]);
    const totalSalesInr = parseNumeric(row[headerMap.Total_Sales_INR]);
    const profitInr = parseNumeric(row[headerMap.Profit_INR]);
    const paymentMethod = String(row[headerMap.Payment_Method] ?? '').trim() || 'Unknown';
    const fulfillment = String(row[headerMap.Fulfillment] ?? '').trim() || 'Unknown';
    const orderStatus = String(row[headerMap.Order_Status] ?? '').trim() || 'Unknown';
    const shipState = String(row[headerMap.Ship_State] ?? '').trim() || 'Unknown';

    if (!orderId || !orderDate) {
      skippedInvalidRows += 1;
      continue;
    }

    if (seenOrderIds.has(orderId)) {
      duplicateOrderIdRows += 1;
    } else {
      seenOrderIds.add(orderId);
    }

    const yearMonth = orderDate.slice(0, 7);
    if (!minDate || orderDate < minDate) minDate = orderDate;
    if (!maxDate || orderDate > maxDate) maxDate = orderDate;

    categoriesSet.add(category);
    productsSet.add(product);
    statesSet.add(shipState);
    paymentsSet.add(paymentMethod);
    fulfillmentsSet.add(fulfillment);
    statusesSet.add(orderStatus);

    if (orderStatus === 'Returned') {
      returnedTotalCount += 1;
      if (profitInr === 0) returnedZeroProfitCount += 1;
    } else if (orderStatus === 'Cancelled') {
      cancelledTotalCount += 1;
      if (profitInr === 0) cancelledZeroProfitCount += 1;
    }

    records.push({
      orderId,
      orderDate,
      yearMonth,
      category,
      product,
      quantity,
      unitPriceInr,
      discountPct,
      totalSalesInr,
      profitInr,
      paymentMethod,
      fulfillment,
      orderStatus,
      shipState,
    });
  }

  if (records.length === 0) {
    throw new Error('No valid sales rows with Order_ID and Order_Date were found in the uploaded file.');
  }

  return {
    records,
    audit: {
      fileName,
      sheetNames,
      activeSheet,
      totalRawRows: rows.length,
      validRows: records.length,
      skippedInvalidRows,
      uniqueOrders: seenOrderIds.size,
      duplicateOrderIdRows,
      missingFieldCount,
      minDate,
      maxDate,
      categories: Array.from(categoriesSet).sort(),
      products: Array.from(productsSet).sort(),
      states: Array.from(statesSet).sort(),
      paymentMethods: Array.from(paymentsSet).sort(),
      fulfillments: Array.from(fulfillmentsSet).sort(),
      orderStatuses: Array.from(statusesSet).sort(),
      returnedZeroProfitCount,
      returnedTotalCount,
      cancelledZeroProfitCount,
      cancelledTotalCount,
    },
  };
}

export function createInitialFilterState(audit: DatasetAudit): FilterState {
  return {
    startDate: audit.minDate,
    endDate: audit.maxDate,
    categories: [],
    products: [],
    states: [],
    paymentMethods: [],
    fulfillments: [],
    orderStatuses: [],
    searchQuery: '',
  };
}

export function filterRecords(records: SalesRecord[], filters: FilterState): SalesRecord[] {
  const query = filters.searchQuery.trim().toLowerCase();
  const catSet = filters.categories.length > 0 ? new Set(filters.categories) : null;
  const prodSet = filters.products.length > 0 ? new Set(filters.products) : null;
  const stateSet = filters.states.length > 0 ? new Set(filters.states) : null;
  const paySet = filters.paymentMethods.length > 0 ? new Set(filters.paymentMethods) : null;
  const fulSet = filters.fulfillments.length > 0 ? new Set(filters.fulfillments) : null;
  const statusSet = filters.orderStatuses.length > 0 ? new Set(filters.orderStatuses) : null;

  return records.filter((r) => {
    if (filters.startDate && r.orderDate < filters.startDate) return false;
    if (filters.endDate && r.orderDate > filters.endDate) return false;
    if (catSet && !catSet.has(r.category)) return false;
    if (prodSet && !prodSet.has(r.product)) return false;
    if (stateSet && !stateSet.has(r.shipState)) return false;
    if (paySet && !paySet.has(r.paymentMethod)) return false;
    if (fulSet && !fulSet.has(r.fulfillment)) return false;
    if (statusSet && !statusSet.has(r.orderStatus)) return false;

    if (query) {
      const matches =
        r.orderId.toLowerCase().includes(query) ||
        r.product.toLowerCase().includes(query) ||
        r.category.toLowerCase().includes(query) ||
        r.shipState.toLowerCase().includes(query) ||
        r.paymentMethod.toLowerCase().includes(query) ||
        r.fulfillment.toLowerCase().includes(query) ||
        r.orderStatus.toLowerCase().includes(query);
      if (!matches) return false;
    }
    return true;
  });
}

// Resolves order-level status priority when multiple line items share an Order_ID
const STATUS_PRIORITY: Record<string, number> = {
  Delivered: 4,
  Shipped: 3,
  Returned: 2,
  Cancelled: 1,
};

function getOrderStatusMap(records: SalesRecord[]): Map<string, string> {
  const map = new Map<string, string>();
  for (const r of records) {
    const existing = map.get(r.orderId);
    if (!existing) {
      map.set(r.orderId, r.orderStatus);
    } else {
      const currentPrio = STATUS_PRIORITY[r.orderStatus] ?? 0;
      const prevPrio = STATUS_PRIORITY[existing] ?? 0;
      if (currentPrio > prevPrio) {
        map.set(r.orderId, r.orderStatus);
      }
    }
  }
  return map;
}

export function computeDashboardAnalytics(records: SalesRecord[]): DashboardAnalytics {
  let deliveredSales = 0;
  let shippedSales = 0;
  let returnedSales = 0;
  let cancelledSales = 0;
  let grossRecordedSales = 0;

  let deliveredProfit = 0;
  let shippedProfit = 0;
  let grossProfit = 0;

  let deliveredUnits = 0;
  let activeUnits = 0;
  let grossUnits = 0;
  let discountSum = 0;

  // Aggregation maps
  const monthlyMap = new Map<
    string,
    {
      deliveredSales: number;
      activeSales: number;
      grossSales: number;
      profit: number;
      deliveredProfit: number;
      units: number;
      orderIds: Set<string>;
      deliveredOrderIds: Set<string>;
      returnedOrderIds: Set<string>;
      cancelledOrderIds: Set<string>;
    }
  >();

  const categoryMap = new Map<
    string,
    {
      deliveredSales: number;
      activeSales: number;
      grossSales: number;
      deliveredProfit: number;
      profit: number;
      units: number;
      lostValue: number;
      orderIds: Set<string>;
      deliveredOrderIds: Set<string>;
      shippedOrderIds: Set<string>;
      returnedOrderIds: Set<string>;
      cancelledOrderIds: Set<string>;
    }
  >();

  const productMap = new Map<
    string,
    {
      category: string;
      deliveredSales: number;
      activeSales: number;
      grossSales: number;
      deliveredProfit: number;
      profit: number;
      units: number;
      unitPriceSum: number;
      rowCount: number;
      orderIds: Set<string>;
      returnedOrderIds: Set<string>;
      cancelledOrderIds: Set<string>;
    }
  >();

  const paymentMap = new Map<
    string,
    {
      deliveredSales: number;
      activeSales: number;
      grossSales: number;
      deliveredProfit: number;
      profit: number;
      orderIds: Set<string>;
      deliveredOrderIds: Set<string>;
      returnedOrderIds: Set<string>;
      cancelledOrderIds: Set<string>;
    }
  >();

  const fulfillmentMap = new Map<
    string,
    {
      deliveredSales: number;
      activeSales: number;
      grossSales: number;
      deliveredProfit: number;
      profit: number;
      orderIds: Set<string>;
      deliveredOrderIds: Set<string>;
      shippedOrderIds: Set<string>;
      returnedOrderIds: Set<string>;
      cancelledOrderIds: Set<string>;
    }
  >();

  const stateMap = new Map<
    string,
    {
      deliveredSales: number;
      activeSales: number;
      grossSales: number;
      deliveredProfit: number;
      profit: number;
      units: number;
      orderIds: Set<string>;
      deliveredOrderIds: Set<string>;
      returnedOrderIds: Set<string>;
      cancelledOrderIds: Set<string>;
    }
  >();

  const statusMap = new Map<
    string,
    {
      orderIds: Set<string>;
      salesValue: number;
      profitValue: number;
      units: number;
    }
  >();

  for (const r of records) {
    const isDelivered = r.orderStatus === 'Delivered';
    const isShipped = r.orderStatus === 'Shipped';
    const isReturned = r.orderStatus === 'Returned';
    const isCancelled = r.orderStatus === 'Cancelled';
    const effectiveProfit = isCancelled || isReturned ? 0 : r.profitInr;

    grossRecordedSales += r.totalSalesInr;
    grossProfit += r.profitInr;
    grossUnits += r.quantity;
    discountSum += r.discountPct;

    if (isDelivered) {
      deliveredSales += r.totalSalesInr;
      deliveredProfit += r.profitInr;
      deliveredUnits += r.quantity;
      activeUnits += r.quantity;
    } else if (isShipped) {
      shippedSales += r.totalSalesInr;
      shippedProfit += r.profitInr;
      activeUnits += r.quantity;
    } else if (isReturned) {
      returnedSales += r.totalSalesInr;
    } else if (isCancelled) {
      cancelledSales += r.totalSalesInr;
    }

    // Monthly
    let mEntry = monthlyMap.get(r.yearMonth);
    if (!mEntry) {
      mEntry = {
        deliveredSales: 0,
        activeSales: 0,
        grossSales: 0,
        profit: 0,
        deliveredProfit: 0,
        units: 0,
        orderIds: new Set(),
        deliveredOrderIds: new Set(),
        returnedOrderIds: new Set(),
        cancelledOrderIds: new Set(),
      };
      monthlyMap.set(r.yearMonth, mEntry);
    }
    mEntry.grossSales += r.totalSalesInr;
    mEntry.profit += effectiveProfit;
    mEntry.orderIds.add(r.orderId);
    if (isDelivered) {
      mEntry.deliveredSales += r.totalSalesInr;
      mEntry.activeSales += r.totalSalesInr;
      mEntry.deliveredProfit += r.profitInr;
      mEntry.units += r.quantity;
      mEntry.deliveredOrderIds.add(r.orderId);
    } else if (isShipped) {
      mEntry.activeSales += r.totalSalesInr;
      mEntry.units += r.quantity;
    } else if (isReturned) {
      mEntry.returnedOrderIds.add(r.orderId);
    } else if (isCancelled) {
      mEntry.cancelledOrderIds.add(r.orderId);
    }

    // Category
    let cEntry = categoryMap.get(r.category);
    if (!cEntry) {
      cEntry = {
        deliveredSales: 0,
        activeSales: 0,
        grossSales: 0,
        deliveredProfit: 0,
        profit: 0,
        units: 0,
        lostValue: 0,
        orderIds: new Set(),
        deliveredOrderIds: new Set(),
        shippedOrderIds: new Set(),
        returnedOrderIds: new Set(),
        cancelledOrderIds: new Set(),
      };
      categoryMap.set(r.category, cEntry);
    }
    cEntry.grossSales += r.totalSalesInr;
    cEntry.profit += effectiveProfit;
    cEntry.orderIds.add(r.orderId);
    if (isDelivered) {
      cEntry.deliveredSales += r.totalSalesInr;
      cEntry.activeSales += r.totalSalesInr;
      cEntry.deliveredProfit += r.profitInr;
      cEntry.units += r.quantity;
      cEntry.deliveredOrderIds.add(r.orderId);
    } else if (isShipped) {
      cEntry.activeSales += r.totalSalesInr;
      cEntry.units += r.quantity;
      cEntry.shippedOrderIds.add(r.orderId);
    } else if (isReturned) {
      cEntry.lostValue += r.totalSalesInr;
      cEntry.returnedOrderIds.add(r.orderId);
    } else if (isCancelled) {
      cEntry.lostValue += r.totalSalesInr;
      cEntry.cancelledOrderIds.add(r.orderId);
    }

    // Product
    let pEntry = productMap.get(r.product);
    if (!pEntry) {
      pEntry = {
        category: r.category,
        deliveredSales: 0,
        activeSales: 0,
        grossSales: 0,
        deliveredProfit: 0,
        profit: 0,
        units: 0,
        unitPriceSum: 0,
        rowCount: 0,
        orderIds: new Set(),
        returnedOrderIds: new Set(),
        cancelledOrderIds: new Set(),
      };
      productMap.set(r.product, pEntry);
    }
    pEntry.grossSales += r.totalSalesInr;
    pEntry.profit += effectiveProfit;
    pEntry.unitPriceSum += r.unitPriceInr;
    pEntry.rowCount += 1;
    pEntry.orderIds.add(r.orderId);
    if (isDelivered) {
      pEntry.deliveredSales += r.totalSalesInr;
      pEntry.activeSales += r.totalSalesInr;
      pEntry.deliveredProfit += r.profitInr;
      pEntry.units += r.quantity;
    } else if (isShipped) {
      pEntry.activeSales += r.totalSalesInr;
      pEntry.units += r.quantity;
    } else if (isReturned) {
      pEntry.returnedOrderIds.add(r.orderId);
    } else if (isCancelled) {
      pEntry.cancelledOrderIds.add(r.orderId);
    }

    // Payment
    let payEntry = paymentMap.get(r.paymentMethod);
    if (!payEntry) {
      payEntry = {
        deliveredSales: 0,
        activeSales: 0,
        grossSales: 0,
        deliveredProfit: 0,
        profit: 0,
        orderIds: new Set(),
        deliveredOrderIds: new Set(),
        returnedOrderIds: new Set(),
        cancelledOrderIds: new Set(),
      };
      paymentMap.set(r.paymentMethod, payEntry);
    }
    payEntry.grossSales += r.totalSalesInr;
    payEntry.profit += effectiveProfit;
    payEntry.orderIds.add(r.orderId);
    if (isDelivered) {
      payEntry.deliveredSales += r.totalSalesInr;
      payEntry.activeSales += r.totalSalesInr;
      payEntry.deliveredProfit += r.profitInr;
      payEntry.deliveredOrderIds.add(r.orderId);
    } else if (isShipped) {
      payEntry.activeSales += r.totalSalesInr;
    } else if (isReturned) {
      payEntry.returnedOrderIds.add(r.orderId);
    } else if (isCancelled) {
      payEntry.cancelledOrderIds.add(r.orderId);
    }

    // Fulfillment
    let fEntry = fulfillmentMap.get(r.fulfillment);
    if (!fEntry) {
      fEntry = {
        deliveredSales: 0,
        activeSales: 0,
        grossSales: 0,
        deliveredProfit: 0,
        profit: 0,
        orderIds: new Set(),
        deliveredOrderIds: new Set(),
        shippedOrderIds: new Set(),
        returnedOrderIds: new Set(),
        cancelledOrderIds: new Set(),
      };
      fulfillmentMap.set(r.fulfillment, fEntry);
    }
    fEntry.grossSales += r.totalSalesInr;
    fEntry.profit += effectiveProfit;
    fEntry.orderIds.add(r.orderId);
    if (isDelivered) {
      fEntry.deliveredSales += r.totalSalesInr;
      fEntry.activeSales += r.totalSalesInr;
      fEntry.deliveredProfit += r.profitInr;
      fEntry.deliveredOrderIds.add(r.orderId);
    } else if (isShipped) {
      fEntry.activeSales += r.totalSalesInr;
      fEntry.shippedOrderIds.add(r.orderId);
    } else if (isReturned) {
      fEntry.returnedOrderIds.add(r.orderId);
    } else if (isCancelled) {
      fEntry.cancelledOrderIds.add(r.orderId);
    }

    // State
    let sEntry = stateMap.get(r.shipState);
    if (!sEntry) {
      sEntry = {
        deliveredSales: 0,
        activeSales: 0,
        grossSales: 0,
        deliveredProfit: 0,
        profit: 0,
        units: 0,
        orderIds: new Set(),
        deliveredOrderIds: new Set(),
        returnedOrderIds: new Set(),
        cancelledOrderIds: new Set(),
      };
      stateMap.set(r.shipState, sEntry);
    }
    sEntry.grossSales += r.totalSalesInr;
    sEntry.profit += effectiveProfit;
    sEntry.orderIds.add(r.orderId);
    if (isDelivered) {
      sEntry.deliveredSales += r.totalSalesInr;
      sEntry.activeSales += r.totalSalesInr;
      sEntry.deliveredProfit += r.profitInr;
      sEntry.units += r.quantity;
      sEntry.deliveredOrderIds.add(r.orderId);
    } else if (isShipped) {
      sEntry.activeSales += r.totalSalesInr;
      sEntry.units += r.quantity;
    } else if (isReturned) {
      sEntry.returnedOrderIds.add(r.orderId);
    } else if (isCancelled) {
      sEntry.cancelledOrderIds.add(r.orderId);
    }

    // Status distribution
    let stEntry = statusMap.get(r.orderStatus);
    if (!stEntry) {
      stEntry = {
        orderIds: new Set(),
        salesValue: 0,
        profitValue: 0,
        units: 0,
      };
      statusMap.set(r.orderStatus, stEntry);
    }
    stEntry.orderIds.add(r.orderId);
    stEntry.salesValue += r.totalSalesInr;
    stEntry.profitValue += effectiveProfit;
    stEntry.units += r.quantity;
  }

  // Unique Order_ID counts
  const orderStatusMap = getOrderStatusMap(records);
  const totalOrders = orderStatusMap.size;
  let deliveredOrders = 0;
  let shippedOrders = 0;
  let returnedOrders = 0;
  let cancelledOrders = 0;

  for (const status of orderStatusMap.values()) {
    if (status === 'Delivered') deliveredOrders += 1;
    else if (status === 'Shipped') shippedOrders += 1;
    else if (status === 'Returned') returnedOrders += 1;
    else if (status === 'Cancelled') cancelledOrders += 1;
  }

  const activeOrders = deliveredOrders + shippedOrders;
  const activeSales = deliveredSales + shippedSales;
  const realizedProfit = deliveredProfit + shippedProfit;
  const lostSales = returnedSales + cancelledSales;

  const kpis: KPISummary = {
    deliveredSales,
    shippedSales,
    activeSales,
    returnedSales,
    cancelledSales,
    grossRecordedSales,
    lostSales,
    deliveredProfit,
    shippedProfit,
    realizedProfit,
    grossProfit,
    totalOrders,
    deliveredOrders,
    shippedOrders,
    activeOrders,
    returnedOrders,
    cancelledOrders,
    deliveredUnits,
    activeUnits,
    grossUnits,
    aovDelivered: deliveredOrders > 0 ? deliveredSales / deliveredOrders : 0,
    aovActive: activeOrders > 0 ? activeSales / activeOrders : 0,
    profitMarginDeliveredPct: deliveredSales > 0 ? (deliveredProfit / deliveredSales) * 100 : 0,
    profitMarginActivePct: activeSales > 0 ? (realizedProfit / activeSales) * 100 : 0,
    returnRatePct: totalOrders > 0 ? (returnedOrders / totalOrders) * 100 : 0,
    cancellationRatePct: totalOrders > 0 ? (cancelledOrders / totalOrders) * 100 : 0,
    fulfillmentSuccessRatePct: totalOrders > 0 ? (deliveredOrders / totalOrders) * 100 : 0,
    avgDiscountPct: records.length > 0 ? discountSum / records.length : 0,
  };

  const monthly: MonthlyMetric[] = Array.from(monthlyMap.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([yearMonth, m]) => ({
      yearMonth,
      label: formatMonthLabel(yearMonth),
      deliveredSales: m.deliveredSales,
      activeSales: m.activeSales,
      grossSales: m.grossSales,
      profit: m.profit,
      deliveredProfit: m.deliveredProfit,
      orders: m.orderIds.size,
      deliveredOrders: m.deliveredOrderIds.size,
      returnedOrders: m.returnedOrderIds.size,
      cancelledOrders: m.cancelledOrderIds.size,
      units: m.units,
      profitMarginPct: m.activeSales > 0 ? (m.profit / m.activeSales) * 100 : 0,
    }));

  const categories: CategoryMetric[] = Array.from(categoryMap.entries())
    .map(([category, c]) => {
      const orders = c.orderIds.size;
      return {
        category,
        deliveredSales: c.deliveredSales,
        activeSales: c.activeSales,
        grossSales: c.grossSales,
        deliveredProfit: c.deliveredProfit,
        profit: c.profit,
        units: c.units,
        orders,
        deliveredOrders: c.deliveredOrderIds.size,
        shippedOrders: c.shippedOrderIds.size,
        returnedOrders: c.returnedOrderIds.size,
        cancelledOrders: c.cancelledOrderIds.size,
        returnRatePct: orders > 0 ? (c.returnedOrderIds.size / orders) * 100 : 0,
        cancellationRatePct: orders > 0 ? (c.cancelledOrderIds.size / orders) * 100 : 0,
        lostValue: c.lostValue,
        deliveredMarginPct: c.deliveredSales > 0 ? (c.deliveredProfit / c.deliveredSales) * 100 : 0,
        profitMarginPct: c.activeSales > 0 ? (c.profit / c.activeSales) * 100 : 0,
      };
    })
    .sort((a, b) => b.deliveredSales - a.deliveredSales);

  const products: ProductMetric[] = Array.from(productMap.entries()).map(([product, p]) => {
    const orders = p.orderIds.size;
    return {
      product,
      category: p.category,
      deliveredSales: p.deliveredSales,
      activeSales: p.activeSales,
      grossSales: p.grossSales,
      deliveredProfit: p.deliveredProfit,
      profit: p.profit,
      units: p.units,
      orders,
      returnedOrders: p.returnedOrderIds.size,
      cancelledOrders: p.cancelledOrderIds.size,
      returnRatePct: orders > 0 ? (p.returnedOrderIds.size / orders) * 100 : 0,
      cancellationRatePct: orders > 0 ? (p.cancelledOrderIds.size / orders) * 100 : 0,
      deliveredMarginPct: p.deliveredSales > 0 ? (p.deliveredProfit / p.deliveredSales) * 100 : 0,
      profitMarginPct: p.activeSales > 0 ? (p.profit / p.activeSales) * 100 : 0,
      avgUnitPrice: p.rowCount > 0 ? p.unitPriceSum / p.rowCount : 0,
    };
  });

  const topProductsBySales = [...products]
    .sort((a, b) => b.deliveredSales - a.deliveredSales)
    .slice(0, 10);

  const topProductsByProfit = [...products]
    .sort((a, b) => b.deliveredProfit - a.deliveredProfit)
    .slice(0, 10);

  const payments: PaymentMetric[] = Array.from(paymentMap.entries())
    .map(([paymentMethod, p]) => ({
      paymentMethod,
      deliveredSales: p.deliveredSales,
      activeSales: p.activeSales,
      grossSales: p.grossSales,
      deliveredProfit: p.deliveredProfit,
      profit: p.profit,
      orders: p.orderIds.size,
      deliveredOrders: p.deliveredOrderIds.size,
      returnedOrders: p.returnedOrderIds.size,
      cancelledOrders: p.cancelledOrderIds.size,
      shareOfOrdersPct: totalOrders > 0 ? (p.orderIds.size / totalOrders) * 100 : 0,
      deliveredMarginPct: p.deliveredSales > 0 ? (p.deliveredProfit / p.deliveredSales) * 100 : 0,
      profitMarginPct: p.activeSales > 0 ? (p.profit / p.activeSales) * 100 : 0,
    }))
    .sort((a, b) => b.orders - a.orders);

  const fulfillments: FulfillmentMetric[] = Array.from(fulfillmentMap.entries())
    .map(([fulfillment, f]) => {
      const orders = f.orderIds.size;
      return {
        fulfillment,
        deliveredSales: f.deliveredSales,
        activeSales: f.activeSales,
        grossSales: f.grossSales,
        deliveredProfit: f.deliveredProfit,
        profit: f.profit,
        orders,
        deliveredOrders: f.deliveredOrderIds.size,
        shippedOrders: f.shippedOrderIds.size,
        returnedOrders: f.returnedOrderIds.size,
        cancelledOrders: f.cancelledOrderIds.size,
        shareOfOrdersPct: totalOrders > 0 ? (orders / totalOrders) * 100 : 0,
        returnRatePct: orders > 0 ? (f.returnedOrderIds.size / orders) * 100 : 0,
        cancellationRatePct: orders > 0 ? (f.cancelledOrderIds.size / orders) * 100 : 0,
        deliveredMarginPct: f.deliveredSales > 0 ? (f.deliveredProfit / f.deliveredSales) * 100 : 0,
        profitMarginPct: f.activeSales > 0 ? (f.profit / f.activeSales) * 100 : 0,
      };
    })
    .sort((a, b) => b.deliveredSales - a.deliveredSales);

  const totalStateSales = deliveredSales > 0 ? deliveredSales : activeSales;
  const states: StateMetric[] = Array.from(stateMap.entries())
    .map(([state, s]) => ({
      state,
      deliveredSales: s.deliveredSales,
      activeSales: s.activeSales,
      grossSales: s.grossSales,
      deliveredProfit: s.deliveredProfit,
      profit: s.profit,
      orders: s.orderIds.size,
      deliveredOrders: s.deliveredOrderIds.size,
      returnedOrders: s.returnedOrderIds.size,
      cancelledOrders: s.cancelledOrderIds.size,
      units: s.units,
      deliveredMarginPct: s.deliveredSales > 0 ? (s.deliveredProfit / s.deliveredSales) * 100 : 0,
      profitMarginPct: s.activeSales > 0 ? (s.profit / s.activeSales) * 100 : 0,
      shareOfSalesPct: totalStateSales > 0 ? (s.deliveredSales / totalStateSales) * 100 : 0,
    }))
    .sort((a, b) => b.deliveredSales - a.deliveredSales);

  const resolvedStatusCounts = new Map<string, number>();
  for (const status of orderStatusMap.values()) {
    resolvedStatusCounts.set(status, (resolvedStatusCounts.get(status) ?? 0) + 1);
  }

  const statusOrder = ['Delivered', 'Shipped', 'Cancelled', 'Returned'];
  const statusDistribution: StatusDistributionItem[] = Array.from(statusMap.entries())
    .map(([status, st]) => {
      const orderCount = resolvedStatusCounts.get(status) ?? st.orderIds.size;
      return {
        status,
        orders: orderCount,
        sharePct: totalOrders > 0 ? (orderCount / totalOrders) * 100 : 0,
        salesValue: st.salesValue,
        profitValue: st.profitValue,
        units: st.units,
      };
    })
    .sort((a, b) => {
      const ia = statusOrder.indexOf(a.status);
      const ib = statusOrder.indexOf(b.status);
      return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
    });

  const insights = generateBusinessInsights({
    kpis,
    monthly,
    categories,
    topProductsBySales,
    topProductsByProfit,
    payments,
    fulfillments,
    states,
  });

  return {
    kpis,
    monthly,
    categories,
    products,
    topProductsBySales,
    topProductsByProfit,
    payments,
    fulfillments,
    states,
    statusDistribution,
    insights,
  };
}

function generateBusinessInsights(input: {
  kpis: KPISummary;
  monthly: MonthlyMetric[];
  categories: CategoryMetric[];
  topProductsBySales: ProductMetric[];
  topProductsByProfit: ProductMetric[];
  payments: PaymentMetric[];
  fulfillments: FulfillmentMetric[];
  states: StateMetric[];
}): BusinessInsight[] {
  const insights: BusinessInsight[] = [];
  const { kpis, monthly, categories, topProductsBySales, topProductsByProfit, payments, fulfillments, states } = input;

  if (kpis.totalOrders === 0) return insights;

  // 1. Top Category
  if (categories.length > 0) {
    const topCat = categories[0];
    const share = kpis.deliveredSales > 0 ? (topCat.deliveredSales / kpis.deliveredSales) * 100 : 0;
    insights.push({
      id: 'top-category',
      category: 'Product',
      title: `${topCat.category} leads completed revenue`,
      summary: `${topCat.category} generated ${formatINRCompact(topCat.deliveredSales)} in delivered sales (${formatPct(share, 1)} of total delivered revenue) and ${formatINRCompact(topCat.deliveredProfit)} in delivered profit (${formatINRCompact(topCat.profit)} including in-transit).`,
      metricLabel: 'Delivered Margin',
      metricValue: formatPct(topCat.deliveredMarginPct, 1),
      recommendation: 'Prioritize inventory replenishment and seasonal promo allocation on top-performing SKUs in this category.',
    });
  }

  // 2. Top Profit Product vs Top Sales Product
  if (topProductsByProfit.length > 0 && topProductsBySales.length > 0) {
    const bestProfit = topProductsByProfit[0];
    const bestSales = topProductsBySales[0];
    const sameProduct = bestProfit.product === bestSales.product;
    insights.push({
      id: 'top-product',
      category: 'Product',
      title: sameProduct
        ? `${bestProfit.product} dominates both sales and profit`
        : `${bestProfit.product} is the highest profit generator`,
      summary: sameProduct
        ? `${bestProfit.product} (${bestProfit.category}) delivered ${formatINRCompact(bestProfit.deliveredSales)} in completed sales and ${formatINRCompact(bestProfit.deliveredProfit)} in delivered net profit at a ${formatPct(bestProfit.deliveredMarginPct, 1)} margin.`
        : `While ${bestSales.product} leads delivered sales (${formatINRCompact(bestSales.deliveredSales)}), ${bestProfit.product} produces the highest delivered net profit at ${formatINRCompact(bestProfit.deliveredProfit)} (${formatPct(bestProfit.deliveredMarginPct, 1)} margin).`,
      metricLabel: 'Delivered Profit',
      metricValue: formatINRCompact(bestProfit.deliveredProfit),
      recommendation: 'Protect pricing discipline and avoid deep discounting on high-margin hero SKUs.',
    });
  }

  // 3. Monthly Sales Trajectory (compare first half vs second half or latest 3 full months vs prior 3 months)
  if (monthly.length >= 4) {
    const mid = Math.floor(monthly.length / 2);
    const firstHalf = monthly.slice(0, mid);
    const secondHalf = monthly.slice(mid);
    const firstAvg = firstHalf.reduce((s, m) => s + m.deliveredSales, 0) / firstHalf.length;
    const secondAvg = secondHalf.reduce((s, m) => s + m.deliveredSales, 0) / secondHalf.length;
    const deltaPct = firstAvg > 0 ? ((secondAvg - firstAvg) / firstAvg) * 100 : 0;
    const peakMonth = [...monthly].sort((a, b) => b.deliveredSales - a.deliveredSales)[0];

    insights.push({
      id: 'sales-trend',
      category: 'Growth',
      title:
        deltaPct >= 2
          ? `Sales momentum is trending upward (+${formatPct(deltaPct, 1)})`
          : deltaPct <= -2
            ? `Recent monthly sales softened (${formatPct(deltaPct, 1)})`
            : 'Monthly sales performance remains steady',
      summary: `Comparing the recent half (${secondHalf[0].label}–${secondHalf[secondHalf.length - 1].label}) against the earlier period (${firstHalf[0].label}–${firstHalf[firstHalf.length - 1].label}), average monthly delivered sales shifted by ${deltaPct >= 0 ? '+' : ''}${formatPct(deltaPct, 1)}. Peak month was ${peakMonth.label} at ${formatINRCompact(peakMonth.deliveredSales)}.`,
      metricLabel: 'Peak Month',
      metricValue: `${peakMonth.label} (${formatINRCompact(peakMonth.deliveredSales)})`,
      recommendation: 'Align festive campaign inventory ahead of historical peak demand windows.',
    });
  }

  // 4. Returns & Cancellations Impact
  const highestCancelCat = [...categories].sort((a, b) => b.cancellationRatePct - a.cancellationRatePct)[0];
  const highestReturnCat = [...categories].sort((a, b) => b.returnRatePct - a.returnRatePct)[0];
  if (highestCancelCat && highestReturnCat) {
    insights.push({
      id: 'revenue-loss',
      category: 'Loss',
      title: `${formatPct(kpis.returnRatePct + kpis.cancellationRatePct, 2)} of orders lost to returns & cancellations`,
      summary: `${formatNumber(kpis.returnedOrders)} orders were returned (${formatPct(kpis.returnRatePct)}) and ${formatNumber(kpis.cancelledOrders)} were cancelled (${formatPct(kpis.cancellationRatePct)}), representing ${formatINRCompact(kpis.lostSales)} in unrealized order value with ₹0 recorded profit. ${highestCancelCat.category} has the highest cancellation rate (${formatPct(highestCancelCat.cancellationRatePct)}), while ${highestReturnCat.category} leads returns (${formatPct(highestReturnCat.returnRatePct)}).`,
      metricLabel: 'Unrealized Value',
      metricValue: formatINRCompact(kpis.lostSales),
      recommendation: `Audit pre-dispatch confirmation and product listing accuracy in ${highestCancelCat.category} and ${highestReturnCat.category}.`,
    });
  }

  // 5. Payment Method & Fulfillment Channel
  if (payments.length > 0 && fulfillments.length > 0) {
    const topPay = payments[0];
    const topFul = fulfillments[0];
    insights.push({
      id: 'payment-fulfillment',
      category: 'Channel',
      title: `${topPay.paymentMethod} & ${topFul.fulfillment} anchor order volume`,
      summary: `${topPay.paymentMethod} is the most popular payment method at ${formatPct(topPay.shareOfOrdersPct, 1)} of orders (${formatINRCompact(topPay.deliveredSales)} delivered sales). On logistics, ${topFul.fulfillment} delivers ${formatINRCompact(topFul.deliveredSales)} across ${formatNumber(topFul.orders)} orders (${formatPct(topFul.shareOfOrdersPct, 1)} share).`,
      metricLabel: 'Top Payment Share',
      metricValue: formatPct(topPay.shareOfOrdersPct, 1),
      recommendation: 'Monitor COD cancellation exposure and encourage instant UPI checkout incentives.',
    });
  }

  // 6. Geographic Concentration
  if (states.length >= 2) {
    const bestState = states[0];
    const lowestState = states[states.length - 1];
    insights.push({
      id: 'geo-performance',
      category: 'Geography',
      title: `${bestState.state} ranks #1 nationally`,
      summary: `${bestState.state} leads India with ${formatINRCompact(bestState.deliveredSales)} in delivered sales (${formatPct(bestState.shareOfSalesPct, 1)} share) and ${formatINRCompact(bestState.deliveredProfit)} in delivered profit across ${formatNumber(bestState.orders)} orders. By comparison, ${lowestState.state} recorded ${formatINRCompact(lowestState.deliveredSales)} (${formatNumber(lowestState.orders)} orders).`,
      metricLabel: 'Top State Sales',
      metricValue: formatINRCompact(bestState.deliveredSales),
      recommendation: `Expand regional fulfillment stock in ${bestState.state} while testing targeted regional promotions in ${lowestState.state}.`,
    });
  }

  return insights;
}
