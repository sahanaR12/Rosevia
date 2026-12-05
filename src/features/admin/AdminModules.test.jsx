import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { AdminLayout } from './AdminLayout';
import { DashboardPage } from './DashboardPage';
import { SettingsPage } from './SettingsPage';

vi.mock('../auth/useAuth', () => ({
  useAuth: () => ({
    isConfigured: true,
    user: { id: 'owner-1', email: 'owner@rosevia.local' },
    role: 'owner',
    isOwner: true,
    signOut: vi.fn(),
  }),
}));

vi.mock('../../hooks/useAsyncQuery', () => ({
  useAsyncQuery: vi.fn((fn) => {
    const name = fn?.name || '';
    if (name === 'getDashboardMetrics') {
      return {
        loading: false,
        refreshing: false,
        error: null,
        reload: vi.fn(),
        data: {
          totalProducts: 0,
          activeProducts: 0,
          lowStockCount: 0,
          outOfStockCount: 0,
          totalOrders: 0,
          totalSalesMinor: 0,
          ordersByStatus: {},
          pendingReviewsCount: 0,
          recentOrders: [],
          recentActivity: [],
        },
      };
    }
    return {
      loading: false,
      refreshing: false,
      error: null,
      reload: vi.fn(),
      data:
        name === 'getStoreSettings'
          ? {
              currency_code: 'INR',
              currency_confirmed: false,
              operating_region: 'Karnataka, India',
            }
          : [],
    };
  }),
}));

describe('AdminLayout, DashboardPage, and SettingsPage', () => {
  it('renders honest zero/empty states on DashboardPage when database is empty', () => {
    render(
      <MemoryRouter>
        <DashboardPage />
      </MemoryRouter>,
    );

    expect(screen.getByRole('heading', { level: 1, name: /Overview/i })).toBeInTheDocument();
    expect(screen.getByText('No orders yet')).toBeInTheDocument();
    expect(screen.getByText('No activity recorded')).toBeInTheDocument();
    expect(screen.getByText(/0 \/ 0/)).toBeInTheDocument();
  });

  it('keeps GST, Shipping, and Payment settings disabled pending owner confirmation', () => {
    render(
      <MemoryRouter>
        <SettingsPage />
      </MemoryRouter>,
    );

    expect(screen.getByText(/Disabled — Pending GST Confirmation/i)).toBeInTheDocument();
    expect(screen.getByText(/Unconfigured — Pending Carrier & Policy/i)).toBeInTheDocument();
    expect(screen.getByText(/Not Active in Phase 1/i)).toBeInTheDocument();
  });

  it('supports accessible mobile navigation drawer toggling in AdminLayout', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={['/admin']}>
        <Routes>
          <Route path="/admin" element={<AdminLayout />}>
            <Route index element={<div>Overview Content</div>} />
          </Route>
        </Routes>
      </MemoryRouter>,
    );

    const openBtn = screen.getByRole('button', { name: /Open navigation menu/i });
    expect(openBtn).toHaveAttribute('aria-expanded', 'false');
    await user.click(openBtn);
    expect(openBtn).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('dialog', { name: /Admin menu/i })).toBeInTheDocument();
  });
});
