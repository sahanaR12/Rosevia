import { lazy, Suspense } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { LoadingState } from '../components/DataState';
import { AdminLayout } from '../features/admin/AdminLayout';
import { AuthProvider } from '../features/auth/AuthContext';
import {
  CustomerLoginPage,
  CustomerRegisterPage,
  ForgotPasswordPage,
  ResetPasswordPage,
} from '../features/auth/CustomerAuthPages';
import { LoginPage } from '../features/auth/LoginPage';
import { ProtectedCustomerRoute } from '../features/auth/ProtectedCustomerRoute';
import { ProtectedOwnerRoute } from '../features/auth/ProtectedOwnerRoute';
import { StoreProvider } from '../features/storefront/StoreContext';
import { StorefrontLayout } from '../features/storefront/StorefrontLayout';

// Storefront pages (lazy-loaded)
const HomePage = lazy(() =>
  import('../features/storefront/HomePage').then((m) => ({ default: m.HomePage })),
);
const ShopPage = lazy(() =>
  import('../features/storefront/ShopPage').then((m) => ({ default: m.ShopPage })),
);
const ProductDetailPage = lazy(() =>
  import('../features/storefront/ProductDetailPage').then((m) => ({
    default: m.ProductDetailPage,
  })),
);
const WishlistPage = lazy(() =>
  import('../features/storefront/WishlistPage').then((m) => ({ default: m.WishlistPage })),
);
const CartPage = lazy(() =>
  import('../features/storefront/CartPage').then((m) => ({ default: m.CartPage })),
);
const CheckoutPage = lazy(() =>
  import('../features/storefront/CheckoutPage').then((m) => ({ default: m.CheckoutPage })),
);
const FragranceFinderPage = lazy(() =>
  import('../features/storefront/FragranceFinderPage').then((m) => ({
    default: m.FragranceFinderPage,
  })),
);
const AboutPage = lazy(() =>
  import('../features/storefront/InfoPages').then((m) => ({ default: m.AboutPage })),
);
const ContactPage = lazy(() =>
  import('../features/storefront/InfoPages').then((m) => ({ default: m.ContactPage })),
);
const NotFoundPage = lazy(() =>
  import('../features/storefront/InfoPages').then((m) => ({ default: m.NotFoundPage })),
);
const AccountLayout = lazy(() =>
  import('../features/storefront/AccountPages').then((m) => ({ default: m.AccountLayout })),
);
const AccountOverviewPage = lazy(() =>
  import('../features/storefront/AccountPages').then((m) => ({ default: m.AccountOverviewPage })),
);
const AccountProfilePage = lazy(() =>
  import('../features/storefront/AccountPages').then((m) => ({ default: m.AccountProfilePage })),
);
const AccountAddressesPage = lazy(() =>
  import('../features/storefront/AccountPages').then((m) => ({ default: m.AccountAddressesPage })),
);
const AccountOrdersPage = lazy(() =>
  import('../features/storefront/AccountPages').then((m) => ({ default: m.AccountOrdersPage })),
);
const AccountOrderDetailPage = lazy(() =>
  import('../features/storefront/AccountPages').then((m) => ({
    default: m.AccountOrderDetailPage,
  })),
);
const AccountSettingsPage = lazy(() =>
  import('../features/storefront/AccountPages').then((m) => ({
    default: m.AccountSettingsPage,
  })),
);

// Owner Admin pages (preserved from Phase 1)
const DashboardPage = lazy(() =>
  import('../features/admin/DashboardPage').then((m) => ({ default: m.DashboardPage })),
);
const ProductsPage = lazy(() =>
  import('../features/admin/ProductsPage').then((m) => ({ default: m.ProductsPage })),
);
const CategoriesPage = lazy(() =>
  import('../features/admin/CategoriesPage').then((m) => ({ default: m.CategoriesPage })),
);
const BrandPage = lazy(() =>
  import('../features/admin/BrandPage').then((m) => ({ default: m.BrandPage })),
);
const InventoryPage = lazy(() =>
  import('../features/admin/InventoryPage').then((m) => ({ default: m.InventoryPage })),
);
const OrdersPage = lazy(() =>
  import('../features/admin/OrdersPage').then((m) => ({ default: m.OrdersPage })),
);
const CustomersPage = lazy(() =>
  import('../features/admin/CustomersPage').then((m) => ({ default: m.CustomersPage })),
);
const ReviewsPage = lazy(() =>
  import('../features/admin/ReviewsPage').then((m) => ({ default: m.ReviewsPage })),
);
const CouponsPage = lazy(() =>
  import('../features/admin/CouponsPage').then((m) => ({ default: m.CouponsPage })),
);
const InvoicesPage = lazy(() =>
  import('../features/admin/InvoicesPage').then((m) => ({ default: m.InvoicesPage })),
);
const SuppliersPage = lazy(() =>
  import('../features/admin/SuppliersPage').then((m) => ({ default: m.SuppliersPage })),
);
const ContentPage = lazy(() =>
  import('../features/admin/ContentPage').then((m) => ({ default: m.ContentPage })),
);
const SettingsPage = lazy(() =>
  import('../features/admin/SettingsPage').then((m) => ({ default: m.SettingsPage })),
);
const ActivityPage = lazy(() =>
  import('../features/admin/ActivityPage').then((m) => ({ default: m.ActivityPage })),
);
const ProfilePage = lazy(() =>
  import('../features/admin/ProfilePage').then((m) => ({ default: m.ProfilePage })),
);

function LazyRoute({ children }) {
  return <Suspense fallback={<LoadingState label="Loading..." />}>{children}</Suspense>;
}

