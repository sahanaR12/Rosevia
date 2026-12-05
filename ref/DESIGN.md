# ROSÉVIA — E-commerce Design System & UI/UX Blueprint

**Document:** `DESIGN.md`  
**Brand:** ROSÉVIA — *Wear Your Signature.*  
**Product:** Single-brand luxury perfume e-commerce  
**Design direction:** Modern Editorial Luxury  
**Status:** Design specification derived from the supplied reference screenshot and ROSÉVIA project-planning materials  
**Scope:** Customer-facing storefront and shopping experience. This document does not specify the owner admin panel.

---

## 0. Source, evidence and interpretation

### 0.1 Sources used

1. The uploaded full-page reference screenshot, showing a luxury perfume storefront branded “Veloura Parfums”. The screenshot is 736 × 1307 px.
2. ROSÉVIA project-planning materials, which establish the brand, own-manufactured perfume business, product sizes, market and proposed brand palette/typefaces.

The reference brand name, logo, product names, prices, claims, imagery and copy are examples belonging to the reference. **Do not reuse them.** Create original ROSÉVIA content, product photography, logo use and copy.

### 0.2 Evidence labels used throughout

- **[VISIBLE]** Directly observable in the supplied screenshot.
- **[ESTIMATE]** A practical design value estimated from the screenshot; it is not a measured source token.
- **[INFERRED]** A likely behavior or responsive rule that cannot be proven from a static screenshot.
- **[ROSÉVIA DECISION]** A proposed adaptation for ROSÉVIA based on the project brief.

The screenshot is a single tall, narrow image. It does not prove exact desktop dimensions, responsive breakpoints, hover states, animations, menu behavior, checkout behavior or accessibility implementation. Where those details matter, this document defines a recommended implementation rather than claiming they were visible.

### 0.3 High-level reference reading

**[VISIBLE]** The reference uses a warm ivory/cream canvas, deep burgundy promotional bands, editorial serif typography, rose and perfume still-life photography, a large hero, collection tiles, a five-item featured fragrance row, an editorial brand-story section, a discount banner, testimonials, newsletter signup and a multi-column footer.

**[VISIBLE]** The page balances product commerce with brand storytelling. It uses generous horizontal bands and restrained ornament rather than a dense marketplace layout.

**[ROSÉVIA DECISION]** Preserve this narrative rhythm and premium warmth, but establish ROSÉVIA's own identity through its burgundy/ivory palette, original perfume imagery, fragrance-note storytelling and distinctive typography. Do not reproduce the Veloura wordmark, exact composition, text, product bottle designs or collection names.

---

# 1. Design philosophy and visual direction

## 1.1 Core concept

Build ROSÉVIA as a **Modern Editorial Luxury** fragrance house: refined, sensory, confident, warm and contemporary. The experience should feel closer to a carefully art-directed fragrance editorial than a generic online catalogue.

The visual system should communicate:

- **Luxury:** deliberate whitespace, confident typography, high-quality product imagery and restrained metallic accents.
- **Sensory storytelling:** fragrance families, notes, mood and occasion are expressed through words and imagery.
- **Trust:** clear product details, transparent delivery/returns information, authentic reviews and accessible customer support.
- **Commerce clarity:** prices, sizes, availability, add-to-cart and checkout remain easy to locate.
- **Distinctive identity:** ROSÉVIA burgundy, warm neutrals and a consistent editorial voice.

## 1.2 Design principles

1. **Editorial first, commerce always clear.** Storytelling creates desire, but shopping actions must remain obvious.
2. **One dominant visual idea per section.** Avoid competing banners, badges and decorative elements.
3. **Use photography as the primary luxury signal.** Do not compensate for weak imagery with excessive gradients, shadows or animation.
4. **Use burgundy with restraint.** Deep burgundy anchors key actions and dark sections; warm ivory carries most of the page.
5. **Keep product cards calm.** Consistent bottle scale, clean image backgrounds, legible names and clear prices.
6. **Motion should feel deliberate.** Use subtle fades and short transitions, not distracting parallax or constant movement.
7. **Mobile is a first-class shopping experience.** Simplify the composition without hiding essential information.

## 1.3 Brand voice

Use concise, sensory, assured language. Prefer specific fragrance descriptions over generic claims such as “best perfume ever”. Do not invent claims about ingredients, longevity, origin, sustainability, safety or manufacturing unless ROSÉVIA can substantiate them.

Suggested copy tone: *A signature in every note. Discover fragrances shaped around your presence.*

The existing ROSÉVIA tagline is **“Wear Your Signature.”**

---

# 2. Color system

## 2.1 Brand palette

The following core colors are proposed in the ROSÉVIA project overview. Treat them as the initial approved brand direction, then validate actual rendered contrast and product-photo harmony during visual QA.

