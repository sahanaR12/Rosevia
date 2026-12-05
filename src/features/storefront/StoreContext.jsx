import { useCallback, useEffect, useRef, useState } from 'react';
import { publicEnv } from '../../lib/env';
import {
  deleteCustomerCartItem,
  fetchCustomerCart,
  fetchCustomerWishlist,
  getPublicStoreProfile,
  revalidateCartLines,
  setWishlistProduct,
  upsertCustomerCartItem,
} from '../../services/storefrontService';
import { useAuth } from '../auth/useAuth';
import { StoreContext } from './useStore';

const CART_STORAGE_KEY = 'rosevia_guest_cart_v1';
const WISHLIST_STORAGE_KEY = 'rosevia_guest_wishlist_v1';

function readStorageJson(key, fallback) {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : fallback;
  } catch {
    return fallback;
  }
}

function writeStorageJson(key, value) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore quota/private mode errors gracefully
  }
}

export function StoreProvider({ children }) {
  const { user } = useAuth();
  const [storeProfile, setStoreProfile] = useState({
    brand_name: 'ROSÉVIA',
    website_name: 'ROSÉVIA Perfumes',
    tagline: 'Wear Your Signature.',
    currency_code: 'INR',
    currency_confirmed: false,
    gst_enabled: false,
    shipping_configured: false,
    payment_gateway_configured: false,
    cod_enabled: false,
  });
  const [cartLines, setCartLines] = useState([]);
  const [wishlistIds, setWishlistIds] = useState(() => readStorageJson(WISHLIST_STORAGE_KEY, []));
  const [cartLoading, setCartLoading] = useState(false);
  const [announcement, setAnnouncement] = useState('');
  const lastMergedUserRef = useRef(null);

  const announce = useCallback((msg) => {
    setAnnouncement('');
    setTimeout(() => setAnnouncement(msg), 20);
  }, []);

  useEffect(() => {
    let active = true;
    getPublicStoreProfile()
      .then((profile) => {
        if (active && profile) setStoreProfile(profile);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const refreshCart = useCallback(async () => {
    if (!publicEnv.isSupabaseConfigured) {
      setCartLines([]);
      return;
    }
    setCartLoading(true);
    try {
      let raw = readStorageJson(CART_STORAGE_KEY, []);
      if (user) {
        if (lastMergedUserRef.current !== user.id) {
          for (const guestLine of raw) {
            if (guestLine?.variant_id) {
              await upsertCustomerCartItem(user.id, {
                variantId: guestLine.variant_id,
                quantity: guestLine.quantity,
                giftWrap: guestLine.gift_wrap,
              }).catch(() => {});
            }
          }
          writeStorageJson(CART_STORAGE_KEY, []);
          lastMergedUserRef.current = user.id;
        }
        raw = await fetchCustomerCart(user.id).catch(() => raw);
      } else {
        lastMergedUserRef.current = null;
      }
      const hydrated = await revalidateCartLines(raw);
      setCartLines(hydrated);
    } catch {
      // Keep UI functional even if Section 28 tables aren't executed yet
    } finally {
      setCartLoading(false);
    }
  }, [user]);

  const refreshWishlist = useCallback(async () => {
    const guestIds = readStorageJson(WISHLIST_STORAGE_KEY, []);
    if (!user || !publicEnv.isSupabaseConfigured) {
      setWishlistIds(guestIds);
      return;
    }
    try {
      for (const pid of guestIds) {
        await setWishlistProduct(user.id, pid, true).catch(() => {});
      }
      if (guestIds.length > 0) {
        writeStorageJson(WISHLIST_STORAGE_KEY, []);
      }
      const dbIds = await fetchCustomerWishlist(user.id);
      setWishlistIds(dbIds);
    } catch {
      setWishlistIds(guestIds);
    }
  }, [user]);

  useEffect(() => {
    let cancelled = false;
    Promise.resolve().then(() => {
      if (cancelled) return;
      refreshCart();
      refreshWishlist();
    });
    return () => {
      cancelled = true;
    };
  }, [refreshCart, refreshWishlist]);

  const addToCart = async ({ variantId, quantity = 1, giftWrap = false, label = 'Fragrance' }) => {
    const nextQty = Math.max(1, Math.min(20, Number(quantity) || 1));
    if (user && publicEnv.isSupabaseConfigured) {
      const existing = cartLines.find((l) => l.variant_id === variantId);
      const mergedQty = Math.min(20, (existing?.quantity || 0) + nextQty);
      await upsertCustomerCartItem(user.id, {
        variantId,
        quantity: mergedQty,
        giftWrap: giftWrap || existing?.gift_wrap || false,
      });
    } else {
      const current = readStorageJson(CART_STORAGE_KEY, []);
      const idx = current.findIndex((i) => i.variant_id === variantId);
      if (idx >= 0) {
        current[idx].quantity = Math.min(20, (current[idx].quantity || 1) + nextQty);
      } else {
        current.push({ variant_id: variantId, quantity: nextQty, gift_wrap: giftWrap });
      }
      writeStorageJson(CART_STORAGE_KEY, current);
    }
    await refreshCart();
    announce(`Added ${label} to your shopping bag.`);
  };

  const updateCartItem = async (variantId, { quantity, giftWrap }) => {
    const existing = cartLines.find((l) => l.variant_id === variantId);
    const nextQty = Math.max(1, Math.min(20, Number(quantity ?? existing?.quantity ?? 1)));
    const nextWrap = giftWrap ?? existing?.gift_wrap ?? false;

    if (user && publicEnv.isSupabaseConfigured) {
      await upsertCustomerCartItem(user.id, {
        variantId,
        quantity: nextQty,
        giftWrap: nextWrap,
      });
    } else {
      const current = readStorageJson(CART_STORAGE_KEY, []);
      const updated = current.map((i) =>
        i.variant_id === variantId ? { ...i, quantity: nextQty, gift_wrap: nextWrap } : i,
      );
      writeStorageJson(CART_STORAGE_KEY, updated);
    }
    await refreshCart();
  };

  const removeFromCart = async (variantId, label = 'Item') => {
    if (user && publicEnv.isSupabaseConfigured) {
      await deleteCustomerCartItem(user.id, variantId);
    } else {
      const current = readStorageJson(CART_STORAGE_KEY, []);
      writeStorageJson(
        CART_STORAGE_KEY,
        current.filter((i) => i.variant_id !== variantId),
      );
    }
    await refreshCart();
    announce(`Removed ${label} from your shopping bag.`);
  };

  const toggleWishlist = async (productId, label = 'Fragrance') => {
    const saved = wishlistIds.includes(productId);
    const nextSaved = !saved;

    if (user && publicEnv.isSupabaseConfigured) {
      await setWishlistProduct(user.id, productId, nextSaved);
      setWishlistIds((prev) =>
        nextSaved ? [...new Set([...prev, productId])] : prev.filter((id) => id !== productId),
      );
    } else {
      const current = readStorageJson(WISHLIST_STORAGE_KEY, []);
      const next = nextSaved
        ? [...new Set([...current, productId])]
        : current.filter((id) => id !== productId);
      writeStorageJson(WISHLIST_STORAGE_KEY, next);
      setWishlistIds(next);
    }
    announce(nextSaved ? `Saved ${label} to wishlist.` : `Removed ${label} from wishlist.`);
  };

  const cartCount = cartLines.reduce((sum, l) => sum + (l.isValid ? l.quantity : 0), 0);

  return (
    <StoreContext.Provider
      value={{
        storeProfile,
        cartLines,
        cartCount,
        cartLoading,
        wishlistIds,
        announcement,
        addToCart,
        updateCartItem,
        removeFromCart,
        toggleWishlist,
        refreshCart,
        isWishlisted: (productId) => wishlistIds.includes(productId),
      }}
    >
      {children}
    </StoreContext.Provider>
  );
}
