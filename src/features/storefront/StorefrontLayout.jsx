import { useEffect, useState } from 'react';
import { Heart, Menu, Search, ShoppingBag, User, X } from 'lucide-react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { SkipLink } from '../../components/SkipLink';
import { searchPublicSuggestions } from '../../services/storefrontService';
import { useAuth } from '../auth/useAuth';
import { useStore } from './useStore';

export function StorefrontLayout() {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [activeSuggestionIdx, setActiveSuggestionIdx] = useState(-1);
  const navigate = useNavigate();
  const { user, isOwner } = useAuth();
  const { storeProfile, cartCount, wishlistIds, announcement } = useStore();

  useEffect(() => {
    if (!drawerOpen && !searchOpen) return undefined;
    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        setDrawerOpen(false);
        setSearchOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [drawerOpen, searchOpen]);

  useEffect(() => {
    const q = searchQuery.trim();
    if (!searchOpen || q.length < 2) {
      return undefined;
    }
    let cancelled = false;
    const timer = setTimeout(() => {
      searchPublicSuggestions(q)
        .then((rows) => {
          if (!cancelled) {
            setSuggestions(rows);
            setActiveSuggestionIdx(-1);
          }
        })
        .catch(() => {});
    }, 180);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [searchOpen, searchQuery]);

  const closeSearch = () => {
    setSearchOpen(false);
    setSuggestions([]);
    setActiveSuggestionIdx(-1);
  };

  const handleSearchSubmit = (event) => {
    event.preventDefault();
    if (activeSuggestionIdx >= 0 && suggestions[activeSuggestionIdx]) {
      const target = suggestions[activeSuggestionIdx];
      closeSearch();
      setDrawerOpen(false);
      navigate(`/products/${target.slug}`);
      return;
    }
    const q = searchQuery.trim();
    closeSearch();
    setDrawerOpen(false);
    navigate(q ? `/search?q=${encodeURIComponent(q)}` : '/shop');
  };

  const handleSearchKeyDown = (event) => {
    if (suggestions.length === 0) return;
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setActiveSuggestionIdx((prev) => (prev + 1) % suggestions.length);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActiveSuggestionIdx((prev) => (prev <= 0 ? suggestions.length - 1 : prev - 1));
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-warm-ivory text-dark-brown">
      <SkipLink />

      <div className="sr-only" role="status" aria-live="polite" aria-atomic="true">
        {announcement}
      </div>

      <div className="bg-deep-burgundy text-soft-cream text-[11px] sm:text-xs tracking-[0.14em] uppercase py-2.5 px-4 text-center">
        <span>{storeProfile.website_name || 'ROSÉVIA Perfumes'}</span>
        <span className="mx-3 text-champagne-gold" aria-hidden="true">
          |
        </span>
        <span>{storeProfile.tagline || 'Wear Your Signature.'}</span>
      </div>

      <header className="bg-soft-cream border-b border-hairline-border sticky top-0 z-30">
        <div className="rosevia-container h-16 md:h-20 grid grid-cols-3 items-center gap-4">
          <div className="flex items-center gap-6">
            <button
              type="button"
              aria-label="Open navigation menu"
              aria-expanded={drawerOpen}
              onClick={() => setDrawerOpen(true)}
              className="lg:hidden min-w-[44px] min-h-[44px] flex items-center justify-center text-dark-brown hover:text-burgundy cursor-pointer"
            >
              <Menu className="w-5 h-5" aria-hidden="true" />
            </button>

            <nav
              aria-label="Primary shop navigation"
              className="hidden lg:flex items-center gap-6 text-sm"
            >
              <NavLink
                to="/shop"
                className={({ isActive }) =>
                  `no-underline transition-colors ${isActive ? 'text-burgundy font-semibold' : 'text-dark-brown hover:text-burgundy'}`
                }
              >
                Shop
              </NavLink>
              <NavLink
                to="/fragrance-finder"
                className={({ isActive }) =>
                  `no-underline transition-colors ${isActive ? 'text-burgundy font-semibold' : 'text-dark-brown hover:text-burgundy'}`
                }
              >
                Fragrance Finder
              </NavLink>
              <NavLink
                to="/about"
                className={({ isActive }) =>
                  `no-underline transition-colors ${isActive ? 'text-burgundy font-semibold' : 'text-dark-brown hover:text-burgundy'}`
                }
              >
                Our Story
              </NavLink>
            </nav>
          </div>

          <div className="text-center">
            <Link
              to="/"
              className="inline-block font-display text-2xl sm:text-3xl tracking-[0.14em] text-burgundy no-underline uppercase"
            >
              {storeProfile.brand_name || 'ROSÉVIA'}
            </Link>
          </div>

          <div className="flex items-center justify-end gap-1 sm:gap-2">
            <nav
              aria-label="Information links"
              className="hidden lg:flex items-center gap-5 mr-2 text-sm"
            >
              <NavLink
                to="/contact"
                className={({ isActive }) =>
                  `no-underline transition-colors ${isActive ? 'text-burgundy font-semibold' : 'text-dark-brown hover:text-burgundy'}`
                }
              >
                Contact
              </NavLink>
              {isOwner ? (
                <Link to="/admin" className="text-xs font-semibold text-burgundy underline">
                  Admin
                </Link>
              ) : null}
            </nav>

            <button
              type="button"
              aria-label="Search fragrances"
              aria-expanded={searchOpen}
              onClick={() => setSearchOpen((prev) => !prev)}
              className="min-w-[44px] min-h-[44px] flex items-center justify-center text-dark-brown hover:text-burgundy cursor-pointer"
            >
              <Search className="w-5 h-5" aria-hidden="true" />
            </button>

            <Link
              to={user ? '/account' : '/login'}
              aria-label={user ? 'My account' : 'Sign in'}
              className="min-w-[44px] min-h-[44px] flex items-center justify-center text-dark-brown hover:text-burgundy"
            >
              <User className="w-5 h-5" aria-hidden="true" />
            </Link>

            <Link
              to="/wishlist"
              aria-label={`Wishlist (${wishlistIds.length} saved)`}
              className="relative min-w-[44px] min-h-[44px] flex items-center justify-center text-dark-brown hover:text-burgundy"
            >
              <Heart className="w-5 h-5" aria-hidden="true" />
              {wishlistIds.length > 0 ? (
                <span className="absolute top-1.5 right-1 min-w-[17px] h-[17px] px-1 rounded-full bg-burgundy text-soft-cream text-[10px] font-semibold flex items-center justify-center">
                  {wishlistIds.length}
                </span>
              ) : null}
            </Link>

            <Link
              to="/cart"
              aria-label={`Shopping bag (${cartCount} items)`}
              className="relative min-w-[44px] min-h-[44px] flex items-center justify-center text-dark-brown hover:text-burgundy"
            >
              <ShoppingBag className="w-5 h-5" aria-hidden="true" />
              {cartCount > 0 ? (
                <span className="absolute top-1.5 right-1 min-w-[17px] h-[17px] px-1 rounded-full bg-burgundy text-soft-cream text-[10px] font-semibold flex items-center justify-center">
                  {cartCount}
                </span>
              ) : null}
            </Link>
          </div>
        </div>

        {searchOpen ? (
          <div className="border-t border-hairline-border bg-white py-3">
            <div className="rosevia-container space-y-2">
              <form onSubmit={handleSearchSubmit} className="flex items-center gap-3">
                <label htmlFor="header-search-input" className="sr-only">
                  Search fragrances by name, family, or note
                </label>
                <input
                  id="header-search-input"
                  type="search"
                  role="combobox"
                  aria-expanded={suggestions.length > 0}
                  aria-controls="header-search-suggestions"
                  aria-activedescendant={
                    activeSuggestionIdx >= 0 ? `search-opt-${activeSuggestionIdx}` : undefined
                  }
                  value={searchQuery}
                  onChange={(e) => {
                    const val = e.target.value;
                    setSearchQuery(val);
                    if (val.trim().length < 2) {
                      setSuggestions([]);
                      setActiveSuggestionIdx(-1);
                    }
                  }}
                  onKeyDown={handleSearchKeyDown}
                  placeholder="Search fragrances, notes, or families..."
                  className="flex-1 min-h-[44px] px-3 border border-hairline-border rounded-[3px] text-sm text-dark-brown bg-soft-cream"
                />
                <button
                  type="submit"
                  className="min-h-[44px] px-5 bg-burgundy text-soft-cream text-xs font-semibold uppercase tracking-wider rounded-[3px] cursor-pointer"
                >
                  Search
                </button>
                <button
                  type="button"
                  aria-label="Close search"
                  onClick={closeSearch}
                  className="min-w-[44px] min-h-[44px] flex items-center justify-center text-muted-text hover:text-dark-brown cursor-pointer"
                >
                  <X className="w-5 h-5" aria-hidden="true" />
                </button>
              </form>

              {suggestions.length > 0 ? (
                <ul
                  id="header-search-suggestions"
                  role="listbox"
                  aria-label="Fragrance search suggestions"
                  className="bg-soft-cream border border-hairline-border rounded-[3px] divide-y divide-hairline-border"
                >
                  {suggestions.map((item, idx) => (
                    <li
                      key={item.id}
                      id={`search-opt-${idx}`}
                      role="option"
                      aria-selected={idx === activeSuggestionIdx}
                    >
                      <Link
                        to={`/products/${item.slug}`}
                        onClick={closeSearch}
                        className={`flex items-center justify-between px-4 py-2.5 text-sm no-underline ${
                          idx === activeSuggestionIdx
                            ? 'bg-pale-rose text-burgundy font-semibold'
                            : 'text-dark-brown hover:bg-white'
                        }`}
                      >
                        <span>{item.name}</span>
                        {item.fragrance_family ? (
                          <span className="text-xs text-muted-text">{item.fragrance_family}</span>
                        ) : null}
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>
          </div>
        ) : null}
      </header>

      {drawerOpen ? (
        <div
          className="fixed inset-0 z-50 lg:hidden flex"
          role="dialog"
          aria-modal="true"
          aria-label="Storefront navigation"
        >
          <button
            type="button"
            aria-label="Close navigation overlay"
            className="fixed inset-0 bg-black/50 cursor-pointer"
            onClick={() => setDrawerOpen(false)}
          />
          <div className="relative z-10 w-80 max-w-[85vw] bg-soft-cream h-full p-6 flex flex-col justify-between shadow-xl overflow-y-auto">
            <div className="space-y-6">
              <div className="flex items-center justify-between border-b border-hairline-border pb-4">
                <span className="font-display text-2xl text-burgundy tracking-wider">ROSÉVIA</span>
                <button
                  type="button"
                  aria-label="Close menu"
                  onClick={() => setDrawerOpen(false)}
                  className="min-w-[44px] min-h-[44px] flex items-center justify-center cursor-pointer"
                >
                  <X className="w-5 h-5" aria-hidden="true" />
                </button>
              </div>

              <nav aria-label="Mobile storefront links" className="flex flex-col gap-1 text-base">
                {[
                  { to: '/', label: 'Home' },
                  { to: '/shop', label: 'Shop All Fragrances' },
                  { to: '/search', label: 'Search Catalogue' },
                  { to: '/fragrance-finder', label: 'Fragrance Finder' },
                  { to: '/wishlist', label: `Wishlist (${wishlistIds.length})` },
                  { to: '/cart', label: `Shopping Bag (${cartCount})` },
                  { to: '/about', label: 'Our Story' },
                  { to: '/contact', label: 'Contact' },
                  { to: user ? '/account' : '/login', label: user ? 'My Account' : 'Sign In' },
                ].map((item) => (
                  <Link
                    key={item.to}
                    to={item.to}
                    onClick={() => setDrawerOpen(false)}
                    className="py-3 px-2 border-b border-hairline-border text-dark-brown no-underline hover:text-burgundy"
                  >
                    {item.label}
                  </Link>
                ))}
              </nav>
            </div>

            <p className="text-xs text-muted-text pt-6">
              {storeProfile.operating_region || 'Karnataka, India'}
            </p>
          </div>
        </div>
      ) : null}

      <main id="main-content" className="flex-1">
        <Outlet />
      </main>

      <footer className="bg-deep-burgundy text-soft-cream mt-16">
        <div className="rosevia-container py-12 md:py-16 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 text-sm">
          <div className="space-y-3">
            <p className="font-display text-2xl tracking-[0.14em] uppercase">
              {storeProfile.brand_name || 'ROSÉVIA'}
            </p>
            <p className="text-blush-pink text-xs">
              {storeProfile.tagline || 'Wear Your Signature.'}
            </p>
            <p className="text-soft-cream/75 text-xs">
              {storeProfile.operating_region || 'Karnataka, India'}
            </p>
          </div>

          <div className="space-y-2.5">
            <p className="text-xs uppercase tracking-widest text-champagne-gold font-semibold">
              Shop
            </p>
            <ul className="space-y-2 text-xs text-soft-cream/85">
              <li>
                <Link to="/shop" className="no-underline hover:text-white text-soft-cream/85">
                  All Fragrances
                </Link>
              </li>
              <li>
                <Link to="/search" className="no-underline hover:text-white text-soft-cream/85">
                  Search Catalogue
                </Link>
              </li>
              <li>
                <Link
                  to="/fragrance-finder"
                  className="no-underline hover:text-white text-soft-cream/85"
                >
                  Fragrance Finder
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-2.5">
            <p className="text-xs uppercase tracking-widest text-champagne-gold font-semibold">
              Customer Care
            </p>
            <ul className="space-y-2 text-xs text-soft-cream/85">
              <li>
                <Link
                  to={user ? '/account/orders' : '/login'}
                  className="no-underline hover:text-white text-soft-cream/85"
                >
                  Order History
                </Link>
              </li>
              <li>
                <Link to="/wishlist" className="no-underline hover:text-white text-soft-cream/85">
                  Saved Wishlist
                </Link>
              </li>
              <li>
                <Link to="/contact" className="no-underline hover:text-white text-soft-cream/85">
                  Contact Support
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-2.5">
            <p className="text-xs uppercase tracking-widest text-champagne-gold font-semibold">
              House of ROSÉVIA
            </p>
            <ul className="space-y-2 text-xs text-soft-cream/85">
              <li>
                <Link to="/about" className="no-underline hover:text-white text-soft-cream/85">
                  Our Story
                </Link>
              </li>
              {storeProfile.support_email ? (
                <li>
                  <a
                    href={`mailto:${storeProfile.support_email}`}
                    className="no-underline hover:text-white text-soft-cream/85"
                  >
                    {storeProfile.support_email}
                  </a>
                </li>
              ) : null}
            </ul>
          </div>
        </div>

        <div className="border-t border-white/10 py-5">
          <div className="rosevia-container flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs text-blush-pink/80">
            <span>© {new Date().getFullYear()} ROSÉVIA Perfumes. All rights reserved.</span>
            <span>Shipping, return &amp; tax terms publish once finalized.</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
