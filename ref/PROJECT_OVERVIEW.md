# ROSÉVIA — Project Overview

**Document:** `PROJECT_OVERVIEW.md`  
**Project:** ROSÉVIA Perfumes  
**Tagline:** *Wear Your Signature.*  
**Project type:** Single-brand perfume e-commerce website  
**Document status:** Initial requirements captured; selected decisions are distinguished from pending business decisions.

---

## 1. Project Summary

ROSÉVIA is a premium perfume brand planning to sell its own manufactured fragrances through a direct-to-customer (D2C) e-commerce website. The initial target market is Karnataka, India.

The website will provide a polished, luxury-oriented shopping experience where customers can discover fragrances, choose available bottle sizes, purchase products, manage orders and access account features. The site will also include an owner-facing administration area for managing products, inventory, orders, customers, payments, invoices, reports and website content.

The project is intended to be developed with AI coding tools. This document records the current business and functional requirements; it is not a technical architecture, implementation plan or coding prompt.

### 1.1 Project objectives

- Establish ROSÉVIA's online brand presence.
- Sell ROSÉVIA's own manufactured perfumes directly to customers.
- Present fragrances through a premium, easy-to-use storefront.
- Support product discovery, size selection and online ordering.
- Give the owner centralized control over products, stock, orders and business records.
- Keep the initial operating scope focused on Karnataka, with future expansion decisions left open.

---

## 2. Brand Identity

| Item | Current decision |
|---|---|
| Brand name | ROSÉVIA |
| Website name | ROSÉVIA Perfumes |
| Tagline | Wear Your Signature. |
| Store type | Single-brand e-commerce store |
| Product focus | Own-manufactured perfumes |
| Brand positioning | Luxury and premium |
| Primary visual colors | Burgundy and warm ivory |
| Supporting colors | Blush pink, dusty rose and champagne gold |
| Display typography | Cormorant Garamond |
| Interface/body typography | Inter |
| Design direction | Modern Editorial Luxury |
| Domain | Not decided |

### 2.1 Brand experience

The storefront should feel elegant, memorable, refined and approachable. It should balance editorial fragrance storytelling with clear shopping actions and trustworthy product information.

The brand should use original ROSÉVIA identity assets, product photography and copy. Inspiration from the selected perfume-store reference should guide the overall atmosphere and page rhythm, not result in a direct copy of another brand's identity or content.

---

## 3. Business Model and Operations

### 3.1 Business model

- **Business type:** Own-brand perfume business.
- **Production model:** ROSÉVIA manufactures its own perfumes.
- **Sales channel:** Direct-to-customer e-commerce.
- **Store structure:** Single-brand store, not a multi-vendor marketplace.
- **Initial operating region:** Karnataka, India.
- **Current website management:** Owner only.

### 3.2 Operational decisions still pending

The following have not been finalized:

- Inventory approach: own stock, made-to-order or a combination.
- Wholesale sales: whether to offer them now or later.
- Offline retail presence.
- Additional delivery markets beyond Karnataka.
- Shipping partner or shipping aggregator.
- Shipping charge rules.
- Return and refund policy.
- Launch date and operational capacity.

Do not treat these as confirmed business rules until the owner decides them.

---

## 4. Products and Catalogue

### 4.1 Main product

The initial product focus is perfumes manufactured under the ROSÉVIA brand.

### 4.2 Product sizes

The planned bottle sizes are:

- 30 ml
- 50 ml
- 100 ml

The customer-facing experience should support selecting an available size/variant before purchase. Actual availability and price may differ by product and size and must be managed as product data.

### 4.3 Proposed catalogue categories — pending confirmation

The questionnaire listed the following category ideas but did not explicitly confirm the final category structure:

- Floral Fragrances
- Woody Fragrances
- Fresh Fragrances
- Oriental / Oud Fragrances
- Unisex Fragrances
- Gift Sets
- Travel Sprays

These should be treated as proposed categories, not a finalized catalogue. Gift sets and travel sprays should only be published if ROSÉVIA decides to sell those product types.

### 4.4 Product information to manage

The website should be able to present and manage, as applicable:

- Product name and description.
- Product photographs and gallery.
- Fragrance family and notes.
- Available sizes/variants.
- Price by variant.
- Stock availability.
- Product category.
- Product status and visibility.
- Reviews and ratings.

Specific product names, descriptions, fragrance notes, ingredients, prices and initial SKU count have not yet been supplied.

---

## 5. Target Customers and Market

