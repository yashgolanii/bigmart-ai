// ============================================================
// Big Mart AI — Mock Data Engine
// Generates rich, realistic retail data for the dashboard
// ============================================================

// Seed-based random for consistency
const seededRandom = (seed) => {
  let s = seed;
  return () => {
    s = (s * 16807 + 0) % 2147483647;
    return (s - 1) / 2147483646;
  };
};

const rand = seededRandom(42);
const randBetween = (min, max) => Math.floor(rand() * (max - min + 1)) + min;
const randFloat = (min, max) => +(rand() * (max - min) + min).toFixed(2);
const pick = (arr) => arr[Math.floor(rand() * arr.length)];

// ============================================================
// CATEGORIES & PRODUCTS
// ============================================================
export const categories = [
  'Beverages', 'Snacks', 'Dairy', 'Bakery', 'Frozen Foods',
  'Canned Goods', 'Personal Care', 'Household', 'Produce', 'Meat & Poultry'
];

const brandNames = [
  'FreshVale', 'NutriMax', 'GoldenHarvest', 'PureBite', 'VitaChoice',
  'CrispCo', 'DailyFresh', 'HomeTaste', 'NatureFirst', 'PrimePick',
  'SunGlow', 'TrueBlend', 'UltraClean', 'WellNest', 'ZestLife'
];

const productTemplates = {
  'Beverages': [
    'Cola 500ml', 'Orange Juice 1L', 'Mineral Water 1.5L', 'Energy Drink 250ml',
    'Green Tea 500ml', 'Mango Nectar 1L', 'Sparkling Water 750ml', 'Iced Coffee 330ml'
  ],
  'Snacks': [
    'Potato Chips Classic 150g', 'Tortilla Chips 200g', 'Pretzels 250g', 'Mixed Nuts 300g',
    'Popcorn Butter 100g', 'Rice Crackers 120g', 'Trail Mix 350g', 'Granola Bar 6pk'
  ],
  'Dairy': [
    'Whole Milk 1L', 'Greek Yogurt 500g', 'Cheddar Cheese 200g', 'Butter 250g',
    'Cream Cheese 150g', 'Mozzarella 300g', 'Skimmed Milk 1L', 'Cottage Cheese 200g'
  ],
  'Bakery': [
    'White Bread 400g', 'Whole Wheat Bread 400g', 'Croissants 4pk', 'Bagels 6pk',
    'Muffins Blueberry 4pk', 'Dinner Rolls 8pk', 'Sourdough Loaf 500g', 'Brioche 300g'
  ],
  'Frozen Foods': [
    'Frozen Pizza Margherita', 'Ice Cream Vanilla 1L', 'Frozen Vegetables 500g', 'Fish Sticks 400g',
    'Frozen Berries Mix 300g', 'Chicken Nuggets 500g', 'Frozen Waffles 8pk', 'Ice Cream Bars 6pk'
  ],
  'Canned Goods': [
    'Tomato Soup 400ml', 'Baked Beans 400g', 'Canned Corn 340g', 'Tuna in Water 185g',
    'Chickpeas 400g', 'Coconut Milk 400ml', 'Canned Peaches 420g', 'Tomato Paste 200g'
  ],
  'Personal Care': [
    'Shampoo 400ml', 'Body Wash 500ml', 'Toothpaste 150g', 'Deodorant 150ml',
    'Hand Soap 250ml', 'Face Wash 200ml', 'Moisturizer 100ml', 'Sunscreen SPF50 200ml'
  ],
  'Household': [
    'Dish Soap 750ml', 'Laundry Detergent 2L', 'Paper Towels 6pk', 'Toilet Paper 12pk',
    'All-Purpose Cleaner 1L', 'Trash Bags 30pk', 'Sponges 4pk', 'Air Freshener 300ml'
  ],
  'Produce': [
    'Bananas 1kg', 'Apples Red 1kg', 'Tomatoes Roma 500g', 'Lettuce Iceberg',
    'Avocados 3pk', 'Lemons 500g', 'Bell Peppers 3pk', 'Carrots 1kg'
  ],
  'Meat & Poultry': [
    'Chicken Breast 500g', 'Ground Beef 500g', 'Pork Chops 400g', 'Turkey Slices 200g',
    'Beef Steak 300g', 'Sausages 6pk', 'Chicken Wings 1kg', 'Bacon 200g'
  ]
};

// Generate 80 products
export const products = [];
let skuCounter = 1001;

