import { useState, useMemo } from 'react';
import {
  Package, Search, ArrowUpDown, Filter, Download, ShoppingCart,
  AlertTriangle, CheckCircle2, Clock, DollarSign, TrendingUp
} from 'lucide-react';
import { inventoryItems, categories, storeKPIs } from '../data/mockData';

export default function Inventory() {
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [sortField, setSortField] = useState('daysOfStock');
  const [sortDir, setSortDir] = useState('asc');

  const filteredItems = useMemo(() => {
    let items = [...inventoryItems];

    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      items = items.filter(i =>
        i.name.toLowerCase().includes(term) ||
        i.id.toLowerCase().includes(term) ||
        i.brand.toLowerCase().includes(term)
      );
    }

    if (categoryFilter !== 'All') {
      items = items.filter(i => i.category === categoryFilter);
    }

    if (statusFilter !== 'All') {
      items = items.filter(i => i.status === statusFilter);
    }

    items.sort((a, b) => {
      const aVal = a[sortField];
      const bVal = b[sortField];
      const dir = sortDir === 'asc' ? 1 : -1;
      if (typeof aVal === 'number') return (aVal - bVal) * dir;
      return String(aVal).localeCompare(String(bVal)) * dir;
    });

    return items;
  }, [searchTerm, categoryFilter, statusFilter, sortField, sortDir]);

  const handleSort = (field) => {
    if (sortField === field) {
      setSortDir(d => d === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDir('asc');
    }
  };

  const needsRestock = filteredItems.filter(i => i.suggestedRestock > 0);
  const totalRestockUnits = needsRestock.reduce((s, i) => s + i.suggestedRestock, 0);
  const totalRestockCost = needsRestock.reduce((s, i) => s + i.restockCost, 0);

  const statusCounts = {
    ok: inventoryItems.filter(i => i.status === 'ok').length,
    medium: inventoryItems.filter(i => i.status === 'medium').length,
    low: inventoryItems.filter(i => i.status === 'low').length,
    critical: inventoryItems.filter(i => i.status === 'critical').length,
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'ok': return <CheckCircle2 size={14} />;
      case 'medium': return <Clock size={14} />;
      case 'low': return <AlertTriangle size={14} />;
      case 'critical': return <AlertTriangle size={14} />;
      default: return null;
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Inventory Management</h2>
          <p>Stock control · Reorder optimization · AI-driven restocking suggestions</p>
        </div>
        <button className="btn btn-primary">
          <Download size={18} />
          Export Report
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid-4" style={{ marginBottom: '1.5rem' }}>
        <div className="kpi-card success animate-in">
          <div className="kpi-icon success">
            <CheckCircle2 size={24} />
          </div>
          <div className="kpi-content">
            <div className="kpi-label">In Stock</div>
            <div className="kpi-value">{statusCounts.ok}</div>
            <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>SKUs healthy</div>
          </div>
        </div>

        <div className="kpi-card warning animate-in">
          <div className="kpi-icon warning">
            <AlertTriangle size={24} />
          </div>
          <div className="kpi-content">
            <div className="kpi-label">Low / Critical</div>
            <div className="kpi-value">{statusCounts.low + statusCounts.critical}</div>
            <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>need attention</div>
          </div>
        </div>

        <div className="kpi-card primary animate-in">
          <div className="kpi-icon primary">
            <Package size={24} />
          </div>
          <div className="kpi-content">
            <div className="kpi-label">Restock Needed</div>
            <div className="kpi-value">{totalRestockUnits.toLocaleString()}</div>
            <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>total units</div>
          </div>
        </div>

        <div className="kpi-card danger animate-in">
          <div className="kpi-icon danger">
            <DollarSign size={24} />
          </div>
          <div className="kpi-content">
            <div className="kpi-label">Restock Cost</div>
            <div className="kpi-value">${totalRestockCost.toLocaleString()}</div>
            <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>estimated</div>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="glass-card animate-in" style={{ marginBottom: '1rem', padding: '1rem 1.5rem' }}>
        <div className="filter-bar">
          <div className="topbar-search" style={{ minWidth: 250 }}>
            <Search size={16} style={{ color: 'var(--text-muted)', flexShrink: 0 }} />
            <input
              type="text"
              placeholder="Search products, SKUs, brands..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)}>
            <option value="All">All Categories</option>
            {categories.map(c => <option key={c} value={c}>{c}</option>)}
          </select>

          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="All">All Status</option>
            <option value="ok">✅ OK</option>
            <option value="medium">📊 Medium</option>
            <option value="low">⚠️ Low</option>
            <option value="critical">🔴 Critical</option>
          </select>

          <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginLeft: 'auto' }}>
            Showing {filteredItems.length} of {inventoryItems.length} items
          </span>
        </div>
      </div>

      {/* Data Table */}
      <div className="glass-card animate-in" style={{ padding: '0' }}>
        <div className="data-table-container" style={{ maxHeight: 520, overflowY: 'auto' }}>
          <table className="data-table">
            <thead>
              <tr>
                <th onClick={() => handleSort('id')} style={{ minWidth: 85 }}>
                  SKU <ArrowUpDown size={12} style={{ opacity: 0.5 }} />
                </th>
                <th onClick={() => handleSort('name')} style={{ minWidth: 200 }}>
                  Product <ArrowUpDown size={12} style={{ opacity: 0.5 }} />
                </th>
                <th>Category</th>
                <th onClick={() => handleSort('currentStock')}>
                  Stock <ArrowUpDown size={12} style={{ opacity: 0.5 }} />
                </th>
                <th onClick={() => handleSort('reorderPoint')}>Reorder Pt</th>
                <th onClick={() => handleSort('daysOfStock')}>
                  Days Left <ArrowUpDown size={12} style={{ opacity: 0.5 }} />
                </th>
                <th onClick={() => handleSort('next7DayDemand')}>
                  7d Demand <ArrowUpDown size={12} style={{ opacity: 0.5 }} />
                </th>
                <th onClick={() => handleSort('suggestedRestock')}>
                  Restock Qty <ArrowUpDown size={12} style={{ opacity: 0.5 }} />
                </th>
                <th>Cost</th>
                <th onClick={() => handleSort('status')}>Status</th>
              </tr>
            </thead>
            <tbody>
              {filteredItems.map(item => (
                <tr key={item.id}>
                  <td style={{ fontWeight: 500, color: 'var(--text-accent)', fontSize: '0.8rem' }}>
                    {item.id}
                  </td>
                  <td>
                    <div style={{ fontWeight: 500 }}>{item.shortName}</div>
                    <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>{item.brand}</div>
                  </td>
                  <td style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>{item.category}</td>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <span style={{ fontWeight: 600 }}>{item.currentStock}</span>
                      <div className="progress-bar-track" style={{ width: 40 }}>
                        <div
                          className={`progress-bar-fill ${
                            item.currentStock > item.reorderPoint * 2 ? 'success' :
                            item.currentStock > item.reorderPoint ? 'warning' : 'danger'
                          }`}
                          style={{ width: `${Math.min(100, (item.currentStock / item.maxShelfCapacity) * 100)}%` }}
                        />
                      </div>
                    </div>
                  </td>
                  <td style={{ color: 'var(--text-secondary)' }}>{item.reorderPoint}</td>
                  <td>
                    <span style={{
                      fontWeight: 700,
                      color: item.daysOfStock <= 1 ? 'var(--color-danger)' :
                             item.daysOfStock <= 3 ? 'var(--color-warning)' :
                             item.daysOfStock <= 7 ? 'var(--color-info)' : 'var(--color-success)'
                    }}>
                      {item.daysOfStock}d
                    </span>
                  </td>
                  <td>{item.next7DayDemand}</td>
                  <td>
                    {item.suggestedRestock > 0 ? (
                      <span style={{
                        fontWeight: 600,
                        color: 'var(--color-primary-light)',
                        display: 'flex', alignItems: 'center', gap: '0.25rem'
                      }}>
                        <TrendingUp size={12} />
                        {item.suggestedRestock}
                      </span>
                    ) : (
                      <span style={{ color: 'var(--text-muted)' }}>—</span>
                    )}
                  </td>
                  <td>
                    {item.restockCost > 0 ? (
                      <span style={{ fontSize: '0.8rem' }}>${item.restockCost.toLocaleString()}</span>
                    ) : (
                      <span style={{ color: 'var(--text-muted)' }}>—</span>
                    )}
                  </td>
                  <td>
                    <span className={`badge ${item.status}`}>
                      {getStatusIcon(item.status)}
                      {item.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