| Item | Current information |
|---|---|
| Primary age group | Young adults, 18–30 |
| Initial market | Karnataka, India |
| Product positioning | Premium / luxury |
| Audience gender focus | Not finalized |
| Additional target markets | Not decided |
| Currency | INR is proposed; final confirmation pending |
| Default language | English is selected |

The final gender/audience positioning, customer spending segment and expansion markets remain open. Product and marketing content should not assume a gender-specific audience until this is confirmed.

---

## 6. Website Design Direction

### 6.1 Design concept

**Modern Editorial Luxury** — a refined perfume-shopping experience using warm neutral surfaces, burgundy accents, elegant typography, high-quality bottle photography and clear product presentation.

### 6.2 Visual direction

- Burgundy and warm ivory as the primary colors.
- Blush pink, dusty rose and champagne gold as supporting accents.
- Cormorant Garamond for editorial headings.
- Inter for navigation, body copy, forms and product information.
- Spacious layouts, calm product cards and carefully art-directed photography.
- Responsive layouts for desktop, tablet and mobile.
- Subtle, purposeful motion rather than distracting animation.

### 6.3 Reference inspiration

The selected reference screenshot provides inspiration for:

- Slim announcement strip and refined header.
- Image-led perfume hero.
- Collection discovery tiles.
- Featured fragrance product grid.
- Editorial brand-story section.
- Promotional/editorial banner.
- Customer review section.
- Newsletter area and structured footer.

ROSÉVIA must retain its own brand name, logo, product identity, copy and original visual assets.

The detailed visual specification is documented separately in `DESIGN.md`.

---

## 7. Customer-Facing Website Requirements

The following features were selected in the submitted questionnaire.

### 7.1 Account and checkout

- Customer registration and login.
- Guest checkout.
- Customer profile.

### 7.2 Product discovery and shopping

- Product search.
- Product filters and sorting.
- Product reviews and ratings.
- Wishlist.
- Shopping cart.
- Selection of perfume sizes/variants.

### 7.3 Orders and after-sales

- Order tracking.
- Order history.
- Order cancellation.
- Return and refund requests.
- Discount coupons.
- Gift packaging.

### 7.4 Not selected in the questionnaire

These were left unchecked and are not included as confirmed requirements:

- Newsletter subscription.
- Contact and support feature.
- WhatsApp support.

A basic customer contact route may still be advisable before launch, but it requires owner confirmation and is not recorded as a selected feature.

---

## 8. Admin Panel Requirements

The owner selected the following admin capabilities.

### 8.1 Access and overview

- Admin login and authentication.
- Dashboard and sales analytics.

### 8.2 Catalogue and inventory

- Product management.
- Product category management.
- Product size and variant management.
- Inventory management.

### 8.3 Orders and customers

- Order management.
- Customer management.

### 8.4 Reviews, payments and records

- Review management.
- Payment management.
- Reports and sales history.
- Invoice management.
- Website content management.

### 8.5 Not selected in the questionnaire

The following admin features were left unchecked and are not confirmed requirements:

- Coupon and discount management.
- Banner and homepage management.
- Shipping management.

There is a functional dependency to resolve: customer discount coupons were selected, but admin coupon/discount management was not. The owner should decide how coupons will be created, edited and controlled before implementation. Similarly, shipping operations need an agreed management process even though a dedicated shipping-management admin feature was not selected.

---

## 9. Staff and Permissions

- Current management model: owner only.
- Future staff access: not decided.
- Potential future roles listed for consideration:
  - Order Manager
  - Product Manager
  - Customer Support
  - Inventory Manager
  - Accountant
- Role-specific permissions: not decided.

The initial requirements should not assume multiple staff accounts. If staff access is added later, permissions should be defined by role and least-privilege access.

---

## 10. Payments

### 10.1 Selected payment methods

- UPI.
- Credit and debit cards.
- Net banking.
- Mobile wallets.
- Cash on Delivery (selected in the payment-method checklist).

### 10.2 Pending payment decisions

- Payment gateway: Razorpay, Cashfree, PayU or another provider — not decided.
- Cash on Delivery operational rules and availability — pending confirmation in the delivery section.
- Refund processing workflow — to be finalized with the chosen gateway and business policy.
- Payment settlement and reconciliation process — not specified.

Payment methods should only be displayed when the selected provider and business configuration support them.

---

## 11. Delivery, Shipping, Returns and Refunds

### 11.1 Confirmed initial region

Karnataka, India.

### 11.2 Pending decisions

- Future delivery coverage: All India, selected states or another scope.
- Shipping method: courier partner, third-party shipping aggregator or own delivery.
- Shipping charges: free, fixed or calculated by location/order value.
- Cash on Delivery availability: not decided in the delivery section.
- Return policy: not decided.
- Delivery estimates and serviceability rules: not supplied.

