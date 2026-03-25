import { NavLink, useLocation } from 'react-router-dom';
import {
  LayoutDashboard, ScanLine, TrendingUp, Package, Bell,
  ShoppingCart, Settings, HelpCircle, ChevronRight
} from 'lucide-react';
import { alerts } from '../../data/mockData';

const navItems = [
  { label: 'Overview', section: 'main' },
  { path: '/', icon: LayoutDashboard, label: 'Dashboard', description: 'Store overview' },
  { path: '/shelf-analysis', icon: ScanLine, label: 'Shelf Analysis', description: 'Image detection' },
  { path: '/forecasting', icon: TrendingUp, label: 'Forecasting', description: 'Demand predictions' },
  { label: 'Management', section: 'management' },
  { path: '/inventory', icon: Package, label: 'Inventory', description: 'Stock control' },
  { path: '/alerts', icon: Bell, label: 'Alerts', badge: alerts.filter(a => !a.acknowledged).length },
];

const bottomItems = [
  { path: '#', icon: Settings, label: 'Settings' },
  { path: '#', icon: HelpCircle, label: 'Help Center' },
];

export default function Sidebar() {
  const location = useLocation();

  return (
    <aside className="sidebar">
      {/* Brand */}
      <div className="sidebar-brand">
        <div className="sidebar-brand-icon">
          <ShoppingCart size={22} color="white" />
        </div>
        <div>
          <h1>Big Mart AI</h1>
          <span>Intelligent Retail Platform</span>
        </div>
      </div>

      {/* Navigation */}
      <nav className="sidebar-nav">
        {navItems.map((item, idx) => {
          if (item.section) {
            return (
              <div key={idx} className="sidebar-section-label">
                {item.label}
              </div>
            );
          }
          const Icon = item.icon;
          return (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) =>
                `nav-link ${isActive ? 'active' : ''}`
              }
              end={item.path === '/'}
            >
              <Icon size={20} className="nav-link-icon" />
              <span>{item.label}</span>
              {item.badge && (
                <span className="nav-badge">{item.badge}</span>
              )}
            </NavLink>
          );
        })}

        <div style={{ flex: 1 }} />

        <div className="sidebar-section-label">General</div>
        {bottomItems.map((item, idx) => {
          const Icon = item.icon;
          return (
            <a key={idx} href={item.path} className="nav-link">
              <Icon size={20} className="nav-link-icon" />
              <span>{item.label}</span>
            </a>
          );
        })}
      </nav>

      {/* User */}
      <div className="sidebar-footer">
        <div className="sidebar-user">
          <div className="sidebar-avatar">SM</div>
          <div className="sidebar-user-info">
            <h4>Store Manager</h4>
            <p>Big Mart — Downtown</p>
          </div>
          <ChevronRight size={16} style={{ color: 'var(--text-muted)', marginLeft: 'auto' }} />
        </div>
      </div>
    </aside>
  );
}
