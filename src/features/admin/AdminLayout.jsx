import { useEffect, useState } from 'react';
import {
  Award,
  Bell,
  Boxes,
  FileText,
  FolderTree,
  Image,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Settings,
  ShoppingBag,
  Sparkles,
  Ticket,
  Truck,
  User,
  Users,
  X,
} from 'lucide-react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { ADMIN_NAV_GROUPS } from '../../app/routeMap';
import { SkipLink } from '../../components/SkipLink';
import { useAuth } from '../auth/useAuth';

const ICONS = {
  LayoutDashboard,
  Sparkles,
  FolderTree,
  Award,
  Boxes,
  ShoppingBag,
  Users,
  MessageSquare,
  Ticket,
  FileText,
  Truck,
  Image,
  Settings,
  Bell,
  User,
};

function findActiveTitle(pathname) {
  for (const group of ADMIN_NAV_GROUPS) {
    for (const item of group.items) {
      if (item.path === pathname) return item.label;
    }
  }
  return 'Owner Admin';
}

function SidebarNav({ onNavigate }) {
  const { signOut } = useAuth();

  return (
    <div className="flex flex-col h-full bg-deep-burgundy text-soft-cream">
      <div className="px-5 py-5 border-b border-white/10">
        <Link to="/admin" onClick={onNavigate} className="block no-underline">
          <span className="font-display text-2xl tracking-wider text-soft-cream block">
            ROSÉVIA
          </span>
          <span className="text-[11px] uppercase tracking-widest text-champagne-gold block mt-0.5">
            Owner Console
          </span>
        </Link>
      </div>

      <nav aria-label="Admin navigation" className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
        {ADMIN_NAV_GROUPS.map((section) => (
          <div key={section.group} className="space-y-1">
            <p className="px-3 text-[11px] font-semibold uppercase tracking-wider text-blush-pink/80">
              {section.group}
            </p>
            <ul className="space-y-0.5">
              {section.items.map((item) => {
                const Icon = ICONS[item.icon] || LayoutDashboard;
                return (
                  <li key={item.path}>
                    <NavLink
                      to={item.path}
                      end={item.path === '/admin'}
                      onClick={onNavigate}
                      className={({ isActive }) =>
                        `flex items-center gap-3 px-3 py-2.5 text-sm rounded-[3px] min-h-[44px] transition-colors no-underline ${
                          isActive
                            ? 'bg-burgundy text-soft-cream font-semibold'
                            : 'text-soft-cream/85 hover:bg-white/10 hover:text-white'
                        }`
                      }
                    >
                      <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>{item.label}</span>
                    </NavLink>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      <div className="p-3 border-t border-white/10 space-y-2">
        <p className="px-3 text-[11px] text-blush-pink/75">
          Owner-only mode (Staff panel inactive)
        </p>
        <button
          type="button"
          onClick={signOut}
          className="w-full flex items-center gap-3 px-3 py-2.5 min-h-[44px] text-sm text-soft-cream hover:bg-white/10 rounded-[3px] cursor-pointer"
        >
          <LogOut className="w-4 h-4" aria-hidden="true" />
          <span>Sign out</span>
        </button>
      </div>
    </div>
  );
}

export function AdminLayout() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { pathname } = useLocation();
  const { user } = useAuth();
  const pageTitle = findActiveTitle(pathname);

  useEffect(() => {
    if (!mobileOpen) return undefined;
    const onKeyDown = (event) => {
      if (event.key === 'Escape') setMobileOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileOpen]);

  return (
    <div className="min-h-screen bg-warm-ivory text-dark-brown flex">
      <SkipLink />

      {/* Desktop persistent sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 border-r border-hairline-border">
        <div className="sticky top-0 h-screen">
          <SidebarNav onNavigate={() => {}} />
        </div>
      </aside>

      {/* Mobile / tablet drawer */}
      {mobileOpen ? (
        <div
          className="fixed inset-0 z-40 lg:hidden flex"
          role="dialog"
          aria-modal="true"
          aria-label="Admin menu"
        >
          <button
            type="button"
            aria-label="Close navigation overlay"
            className="fixed inset-0 bg-black/50 cursor-pointer"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative z-10 w-72 max-w-[85vw] h-full shadow-xl">
            <div className="absolute right-2 top-3 z-20">
              <button
                type="button"
                aria-label="Close navigation menu"
                onClick={() => setMobileOpen(false)}
                className="min-w-[44px] min-h-[44px] flex items-center justify-center text-soft-cream cursor-pointer"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>
            <SidebarNav onNavigate={() => setMobileOpen(false)} />
          </div>
        </div>
      ) : null}

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="bg-soft-cream border-b border-hairline-border sticky top-0 z-20">
          <div className="px-4 md:px-8 h-16 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                aria-label="Open navigation menu"
                aria-expanded={mobileOpen}
                onClick={() => setMobileOpen(true)}
                className="lg:hidden min-w-[44px] min-h-[44px] flex items-center justify-center border border-hairline-border rounded-[3px] text-dark-brown cursor-pointer"
              >
                <Menu className="w-5 h-5" aria-hidden="true" />
              </button>
              <div className="min-w-0">
                <p className="text-[11px] uppercase tracking-wider text-muted-text">
                  ROSÉVIA Admin
                </p>
                <p className="text-base font-semibold text-dark-brown truncate">{pageTitle}</p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <Link
                to="/admin/activity"
                aria-label="Notifications and activity logs"
                className="min-w-[44px] min-h-[44px] flex items-center justify-center border border-hairline-border rounded-[3px] text-dark-brown hover:bg-pale-rose"
              >
                <Bell className="w-4 h-4" aria-hidden="true" />
              </Link>
              <Link
                to="/admin/profile"
                className="hidden sm:flex items-center gap-2 px-3 min-h-[44px] border border-hairline-border rounded-[3px] text-xs text-dark-brown hover:bg-pale-rose no-underline"
              >
                <User className="w-4 h-4 text-burgundy" aria-hidden="true" />
                <span className="truncate max-w-[180px]">{user?.email || 'Owner'}</span>
              </Link>
            </div>
          </div>
        </header>

        <main id="main-content" className="flex-1 p-4 md:p-8 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