categories.forEach(cat => {
  const templates = productTemplates[cat];
  templates.forEach(name => {
    const brand = pick(brandNames);
    const basePrice = randFloat(1.5, 25);
    const costPrice = +(basePrice * randFloat(0.4, 0.7)).toFixed(2);
    const avgDailySales = randBetween(5, 80);

    products.push({
      id: `SKU-${skuCounter++}`,
      name: `${brand} ${name}`,
      shortName: name,
      brand,
      category: cat,
      price: basePrice,
      costPrice,
      currentStock: randBetween(5, 300),
      reorderPoint: randBetween(15, 50),
      maxShelfCapacity: randBetween(30, 120),
      shelfLocation: `${pick(['A', 'B', 'C', 'D', 'E'])}${randBetween(1, 8)}-${pick(['T', 'M', 'B'])}`,
      avgDailySales,
      supplier: `${pick(['Alpha', 'Beta', 'Gamma', 'Delta', 'Omega'])} Distributors`,
      leadTimeDays: randBetween(1, 5),
      weight: randFloat(0.1, 5),
      barcode: `${randBetween(100000000000, 999999999999)}`,
      isTopSeller: rand() > 0.7,
      lastRestocked: new Date(2026, 2, randBetween(15, 24)).toISOString(),
    });
  });
});

// ============================================================
// SALES HISTORY (60 days, per product)
// ============================================================
const generateDate = (daysAgo) => {
  const d = new Date(2026, 2, 25);
  d.setDate(d.getDate() - daysAgo);
  return d.toISOString().split('T')[0];
};

export const salesHistory = [];
const dailyTotals = {};

for (let day = 0; day < 60; day++) {
  const date = generateDate(day);
  dailyTotals[date] = { revenue: 0, units: 0, transactions: 0 };

  products.forEach(product => {
    const dayOfWeek = new Date(date).getDay();
    const weekendMultiplier = (dayOfWeek === 0 || dayOfWeek === 6) ? 1.35 : 1;
    const seasonalNoise = 1 + Math.sin(day / 7) * 0.15;
    const randomNoise = 0.6 + rand() * 0.8;
    const unitsSold = Math.max(0, Math.round(
      product.avgDailySales * weekendMultiplier * seasonalNoise * randomNoise
    ));
    const revenue = +(unitsSold * product.price).toFixed(2);

    salesHistory.push({
      date,
      productId: product.id,
      unitsSold,
      revenue,
      returns: rand() > 0.92 ? randBetween(1, 3) : 0,
    });

    dailyTotals[date].revenue += revenue;
    dailyTotals[date].units += unitsSold;
    dailyTotals[date].transactions += unitsSold > 0 ? 1 : 0;
  });
}

export const dailySalesAggregated = Object.entries(dailyTotals)
  .map(([date, data]) => ({
    date,
    revenue: +data.revenue.toFixed(2),
    units: data.units,
    transactions: data.transactions,
  }))
  .sort((a, b) => a.date.localeCompare(b.date));

// ============================================================
// DEMAND FORECASTS (next 14 days, per product)
// ============================================================
export const demandForecasts = [];

products.forEach(product => {
  for (let day = 1; day <= 14; day++) {
    const futureDate = new Date(2026, 2, 25);
    futureDate.setDate(futureDate.getDate() + day);
    const dateStr = futureDate.toISOString().split('T')[0];
    const dayOfWeek = futureDate.getDay();
    const weekendMultiplier = (dayOfWeek === 0 || dayOfWeek === 6) ? 1.3 : 1;
    const trend = 1 + (day * 0.005);
    const noise = 0.85 + rand() * 0.3;
    const predicted = Math.round(product.avgDailySales * weekendMultiplier * trend * noise);
    const confidence = randFloat(0.7, 0.95);
    const lower = Math.round(predicted * (1 - (1 - confidence)));
    const upper = Math.round(predicted * (1 + (1 - confidence)));

    demandForecasts.push({
      date: dateStr,
      productId: product.id,
      predicted,
      lower,
      upper,
      confidence,
    });
  }
});

// ============================================================
// SHELF SCANS
// ============================================================
const storeAisles = ['Aisle 1 - Beverages', 'Aisle 2 - Snacks & Chips', 'Aisle 3 - Dairy & Eggs',
  'Aisle 4 - Bakery', 'Aisle 5 - Frozen', 'Aisle 6 - Canned & Packaged',
  'Aisle 7 - Personal Care', 'Aisle 8 - Household', 'Aisle 9 - Produce', 'Aisle 10 - Meat'];

const scanStatusOptions = ['Analyzed', 'Analyzed', 'Analyzed', 'Processing', 'Pending'];

