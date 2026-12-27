import { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { LogOut, Menu, PanelLeftClose, PanelLeftOpen, Search } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';
import { Badge } from '../ui/Badge.jsx';
import { BottomSheet } from '../ui/BottomSheet.jsx';
import { mobileNavItems, navItems } from './navConfig.js';
import { cn } from '../../lib/utils.js';

const SIDEBAR_STORAGE_KEY = 'tagtrack_sidebar_collapsed';

export function AppShell({ children, title, subtitle, actions }) {
  const { user, shop, subscription, logout } = useAuth();
  const navigate = useNavigate();

  const [collapsed, setCollapsed] = useState(() => {
    try {
      return localStorage.getItem(SIDEBAR_STORAGE_KEY) === 'true';
    } catch {
      return false;
    }
  });

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);

  const visibleNav = navItems.filter((item) => item.roles.includes(user?.role));
  const mobileMoreHidden = new Set(['/dashboard', '/inventory', '/sell', '/sales']);
  const moreNavItems = visibleNav.filter((item) => !mobileMoreHidden.has(item.to));

  const toggleSidebar = () => {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(SIDEBAR_STORAGE_KEY, String(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  const requestLogout = () => {
    setMobileMenuOpen(false);
    setProfileOpen(false);
    setLogoutConfirmOpen(true);
  };

  const confirmLogout = async () => {
    setLogoutConfirmOpen(false);
    await logout();
    navigate('/login');
  };

  return (
    <div className="min-h-screen w-full overflow-x-hidden flex flex-col">
      {/* Desktop & Tablet layout */}
      <div className="flex flex-1 min-h-screen w-full">
        {/* Sidebar: hidden on phone, icon rail on tablet (768px+), expandable/minimizable on desktop */}
        <aside
          className={cn(
            'hidden md:flex flex-col shrink-0 sticky top-0 z-30 border-r border-[var(--border-subtle)] bg-[var(--bg-sidebar)] transition-all duration-200',
            'md:w-[76px] md:items-center lg:h-screen',
            collapsed ? 'lg:w-[76px] lg:items-center' : 'lg:w-[244px] lg:items-stretch'
          )}
        >
          {/* Brand mark */}
          <div
            className={cn(
              'h-16 flex items-center px-4 border-b border-[var(--border-subtle)]',
              collapsed ? 'justify-center' : 'md:justify-center lg:justify-start gap-2.5'
            )}
          >
            <img
              src="/logo.png"
              alt="TagTrack logo"
              className="w-11 h-11 object-contain shrink-0 rounded-lg"
            />
            <div className={cn('min-w-0', collapsed ? 'hidden' : 'hidden lg:block')}>
              <p className="font-display font-bold text-base leading-tight truncate">TagTrack</p>
              <p className="text-[11px] text-[var(--text-muted)] truncate">{shop?.name || 'Platform'}</p>
            </div>
          </div>

          {/* Nav links */}
          <nav className="flex-1 overflow-y-auto py-4 px-2.5 flex flex-col gap-1.5">
            {visibleNav.map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                title={label}
                className={({ isActive }) =>
                  cn(
                    'min-h-[44px] flex items-center rounded-full transition-all text-sm font-medium',
                    collapsed
                      ? 'justify-center w-11 h-11 mx-auto'
                      : 'justify-center md:w-11 md:h-11 md:mx-auto lg:w-auto lg:h-auto lg:mx-0 lg:justify-start gap-3 px-3',
                    isActive
                      ? 'bg-[var(--bg-pill-active)] text-white shadow-[var(--shadow-accent)]'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-pill-track)]'
                  )
                }
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className={cn('truncate', collapsed ? 'hidden' : 'hidden lg:inline')}>{label}</span>
              </NavLink>
            ))}
          </nav>

          {/* Bottom controls: Minimize toggle (desktop) + Sign out */}
          <div className="p-2.5 border-t border-[var(--border-subtle)] flex flex-col gap-1.5">
            <button
              type="button"
              onClick={toggleSidebar}
              aria-label={collapsed ? 'Expand sidebar' : 'Minimize sidebar'}
              title={collapsed ? 'Expand sidebar' : 'Minimize sidebar'}
              className={cn(
                'hidden lg:flex min-h-[40px] items-center rounded-full text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-pill-track)] transition-colors cursor-pointer',
                collapsed ? 'justify-center w-11 h-11 mx-auto' : 'justify-start gap-3 px-3'
              )}
            >
              {collapsed ? (
                <PanelLeftOpen className="w-4 h-4 shrink-0" />
              ) : (
                <>
                  <PanelLeftClose className="w-4 h-4 shrink-0" />
                  <span className="truncate">Minimize</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={requestLogout}
              title="Sign out"
              className={cn(
                'min-h-[44px] flex items-center rounded-full text-sm font-medium text-[var(--text-secondary)] hover:text-[var(--status-danger)] hover:bg-[var(--status-danger-bg)] transition-colors cursor-pointer',
                collapsed
                  ? 'justify-center w-11 h-11 mx-auto'
                  : 'justify-center md:w-11 md:h-11 md:mx-auto lg:w-auto lg:h-auto lg:mx-0 lg:justify-start gap-3 px-3'
              )}
            >
              <LogOut className="w-4 h-4 shrink-0" />
              <span className={cn(collapsed ? 'hidden' : 'hidden lg:inline')}>Sign out</span>
            </button>
          </div>
        </aside>

        {/* Main Column */}
        <div className="flex-1 min-w-0 flex flex-col">
          {/* Top Bar */}
          <header className="sticky top-0 z-20 h-16 px-4 lg:px-6 flex items-center justify-between gap-3 border-b border-[var(--border-subtle)] bg-[var(--bg-topbar)] backdrop-blur-md">
            <div className="flex items-center gap-3 min-w-0">
              <img
                src="/logo.png"
                alt="TagTrack logo"
                className="md:hidden w-10 h-10 object-contain shrink-0 rounded-lg"
              />
              <div className="min-w-0">
                <p className="font-display font-semibold text-sm sm:text-base truncate leading-tight">
                  {title || shop?.name || 'TagTrack'}
                </p>
                {subtitle && (
                  <p className="text-[11px] text-[var(--text-muted)] truncate hidden sm:block">{subtitle}</p>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {subscription?.isReadOnly && (
                <Badge tone="danger">Read-only · Expired</Badge>
              )}
              {subscription?.status === 'TRIALING' && (
                <Badge tone="accent" className="hidden sm:inline-flex">
                  Trial
                </Badge>
              )}
              <button
                type="button"
                onClick={() => navigate('/inventory')}
                aria-label="Search inventory"
                className="sm:hidden w-10 h-10 rounded-full flex items-center justify-center text-[var(--text-secondary)] bg-[var(--bg-pill-track)] border border-[var(--border-subtle)] cursor-pointer shrink-0"
              >
                <Search className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => navigate('/inventory')}
                aria-label="Search inventory"
                className="hidden sm:flex min-h-[44px] items-center gap-2 rounded-full px-4 text-xs text-[var(--text-secondary)] bg-[var(--bg-pill-track)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] transition-colors cursor-pointer"
              >
                <Search className="w-3.5 h-3.5" />
                <span>Search stock...</span>
              </button>
              {user?.role === 'SUPER_ADMIN' && (
                <button
                  type="button"
                  onClick={requestLogout}
                  aria-label="Sign out"
                  className="md:hidden w-10 h-10 rounded-full flex items-center justify-center text-[var(--status-danger)] bg-[var(--status-danger-bg)] cursor-pointer shrink-0"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              )}
              <button
                type="button"
                onClick={() => setProfileOpen(true)}
                aria-label="Open profile"
                title={`${user?.name} (${user?.role})`}
                className="w-9 h-9 rounded-full bg-[var(--bg-elevated)] border border-[var(--border-subtle)] hover:border-[var(--accent)] flex items-center justify-center text-xs font-semibold text-[var(--text-primary)] shrink-0 cursor-pointer transition-colors"
              >
                {(user?.name || 'U').slice(0, 1).toUpperCase()}
              </button>
            </div>
          </header>

          {/* Optional page action strip */}
          {actions && (
            <div className="px-4 lg:px-6 pt-4 flex flex-wrap items-center justify-end gap-2">
              {actions}
            </div>
          )}

          {/* Page Content */}
          <main className="flex-1 w-full max-w-[1440px] mx-auto px-4 lg:px-6 py-5 pb-24 md:pb-8">
            {children}
          </main>
        </div>
      </div>

      {/* Phone Bottom Navigation with prominent central Scan button */}
      {user?.role !== 'SUPER_ADMIN' && (
        <nav
          aria-label="Mobile navigation"
          className="md:hidden fixed bottom-0 left-0 right-0 z-40 h-[68px] px-2 flex items-center justify-around border-t border-[var(--border-subtle)] bg-[var(--bg-topbar)] backdrop-blur-md"
          style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
        >
          {mobileNavItems.map(({ to, label, icon: Icon, isCenter }) =>
            label === 'More' ? (
              <button
                key="more-menu"
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                className="flex flex-col items-center justify-center min-w-[56px] min-h-[44px] gap-0.5 text-[10px] font-medium text-[var(--text-secondary)] cursor-pointer"
              >
                <Menu className="w-4 h-4" />
                <span>More</span>
              </button>
            ) : (
              <NavLink
                key={to}
                to={to}
                className={({ isActive }) =>
                  cn(
                    'flex flex-col items-center justify-center min-w-[56px] min-h-[44px] gap-0.5 text-[10px] font-medium transition-all',
                    isCenter
                      ? '-mt-6 w-14 h-14 rounded-full bg-[var(--accent)] text-white shadow-[var(--shadow-accent)] border-4 border-[var(--bg-canvas)]'
                      : isActive
                      ? 'text-[var(--accent)]'
                      : 'text-[var(--text-secondary)]'
                  )
                }
              >
                <Icon className={isCenter ? 'w-5 h-5' : 'w-4 h-4'} />
                {!isCenter && <span>{label}</span>}
              </NavLink>
            )
          )}
        </nav>
      )}

      {/* Phone "More" Menu Sheet — only extra pages not already in bottom nav / top bar */}
      <BottomSheet
        open={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
        title="More"
      >
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-2">
            {moreNavItems.map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                onClick={() => setMobileMenuOpen(false)}
                className={({ isActive }) =>
                  cn(
                    'min-h-[48px] px-3.5 rounded-[var(--radius-input)] border text-sm font-medium flex items-center gap-2.5 transition-colors',
                    isActive
                      ? 'bg-[var(--bg-pill-active)] text-white border-transparent'
                      : 'bg-[var(--bg-elevated)] text-[var(--text-primary)] border-[var(--border-subtle)]'
                  )
                }
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{label}</span>
              </NavLink>
            ))}
          </div>

          <button
            type="button"
            onClick={requestLogout}
            className="w-full min-h-[44px] px-4 rounded-full text-sm font-medium flex items-center justify-center gap-2 bg-[var(--status-danger-bg)] text-[var(--status-danger)] cursor-pointer mt-2"
          >
            <LogOut className="w-4 h-4" />
            Sign out
          </button>
        </div>
      </BottomSheet>

      {/* Clickable Profile Sheet — Admin sees Shop Details; Staff sees Name, Address & Phone only */}
      <BottomSheet
        open={profileOpen}
        onClose={() => setProfileOpen(false)}
        title={user?.role === 'STAFF' ? 'My Profile' : 'Account & Shop Profile'}
      >
        <div className="space-y-4">
          {user?.role === 'STAFF' ? (
            <div className="p-4 rounded-[var(--radius-input)] bg-[var(--bg-elevated)] border border-[var(--border-subtle)] space-y-3 text-sm">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="text-[11px] uppercase tracking-wide text-[var(--text-muted)]">Name</p>
                  <p className="font-semibold text-[var(--text-primary)] mt-0.5">{user?.name || '—'}</p>
                </div>
                <Badge tone="accent">STAFF</Badge>
              </div>
              <div>
                <p className="text-[11px] uppercase tracking-wide text-[var(--text-muted)]">Email</p>
                <p className="font-medium text-[var(--text-primary)] mt-0.5 break-all">{user?.email || '—'}</p>
              </div>
              <div>
                <p className="text-[11px] uppercase tracking-wide text-[var(--text-muted)]">Phone Number</p>
                <p className="font-medium text-[var(--text-primary)] mt-0.5">{user?.phone || '—'}</p>
              </div>
              <div>
                <p className="text-[11px] uppercase tracking-wide text-[var(--text-muted)]">Designation</p>
                <p className="font-medium text-[var(--text-primary)] mt-0.5">{user?.designation || '—'}</p>
              </div>
              <div>
                <p className="text-[11px] uppercase tracking-wide text-[var(--text-muted)]">Address</p>
                <p className="font-medium text-[var(--text-primary)] mt-0.5">{user?.address || '—'}</p>
              </div>
            </div>
          ) : (
            <>
              <div className="p-4 rounded-[var(--radius-input)] bg-[var(--bg-elevated)] border border-[var(--border-subtle)] space-y-2.5 text-sm">
                <div className="flex items-center justify-between gap-2">
                  <p className="font-semibold text-base truncate">{user?.name || '—'}</p>
                  <Badge tone="accent">{user?.role}</Badge>
                </div>
                <p className="text-xs text-[var(--text-secondary)]">{user?.email || '—'}</p>
                {user?.phone && (
                  <p className="text-xs text-[var(--text-secondary)]">Phone: {user.phone}</p>
                )}
              </div>

              {shop && (
                <div className="p-4 rounded-[var(--radius-input)] bg-[var(--bg-elevated)] border border-[var(--border-subtle)] space-y-2.5 text-xs">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-[var(--accent)]">
                    Shop Details
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <p className="text-[var(--text-muted)]">Shop Name</p>
                      <p className="font-semibold text-[var(--text-primary)]">{shop.name || '—'}</p>
                    </div>
                    <div>
                      <p className="text-[var(--text-muted)]">Business Type</p>
                      <p className="font-medium text-[var(--text-primary)]">{shop.businessType || '—'}</p>
                    </div>
                    <div>
                      <p className="text-[var(--text-muted)]">Shop Phone</p>
                      <p className="font-medium text-[var(--text-primary)]">{shop.phone || '—'}</p>
                    </div>
                    <div>
                      <p className="text-[var(--text-muted)]">City</p>
                      <p className="font-medium text-[var(--text-primary)]">{shop.city || '—'}</p>
                    </div>
                    <div>
                      <p className="text-[var(--text-muted)]">GST / Tax No.</p>
                      <p className="font-medium text-[var(--text-primary)]">{shop.gstNumber || '—'}</p>
                    </div>
                    <div>
                      <p className="text-[var(--text-muted)]">Currency / Tax</p>
                      <p className="font-medium text-[var(--text-primary)]">
                        {shop.currency || 'INR'} · {shop.settings?.taxPercent ?? 0}%
                      </p>
                    </div>
                  </div>
                  <div>
                    <p className="text-[var(--text-muted)]">Address</p>
                    <p className="font-medium text-[var(--text-primary)]">{shop.address || '—'}</p>
                  </div>
                </div>
              )}
            </>
          )}

          <button
            type="button"
            onClick={requestLogout}
            className="w-full min-h-[44px] px-4 rounded-full text-sm font-medium flex items-center justify-center gap-2 bg-[var(--status-danger-bg)] text-[var(--status-danger)] cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            Sign out
          </button>
        </div>
      </BottomSheet>

      {/* Sign-out Confirmation Warning */}
      <BottomSheet
        open={logoutConfirmOpen}
        onClose={() => setLogoutConfirmOpen(false)}
        title="Confirm Sign Out"
      >
        <div className="space-y-4">
          <div className="p-4 rounded-[var(--radius-input)] bg-[var(--status-danger-bg)] border border-[var(--status-danger)]/20 text-sm text-[var(--status-danger)]">
            <p className="font-semibold">Are you sure you want to sign out?</p>
            <p className="text-xs mt-1 opacity-90">
              You will be logged out of your account and will need to sign in again to continue.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => setLogoutConfirmOpen(false)}
              className="w-full min-h-[44px] px-4 rounded-full text-sm font-medium border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-primary)] hover:bg-[var(--bg-pill-track)] cursor-pointer transition-colors"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={confirmLogout}
              className="w-full min-h-[44px] px-4 rounded-full text-sm font-medium flex items-center justify-center gap-2 bg-[var(--status-danger)] text-white cursor-pointer hover:opacity-90 transition-opacity"
            >
              <LogOut className="w-4 h-4" />
              Yes, Sign out
            </button>
          </div>
        </div>
      </BottomSheet>
    </div>
  );
}
