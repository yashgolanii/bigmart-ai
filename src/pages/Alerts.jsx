import { useState, useMemo } from 'react';
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer
} from 'recharts';
import {
  AlertTriangle, TrendingUp, LayoutGrid, BarChart2, ShieldAlert,
  DollarSign, Clock, Package, Bell, CheckCircle, X, Filter,
  ChevronDown
} from 'lucide-react';
import { alerts } from '../data/mockData';

const iconMap = {
  'alert-triangle': AlertTriangle,
  'trending-up': TrendingUp,
  'layout-grid': LayoutGrid,
  'bar-chart-2': BarChart2,
  'shield-alert': ShieldAlert,
  'dollar-sign': DollarSign,
  'clock': Clock,
  'package': Package,
};

const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    return (
      <div style={{
        background: 'rgba(17, 24, 39, 0.95)',
        border: '1px solid rgba(255,255,255,0.1)',
        borderRadius: '8px', padding: '10px 14px', fontSize: '0.8rem'
      }}>
        <p style={{ color: '#94a3b8', marginBottom: '4px' }}>{label}</p>
        {payload.map((p, i) => (
          <p key={i} style={{ color: p.color, fontWeight: 600 }}>
            {p.name}: {p.value}
          </p>
        ))}
      </div>
    );
  }
  return null;
};