export const shelfScans = [];
for (let i = 0; i < 30; i++) {
  const scanDate = new Date(2026, 2, randBetween(10, 25));
  const aisle = pick(storeAisles);
  const gapsFound = randBetween(0, 6);
  const productsDetected = randBetween(15, 45);
  const complianceScore = Math.max(60, Math.min(100, 100 - gapsFound * randBetween(3, 8)));

  shelfScans.push({
    id: `SCAN-${1000 + i}`,
    timestamp: scanDate.toISOString(),
    aisle,
    section: `Section ${pick(['A', 'B', 'C'])}`,
    scannedBy: pick(['John M.', 'Sarah K.', 'Mike D.', 'Lisa P.', 'Tom R.']),
    status: pick(scanStatusOptions),
    productsDetected,
    gapsFound,
    misplacedItems: randBetween(0, 3),
    complianceScore,
    imageUrl: null,
  });
}
shelfScans.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

// ============================================================
// SHELF COMPLIANCE BY ZONE
// ============================================================
export const shelfComplianceByZone = [
  { zone: 'A1', name: 'Beverages Front', score: randBetween(75, 99), gaps: randBetween(0, 3) },
  { zone: 'A2', name: 'Beverages Back', score: randBetween(70, 95), gaps: randBetween(0, 4) },
  { zone: 'B1', name: 'Snacks Left', score: randBetween(80, 99), gaps: randBetween(0, 2) },
  { zone: 'B2', name: 'Snacks Right', score: randBetween(65, 95), gaps: randBetween(0, 5) },
  { zone: 'C1', name: 'Dairy Cooler', score: randBetween(85, 99), gaps: randBetween(0, 2) },
  { zone: 'C2', name: 'Dairy Shelf', score: randBetween(70, 90), gaps: randBetween(0, 4) },
  { zone: 'D1', name: 'Bakery Display', score: randBetween(60, 90), gaps: randBetween(1, 5) },
  { zone: 'D2', name: 'Bakery Rack', score: randBetween(75, 95), gaps: randBetween(0, 3) },
  { zone: 'E1', name: 'Frozen Aisle', score: randBetween(80, 98), gaps: randBetween(0, 2) },
  { zone: 'E2', name: 'Frozen End-Cap', score: randBetween(65, 92), gaps: randBetween(0, 4) },
  { zone: 'F1', name: 'Canned Goods', score: randBetween(85, 99), gaps: randBetween(0, 2) },
  { zone: 'F2', name: 'Household Upper', score: randBetween(70, 95), gaps: randBetween(0, 3) },
  { zone: 'G1', name: 'Personal Care', score: randBetween(75, 97), gaps: randBetween(0, 3) },
  { zone: 'G2', name: 'Produce Fresh', score: randBetween(60, 85), gaps: randBetween(1, 6) },
  { zone: 'H1', name: 'Meat Counter', score: randBetween(80, 99), gaps: randBetween(0, 2) },
  { zone: 'H2', name: 'Checkout Lane', score: randBetween(85, 99), gaps: randBetween(0, 2) },
];

// ============================================================
// ALERTS
// ============================================================
const alertTypes = [
  { type: 'stockout_risk', label: 'Stockout Risk', severity: 'critical', icon: 'alert-triangle' },
  { type: 'shelf_gap', label: 'Shelf Gap Detected', severity: 'warning', icon: 'layout-grid' },
  { type: 'demand_spike', label: 'Demand Spike', severity: 'warning', icon: 'trending-up' },
  { type: 'forecast_deviation', label: 'Forecast Deviation', severity: 'info', icon: 'bar-chart-2' },
  { type: 'low_compliance', label: 'Low Compliance', severity: 'warning', icon: 'shield-alert' },
  { type: 'price_anomaly', label: 'Price Anomaly', severity: 'info', icon: 'dollar-sign' },
  { type: 'expiry_warning', label: 'Expiry Warning', severity: 'critical', icon: 'clock' },
  { type: 'restock_overdue', label: 'Restock Overdue', severity: 'critical', icon: 'package' },
];

