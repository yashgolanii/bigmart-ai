import { useState } from 'react';
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  BarChart, Bar, PieChart, Pie, Cell
} from 'recharts';
import {
  Package, AlertTriangle, BarChart3, TrendingUp, TrendingDown,
  ShoppingCart, Eye, Target, Clock, ArrowUpRight, ArrowDownRight
} from 'lucide-react';
import {
  storeKPIs, dailySalesAggregated, shelfComplianceByZone,
  atRiskItems, topSellers, categoryPerformance, hourlyTraffic,
  shelfScans, alerts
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
            {p.name}: {typeof p.value === 'number' && p.name.includes('Revenue')
              ? `$${p.value.toLocaleString()}`
              : p.value.toLocaleString()}
          </p>
        ))}
      </div>
    );
  }
  return null;
};

const COLORS = ['#6366f1', '#8b5cf6', '#a78bfa', '#c4b5fd', '#3b82f6', '#60a5fa', '#10b981', '#f59e0b', '#ef4444', '#ec4899'];

export default function Dashboard() {
  const [salesPeriod, setSalesPeriod] = useState('30');
  const salesData = dailySalesAggregated.slice(-parseInt(salesPeriod));

  const getComplianceColor = (score) => {
    if (score >= 90) return 'rgba(16, 185, 129, 0.3)';
    if (score >= 80) return 'rgba(16, 185, 129, 0.15)';
    if (score >= 70) return 'rgba(245, 158, 11, 0.25)';
    return 'rgba(239, 68, 68, 0.25)';
  };

  const getComplianceText = (score) => {
    if (score >= 90) return '#34d399';
    if (score >= 80) return '#6ee7b7';
    if (score >= 70) return '#fbbf24';
    return '#f87171';
  };

  return (
    <div>
      {/* KPI Cards */}
      <div className="grid-4" style={{ marginBottom: '1.5rem' }}>
        <div className="kpi-card primary animate-in">
          <div className="kpi-icon primary">
            <ShoppingCart size={24} />
          </div>
          <div className="kpi-content">
            <div className="kpi-label">7-Day Revenue</div>
            <div className="kpi-value">${storeKPIs.totalRevenue7Days.toLocaleString()}</div>
            <div className={`kpi-change ${storeKPIs.revenueChange >= 0 ? 'positive' : 'negative'}`}>
              {storeKPIs.revenueChange >= 0 ? <ArrowUpRight size={14} /> : <ArrowDownRight size={14} />}
              {Math.abs(storeKPIs.revenueChange)}%
            </div>
          </div>
        </div>

        <div className="kpi-card success animate-in">
          <div className="kpi-icon success">
            <Target size={24} />
          </div>
          <div className="kpi-content">
            <div className="kpi-label">Shelf Compliance</div>
            <div className="kpi-value">{storeKPIs.avgComplianceScore}%</div>
            <div className="kpi-change positive">
              <ArrowUpRight size={14} /> 2.3%
            </div>
          </div>
        </div>

        <div className="kpi-card warning animate-in">
          <div className="kpi-icon warning">
            <BarChart3 size={24} />
          </div>
          <div className="kpi-content">
            <div className="kpi-label">Forecast Accuracy</div>
            <div className="kpi-value">{storeKPIs.forecastAccuracy}%</div>
            <div className="kpi-change positive">
              <ArrowUpRight size={14} /> 1.8%
            </div>
          </div>
        </div>

        <div className="kpi-card danger animate-in">
          <div className="kpi-icon danger">
            <AlertTriangle size={24} />
          </div>
          <div className="kpi-content">
            <div className="kpi-label">At-Risk Items</div>
            <div className="kpi-value">{storeKPIs.atRiskItems}</div>
            <div className="kpi-change negative">
              <ArrowUpRight size={14} /> {storeKPIs.pendingRestocks} pending
            </div>
          </div>
        </div>
      </div>

      {/* Sales Trend + Category Performance */}
      <div className="grid-2-1" style={{ marginBottom: '1.5rem' }}>
        <div className="glass-card animate-in">
          <div className="section-title">
            <div>
              <h3>Revenue Trend</h3>
              <span className="subtitle">Daily revenue over time</span>
            </div>
            <div className="tab-group">
              {['7', '14', '30', '60'].map(d => (
                <button
                  key={d}
                  className={`tab-btn ${salesPeriod === d ? 'active' : ''}`}
                  onClick={() => setSalesPeriod(d)}
                >
                  {d}d
                </button>
              ))}
            </div>
          </div>
          <div className="chart-container">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={salesData}>
                <defs>
                  <linearGradient id="revenueGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#6366f1" stopOpacity={0.3} />
                    <stop offset="100%" stopColor="#6366f1" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                <XAxis
                  dataKey="date"
                  stroke="#64748b"
                  fontSize={11}
                  tickFormatter={(v) => v.slice(5)}
                />
                <YAxis
                  stroke="#64748b"
                  fontSize={11}
                  tickFormatter={(v) => `$${(v / 1000).toFixed(0)}k`}
                />
                <Tooltip content={<CustomTooltip />} />
                <Area
                  type="monotone"
                  dataKey="revenue"
                  name="Revenue"
                  stroke="#6366f1"
                  strokeWidth={2}
                  fill="url(#revenueGradient)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="glass-card animate-in">
          <div className="section-title">
            <div>
              <h3>Category Split</h3>
              <span className="subtitle">Revenue by category (7d)</span>
            </div>
          </div>
          <div style={{ height: 200, display: 'flex', justifyContent: 'center' }}>
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={categoryPerformance.slice(0, 6)}
                  dataKey="totalRevenue"
                  nameKey="category"
                  cx="50%"
                  cy="50%"
                  innerRadius={45}
                  outerRadius={80}
                  paddingAngle={3}
                >
                  {categoryPerformance.slice(0, 6).map((_, i) => (
                    <Cell key={i} fill={COLORS[i % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(v) => `$${v.toLocaleString()}`}
                  contentStyle={{
                    background: 'rgba(17,24,39,0.95)',
                    border: '1px solid rgba(255,255,255,0.1)',
                    borderRadius: '8px',
                    fontSize: '0.8rem'
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginTop: '0.5rem' }}>
            {categoryPerformance.slice(0, 6).map((cat, i) => (
              <div key={cat.category} style={{
                display: 'flex', alignItems: 'center', gap: '0.35rem',
                fontSize: '0.72rem', color: 'var(--text-secondary)'
              }}>
                <div style={{
                  width: 8, height: 8, borderRadius: '50%',
                  background: COLORS[i % COLORS.length]
                }} />
                {cat.category}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Shelf Compliance Heatmap + Stockout Risk */}
      <div className="grid-2" style={{ marginBottom: '1.5rem' }}>
        <div className="glass-card animate-in">
          <div className="section-title">
            <div>
              <h3>Shelf Compliance Map</h3>
              <span className="subtitle">Zone-level compliance scores</span>
            </div>
          </div>
          <div className="heatmap-grid">
            {shelfComplianceByZone.map(zone => (
              <div
                key={zone.zone}
                className="heatmap-cell"
                style={{
                  background: getComplianceColor(zone.score),
                  color: getComplianceText(zone.score)
                }}
              >
                {zone.score}%
                <span className="zone-name">{zone.name}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="glass-card animate-in">
          <div className="section-title">
            <div>
              <h3>Top Stockout Risks</h3>
              <span className="subtitle">Items running low</span>
            </div>
          </div>
          <div className="data-table-container">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Stock</th>
                  <th>Days Left</th>
                  <th>Risk</th>
                </tr>
              </thead>
              <tbody>
                {atRiskItems.slice(0, 8).map(item => (
                  <tr key={item.id}>
                    <td>
                      <div style={{ fontWeight: 500 }}>{item.shortName}</div>
                      <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>{item.brand}</div>
                    </td>
                    <td>{item.currentStock}</td>
                    <td>
                      <span style={{
                        fontWeight: 600,
                        color: item.daysOfStock <= 1 ? 'var(--color-danger)' :
                               item.daysOfStock <= 3 ? 'var(--color-warning)' : 'var(--text-primary)'
                      }}>
                        {item.daysOfStock}d
                      </span>
                    </td>
                    <td>
                      <span className={`badge ${item.riskLevel}`}>
                        <span className="badge-dot" />
                        {item.riskLevel}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Hourly Traffic + Recent Scans + Recent Alerts */}
      <div className="grid-3">
        <div className="glass-card animate-in">
          <div className="section-title">
            <div>
              <h3>Today's Traffic</h3>
              <span className="subtitle">Customer flow by hour</span>
            </div>
          </div>
          <div className="chart-container short">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={hourlyTraffic}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                <XAxis dataKey="hour" stroke="#64748b" fontSize={10} />
                <YAxis stroke="#64748b" fontSize={10} />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="customers" name="Customers" fill="#6366f1" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="glass-card animate-in">
          <div className="section-title">
            <div>
              <h3>Recent Shelf Scans</h3>
              <span className="subtitle">Latest image analyses</span>
            </div>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            {shelfScans.slice(0, 5).map(scan => (
              <div key={scan.id} style={{
                display: 'flex', alignItems: 'center', gap: '0.75rem',
                padding: '0.5rem', borderRadius: '8px', background: 'var(--bg-glass)'
              }}>
                <div style={{
                  width: 36, height: 36, borderRadius: '8px',
                  background: scan.gapsFound > 2
                    ? 'rgba(239,68,68,0.12)' : 'rgba(16,185,129,0.12)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  color: scan.gapsFound > 2 ? 'var(--color-danger-light)' : 'var(--color-success-light)',
                  flexShrink: 0
                }}>
                  <Eye size={16} />
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: 500, fontSize: '0.82rem' }} className="truncate">
                    {scan.aisle}
                  </div>
                  <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                    {scan.productsDetected} products · {scan.gapsFound} gaps
                  </div>
                </div>
                <span className={`badge ${scan.status}`}>{scan.status}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="glass-card animate-in">
          <div className="section-title">
            <div>
              <h3>Latest Alerts</h3>
              <span className="subtitle">Recent notifications</span>
            </div>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            {alerts.filter(a => !a.acknowledged).slice(0, 5).map(alert => (
              <div key={alert.id} style={{
                display: 'flex', alignItems: 'flex-start', gap: '0.65rem',
                padding: '0.5rem', borderRadius: '8px', background: 'var(--bg-glass)'
              }}>
                <div style={{
                  width: 8, height: 8, borderRadius: '50%', marginTop: '6px', flexShrink: 0,
                  background: alert.severity === 'critical' ? 'var(--color-danger)' :
                    alert.severity === 'warning' ? 'var(--color-warning)' : 'var(--color-info)'
                }} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: 500, fontSize: '0.82rem' }}>{alert.label}</div>
                  <div style={{ fontSize: '0.72rem', color: 'var(--text-secondary)' }} className="truncate">
                    {alert.message}
                  </div>
                  <div style={{ fontSize: '0.65rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                    <Clock size={10} style={{ display: 'inline', verticalAlign: 'middle', marginRight: '3px' }} />
                    {new Date(alert.timestamp).toLocaleDateString()}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