| Token | HEX | Role |
|---|---|---|
| Burgundy | `#4B0F16` | Primary brand color, primary buttons, links on light surfaces |
| Deep Burgundy | `#30070A` | Footer, dark promotional panels, deep emphasis |
| Warm Ivory | `#F8EEE9` | Main page background |
| Soft Cream | `#FFF8F3` | Cards, alternate light sections, form fields |
| Blush Pink | `#D5A999` | Soft accent, editorial highlights |
| Dusty Rose | `#B1948E` | Secondary accent, muted UI details |
| Champagne Gold | `#C6A36A` | Fine decorative details, small premium accents |
| Dark Brown | `#38231F` | Primary body text and dark neutral text |

## 2.2 Functional supporting colors

**[ESTIMATE — proposed supporting tokens, not supplied brand colors]**

| Token | HEX | Role |
|---|---|---|
| White | `#FFFFFF` | High-contrast surfaces where needed |
| Muted Text | `#766763` | Secondary text on light backgrounds |
| Hairline Border | `#E8DCD6` | Card outlines, dividers and input borders |
| Pale Rose Surface | `#F2E2DE` | Soft callouts or alternate section background |
| Success | `#356B4A` | Confirmed success state |
| Warning | `#98621D` | Caution and stock warning |
| Error | `#A52A35` | Form errors and destructive feedback |
| Focus Ring | `#8B5960` | Visible keyboard focus indicator |

Functional colors must not replace brand colors in decorative ways. Status colors should communicate meaning only.

## 2.3 Color application rules

- Main page background: Warm Ivory.
- Alternate content sections: Soft Cream or a very subtle pale-rose surface.
- Primary CTA: Burgundy with Soft Cream/White text.
- Dark editorial bands: Deep Burgundy with Soft Cream text.
- Main text: Dark Brown.
- Secondary text: Muted Text.
- Champagne Gold: use sparingly for thin rules, small icons or tiny highlights; never use it for long body text on ivory.
- Borders: Hairline Border; avoid heavy dark outlines.
- Keep large areas of pale blush low-saturation so the site remains premium rather than overly pink.

## 2.4 Contrast and accessibility

Do not assume that every brand pairing is accessible. Check text/background combinations against WCAG 2.2 AA before release. Use dark text on pale blush and ivory. Use white/cream on burgundy only after contrast verification. Never use color alone to indicate stock, errors, selection or success.

---

# 3. Typography system

## 3.1 Font direction

The ROSÉVIA project proposes:

- **Cormorant Garamond:** display headlines, editorial headings and selected brand statements.
- **Inter:** body copy, navigation, product metadata, prices, forms and controls.

Use these as the primary font pairing. Load only the weights actually needed and provide robust serif/sans-serif fallbacks. Confirm font licensing and reliable font delivery before launch.

## 3.2 Type scale

**[ESTIMATE — recommended responsive type scale; not measured from the screenshot]**

| Style | Desktop size | Mobile size | Font / weight | Use |
|---|---:|---:|---|---|
| Display XL | 64 px | 42 px | Cormorant Garamond 500 | Homepage hero |
| Display L | 52 px | 36 px | Cormorant Garamond 500 | Major campaign/story |
| H1 | 44 px | 34 px | Cormorant Garamond 500 | Page title |
| H2 | 34 px | 28 px | Cormorant Garamond 500 | Section heading |
| H3 | 25 px | 23 px | Cormorant Garamond 600 | Editorial/product subheading |
| H4 | 19 px | 18 px | Cormorant Garamond 600 | Small section heading |
| Body L | 17 px | 16 px | Inter 400 | Intro paragraphs |
| Body | 15 px | 15 px | Inter 400 | Standard content |
| Body S | 13 px | 13 px | Inter 400 | Product details/meta |
| Label | 11–12 px | 11–12 px | Inter 600 | Eyebrows, badges |
| Button | 12–14 px | 13–14 px | Inter 600 | CTAs |
| Price | 15–16 px | 15–16 px | Inter 600 | Product price |

## 3.3 Typography rules

- Use Cormorant Garamond for expressive, short headlines—not long paragraphs or dense UI.
- Use Inter for all functional text and product information.
- Use sentence case for most navigation and buttons. Reserve uppercase with slight tracking for tiny eyebrow labels or utility notices.
- Keep body line-height around 1.5–1.7; headings around 0.95–1.15 depending on size.
- Avoid long all-caps text. It reduces readability and can feel overly decorative.
- Use italic serif styling selectively for one emphasized phrase, not whole sections.
- Prices must remain clear and scannable. Use the confirmed currency and formatting rules only after business settings are finalized; INR is proposed but not yet confirmed for production.

---

# 4. Spacing, grid and layout system

## 4.1 Spacing scale

**[ESTIMATE — recommended 4 px base spacing system]**