export const alerts = [];
for (let i = 0; i < 45; i++) {
  const alertDef = pick(alertTypes);
  const product = pick(products);
  const alertDate = new Date(2026, 2, randBetween(20, 25), randBetween(6, 22), randBetween(0, 59));

  let message = '';
  switch (alertDef.type) {
    case 'stockout_risk':
      message = `${product.name} stock is at ${randBetween(2, 10)} units — below reorder point of ${product.reorderPoint}`;
      break;
    case 'shelf_gap':
      message = `Empty slot detected at ${product.shelfLocation} for ${product.shortName}`;
      break;
    case 'demand_spike':
      message = `${product.shortName} demand up ${randBetween(30, 120)}% vs. forecast for today`;
      break;
    case 'forecast_deviation':
      message = `Actual sales for ${product.shortName} deviated ${randBetween(15, 45)}% from prediction`;
      break;
    case 'low_compliance':
      message = `Shelf compliance in ${product.shelfLocation.split('-')[0]} dropped below ${randBetween(65, 75)}%`;
      break;
    case 'price_anomaly':
      message = `Price mismatch for ${product.shortName}: shelf $${product.price} vs POS $${(product.price * randFloat(0.9, 1.1)).toFixed(2)}`;
      break;
    case 'expiry_warning':
      message = `${randBetween(5, 20)} units of ${product.shortName} expiring in ${randBetween(1, 3)} days`;
      break;
    case 'restock_overdue':
      message = `${product.shortName} restock was due ${randBetween(1, 4)} days ago — currently at ${randBetween(3, 12)} units`;
      break;
  }

  alerts.push({
    id: `ALT-${2000 + i}`,
    ...alertDef,
    productId: product.id,
    productName: product.name,
    message,
    timestamp: alertDate.toISOString(),
    acknowledged: rand() > 0.65,
    assignedTo: rand() > 0.5 ? pick(['John M.', 'Sarah K.', 'Mike D.', 'Lisa P.']) : null,
  });
}
alerts.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

// ============================================================
// STORE KPIs
// ============================================================
const last7DaysSales = dailySalesAggregated.slice(-7);
const prev7DaysSales = dailySalesAggregated.slice(-14, -7);
const last7Revenue = last7DaysSales.reduce((s, d) => s + d.revenue, 0);
const prev7Revenue = prev7DaysSales.reduce((s, d) => s + d.revenue, 0);

export const storeKPIs = {
  totalSKUs: products.length,
  activeSKUs: products.filter(p => p.currentStock > 0).length,
  totalRevenue7Days: +last7Revenue.toFixed(2),
  revenueChange: +(((last7Revenue - prev7Revenue) / prev7Revenue) * 100).toFixed(1),
  totalUnits7Days: last7DaysSales.reduce((s, d) => s + d.units, 0),
  shelfGapsDetected: shelfScans.slice(0, 7).reduce((s, sc) => s + sc.gapsFound, 0),
  avgComplianceScore: +(shelfComplianceByZone.reduce((s, z) => s + z.score, 0) / shelfComplianceByZone.length).toFixed(1),
  forecastAccuracy: randFloat(85, 94),
  atRiskItems: alerts.filter(a => a.type === 'stockout_risk' && !a.acknowledged).length,
  criticalAlerts: alerts.filter(a => a.severity === 'critical' && !a.acknowledged).length,
  pendingRestocks: products.filter(p => p.currentStock <= p.reorderPoint).length,
  avgDailyRevenue: +(last7Revenue / 7).toFixed(2),
};

// ============================================================
// HOURLY TRAFFIC PATTERN (for today)
// ============================================================
export const hourlyTraffic = [];
for (let h = 6; h <= 22; h++) {
  const peakMultiplier = (h >= 11 && h <= 14) ? 1.5 : (h >= 17 && h <= 20) ? 1.8 : 1;
  hourlyTraffic.push({
    hour: `${h}:00`,
    customers: Math.round(randBetween(20, 60) * peakMultiplier),
    transactions: Math.round(randBetween(15, 45) * peakMultiplier),
  });
}

// ============================================================
// CATEGORY PERFORMANCE
// ============================================================
export const categoryPerformance = categories.map(cat => {
  const catProducts = products.filter(p => p.category === cat);
  const catSales = salesHistory.filter(s =>
    catProducts.some(p => p.id === s.productId) && s.date >= generateDate(7)
  );
  return {
    category: cat,
    totalRevenue: +catSales.reduce((s, sl) => s + sl.revenue, 0).toFixed(2),
    totalUnits: catSales.reduce((s, sl) => s + sl.unitsSold, 0),
    productCount: catProducts.length,
    avgComplianceScore: randBetween(72, 96),
    topProduct: catProducts.sort((a, b) => b.avgDailySales - a.avgDailySales)[0]?.name || '',
  };
});

// ============================================================
// TOP SELLERS & AT-RISK ITEMS
// ============================================================
export const topSellers = products
  .sort((a, b) => b.avgDailySales - a.avgDailySales)
  .slice(0, 10)
  .map(p => ({
    ...p,
    weeklyRevenue: +(p.avgDailySales * 7 * p.price).toFixed(2),
    daysOfStock: Math.round(p.currentStock / p.avgDailySales),
  }));