export default function Alerts() {
  const [severityFilter, setSeverityFilter] = useState('All');
  const [typeFilter, setTypeFilter] = useState('All');
  const [showAcknowledged, setShowAcknowledged] = useState(false);
  const [localAlerts, setLocalAlerts] = useState(alerts);

  const filteredAlerts = useMemo(() => {
    return localAlerts.filter(a => {
      if (severityFilter !== 'All' && a.severity !== severityFilter) return false;
      if (typeFilter !== 'All' && a.type !== typeFilter) return false;
      if (!showAcknowledged && a.acknowledged) return false;
      return true;
    });
  }, [localAlerts, severityFilter, typeFilter, showAcknowledged]);

  const handleAcknowledge = (id) => {
    setLocalAlerts(prev =>
      prev.map(a => a.id === id ? { ...a, acknowledged: true } : a)
    );
  };

  const handleDismiss = (id) => {
    setLocalAlerts(prev => prev.filter(a => a.id !== id));
  };

  // Alert trend data
  const alertTrend = useMemo(() => {
    const days = {};
    localAlerts.forEach(a => {
      const date = a.timestamp.split('T')[0];
      if (!days[date]) days[date] = { date, critical: 0, warning: 0, info: 0, total: 0 };
      days[date][a.severity]++;
      days[date].total++;
    });
    return Object.values(days).sort((a, b) => a.date.localeCompare(b.date));
  }, [localAlerts]);

  const severityCounts = {
    critical: localAlerts.filter(a => a.severity === 'critical' && !a.acknowledged).length,
    warning: localAlerts.filter(a => a.severity === 'warning' && !a.acknowledged).length,
    info: localAlerts.filter(a => a.severity === 'info' && !a.acknowledged).length,
  };

  const alertTypes = [...new Set(localAlerts.map(a => a.type))];

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Alerts Center</h2>
          <p>Real-time notifications · Stockout warnings · Shelf compliance alerts</p>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button
            className="btn btn-outline btn-sm"
            onClick={() => setShowAcknowledged(!showAcknowledged)}
          >
            {showAcknowledged ? 'Hide' : 'Show'} Acknowledged
          </button>
          <button className="btn btn-primary btn-sm">
            <Bell size={16} /> Mark All Read
          </button>
        </div>
      </div>

      {/* Severity Summary */}
      <div className="grid-3" style={{ marginBottom: '1.5rem' }}>
        <div className="kpi-card danger animate-in" onClick={() => setSeverityFilter('critical')} style={{ cursor: 'pointer' }}>
          <div className="kpi-icon danger">
            <AlertTriangle size={24} />
          </div>
          <div className="kpi-content">
            <div className="kpi-label">Critical</div>
            <div className="kpi-value">{severityCounts.critical}</div>
            <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
              Requires immediate action
            </div>
          </div>
        </div>

        <div className="kpi-card warning animate-in" onClick={() => setSeverityFilter('warning')} style={{ cursor: 'pointer' }}>
          <div className="kpi-icon warning">
            <ShieldAlert size={24} />
          </div>
          <div className="kpi-content">
            <div className="kpi-label">Warning</div>
            <div className="kpi-value">{severityCounts.warning}</div>
            <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
              Needs attention soon
            </div>
          </div>
        </div>

        <div className="kpi-card info animate-in" onClick={() => setSeverityFilter('info')} style={{ cursor: 'pointer' }}>
          <div className="kpi-icon info">
            <BarChart2 size={24} />
          </div>
          <div className="kpi-content">
            <div className="kpi-label">Informational</div>
            <div className="kpi-value">{severityCounts.info}</div>
            <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
              For your awareness
            </div>
          </div>
        </div>
      </div>

      <div className="grid-2-1" style={{ gap: '1.5rem' }}>
        {/* Alert Feed */}
        <div>
          {/* Filters */}
          <div className="glass-card" style={{ marginBottom: '1rem', padding: '0.75rem 1.25rem' }}>
            <div className="filter-bar">
              <Filter size={16} style={{ color: 'var(--text-muted)' }} />

              <div className="tab-group">
                {['All', 'critical', 'warning', 'info'].map(s => (
                  <button
                    key={s}
                    className={`tab-btn ${severityFilter === s ? 'active' : ''}`}
                    onClick={() => setSeverityFilter(s)}
                  >
                    {s === 'All' ? 'All' : s.charAt(0).toUpperCase() + s.slice(1)}
                  </button>
                ))}
              </div>

              <select
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
                style={{
                  background: 'var(--bg-input)', border: '1px solid var(--border-color)',
                  borderRadius: '8px', color: 'var(--text-primary)', padding: '0.35rem 0.75rem',
                  fontFamily: 'var(--font-family)', fontSize: '0.8rem', outline: 'none'
                }}
              >
                <option value="All">All Types</option>
                {alertTypes.map(t => (
                  <option key={t} value={t}>{t.replace(/_/g, ' ')}</option>
                ))}
              </select>

              <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginLeft: 'auto' }}>
                {filteredAlerts.length} alerts
              </span>
            </div>
          </div>

          {/* Alert Items */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            {filteredAlerts.map(alert => {
              const IconComponent = iconMap[alert.icon] || AlertTriangle;
              return (
                <div
                  key={alert.id}
                  className={`alert-item ${alert.acknowledged ? 'acknowledged' : ''}`}
                >
                  <div className={`alert-icon-wrapper ${alert.severity}`}>
                    <IconComponent size={18} />
                  </div>
                  <div className="alert-content">
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <h4>{alert.label}</h4>
                      <span className={`badge ${alert.severity}`}>
                        <span className="badge-dot" />
                        {alert.severity}
                      </span>
                    </div>
                    <p>{alert.message}</p>
                    <div className="alert-meta">
                      <span>
                        <Clock size={10} style={{ verticalAlign: 'middle', marginRight: '3px' }} />
                        {new Date(alert.timestamp).toLocaleString()}
                      </span>
                      <span>SKU: {alert.productId}</span>
                      {alert.assignedTo && <span>→ {alert.assignedTo}</span>}
                    </div>
                  </div>
                  <div className="alert-actions">
                    {!alert.acknowledged && (
                      <button
                        className="btn btn-ghost btn-sm"
                        onClick={() => handleAcknowledge(alert.id)}
                        title="Acknowledge"
                      >
                        <CheckCircle size={16} style={{ color: 'var(--color-success)' }} />
                      </button>
                    )}
                    <button
                      className="btn btn-ghost btn-sm"
                      onClick={() => handleDismiss(alert.id)}
                      title="Dismiss"
                    >
                      <X size={16} style={{ color: 'var(--text-muted)' }} />
                    </button>
                  </div>
                </div>
              );
            })}

            {filteredAlerts.length === 0 && (
              <div className="empty-state">
                <Bell size={48} />
                <p style={{ marginTop: '0.5rem' }}>No alerts match your filters</p>
              </div>
            )}
          </div>
        </div>

        {/* Alert Trend + Quick Stats */}
        <div>
          <div className="glass-card animate-in" style={{ marginBottom: '1rem' }}>
            <div className="section-title">
              <h3>Alert Trend</h3>
              <span className="subtitle">by severity</span>
            </div>
            <div className="chart-container short">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={alertTrend}>
                  <defs>
                    <linearGradient id="critGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#ef4444" stopOpacity={0.3} />
                      <stop offset="100%" stopColor="#ef4444" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="warnGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#f59e0b" stopOpacity={0.3} />
                      <stop offset="100%" stopColor="#f59e0b" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="infoGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#3b82f6" stopOpacity={0.3} />
                      <stop offset="100%" stopColor="#3b82f6" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                  <XAxis dataKey="date" stroke="#64748b" fontSize={10} tickFormatter={v => v.slice(5)} />
                  <YAxis stroke="#64748b" fontSize={10} />
                  <Tooltip content={<CustomTooltip />} />
                  <Area type="monotone" dataKey="critical" name="Critical" stroke="#ef4444" fill="url(#critGrad)" strokeWidth={2} stackId="1" />
                  <Area type="monotone" dataKey="warning" name="Warning" stroke="#f59e0b" fill="url(#warnGrad)" strokeWidth={2} stackId="1" />
                  <Area type="monotone" dataKey="info" name="Info" stroke="#3b82f6" fill="url(#infoGrad)" strokeWidth={2} stackId="1" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Alert Type Breakdown */}
          <div className="glass-card animate-in">
            <div className="section-title">
              <h3>By Type</h3>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              {[...new Set(localAlerts.map(a => a.label))].map(label => {
                const count = localAlerts.filter(a => a.label === label && !a.acknowledged).length;
                const total = localAlerts.filter(a => a.label === label).length;
                return (
                  <div key={label} style={{
                    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                    padding: '0.5rem 0.65rem', borderRadius: '8px', background: 'var(--bg-glass)'
                  }}>
                    <span style={{ fontSize: '0.8rem', fontWeight: 500 }}>{label}</span>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <div className="progress-bar-track" style={{ width: 50 }}>
                        <div
                          className="progress-bar-fill primary"
                          style={{ width: `${total > 0 ? (count / total) * 100 : 0}%` }}
                        />
                      </div>
                      <span style={{
                        fontSize: '0.78rem', fontWeight: 600,
                        color: count > 0 ? 'var(--text-primary)' : 'var(--text-muted)'
                      }}>
                        {count}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