| Token | Value | Typical use |
|---|---:|---|
| 1 | 4 px | Icon/text micro-gap |
| 2 | 8 px | Tight component gap |
| 3 | 12 px | Compact card spacing |
| 4 | 16 px | Standard control padding |
| 5 | 20 px | Small section gap |
| 6 | 24 px | Card/column gap |
| 8 | 32 px | Section internal spacing |
| 10 | 40 px | Medium section padding |
| 12 | 48 px | Section spacing |
| 16 | 64 px | Large section padding |
| 20 | 80 px | Hero/large editorial spacing |
| 24 | 96 px | Major desktop section spacing |

## 4.2 Container and grid

**[ESTIMATE — implementation starting points]**

- Maximum content width: 1320 px.
- Standard desktop content width: `calc(100% - 64px)` with a max width.
- Tablet side gutters: 28–32 px.
- Mobile side gutters: 18–20 px.
- Desktop grid: 12-column layout for editorial sections.
- Product grid: 4 columns on wide desktop; 3 columns on compact desktop/tablet; 2 columns on mobile.
- Collection tiles: 4 columns on wide desktop; 2 columns on tablet; 1 or 2 columns on mobile depending on image legibility.
- Standard card gap: 16–24 px.
- Section vertical padding: 56–88 px desktop; 36–56 px mobile.

The supplied screenshot appears to use a compact, nearly edge-to-edge content area at its rendered width. For a real desktop storefront, increase the maximum content width while preserving consistent gutters and alignment.

## 4.3 Layout rhythm

Use a repeatable alternation:

1. Dark utility strip.
2. Light navigation header.
3. Large hero image/story.
4. Light collection discovery.
5. Product grid.
6. Editorial brand-story image/text split.
7. Strong promotional band.
8. Reviews/social proof.
9. Newsletter callout.
10. Dark footer.

Do not make every section the same height. Product and collection sections should be compact and scannable; the hero and story section can be more immersive.

---

# 5. Homepage structure and section layouts

## 5.1 Announcement bar

**[VISIBLE]** The reference begins with a narrow deep-burgundy strip containing three short service/promotional messages separated by vertical dividers and small decorative icons.

**[ROSÉVIA DECISION]**
- Use a single-row burgundy bar with concise, verified messages.
- Example message categories: shipping threshold, discovery/sample offer, gift packaging—only when those offers are actually available.
- On mobile, show one message at a time or a concise single message; do not squeeze three tiny messages into an unreadable row.
- Make the content dismissible only if the promotion is temporary and dismissal behavior is useful.
- Do not publish an unconfirmed free-shipping threshold or sample promise.

## 5.2 Main header

**[VISIBLE]** The reference has a light header with left-aligned primary navigation, centered wordmark and right-aligned informational links plus account, search and bag icons.

**[ROSÉVIA DECISION]**
- Desktop: left navigation (Shop, Collections, Bestsellers), centered ROSÉVIA wordmark, right navigation (Our Story, Journal, Contact) and utility icons (Search, Account, Wishlist/Bag).
- Keep the logo visually centered in the viewport, not merely centered in the remaining flex space.
- Header background: Soft Cream or Warm Ivory.
- Header height estimate: 76–92 px desktop; 60–68 px mobile.
- Use a thin bottom border only if needed to distinguish the header from the page.
- Sticky header is optional and **inferred**, not visible proof. If implemented, use a compact sticky state with no abrupt layout jump.
- On mobile, replace the desktop links with a menu button; keep logo and bag/cart visible. Search may be an icon or a field within the opened search panel.

## 5.3 Hero

**[VISIBLE]** The reference hero is a wide photographic composition: text and CTA on the left, perfume bottles and a lifestyle model on the right, with warm pink-beige lighting and floral details. A small trust/benefit row sits along the bottom edge of the hero.

**[ROSÉVIA DECISION]**
- Use a strong original campaign image featuring ROSÉVIA bottles and a considered lifestyle/still-life setting.
- Desktop composition: text block on left (approximately 38–45% width), product/lifestyle imagery on right (55–62%).
- Heading: short editorial statement in Cormorant Garamond.
- Include one primary CTA such as “Discover the collection”.
- Optional secondary text link to “Explore all fragrances”.
- Place verified product/service proof points below the main text or in a subtle row under the image: e.g. fragrance family, bottle sizes or packaging details only where accurate.
- Do not repeat the hero message in several nearby badges.
- Avoid placing text over busy parts of the photo. Add a subtle local gradient only when needed for text contrast.
- Mobile: use a stacked or carefully art-directed crop. Place heading and CTA where contrast is reliable; ensure bottles remain visible and are not cut off.

## 5.4 Shop by collection

**[VISIBLE]** Four horizontal image-led tiles use distinct floral, warm, fresh and exclusive visual moods. Each tile contains a serif title, short descriptor and small outlined/filled CTA.