export const atRiskItems = products
  .filter(p => p.currentStock <= p.reorderPoint * 1.2)
  .map(p => {
    const daysOfStock = Math.round(p.currentStock / p.avgDailySales);
    const next7Demand = demandForecasts
      .filter(f => f.productId === p.id)
      .slice(0, 7)
      .reduce((s, f) => s + f.predicted, 0);
    return {
      ...p,
      daysOfStock,
      next7DayDemand: next7Demand,
      suggestedRestock: Math.max(0, next7Demand - p.currentStock + p.reorderPoint),
      riskLevel: daysOfStock <= 1 ? 'critical' : daysOfStock <= 3 ? 'high' : 'medium',
    };
  })
  .sort((a, b) => a.daysOfStock - b.daysOfStock);

// ============================================================
// INVENTORY SUMMARY
// ============================================================
export const inventoryItems = products.map(p => {
  const next7Demand = demandForecasts
    .filter(f => f.productId === p.id)
    .slice(0, 7)
    .reduce((s, f) => s + f.predicted, 0);
  const daysOfStock = p.avgDailySales > 0 ? Math.round(p.currentStock / p.avgDailySales) : 99;
  const status = daysOfStock <= 1 ? 'critical' : daysOfStock <= 3 ? 'low' : daysOfStock <= 7 ? 'medium' : 'ok';
  const suggestedRestock = status !== 'ok'
    ? Math.max(0, Math.round(next7Demand * 1.2 - p.currentStock))
    : 0;

  return {
    ...p,
    daysOfStock,
    next7DayDemand: next7Demand,
    suggestedRestock,
    restockCost: +(suggestedRestock * p.costPrice).toFixed(2),
    status,
  };
});

// ============================================================
// DETECTION RESULTS (simulated YOLO output)
// ============================================================
export const sampleDetections = [
  { label: 'Cola 500ml', confidence: 0.94, bbox: [50, 30, 120, 180], count: 8 },
  { label: 'Orange Juice 1L', confidence: 0.91, bbox: [140, 30, 100, 180], count: 5 },
  { label: 'Mineral Water 1.5L', confidence: 0.88, bbox: [260, 30, 110, 180], count: 12 },
  { label: 'Energy Drink 250ml', confidence: 0.92, bbox: [390, 30, 90, 180], count: 3 },
  { label: 'EMPTY SLOT', confidence: 0.96, bbox: [500, 30, 100, 180], count: 0, isGap: true },
  { label: 'Green Tea 500ml', confidence: 0.89, bbox: [50, 230, 120, 180], count: 6 },
  { label: 'Mango Nectar 1L', confidence: 0.87, bbox: [190, 230, 100, 180], count: 4 },
  { label: 'EMPTY SLOT', confidence: 0.94, bbox: [310, 230, 120, 180], count: 0, isGap: true },
  { label: 'Sparkling Water 750ml', confidence: 0.90, bbox: [450, 230, 110, 180], count: 7 },
  { label: 'Iced Coffee 330ml', confidence: 0.85, bbox: [50, 430, 120, 160], count: 9 },
  { label: 'Potato Chips 150g', confidence: 0.93, bbox: [190, 430, 100, 160], count: 11 },
  { label: 'Tortilla Chips 200g', confidence: 0.86, bbox: [310, 430, 110, 160], count: 6 },
  { label: 'LOW STOCK', confidence: 0.91, bbox: [440, 430, 100, 160], count: 2, isLow: true },
];

// ============================================================
// WEEKLY COMPARISON DATA
// ============================================================
export const weeklyComparison = [];
for (let w = 0; w < 8; w++) {
  const weekStart = new Date(2026, 0, 26 + w * 7);
  const weekLabel = `W${w + 1}`;
  weeklyComparison.push({
    week: weekLabel,
    startDate: weekStart.toISOString().split('T')[0],
    revenue: randBetween(45000, 75000),
    units: randBetween(8000, 15000),
    avgBasket: randFloat(18, 35),
    shelfCompliance: randBetween(78, 96),
    stockoutIncidents: randBetween(5, 25),
  });
}

// ============================================================
// FORECAST ACCURACY HISTORY
// ============================================================
export const forecastAccuracyHistory = [];
for (let day = 0; day < 30; day++) {
  forecastAccuracyHistory.push({
    date: generateDate(day),
    mape: randFloat(4, 18),
    mae: randFloat(2, 12),
    rmse: randFloat(3, 15),
    accuracy: randFloat(82, 96),
  });
}
forecastAccuracyHistory.sort((a, b) => a.date.localeCompare(b.date));
