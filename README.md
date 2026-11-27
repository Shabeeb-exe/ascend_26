# Ascend '26 — Official Web Portal

Official website for **ASCEND '26** (**tentatively 18–19 January 2027** — dates not final), the 27th national-level management fest of the **Department of Commerce and Management Studies (DCMS), University of Calicut, Kerala**.

Live: https://ascend26.vercel.app/

## Tech stack
* **Markup:** Multi-page static HTML built from `src/pages/*.html` + `src/partials/{header,footer}.html` via `scripts/build.mjs` (`index`, `events`, `register`, `sponsors`, `about`, `contact`, `policies`)
* **Styling:** Custom design tokens (`css/styles.css`) + pre-built Tailwind CSS v3 (`css/tailwind.css`)
* **Fonts:** Self-hosted variable WOFF2 (`assets/fonts/bricolage-grotesque.woff2`, `assets/fonts/instrument-sans.woff2`)
* **Logic & data:** Vanilla JavaScript (`js/app.js`, `js/data.js`), QR via `js/vendor/qrcode.js`
* **Registrations:** Google Apps Script → Google Sheet (`apps-script/Code.gs`)

## Run & build locally
```bash
npm run build        # rebuilds all 7 HTML pages from src/
npx serve .          # serves the static site locally
```

If you add or change Tailwind utility classes in HTML or JS, rebuild `css/tailwind.css` and commit it:
```bash
npx tailwindcss@3.4.17 -c tailwind.config.js -i src/tailwind.input.css -o css/tailwind.css --minify
```

## How to change dates, fees, caps, and contacts
1. **Dates:** Update `SITE_CONFIG.eventDatesLabel`, `SITE_CONFIG.eventStartsAt`, and `SITE_CONFIG.datesTentative` in `js/data.js`, and `EVENT_DATES_TEXT` in `apps-script/Code.gs`.
2. **Fees:** Update `EVENTS_DATA` (`fee`, `feeLabel`, `minTeam`, `maxTeam`) in `js/data.js` **and** `EVENT_FEES` in `apps-script/Code.gs` so server-side fee verification stays in sync.
3. **Capacity caps:** Update `maxTeams` in `js/data.js` (`ipl-auction`) **and** `EVENT_CAPACITY` in `apps-script/Code.gs`.
4. **Public contacts, UPI, Instagram, stats:** Update `SITE_CONFIG.upiId`, `SITE_CONFIG.payeeName`, `SITE_CONFIG.instagramHandle`, `SITE_CONFIG.instagramUrl`, `SITE_CONFIG.publicContact`, and `SITE_CONFIG.verifiedStats` in `js/data.js`, plus `OFFICIAL_EMAIL`, `INSTAGRAM_HANDLE`, and `DESK_WHATSAPP_NUMBER` in `apps-script/Code.gs`.
5. Rebuild HTML (`npm run build`) after editing `src/` or `js/data.js`.

## Deploying Apps Script (`apps-script/Code.gs`)
1. Open the bound Google Sheet → **Extensions → Apps Script** and paste the updated `apps-script/Code.gs`.
2. Run `setupAll` once if setting up a fresh sheet (grants permissions and installs the `onDeskEdit` trigger).
3. **Deploy → Manage deployments → Edit (pencil icon) → Version: New version → Deploy**.
   * Execute as: **Me** | Who has access: **Anyone** (the `/exec` URL stays the same).
4. **Where `PASS_SECRET` lives:** Stored in **Apps Script → Project Settings → Script Properties** under key `PASS_SECRET`. It is auto-generated on first use (`getPassSecret_()`). **Do not delete or rotate it** while passes are active, or existing `?pass=REF&k=KEY` QR links will stop matching.

## Registration & verification flow
1. Delegate completes the 3-step form (`Lead details` → `Events` → `Logistics & pay`) → Ref ID (`ASC26-XXXXXXX`) is saved to the Google Sheet as **Unpaid** (with optional sponsor contact consent recorded in Notes).
2. On the payment step, delegate pays via UPI and submits their 12-digit UTR → row updates to **Paid by delegate — pending verification** (duplicate UTRs and server-side `FEE MISMATCH` differences are flagged automatically).
3. The desk sets column R (**Verified by desk**) to **YES** or **NO**:
   * **YES** sends the lead delegate a branded confirmation email with an attached PDF Pass and a signed link (`.../register?pass=REF&k=KEY`, no phone number), and sends each teammate a separate short notice email (no pass link or phone).
   * **NO** sends a payment reconciliation email (with no personal UPI ID).
   * Before each email send, `MailApp.getRemainingDailyQuota()` is checked; if low, column T records `Quota low – send manually` and skips.

## Owner test checklist
- [ ] **Dummy team registration → mark YES:** Register a dummy team with at least one teammate email, pay/submit UTR, then set column R to `YES` in the Sheet. Verify:
  - Lead delegate receives confirmation email + attached PDF pass.
  - Teammate receives the separate short "You are registered" email (no pass link, no phone).
  - Scanning the PDF QR or clicking the email pass link opens `/register?pass=REF&k=KEY` directly with **no phone prompt**.
- [ ] **Capacity cap (`IPL Auction`):** Verify `?action=capacity` returns JSON and when count ≥ 30, `register.html` disables IPL Auction as **Entries full** and `Code.gs` refuses new submissions.
- [ ] **Fee mismatch flag:** Tamper a test POST `totalFee` and verify `FEE MISMATCH` is prepended to Notes (column M).
- [ ] **Legacy links:** Open `/?pass=ASC26-...&phone=...` and `/?pass=ASC26-...&k=...#register` and confirm both redirect to `register.html` and load the pass.
- [ ] **Owner DECISIONS remaining:** Fill Instagram handle, official UPI ID, verified stats, refund/cancellation/privacy policy text, official contact details, real event/campus photos, and confirm the `Bricolage Grotesque` wordmark with the faculty coordinator (`Mr. Hari Kumar C`).
