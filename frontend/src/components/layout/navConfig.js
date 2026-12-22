import {
  BarChart3,
  CreditCard,
  LayoutDashboard,
  Package,
  PlusSquare,
  Receipt,
  ScanLine,
  Settings,
  ShieldCheck,
  Users,
} from 'lucide-react';

export const navItems = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, roles: ['ADMIN', 'STAFF'] },
  { to: '/inventory', label: 'Inventory', icon: Package, roles: ['ADMIN', 'STAFF'] },
  { to: '/add-product', label: 'Add Product', icon: PlusSquare, roles: ['ADMIN'] },
  { to: '/sell', label: 'Sell / Scan', icon: ScanLine, roles: ['ADMIN', 'STAFF'], isCenter: true },
  { to: '/sales', label: 'Sales', icon: Receipt, roles: ['ADMIN', 'STAFF'] },
  { to: '/reports', label: 'Reports', icon: BarChart3, roles: ['ADMIN'] },
  { to: '/staff', label: 'Staff', icon: Users, roles: ['ADMIN'] },
  { to: '/billing', label: 'Billing', icon: CreditCard, roles: ['ADMIN'] },
  { to: '/settings', label: 'Settings', icon: Settings, roles: ['ADMIN', 'STAFF'] },
  { to: '/super-admin', label: 'Super Admin', icon: ShieldCheck, roles: ['SUPER_ADMIN'] },
];

export const mobileNavItems = [
  { to: '/dashboard', label: 'Home', icon: LayoutDashboard },
  { to: '/inventory', label: 'Stock', icon: Package },
  { to: '/sell', label: 'Scan', icon: ScanLine, isCenter: true },
  { to: '/sales', label: 'Sales', icon: Receipt },
  { to: '/settings', label: 'More', icon: Settings },
];
