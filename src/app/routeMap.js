export const ADMIN_NAV_GROUPS = [
  {
    group: 'Overview',
    items: [{ path: '/admin', label: 'Dashboard', icon: 'LayoutDashboard' }],
  },
  {
    group: 'Catalogue',
    items: [
      { path: '/admin/products', label: 'Products & Variants', icon: 'Sparkles' },
      { path: '/admin/categories', label: 'Categories', icon: 'FolderTree' },
      { path: '/admin/brand', label: 'Brand Profile', icon: 'Award' },
    ],
  },
  {
    group: 'Inventory',
    items: [{ path: '/admin/inventory', label: 'Stock & Movements', icon: 'Boxes' }],
  },
  {
    group: 'Sales',
    items: [
      { path: '/admin/orders', label: 'Orders', icon: 'ShoppingBag' },
      { path: '/admin/customers', label: 'Customers', icon: 'Users' },
      { path: '/admin/reviews', label: 'Reviews', icon: 'MessageSquare' },
      { path: '/admin/coupons', label: 'Coupons', icon: 'Ticket' },
      { path: '/admin/invoices', label: 'Invoices (Disabled)', icon: 'FileText' },
    ],
  },
  {
    group: 'Operations',
    items: [
      { path: '/admin/suppliers', label: 'Suppliers Directory', icon: 'Truck' },
      { path: '/admin/content', label: 'Homepage Content', icon: 'Image' },
    ],
  },
  {
    group: 'System',
    items: [
      { path: '/admin/settings', label: 'Business Settings', icon: 'Settings' },
      { path: '/admin/activity', label: 'Activity & Alerts', icon: 'Bell' },
      { path: '/admin/profile', label: 'Owner Profile', icon: 'User' },
    ],
  },
];