**[ROSÉVIA DECISION]**
- Use collection concepts that reflect the real ROSÉVIA catalogue. Candidate groupings include Floral, Woody, Fresh, Oud, Unisex, Gift Sets and Travel Sprays; final taxonomy should match actual sellable products.
- Each tile needs: a clear title, concise description and one link.
- Use original photography or art-directed imagery tied to the fragrance mood.
- Apply a restrained dark overlay where text sits over an image.
- Avoid too many collection tiles on the homepage. Feature 3–4 priority collections and link to the full collection index.
- Keep card height and text placement consistent while allowing imagery to vary.

## 5.5 Featured fragrances

**[VISIBLE]** The reference uses five evenly spaced product cards in a single row. Each has a bottle image, heart icon, product name, concentration/descriptor, price and burgundy add-to-cart button. Cards are lightly outlined.

**[ROSÉVIA DECISION]**
- Use a responsive product grid: 4 columns on desktop, 2 on mobile; use horizontal scrolling only for a deliberately compact featured carousel.
- Product imagery should use a consistent bottle scale and neutral studio background.
- Include product name, fragrance family or concise descriptor, price and size/variant selection where relevant.
- Wishlist action must have an accessible label and a clear saved state.
- Add-to-cart should not silently choose an ambiguous size. If a product has 30 ml, 50 ml and 100 ml variants, provide a clear variant selector or open a quick-add panel.
- Product cards should link to the product detail page; the CTA is a separate, clear action.
- Include an “Explore all fragrances” link after the featured row.
- Avoid fabricated product ratings, stock labels, sale prices or “bestseller” badges.

## 5.6 Brand story

**[VISIBLE]** The reference uses a two-column editorial panel: text and CTA on the left, a styled perfume still-life on the right. A row of four small value statements sits below the main story copy.

**[ROSÉVIA DECISION]**
- Tell the true ROSÉVIA story: brand origin, creative philosophy and own-manufacturing context only to the extent that details are confirmed.
- Use a large still-life image showing the bottle, raw visual ingredients or packaging details without making unsupported ingredient or sourcing claims.
- Use a short headline, 2–4 lines of body copy and a single CTA to the About page.
- A row of brand principles may be included only when substantiated. Do not automatically reuse the reference's claims such as “made in France”, “clean ingredients” or “sustainable luxury”.
- Desktop: balanced text/image split. Mobile: image and copy order should follow the narrative and maintain a compact section length.

## 5.7 Promotional campaign banner

**[VISIBLE]** A full-width deep-burgundy banner follows the story section. It contains a large percentage offer, supporting copy, CTA and subtle floral line art.

**[ROSÉVIA DECISION]**
- Use only for a real active campaign.
- If no campaign exists, replace with a brand message, discovery set feature or seasonal collection—not a fake discount.
- Use large serif display type for the main message and one clear CTA.
- Keep decorative line art low contrast and away from text.
- Do not create false urgency, countdowns or crossed-out prices.

## 5.8 Testimonials

**[VISIBLE]** The reference has a centered heading and three pale cards with quotation marks, star ratings, short customer comments, circular customer portraits and verified-buyer labels. Side arrows suggest a carousel.

**[ROSÉVIA DECISION]**
- Display only authentic, permissioned customer reviews.
- Show rating only when the review system has real ratings and a documented calculation.
- Do not invent reviewer names, portraits or verified-purchase labels.
- Desktop: 3 cards may be shown; mobile: one card at a time with accessible controls, or a vertically stacked list.
- Carousel arrows and pagination must be keyboard accessible. Respect reduced-motion settings.
- If there are not enough reviews, use a product education/story module instead.

## 5.9 Newsletter

**[VISIBLE]** The reference uses a burgundy panel with floral imagery on one side, centered editorial invitation and an email field plus sign-up CTA.

**[ROSÉVIA DECISION]**
- Use a clear benefit statement: fragrance stories, launches or occasional updates.
- Email field must have a persistent label, validation and success/error feedback.
- Obtain explicit consent and provide a privacy-policy link. Do not pre-check consent.
- On mobile, stack copy and field vertically; use a full-width CTA.
- Do not imply a discount unless one is genuinely offered.

## 5.10 Footer

**[VISIBLE]** A deep-burgundy footer includes the wordmark and tagline, social links, columns for Shop, Collections, Customer Care and About, a service-benefit area, copyright and legal links.

**[ROSÉVIA DECISION]**
- Use a deep-burgundy background with cream text and muted blush/gold details.
- Include brand signature, navigation groups, customer care, contact information, social links and legal/policy links.
- Include shipping, returns, payment and security statements only when operationally confirmed.
- Footer must collapse into accessible accordion groups or stacked sections on mobile.
- Use real social profile URLs and verified contact details only.

---

# 6. Navigation and header behavior

## 6.1 Information architecture

Recommended customer-facing navigation:

