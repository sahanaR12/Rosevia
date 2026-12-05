import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { ForgotPasswordPage } from '../auth/CustomerAuthPages';
import { ProtectedCustomerRoute } from '../auth/ProtectedCustomerRoute';
import { AccountSettingsPage } from './AccountPages';
import { CartPage } from './CartPage';
import { CheckoutPage } from './CheckoutPage';
import { FragranceFinderPage } from './FragranceFinderPage';
import { HomePage } from './HomePage';
import { ProductCard } from './ProductCard';
import { ProductDetailPage } from './ProductDetailPage';
import { ShopPage } from './ShopPage';
import { StorefrontLayout } from './StorefrontLayout';

const mockUseAuth = vi.fn(() => ({
  isConfigured: true,
  loading: false,
  user: null,
  isOwner: false,
  profile: null,
  signOut: vi.fn(),
  resetPasswordForEmail: vi.fn().mockResolvedValue(undefined),
  updatePassword: vi.fn().mockResolvedValue(undefined),
}));

vi.mock('../auth/useAuth', () => ({
  useAuth: () => mockUseAuth(),
}));

const mockStoreValue = {
  storeProfile: {
    brand_name: 'ROSÉVIA',
    website_name: 'ROSÉVIA Perfumes',
    tagline: 'Wear Your Signature.',
    operating_region: 'Karnataka, India',
    currency_code: 'INR',
    currency_confirmed: false,
    gst_enabled: false,
    shipping_configured: false,
    payment_gateway_configured: false,
  },
  cartLines: [],
  cartCount: 0,
  cartLoading: false,
  wishlistIds: [],
  announcement: '',
  addToCart: vi.fn(),
  updateCartItem: vi.fn(),
  removeFromCart: vi.fn(),
  toggleWishlist: vi.fn(),
  isWishlisted: () => false,
};

const mockUseStore = vi.fn(() => mockStoreValue);
vi.mock('./useStore', () => ({
  useStore: () => mockUseStore(),
}));

vi.mock('../../hooks/useAsyncQuery', () => ({
  useAsyncQuery: vi.fn((fn) => {
    const name = fn?.name || '';
    if (name === 'loadHomepageData') {
      return {
        loading: false,
        error: null,
        reload: vi.fn(),
        data: { blocks: [], categories: [], featured: [], reviews: [] },
      };
    }
    if (name === '' && fn?.toString().includes('getPublicProductBySlug')) {
      return {
        loading: false,
        error: null,
        reload: vi.fn(),
        data: {
          id: 'p1',
          name: 'Velvet Rose',
          slug: 'velvet-rose',
          description: 'Warm floral scent.',
          variants: [
            {
              id: 'v1',
              sku: 'RSV-VR-50',
              volume_ml: 50,
              price_minor: 200000,
              mrp_minor: 250000,
              currency_code: 'INR',
              availability: { in_stock: true, stock_state: 'in_stock' },
            },
          ],
          images: [],
          reviews: [],
        },
      };
    }
    if (fn?.toString().includes('listPublicCategories')) {
      return {
        loading: false,
        error: null,
        reload: vi.fn(),
        data: { products: [], categories: [] },
      };
    }
    return {
      loading: false,
      error: null,
      reload: vi.fn(),
      data: [],
    };
  }),
}));

