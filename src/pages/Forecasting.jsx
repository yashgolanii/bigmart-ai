import { useState, useMemo } from 'react';
import {
  LineChart, Line, AreaChart, Area, BarChart, Bar,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend
} from 'recharts';
import {
  TrendingUp, TrendingDown, Target, BarChart3, Calendar,
  Search, ArrowUpRight, ArrowDownRight, Zap
} from 'lucide-react';
import {
  products, salesHistory, demandForecasts, forecastAccuracyHistory
} from '../data/mockData';

const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    return (
      <div style={{
        background: 'rgba(17, 24, 39, 0.95)',
        border: '1px solid rgba(255,255,255,0.1)',
        borderRadius: '8px',
        padding: '10px 14px',
        fontSize: '0.8rem'
      }}>
        <p style={{ color: '#94a3b8', marginBottom: '4px' }}>{label}</p>
        {payload.map((p, i) => (
          <p key={i} style={{ color: p.color, fontWeight: 600 }}>
            {p.name}: {typeof p.value === 'number' ? p.value.toLocaleString() : p.value}
          </p>
        ))}
      </div>
    );
  }
  return null;
};

export default function Forecasting() {
  const [selectedProduct, setSelectedProduct] = useState(products[0].id);
  const [horizon, setHorizon] = useState('7');
  const [searchTerm, setSearchTerm] = useState('');

  const product = products.find(p => p.id === selectedProduct);

  const filteredProducts = useMemo(() =>
    products.filter(p =>
      p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.id.toLowerCase().includes(searchTerm.toLowerCase())
    ).slice(0, 20),
    [searchTerm]
  );

  // Build chart data: last 14 days actual + next N days forecast
  const chartData = useMemo(() => {
    const actual = salesHistory
      .filter(s => s.productId === selectedProduct)
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(-14)
      .map(s => ({
        date: s.date.slice(5),
        actual: s.unitsSold,
        type: 'actual'
      }));

    const forecast = demandForecasts
      .filter(f => f.productId === selectedProduct)
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(0, parseInt(horizon))
      .map(f => ({
        date: f.date.slice(5),
        predicted: f.predicted,
        lower: f.lower,
        upper: f.upper,
        type: 'forecast'
      }));

    return [...actual, ...forecast];
  }, [selectedProduct, horizon]);

  // Top movers: products with biggest demand change
  const topMovers = useMemo(() => {
    return products.slice(0, 15).map(p => {
      const recentSales = salesHistory
        .filter(s => s.productId === p.id)
        .sort((a, b) => b.date.localeCompare(a.date))
        .slice(0, 7);
      const avgRecent = recentSales.length > 0
        ? recentSales.reduce((sum, s) => sum + s.unitsSold, 0) / recentSales.length
        : 0;
      const forecastNext = demandForecasts
        .filter(f => f.productId === p.id)
        .slice(0, 7);
      const avgForecast = forecastNext.length > 0
        ? forecastNext.reduce((sum, f) => sum + f.predicted, 0) / forecastNext.length
        : 0;
      const change = avgRecent > 0 ? ((avgForecast - avgRecent) / avgRecent * 100) : 0;
      return { name: p.shortName, change: +change.toFixed(1), avgRecent: Math.round(avgRecent), avgForecast: Math.round(avgForecast) };
    })
    .sort((a, b) => Math.abs(b.change) - Math.abs(a.change))
    .slice(0, 10);
  }, []);

  // Accuracy metrics for selected product
  const latestAccuracy = forecastAccuracyHistory[forecastAccuracyHistory.length - 1];

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Sales Forecasting</h2>
          <p>AI demand predictions · Prophet-based model · SKU-level granularity</p>
        </div>
        <div className="tab-group">
          {[{ v: '1', l: '1 Day' }, { v: '7', l: '7 Days' }, { v: '14', l: '14 Days' }].map(h => (
            <button
              key={h.v}
              className={`tab-btn ${horizon === h.v ? 'active' : ''}`}
              onClick={() => setHorizon(h.v)}
            >
              {h.l}
            </button>
          ))}
        </div>
      </div>

      {/* SKU Selector + KPI */}
      <div className="grid-4" style={{ marginBottom: '1.5rem' }}>
        <div className="glass-card animate-in" style={{ gridColumn: 'span 2' }}>
          <div className="section-title">
            <h3>Select Product (SKU)</h3>
          </div>
          <div style={{ marginBottom: '0.75rem' }}>
            <div className="topbar-search" style={{ width: '100%', minWidth: 'auto' }}>
              <Search size={16} style={{ color: 'var(--text-muted)', flexShrink: 0 }} />
              <input
                type="text"
                placeholder="Search by name or SKU..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
          </div>
          <div style={{
            maxHeight: 160, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '0.25rem'
          }}>
            {filteredProducts.map(p => (
              <div
                key={p.id}
                onClick={() => setSelectedProduct(p.id)}
                style={{
                  display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                  padding: '0.5rem 0.75rem', borderRadius: '8px', cursor: 'pointer',
                  background: selectedProduct === p.id ? 'rgba(99,102,241,0.12)' : 'transparent',
                  border: selectedProduct === p.id ? '1px solid rgba(99,102,241,0.25)' : '1px solid transparent',
                  transition: 'all 150ms ease'
                }}
              >
                <div>
                  <div style={{ fontWeight: 500, fontSize: '0.85rem' }}>{p.name}</div>
                  <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>{p.id} · {p.category}</div>
                </div>
                <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                  ${p.price}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="kpi-card primary animate-in" style={{ flexDirection: 'column', alignItems: 'center', textAlign: 'center' }}>
          <div className="kpi-icon primary" style={{ marginBottom: '0.5rem' }}>
            <Target size={24} />
          </div>
          <div className="kpi-label">Avg Daily Sales</div>
          <div className="kpi-value">{product?.avgDailySales || 0}</div>
          <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
            units/day
          </div>
        </div>

        <div className="kpi-card success animate-in" style={{ flexDirection: 'column', alignItems: 'center', textAlign: 'center' }}>
          <div className="kpi-icon success" style={{ marginBottom: '0.5rem' }}>
            <BarChart3 size={24} />
          </div>
          <div className="kpi-label">Forecast Accuracy</div>
          <div className="kpi-value">{latestAccuracy?.accuracy}%</div>
          <div className="kpi-change positive" style={{ marginTop: '0.25rem' }}>
            <ArrowUpRight size={12} /> Improving
          </div>
        </div>
      </div>

      {/* Forecast Chart */}
      <div className="glass-card animate-in" style={{ marginBottom: '1.5rem' }}>
        <div className="section-title">
          <div>
            <h3>Demand Forecast — {product?.name || 'Select a product'}</h3>
            <span className="subtitle">Actual vs. Predicted · {horizon}-day horizon · Confidence bands shown</span>
          </div>
        </div>
        <div className="chart-container tall">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData}>
              <defs>
                <linearGradient id="actualGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#6366f1" stopOpacity={0.3} />
                  <stop offset="100%" stopColor="#6366f1" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="predictedGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#10b981" stopOpacity={0.3} />
                  <stop offset="100%" stopColor="#10b981" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="bandGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#10b981" stopOpacity={0.1} />
                  <stop offset="100%" stopColor="#10b981" stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
              <XAxis dataKey="date" stroke="#64748b" fontSize={11} />
              <YAxis stroke="#64748b" fontSize={11} />
              <Tooltip content={<CustomTooltip />} />
              <Legend
                wrapperStyle={{ fontSize: '0.78rem', paddingTop: '10px' }}
                iconType="circle"
                iconSize={8}
              />
              <Area
                type="monotone"
                dataKey="upper"
                name="Upper Bound"
                stroke="none"
                fill="url(#bandGradient)"
                dot={false}
              />
              <Area
                type="monotone"
                dataKey="lower"
                name="Lower Bound"
                stroke="none"
                fill="transparent"
                dot={false}
              />
              <Area
                type="monotone"
                dataKey="actual"
                name="Actual Sales"
                stroke="#6366f1"
                strokeWidth={2}
                fill="url(#actualGradient)"
                dot={{ r: 3, fill: '#6366f1' }}
                connectNulls={false}
              />
              <Line
                type="monotone"
                dataKey="predicted"
                name="Predicted"
                stroke="#10b981"
                strokeWidth={2}
                strokeDasharray="6 3"
                dot={{ r: 3, fill: '#10b981' }}
                connectNulls={false}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Accuracy Trend + Top Movers */}
      <div className="grid-2">
        <div className="glass-card animate-in">
          <div className="section-title">
            <div>
              <h3>Forecast Accuracy Trend</h3>
              <span className="subtitle">30-day accuracy & error metrics</span>
            </div>
          </div>
          <div className="chart-container" style={{ height: 250 }}>
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={forecastAccuracyHistory}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                <XAxis dataKey="date" stroke="#64748b" fontSize={10} tickFormatter={v => v.slice(5)} />
                <YAxis stroke="#64748b" fontSize={10} />
                <Tooltip content={<CustomTooltip />} />
                <Legend wrapperStyle={{ fontSize: '0.75rem' }} iconType="circle" iconSize={8} />
                <Line type="monotone" dataKey="accuracy" name="Accuracy %" stroke="#10b981" strokeWidth={2} dot={false} />
                <Line type="monotone" dataKey="mape" name="MAPE %" stroke="#f59e0b" strokeWidth={1.5} dot={false} strokeDasharray="4 2" />
                <Line type="monotone" dataKey="mae" name="MAE" stroke="#6366f1" strokeWidth={1.5} dot={false} strokeDasharray="4 2" />
              </LineChart>
            </ResponsiveContainer>
          </div>

          {/* Metrics Cards */}
          <div className="grid-4" style={{ marginTop: '1rem', gap: '0.5rem' }}>
            {[
              { label: 'MAPE', value: `${latestAccuracy?.mape}%`, color: 'warning' },
              { label: 'MAE', value: latestAccuracy?.mae, color: 'primary' },
              { label: 'RMSE', value: latestAccuracy?.rmse, color: 'info' },
              { label: 'Accuracy', value: `${latestAccuracy?.accuracy}%`, color: 'success' },
            ].map(m => (
              <div key={m.label} style={{
                textAlign: 'center', padding: '0.65rem', borderRadius: '8px',
                background: 'var(--bg-glass)', border: '1px solid var(--border-color)'
              }}>
                <div style={{ fontSize: '1.15rem', fontWeight: 700 }}>{m.value}</div>
                <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  {m.label}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="glass-card animate-in">
          <div className="section-title">
            <div>
              <h3>Top Demand Movers</h3>
              <span className="subtitle">Biggest predicted changes vs. recent sales</span>
            </div>
          </div>
          <div className="chart-container" style={{ height: 250 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={topMovers} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                <XAxis type="number" stroke="#64748b" fontSize={10} tickFormatter={v => `${v}%`} />
                <YAxis dataKey="name" type="category" stroke="#64748b" fontSize={9} width={115} />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="change" name="Change %" fill="#6366f1" radius={[0, 4, 4, 0]} />

              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Quick Facts */}
          <div style={{
            display: 'flex', flexDirection: 'column', gap: '0.5rem', marginTop: '1rem'
          }}>
            {topMovers.slice(0, 4).map(mover => (
              <div key={mover.name} style={{
                display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                padding: '0.5rem 0.75rem', borderRadius: '8px', background: 'var(--bg-glass)'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  {mover.change > 0
                    ? <TrendingUp size={16} style={{ color: 'var(--color-success)' }} />
                    : <TrendingDown size={16} style={{ color: 'var(--color-danger)' }} />
                  }
                  <span style={{ fontSize: '0.82rem', fontWeight: 500 }}>{mover.name}</span>
                </div>
                <span style={{
                  fontWeight: 600, fontSize: '0.82rem',
                  color: mover.change > 0 ? 'var(--color-success)' : 'var(--color-danger)'
                }}>
                  {mover.change > 0 ? '+' : ''}{mover.change}%
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