The website must not display unverified delivery dates, shipping fees, free-shipping thresholds or return promises. These details should be configurable after the owner selects the operating policy and delivery provider.

---

## 12. GST, Invoices and Legal Information

| Item | Status |
|---|---|
| GST registration | Not sure |
| GST invoice requirement | Not finalized |
| Invoice format | Not selected: digital PDF / printed / both |
| Business legal details | Not finalized |

Invoice management was selected as an admin feature. The exact invoice format, tax fields and GST treatment depend on the business's confirmed registration and applicable requirements.

Do not hard-code a GSTIN, tax rate, legal business name, address or tax treatment. These details must be confirmed before production invoicing. The owner should obtain appropriate professional guidance on registration and tax obligations.

---

## 13. Language and Localization

- **Selected language:** English.
- Kannada: not selected.
- Hindi: not selected.
- **Proposed currency:** INR (Indian Rupee), subject to confirmation.

The initial customer experience should be designed in English. The design should avoid text embedded in images and should remain adaptable if additional languages are introduced later.

---

## 14. Special Features and Future Ideas

The owner selected the following:

- Fragrance finder quiz.
- Personalized perfume recommendations.
- Gift cards.
- Gift message with orders.

These are desired customer experiences. Their exact rules and scope still need to be defined. For example, the fragrance finder should use product attributes and fragrance preferences that ROSÉVIA actually maintains.

The following were left unchecked and are not confirmed requirements:

- Festival and seasonal offers.
- Loyalty and reward points.
- Referral program.
- Subscription or repeat delivery.
- WhatsApp notifications.
- Abandoned cart reminders.
- Instagram integration.

---

## 15. Initial Scope Summary

### 15.1 Confirmed project scope

1. Single-brand ROSÉVIA perfume storefront.
2. Own-manufactured perfume products.
3. 30 ml, 50 ml and 100 ml product sizes.
4. Initial customer market in Karnataka.
5. Premium Modern Editorial Luxury design.
6. English-language initial experience.
7. Customer accounts and guest checkout.
8. Search, filters, sorting, reviews, wishlist and cart.
9. Size/variant selection.
10. Order history, tracking, cancellation and return/refund requests.
11. Gift packaging and discount coupons.
12. Owner admin authentication and dashboard.
13. Product, category, variant and inventory management.
14. Order and customer management.
15. Review, payment, report, invoice and website-content management.
16. UPI, cards, net banking, mobile wallets and Cash on Delivery selected as desired payment methods.
17. Fragrance finder, personalized recommendations, gift cards and gift messages.

### 15.2 Decisions still required before production

- Domain name.
- Final product catalogue and category taxonomy.
- Product count, product prices and monthly order expectations.
- Final audience positioning.
- Inventory and fulfilment model.
- Additional delivery regions.
- Courier/shipping provider and shipping charge rules.
- COD availability and operational rules.
- Return/refund policy.
- Payment gateway.
- GST registration status and invoice configuration.
- Final currency confirmation.
- Future staff access and permissions.
- Launch timeline and website budget.
- Whether to add a customer contact/support route.
- How coupons will be administered.
- Whether dedicated shipping and homepage/banner management are needed in the admin panel.

---

## 16. Unanswered Business Planning Information

The questionnaire did not provide the following values. They remain intentionally blank rather than being estimated:

| Item | Status |
|---|---|
| Expected initial product count | Not provided |
| Expected monthly order volume | Not provided |
| Approximate product price range | Not provided |
| Initial launch timeline | Not provided |
| Estimated website budget | Not provided |
| Additional products beyond perfumes | Not provided |
| Additional special requirements | Not provided |

---

## 17. Assumptions and Requirements Governance

- Checked items in the submitted questionnaire are treated as selected requirements.
- Previously established project decisions are retained where the questionnaire leaves them unchanged.
- Suggested category names are treated as proposals because they were not explicitly confirmed.
- Unchecked items are not silently promoted to confirmed features.
- Blank fields and conflicting/unclear choices are marked pending.
- Product details, prices, inventory, shipping, tax and legal claims must be based on owner-approved business data.
- New requirements should be added to this document with a clear status: **Confirmed**, **Proposed** or **Pending**.

---

## 18. Project Status

**Status: Initial business requirements captured.**

ROSÉVIA's core concept, brand direction, initial market, primary product sizes, customer feature selections, admin feature selections and several special features have been documented.

The project is ready for further planning and clarification of the pending business decisions. This document does not authorize or begin website development and does not contain implementation code or a master development prompt.
