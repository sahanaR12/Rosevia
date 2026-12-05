import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { ProtectedOwnerRoute } from './ProtectedOwnerRoute';

const mockUseAuth = vi.fn();
vi.mock('./useAuth', () => ({
  useAuth: () => mockUseAuth(),
}));

describe('ProtectedOwnerRoute authorization boundary', () => {
  it('blocks access when Supabase is not configured', () => {
    mockUseAuth.mockReturnValue({
      isConfigured: false,
      loading: false,
      user: null,
      isOwner: false,
      signOut: vi.fn(),
    });

    render(
      <MemoryRouter initialEntries={['/admin']}>
        <ProtectedOwnerRoute>
          <div>Secret Admin</div>
        </ProtectedOwnerRoute>
      </MemoryRouter>,
    );

    expect(screen.getByText(/Supabase setup required/i)).toBeInTheDocument();
    expect(screen.queryByText('Secret Admin')).not.toBeInTheDocument();
  });

  it('redirects unauthenticated users to /admin/login', () => {
    mockUseAuth.mockReturnValue({
      isConfigured: true,
      loading: false,
      user: null,
      isOwner: false,
      signOut: vi.fn(),
    });

    render(
      <MemoryRouter initialEntries={['/admin']}>
        <Routes>
          <Route path="/admin/login" element={<div>Owner Login Screen</div>} />
          <Route
            path="/admin"
            element={
              <ProtectedOwnerRoute>
                <div>Secret Admin</div>
              </ProtectedOwnerRoute>
            }
          />
        </Routes>
      </MemoryRouter>,
    );

    expect(screen.getByText('Owner Login Screen')).toBeInTheDocument();
    expect(screen.queryByText('Secret Admin')).not.toBeInTheDocument();
  });

  it('denies non-owner authenticated accounts', () => {
    mockUseAuth.mockReturnValue({
      isConfigured: true,
      loading: false,
      user: { id: 'u1', email: 'customer@example.com' },
      isOwner: false,
      authError: null,
      schemaNotReady: false,
      signOut: vi.fn(),
      refreshAuth: vi.fn(),
    });

    render(
      <MemoryRouter initialEntries={['/admin']}>
        <ProtectedOwnerRoute>
          <div>Secret Admin</div>
        </ProtectedOwnerRoute>
      </MemoryRouter>,
    );

    expect(screen.getByRole('heading', { name: /Owner access required/i })).toBeInTheDocument();
    expect(screen.queryByText('Secret Admin')).not.toBeInTheDocument();
  });

  it('allows verified owner role', () => {
    mockUseAuth.mockReturnValue({
      isConfigured: true,
      loading: false,
      user: { id: 'owner-1', email: 'owner@rosevia.example' },
      isOwner: true,
      authError: null,
      schemaNotReady: false,
      signOut: vi.fn(),
      refreshAuth: vi.fn(),
    });

    render(
      <MemoryRouter initialEntries={['/admin']}>
        <ProtectedOwnerRoute>
          <div>Secret Admin</div>
        </ProtectedOwnerRoute>
      </MemoryRouter>,
    );

    expect(screen.getByText('Secret Admin')).toBeInTheDocument();
  });
});