- **Shop:** All fragrances, Women, Men, Unisex, Gift Sets, Travel Sprays (only categories that are actually stocked).
- **Collections:** fragrance families or curated edits such as Floral, Woody, Fresh and Oud.
- **Bestsellers:** only once ranking is based on real sales or a clearly defined editorial selection.
- **Our Story:** brand story and approach.
- **Journal:** fragrance education, care and brand stories.
- **Contact:** support details and contact form.

Utility actions:
- Search
- Account
- Wishlist
- Shopping bag/cart

## 6.2 Menus

**[INFERRED / RECOMMENDED]**
- Shop may open a simple dropdown or mega menu.
- Mega menu should be organized by category and collection, not a crowded list of every SKU.
- On mobile, use a full-height or large drawer with clear nested navigation and a close control.
- Escape closes menus; focus remains managed; keyboard users can navigate all items.
- Avoid hover-only navigation. Click/tap must work on touch devices.

## 6.3 Search

- Provide predictive suggestions only when data is available.
- Support product names, fragrance families and notes if those attributes are searchable.
- Empty state should offer category links.
- Search field needs a visible label, clear button and keyboard-accessible result list.

---

# 7. Product cards and product display system

## 7.1 Product card anatomy

1. Product image area with consistent aspect ratio.
2. Optional small status badge (e.g. New) only when true.
3. Wishlist control with accessible name and saved state.
4. Product name.
5. Fragrance family or short descriptor.
6. Variant/volume information where needed.
7. Price in confirmed currency.
8. Add-to-cart or choose-size action.

## 7.2 Image ratio and treatment

**[ESTIMATE]**
- Product image region: 4:5 or 1:1 depending on final photography.
- Prefer 4:5 portrait for editorial bottle images.
- Use object-fit contain for isolated bottle packshots; use cover for lifestyle cards.
- Keep bottle height visually consistent across product cards even if source images have different whitespace.
- Use a subtle warm neutral background; avoid strong shadows that make bottles appear to float unnaturally.
- Provide separate product gallery images: front bottle, detail/label, scale/context and lifestyle image where available.

## 7.3 Product detail page

Recommended hierarchy:
- Breadcrumbs.
- Image gallery with thumbnails and zoom.
- Product name and concise fragrance descriptor.
- Price and selectable size (30 ml / 50 ml / 100 ml where available).
- Availability and delivery information based on verified stock/serviceability.
- Add-to-bag CTA and wishlist.
- Description and fragrance story.
- Top, heart and base notes only when supplied and verified.
- Ingredients/usage information where approved.
- Reviews, FAQs and related fragrances.

Mobile: gallery first, concise purchase panel, accessible size selection, full-width CTA. A sticky purchase bar is optional only if it does not obscure content or accessibility controls.

## 7.4 Cart and checkout consistency

- Maintain the same warm neutral/burgundy visual language.
- Show selected size, quantity, unit price, discounts and totals clearly.
- Do not promise delivery dates, shipping fees, tax treatment or payment options until configured.
- Checkout must prioritize clarity and trust over decorative effects.
- Keep form labels visible and errors adjacent to the relevant field.

---

# 8. Buttons, badges, icons and UI components

## 8.1 Buttons

**[ESTIMATE — component sizing]**

| Variant | Appearance | Use |
|---|---|---|
| Primary | Burgundy fill, cream text | Main action: Add to bag, Discover |
| Secondary | Transparent/cream fill, burgundy border/text | Secondary action |
| Text | No fill, underline or subtle arrow | Editorial links |
| Inverse | Cream fill, burgundy text | CTA on dark panels |
| Icon | Minimal outline icon in a generous hit area | Search, wishlist, account, cart |

- Button height: 44–48 px desktop; minimum 44 px mobile touch target.
- Horizontal padding: 18–24 px.
- Corner radius: 2–4 px for editorial rectangular buttons; icon controls may be circular.
- Use clear hover, focus, active, disabled and loading states.
- Avoid pill-shaped buttons unless a specific component needs them; the reference is mostly square-edged and editorial.

## 8.2 Badges

Use sparingly. Candidate badges: New, Limited Edition, Sold Out. Do not use unverified “Bestseller”, “Clean”, “Natural”, “Long Lasting” or origin claims.

## 8.3 Icons

- Use a consistent thin-line icon family.
- Header icons should be simple and visually balanced.
- Provide accessible names for icon-only controls.
- Use icons alongside text for important service information; never rely on icon meaning alone.
- Avoid mixing filled, outlined and decorative icon styles.

## 8.4 Form controls

- Inputs: 44–48 px minimum height, clear border, visible label, visible focus ring.
- Error state: text message plus border/state indicator.
- Selectors: clear selected size and disabled/unavailable options.
- Checkboxes: visible label and adequate hit area.
- Do not use placeholder text as the only label.

---

# 9. Backgrounds, gradients, shadows and depth

## 9.1 Surface strategy

