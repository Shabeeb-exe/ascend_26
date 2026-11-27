# ASCEND '26 Overhaul Changelog

| Phase | Item | Status | Notes |
|---|---|---|---|
| **Phase 0** | Design brief & WCAG AA tokens | **done** | Approved by owner (`phase0_design_brief.md`) |
| **Phase 1** | Self-hosted WOFF2 fonts (`Bricolage Grotesque` + `Instrument Sans`) | **done** | Dropped external Google Fonts (`Sora`, `Plus Jakarta Sans`, `Rajdhani`); preloaded display WOFF2 |
| **Phase 1** | Wordmark & SVG lockups (light + dark) | **done** | Preserved chevron mark; added `assets/brand/ascend26-lockup-light.svg` & `dark.svg`. **ACTION REQUIRED:** Owner must confirm the `Bricolage Grotesque` wordmark change with faculty coordinator (`Mr. Hari Kumar C`). |
| **Phase 1** | Regenerated brand/meta images & `Code.gs` header | **done** | Regenerated `apple-touch-icon.png`, `og-image.png` (1200×630), `assets/email-banner.png`, and updated `BANNER_IMG_URL` + PDF pass header in `apps-script/Code.gs` |
| **Phase 2** | Multi-page structure & copy rewrite | **done** | Built 7 clean-URL pages (`index`, `events`, `register`, `sponsors`, `about`, `contact`, `policies`) via `scripts/build.mjs`, plain copy, inline-SVG icons, FAQ, legacy `?pass=` redirect, `TODO`/`DRAFT` placeholders for blank `DECISIONS` |
| **Phase 3** | Light-first editorial tokens & image compression | **done** | Applied WCAG AA light (`#FAF7F2`) + dark (`#11100E`) tokens, removed glows/gradients/grid-pattern, `16px` body / `44px` targets, `prefers-reduced-motion`, compressed 31 team + 8 faculty + 3 ecosystem PNGs to WebP (all pages `262–625 KB`) |
| **Phase 4** | 3-step registration redesign | **done** | 3-step flow (`Lead details` → `Events` → `Logistics & pay`) with progress indicator, sticky live fee summary, inline per-field errors + first-invalid focus + `aria-live` summary, split required/optional sponsor consent recorded in Sheet notes, UPI/payee shown only on payment step, high-contrast pass banners |
| **Phase 5** | Signed pass keys, capacity cap, fee check & policies | **done** | HMAC-SHA256 `PASS_SECRET` signed pass links (`?pass=REF&k=KEY`), phone removed from links/QR/status response, personal UPI removed from rejection email, separate teammate YES notice (no CC/link), `MailApp.getRemainingDailyQuota()` guard (`Quota low – send manually`), server-side fee recomputation (`FEE MISMATCH`), `IPL Auction` 30-team cap + `action=capacity`, personal contacts replaced with `DECISIONS` placeholders, `policies.html` marked `DRAFT` |
| **Phase 6** | Full Playwright + Lighthouse verification | **pending** | — |
