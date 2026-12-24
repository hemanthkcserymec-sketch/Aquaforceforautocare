# Mandatory Testing & Deployment Checklist (Autocare — Before Every Release)

No code or asset change may be pushed/deployed to production (`promectools.in/aquaforceforautocare`) until **all 7 sections** below pass.

---

## 1. Complete Functionality Testing
- [ ] Run automated pre-release verification gate:
  ```bash
  npm run verify
  ```
- [ ] Verify all landing page CTAs open the right flow:
  - **BUY NOW** (Header, Hero slides 1–4, Sale Ticker, Wash Without Limits, CTA Banner, Mobile Sticky Bar) → Mobile Verification OTP modal → Checkout (`OrderModal`)
  - **BULK INQUIRY** (Hero slides 1–4) → `/inquiryform`
  - **Header → Categories**:
    - `Autocare` → `/aquaforceforautocare`
    - `Service Partners` → `https://www.promectools.in/aquaforceforservicepartner`
    - `Home Care` → `/inquiryform?category=Home+Care`
    - `Corporate & Facility Care` → `/inquiryform?category=Corporate+%26+Facility+Care`
  - **My Account** → Unified PROMEC Master Account
- [ ] Verify Razorpay UPI / QR / Card / Netbanking / EMI / 10% COD Advance & `/inquiryform` submission.

## 2. Device & Browser Testing
- [ ] **Desktop (≥ 1280px)**: Chrome, Safari, Edge — hover + click `Categories` stays open, `Service Partners` navigates cleanly, zero console errors, zero 400/404 requests.
- [ ] **Mobile (375px–430px)**: Chrome (Android) & Safari (iOS) — hamburger menu, navbar `Categories` pill, sticky `BUY NOW` bar, touch swipe, zero horizontal overflow.

## 3. Sales Funnel Validation
- [ ] **Purchase Funnel**: Ad Landing (`/aquaforceforautocare`) → `BUY NOW` → OTP Verification → Checkout → Payment → `/thank-you` → Order visible in Account.
- [ ] **Lead Funnel**: Ad Landing / `Categories` → `BULK INQUIRY` (`/inquiryform`) → Submit (`/api/enquiry`) → `/inquiryform/thank-you` + Google Sheet + WhatsApp.

## 4. Tracking & Analytics Verification
- [ ] Verify **GTM** (`GTM-W9LLLTN9`) + **GA4** + **Meta Pixel** (`1598152518363621`) fire deduplicated events:
  - `PageView`
  - `InitiateCheckout` / `begin_checkout`
  - `Lead` / `generate_lead` (OTP verified & Inquiry thank-you)
  - `Purchase` / `purchase` (once per order)

## 5. Backup & Rollback Plan (Mandatory Before Deploy)
- [ ] Create a dated backup tag & branch before deploying:
  ```bash
  git tag -a "backup-$(date +%Y%m%d-%H%M)" -m "Pre-release backup"
  git branch "backup/$(date +%Y%m%d-%H%M)"
  ```
- [ ] **Rollback**: Vercel Dashboard → Deployments → *Instant Rollback* (or `git revert <commit>`).

## 6. Final QA Approval
- [ ] `npm run verify` exited with `0`
- [ ] Manual funnel & device checks completed
- [ ] QA Sign-off (Name / Date / Commit SHA): ___________________________

## 7. Post-Deployment Monitoring
- [ ] Run live gate:
  ```bash
  node scripts/verify-release.mjs --url=https://www.promectools.in
  ```
- [ ] Verify `https://www.promectools.in/aquaforceforautocare` in incognito (speed, zero 404/400s, `Categories` → `Service Partners`), Razorpay, Google Sheets, and Meta/GA4 events.