**[VISIBLE]** The reference relies mainly on flat warm backgrounds, photography and deep-burgundy blocks. Strong glassmorphism is not visible.

**[ROSÉVIA DECISION]**
- Main surfaces should be flat Warm Ivory/Soft Cream.
- Use imagery and tonal section changes to create depth.
- Use borders more often than shadows on product cards.
- Avoid glassmorphism as a default style. It does not suit the reference's grounded editorial look.

## 9.2 Gradients

**[INFERRED / RECOMMENDED]**
- A subtle warm gradient may be used behind hero text if required for legibility.
- Avoid bright radial gradients, neon glow and glossy UI gradients.
- Use dark image overlays only where text overlays imagery.

## 9.3 Shadows

**[ESTIMATE]**
- Default cards: no visible shadow or a very soft low-opacity shadow.
- Floating menus: subtle shadow with a fine border.
- Sticky header: optional faint shadow after scrolling.
- Product imagery should rely on professional lighting, not CSS glow.

---

# 10. Animation and interaction specifications

Static screenshot cannot confirm animation. The following are **recommended inferred behaviors**, not observations.

## 10.1 Motion principles

- Calm, elegant, purposeful.
- Motion communicates state or supports discovery.
- No autoplaying carousels by default.
- No scroll-jacking, flashing, excessive parallax or continuous decorative movement.
- All motion must respect `prefers-reduced-motion`.

## 10.2 Suggested motion tokens

**[ESTIMATE]**
- Micro-interaction: 120–180 ms.
- Standard hover/focus transition: 180–240 ms.
- Drawer/modal entrance: 220–300 ms.
- Section reveal: 350–500 ms, subtle opacity/translate only.
- Easing: standard ease-out for entrances; ease-in-out for state changes.

## 10.3 Component interactions

- Navigation links: subtle color/underline transition.
- Product cards: slight image scale (around 1.02) on hover; do not shift layout.
- Wishlist: clear toggle state with accessible announcement.
- Add-to-cart: show loading then confirmation; update cart count and provide a way to review the bag.
- Collection tile: slight image zoom or overlay shift on hover.
- Accordion: smooth but brief expansion; maintain correct expanded state semantics.
- Gallery: accessible previous/next controls and thumbnail selection.
- Newsletter: inline validation and success feedback.
- Sticky header: transition to compact state only if it improves usability.

Never make essential information appear only on hover.

---

# 11. Responsive design rules and breakpoints

The supplied screenshot is a narrow portrait capture and does not provide separate desktop/tablet/mobile states. The breakpoints below are **[ESTIMATE — proposed implementation defaults]**, not measured from the reference.

| Breakpoint | Width | Layout guidance |
|---|---:|---|
| Small mobile | 360–479 px | Single-column editorial sections; 2-column product grid where readable |
| Large mobile | 480–767 px | 2-column product grid; stacked hero |
| Tablet | 768–1023 px | 2–3 product columns; simplified navigation |
| Desktop | 1024–1439 px | Full header; 3–4 product columns |
| Wide desktop | 1440 px+ | Max-width content container; do not stretch text lines excessively |

Use fluid type and spacing between breakpoints where possible. Test at 320 px as a robustness check even if the primary support target begins at 360 px.

## 11.1 Responsive section behavior

- Announcement bar: rotate or simplify messages on mobile.
- Header: drawer navigation on mobile.
- Hero: stack or art-direct crop; never allow text to collide with the bottle/model.
- Collections: 2-column grid or horizontal scroll with visible affordance.
- Products: 2-column mobile grid with consistent image height.
- Story: stack image and text.
- Campaign banner: stack offer and CTA.
- Testimonials: one card per view or stacked cards.
- Newsletter: stacked label/input/button.
- Footer: stacked columns or accessible accordions.

---

# 12. Mobile-specific UX

- Keep logo, cart and menu reachable without crowding.
- Ensure all touch targets are at least 44 × 44 px where practical.
- Keep product name, price, size and add-to-cart action visible without excessive scrolling within a card.
- Avoid hover-dependent controls.
- Use full-width primary CTAs on product detail and checkout screens.
- Make filters and sorting available through a clear drawer or bottom sheet.
- Keep the cart count visible when possible.
- Avoid sticky UI that covers product details, consent controls or form fields.
- Use responsive image crops intentionally; do not simply shrink desktop hero artwork.
- Ensure mobile forms use appropriate input types and keyboard modes.
- Test one-handed reach for the most frequent purchase actions.

---

# 13. Image and asset guidelines

## 13.1 Art direction

The reference's strongest visual characteristic is its photography: warm light, glass reflections, florals, rich burgundy bottles, soft skin tones and still-life styling.

For ROSÉVIA, create an original image library with:
- Hero campaign photography.
- Consistent product packshots for every fragrance and size.
- Collection mood imagery.
- Brand-story still lifes.
- Detail images showing bottle, cap, label and packaging.
- Editorial lifestyle imagery.
- Optional ingredient/notes imagery only when it truthfully represents the fragrance story.

