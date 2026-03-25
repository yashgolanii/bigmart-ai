import { useLocation } from 'react-router-dom';
import { Search, Bell, Sun, RefreshCw } from 'lucide-react';
import { storeKPIs } from '../../data/mockData';

const pageTitles = {
  '/': { title: 'Dashboard', breadcrumb: 'Overview' },
  '/shelf-analysis': { title: 'Shelf Analysis', breadcrumb: 'AI Vision · Shelf Scanning' },
  '/forecasting': { title: 'Sales Forecasting', breadcrumb: 'Demand Predictions · SKU-Level' },
  '/inventory': { title: 'Inventory Management', breadcrumb: 'Stock Control · Restocking' },
  '/alerts': { title: 'Alerts Center', breadcrumb: 'Notifications · Stockout Warnings' },
};

export default function TopBar() {
  const location = useLocation();
  const page = pageTitles[location.pathname] || pageTitles['/'];

  return (
    <header className="topbar">
      <div className="topbar-left">
        <div>
          <div className="topbar-title">{page.title}</div>
          <div className="topbar-breadcrumb">{page.breadcrumb}</div>
        </div>
      </div>

      <div className="topbar-right">
        <div className="topbar-search">
          <Search size={16} style={{ color: 'var(--text-muted)', flexShrink: 0 }} />
          <input type="text" placeholder="Search products, alerts..." />
        </div>

        <button className="topbar-icon-btn" title="Refresh data">
          <RefreshCw size={18} />
        </button>

        <button className="topbar-icon-btn" title="Toggle theme">
          <Sun size={18} />
        </button>

        <button className="topbar-icon-btn" title="Notifications">
          <Bell size={18} />
          {storeKPIs.criticalAlerts > 0 && (
            <span className="notification-badge">{storeKPIs.criticalAlerts}</span>
          )}
        </button>
      </div>
    </header>
  );
}