export function AppRoutes() {
  return (
    <Routes>
      {/* Customer Storefront Routes */}
      <Route element={<StorefrontLayout />}>
        <Route
          path="/"
          element={
            <LazyRoute>
              <HomePage />
            </LazyRoute>
          }
        />
        <Route
          path="/shop"
          element={
            <LazyRoute>
              <ShopPage mode="shop" />
            </LazyRoute>
          }
        />
        <Route
          path="/collections/:slug"
          element={
            <LazyRoute>
              <ShopPage mode="collection" />
            </LazyRoute>
          }
        />
        <Route
          path="/search"
          element={
            <LazyRoute>
              <ShopPage mode="search" />
            </LazyRoute>
          }
        />
        <Route
          path="/products/:slug"
          element={
            <LazyRoute>
              <ProductDetailPage />
            </LazyRoute>
          }
        />
        <Route
          path="/wishlist"
          element={
            <LazyRoute>
              <WishlistPage />
            </LazyRoute>
          }
        />
        <Route
          path="/cart"
          element={
            <LazyRoute>
              <CartPage />
            </LazyRoute>
          }
        />
        <Route
          path="/checkout"
          element={
            <LazyRoute>
              <CheckoutPage />
            </LazyRoute>
          }
        />
        <Route
          path="/fragrance-finder"
          element={
            <LazyRoute>
              <FragranceFinderPage />
            </LazyRoute>
          }
        />
        <Route
          path="/about"
          element={
            <LazyRoute>
              <AboutPage />
            </LazyRoute>
          }
        />
        <Route
          path="/contact"
          element={
            <LazyRoute>
              <ContactPage />
            </LazyRoute>
          }
        />
        <Route path="/login" element={<CustomerLoginPage />} />
        <Route path="/register" element={<CustomerRegisterPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />

        <Route
          path="/account"
          element={
            <ProtectedCustomerRoute>
              <LazyRoute>
                <AccountLayout />
              </LazyRoute>
            </ProtectedCustomerRoute>
          }
        >
          <Route
            index
            element={
              <LazyRoute>
                <AccountOverviewPage />
              </LazyRoute>
            }
          />
          <Route
            path="profile"
            element={
              <LazyRoute>
                <AccountProfilePage />
              </LazyRoute>
            }
          />
          <Route
            path="addresses"
            element={
              <LazyRoute>
                <AccountAddressesPage />
              </LazyRoute>
            }
          />
          <Route
            path="orders"
            element={
              <LazyRoute>
                <AccountOrdersPage />
              </LazyRoute>
            }
          />
          <Route
            path="orders/:orderId"
            element={
              <LazyRoute>
                <AccountOrderDetailPage />
              </LazyRoute>
            }
          />
          <Route
            path="wishlist"
            element={
              <LazyRoute>
                <WishlistPage />
              </LazyRoute>
            }
          />
          <Route
            path="settings"
            element={
              <LazyRoute>
                <AccountSettingsPage />
              </LazyRoute>
            }
          />
        </Route>

        <Route
          path="*"
          element={
            <LazyRoute>
              <NotFoundPage />
            </LazyRoute>
          }
        />
      </Route>

      {/* Owner Admin Routes (Preserved & Strictly Isolated) */}
      <Route path="/admin/login" element={<LoginPage />} />
      <Route
        path="/admin"
        element={
          <ProtectedOwnerRoute>
            <AdminLayout />
          </ProtectedOwnerRoute>
        }
      >
        <Route
          index
          element={
            <LazyRoute>
              <DashboardPage />
            </LazyRoute>
          }
        />
        <Route
          path="products"
          element={
            <LazyRoute>
              <ProductsPage />
            </LazyRoute>
          }
        />
        <Route
          path="categories"
          element={
            <LazyRoute>
              <CategoriesPage />
            </LazyRoute>
          }
        />
        <Route
          path="brand"
          element={
            <LazyRoute>
              <BrandPage />
            </LazyRoute>
          }
        />
        <Route
          path="inventory"
          element={
            <LazyRoute>
              <InventoryPage />
            </LazyRoute>
          }
        />
        <Route
          path="orders"
          element={
            <LazyRoute>
              <OrdersPage />
            </LazyRoute>
          }
        />
        <Route
          path="customers"
          element={
            <LazyRoute>
              <CustomersPage />
            </LazyRoute>
          }
        />
        <Route
          path="reviews"
          element={
            <LazyRoute>
              <ReviewsPage />
            </LazyRoute>
          }
        />
        <Route
          path="coupons"
          element={
            <LazyRoute>
              <CouponsPage />
            </LazyRoute>
          }
        />
        <Route
          path="invoices"
          element={
            <LazyRoute>
              <InvoicesPage />
            </LazyRoute>
          }
        />
        <Route
          path="suppliers"
          element={
            <LazyRoute>
              <SuppliersPage />
            </LazyRoute>
          }
        />
        <Route
          path="content"
          element={
            <LazyRoute>
              <ContentPage />
            </LazyRoute>
          }
        />
        <Route
          path="settings"
          element={
            <LazyRoute>
              <SettingsPage />
            </LazyRoute>
          }
        />
        <Route
          path="activity"
          element={
            <LazyRoute>
              <ActivityPage />
            </LazyRoute>
          }
        />
        <Route
          path="profile"
          element={
            <LazyRoute>
              <ProfilePage />
            </LazyRoute>
          }
        />
      </Route>
    </Routes>
  );
}

export function AppRouter() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <StoreProvider>
          <AppRoutes />
        </StoreProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