## 13.2 Photography treatment

- Warm, soft directional lighting.
- Realistic glass reflections and legible labels.
- Burgundy, ivory, blush, warm wood and restrained gold tones.
- Controlled highlights; avoid blown-out bottle labels.
- Consistent camera angle and scale across packshots.
- Keep negative space for text where needed.
- Avoid generic stock imagery that weakens brand authenticity.

## 13.3 Asset quality and delivery

- Use responsive image sizes and modern formats such as AVIF/WebP with fallbacks as appropriate.
- Define width/height or aspect ratio to prevent layout shift.
- Lazy-load below-the-fold imagery; prioritize the hero image.
- Use descriptive filenames and meaningful alt text.
- Decorative imagery should use empty alt text; informative product images need useful descriptions.
- Do not bake text into images when the text should be responsive, selectable or accessible.
- Compress assets without damaging label readability or glass detail.

---

# 14. Component specifications

| Component | Required visual behavior | Key states |
|---|---|---|
| AnnouncementBar | Slim burgundy strip, compact centered message | Default, dismissible if temporary |
| SiteHeader | Cream surface, centered brand mark, navigation and utilities | Default, sticky/compact optional, mobile drawer |
| MegaMenu / NavDrawer | Clear grouped links, restrained borders | Open, closed, focused |
| SearchPanel | Search input and suggestion/results area | Empty, typing, results, no results |
| HeroSection | Editorial split composition with one dominant CTA | Desktop, mobile, image loading |
| CollectionCard | Image-led tile with title and CTA | Default, hover, focus |
| ProductCard | Product image, title, descriptor, price, wishlist and purchase action | Default, hover, saved, unavailable, loading |
| ProductGallery | Main image, thumbnails, zoom | Selected, loading |
| VariantSelector | Clear volume choices | Selected, unavailable, disabled |
| PrimaryButton | Burgundy filled action | Default, hover, focus, active, loading, disabled |
| EditorialStory | Text/image split with brand narrative | Responsive stack |
| CampaignBanner | Burgundy campaign/brand message panel | Active campaign / fallback editorial |
| ReviewCard | Authentic review content and rating | Default |
| ReviewCarousel | Accessible navigation, optional pagination | Previous/next, reduced motion |
| NewsletterForm | Labelled email input and CTA | Idle, invalid, submitting, success, error |
| SiteFooter | Deep burgundy multi-column footer | Desktop columns, mobile stacked/accordion |
| Breadcrumbs | Small, clear hierarchy | Current page |
| FilterDrawer | Filters and sort controls | Open, selected, applied, cleared |
| CartDrawer / CartPage | Item, variant, quantity and totals | Empty, populated, updating |
| Toast / InlineFeedback | Clear confirmation or error | Success, warning, error |

Every interactive component must have a functional purpose. Do not render decorative controls that do nothing.

---

# 15. Accessibility and usability requirements

Target **WCAG 2.2 AA** as the accessibility baseline.

- Semantic landmarks: header, navigation, main, sections and footer.
- One clear H1 per page; maintain logical heading order.
- Keyboard access to every interactive element.
- Visible focus indicators with sufficient contrast.
- Accessible names for icon buttons.
- Form labels, instructions and errors programmatically associated with fields.
- Do not rely on color alone for state.
- Provide meaningful alt text for product and editorial images.
- Maintain readable text contrast and minimum comfortable type sizes.
- Ensure touch targets are sufficiently large and spaced.
- Support browser zoom and text resizing without clipping.
- Respect reduced-motion preferences.
- Provide pause/stop controls for any moving content; avoid autoplay where possible.
- Ensure carousel controls announce slide changes and do not trap focus.
- Make menus and drawers manage focus correctly and close with Escape.
- Avoid inaccessible hover-only interactions.
- Provide clear cart, wishlist and form feedback to assistive technologies.

Usability priorities: fast product discovery, clear product variants, transparent costs, accessible search/filtering and a predictable checkout journey.

---

# 16. Frontend implementation recommendations

These recommendations describe design-system implementation needs, not a required technology stack. The actual repository architecture and installed dependencies must be inspected before choosing or changing frameworks.

## 16.1 Design tokens

Maintain a single source of truth for:
- Brand and functional colors.
- Typography families, sizes, weights and line heights.
- Spacing scale.
- Container widths and breakpoints.
- Border, radius and shadow tokens.
- Motion durations/easing.
- Layering/z-index conventions.

Do not scatter near-duplicate values across individual components.

## 16.2 Component architecture

Build reusable, composable components for the elements listed in Section 14. Keep visual components separate from product/business data. Product cards should receive actual product data rather than hard-coded names, prices or ratings.

## 16.3 State and feedback