describe('Phase 2 Storefront flows & boundaries', () => {
  it('renders StorefrontLayout header, centered brand, mobile drawer, and no newsletter', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={['/']}>
        <Routes>
          <Route element={<StorefrontLayout />}>
            <Route index element={<HomePage />} />
          </Route>
        </Routes>
      </MemoryRouter>,
    );

    expect(
      screen.getByRole('heading', { level: 1, name: /Fragrances shaped around your presence/i }),
    ).toBeInTheDocument();
    expect(screen.queryByPlaceholderText(/enter your email/i)).not.toBeInTheDocument();
    expect(screen.getByText(/Collections coming soon/i)).toBeInTheDocument();

    const menuBtn = screen.getByRole('button', { name: /Open navigation menu/i });
    await user.click(menuBtn);
    expect(screen.getByRole('dialog', { name: /Storefront navigation/i })).toBeInTheDocument();
  });

  it('requires size selection when multiple variants exist on ProductCard', () => {
    render(
      <MemoryRouter>
        <ProductCard
          product={{
            id: 'p1',
            name: 'Saffron Velvet',
            slug: 'saffron-velvet',
            fragrance_family: 'Woody',
            variants: [
              { id: 'v1', volume_ml: 30, price_minor: 149900, availability: { in_stock: true } },
              { id: 'v2', volume_ml: 50, price_minor: 219900, availability: { in_stock: true } },
            ],
            minPriceMinor: 149900,
          }}
        />
      </MemoryRouter>,
    );

    expect(screen.getByRole('link', { name: /Select size/i })).toHaveAttribute(
      'href',
      '/products/saffron-velvet',
    );
  });

  it('redirects unauthenticated visitors away from /account routes', () => {
    mockUseAuth.mockReturnValueOnce({
      isConfigured: true,
      loading: false,
      user: null,
      isOwner: false,
    });

    render(
      <MemoryRouter initialEntries={['/account']}>
        <Routes>
          <Route path="/login" element={<div>Customer Sign In</div>} />
          <Route
            path="/account"
            element={
              <ProtectedCustomerRoute>
                <div>Private Account</div>
              </ProtectedCustomerRoute>
            }
          />
        </Routes>
      </MemoryRouter>,
    );

    expect(screen.getByText('Customer Sign In')).toBeInTheDocument();
    expect(screen.queryByText('Private Account')).not.toBeInTheDocument();
  });

  it('keeps Checkout order placement disabled pending shipping/GST/payment confirmation', () => {
    mockUseStore.mockReturnValueOnce({
      ...mockStoreValue,
      cartLines: [
        {
          variant_id: 'v1',
          quantity: 2,
          gift_wrap: false,
          isValid: true,
          inStock: true,
          unitPriceMinor: 150000,
          product: { name: 'Amber Mist', slug: 'amber-mist' },
          variant: { volume_ml: 50, sku: 'RSV-AMB-50' },
        },
      ],
    });

    render(
      <MemoryRouter>
        <CheckoutPage />
      </MemoryRouter>,
    );

    expect(
      screen.getByText(/Order Placement Disabled Pending Shipping, Tax & Payment Configuration/i),
    ).toBeInTheDocument();
    const placeBtn = screen.getByRole('button', { name: /Place Order/i });
    expect(placeBtn).toBeDisabled();
  });

  it('renders empty CartPage and empty FragranceFinderPage gracefully with no fake data', () => {
    render(
      <MemoryRouter>
        <CartPage />
        <FragranceFinderPage />
      </MemoryRouter>,
    );

    expect(screen.getByText(/Your shopping bag is empty/i)).toBeInTheDocument();
    expect(screen.getByText(/Catalogue not published yet/i)).toBeInTheDocument();
  });

  it('displays real savings badge on ProductDetailPage when MRP exceeds selling price', () => {
    render(
      <MemoryRouter initialEntries={['/products/velvet-rose']}>
        <Routes>
          <Route path="/products/:slug" element={<ProductDetailPage />} />
        </Routes>
      </MemoryRouter>,
    );

    expect(screen.getByRole('heading', { level: 1, name: 'Velvet Rose' })).toBeInTheDocument();
    expect(screen.getByText(/20% off/i)).toBeInTheDocument();
  });

  it('renders ShopPage price/stock filters and ForgotPasswordPage without account enumeration', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <ShopPage />
        <ForgotPasswordPage />
        <AccountSettingsPage />
      </MemoryRouter>,
    );

    expect(screen.getByLabelText(/In stock only/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Min price/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Change password/i)).toBeInTheDocument();

    const emailField = screen.getByLabelText(/Email address/i);
    await user.type(emailField, 'customer@example.com');
    await user.click(screen.getByRole('button', { name: /Send reset link/i }));
    expect(
      screen.getByText(
        /If an account exists for that email address, a password reset link has been sent/i,
      ),
    ).toBeInTheDocument();
  });
});