Every interactive component needs:
- Loading state where data/action is asynchronous.
- Empty state where a collection may have no items.
- Error state with recovery guidance.
- Disabled state when an action is unavailable.
- Success/confirmation feedback after a completed action.

## 16.4 Content and localization

The project plans English, Kannada and Hindi language support. Design layouts to accommodate longer translated strings and different line breaks. Do not hard-code text into images. Ensure the selected fonts support the scripts used or provide appropriate fallbacks.

## 16.5 Performance

- Prioritize hero image loading.
- Use responsive image sources.
- Lazy-load below-the-fold images.
- Avoid layout shifts by reserving image dimensions.
- Keep motion lightweight and avoid large animation libraries unless justified.
- Optimize font loading and avoid unnecessary font weights.
- Ensure product grids remain responsive with realistic catalogue sizes.

## 16.6 Commerce integrity

- Product size/variant selection must correspond to actual sellable variants.
- Price, stock, discounts and delivery information must come from real configured data.
- Do not hard-code shipping promises, tax rates, GST applicability, payment providers or policies.
- Do not create fake reviews, ratings or scarcity messaging.
- INR is proposed in the project planning materials but production currency display remains subject to owner confirmation.

---

# 17. Design quality checklist

## Brand and visual identity
- [ ] ROSÉVIA identity is distinct and no reference-brand assets or copy have been copied.
- [ ] Burgundy, ivory, cream, blush, rose and champagne accents are used consistently.
- [ ] Cormorant Garamond and Inter have clear, non-overlapping roles.
- [ ] Photography feels cohesive and premium.

## Layout and hierarchy
- [ ] Homepage follows a clear story-to-commerce rhythm.
- [ ] Each section has one primary message.
- [ ] Container widths, gutters and vertical spacing are consistent.
- [ ] Hero text remains legible across viewport sizes.
- [ ] Product cards align and maintain consistent bottle scale.

## Shopping experience
- [ ] Product variants and volumes are easy to understand.
- [ ] Add-to-cart behavior is clear and confirmed.
- [ ] Search, filters, sorting, wishlist and cart controls work.
- [ ] Product detail pages provide complete, verified product information.
- [ ] No fabricated prices, ratings, stock claims or promotions.

## Responsive and accessibility
- [ ] Mobile navigation works by touch and keyboard.
- [ ] No horizontal overflow at supported widths.
- [ ] Focus states are visible.
- [ ] Forms have labels and useful errors.
- [ ] Contrast meets WCAG 2.2 AA.
- [ ] Reduced-motion preference is respected.
- [ ] Screen-reader names and image alt text are appropriate.

## Performance and polish
- [ ] Hero image is prioritized and optimized.
- [ ] Below-fold images are lazy-loaded.
- [ ] Image dimensions prevent layout shift.
- [ ] Motion is subtle and purposeful.
- [ ] Empty, loading, error and success states are designed.
- [ ] Footer and policy links are accurate.

---

# 18. Implementation priorities

## Priority 0 — Brand foundations
1. Confirm final ROSÉVIA logo/wordmark assets and usage.
2. Confirm the core palette and typography pairing.
3. Establish spacing, type, grid, border and motion tokens.
4. Produce a cohesive original product photography direction.
5. Confirm product data and claims before writing storefront content.

## Priority 1 — Storefront shell and first impression
1. Announcement bar and responsive header.
2. Homepage hero and primary CTA.
3. Collection discovery section.
4. Featured product grid.
5. Footer and core navigation.

## Priority 2 — Brand depth and trust
1. About/brand story section.
2. Product detail pages and fragrance-note presentation.
3. Authentic reviews when available.
4. Newsletter with consent and feedback.
5. Shipping, returns, FAQ and contact content using confirmed policies.

## Priority 3 — Shopping conversion
1. Search, filters and sorting.
2. Variant selection for 30 ml, 50 ml and 100 ml where offered.
3. Wishlist and cart.
4. Checkout and customer account flows.
5. Order confirmation and tracking experiences.

## Priority 4 — Refinement and QA
1. Responsive visual QA at mobile, tablet, desktop and wide desktop.
2. Accessibility audit and keyboard testing.
3. Performance and image optimization.
4. Localization QA for English, Kannada and Hindi.
5. Motion and interaction polish.
6. Content accuracy and legal/policy review.

## Final design decision

**Adopt the reference's structure and atmosphere, not its identity.** The strongest transferable ideas are the warm editorial palette, high-impact perfume photography, clear collection discovery, calm product cards, split brand-story section, restrained burgundy campaign band, customer proof and rich footer.

For ROSÉVIA, make the experience more ownable through its established burgundy/ivory color system, Cormorant Garamond + Inter typography, original bottle photography, accurate fragrance storytelling and a clear 30 ml / 50 ml / 100 ml variant experience. The result should feel unmistakably like ROSÉVIA: elegant, memorable, premium and easy to shop.
