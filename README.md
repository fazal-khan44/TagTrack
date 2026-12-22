# TagTrack — Multi-Tenant AI Inventory & Billing SaaS

Production-ready inventory management and billing SaaS built for local shops and multi-staff retail stores. Works seamlessly on phone, tablet, and desktop.

---

## Key Features
- **AI Product Recognition**: Snap or upload a product photo; swappable server-side Vision AI (`gemini` | `openai` | `mock`) prefills name, brand, category, description, attributes, confidence score, and 3 similar suggestions. Captured photo can be saved as the product image.
- **Universal Barcode & QR Scanning**: ZXing camera scanner + global USB/Bluetooth HID keyboard-wedge support (`EAN-13`, `EAN-8`, `UPC-A`, `UPC-E`, `Code 128`, `Code 39`, `QR`, `Data Matrix`, `ITF`, `PDF 417`). Free lookup pipeline: own catalog → Open Food Facts → Open Products Facts → UPCitemdb free tier → prefilled manual form.
- **Product vs. Physical Unit Tracking**: Every physical unit gets a unique TagTrack code (`TT-XXXX-XXXXXX`) and printable QR label sheet. Zero hard deletes.
- **Multi-Item Customer Billing**: Both Admin and Staff (`STAFF`) can build bills from multiple scanned products with discount, tax/GST, payment method (`CASH`, `UPI`, `CARD`), printable receipt, PDF download, and email PDF delivery via **Brevo**.
- **Atomic Sales, Exchanges, Returns & Undo**: Concurrency-safe `findOneAndUpdate` prevents double-selling. Exchanges automatically compute extra-pay or refund differences. All destructive/reversal actions require confirmation warnings.
- **Strict Role & Tenant Isolation**: `shopId` extracted strictly from verified JWT.
  - **Super Admin**: shops, configurable plans, MRR/ARR revenue, global audit logs.
  - **Admin (Shop Owner)**: full inventory, staff, billing, reports, exports, revenue/profit KPIs.
  - **Staff (Seller)**: dedicated login portal, billing & scanning only — cannot edit inventory, sell directly outside a bill, or see revenue/stock value.
- **Email OTP & Strong Passwords**: Brevo-powered 6-digit email OTP verification on both Admin shop signup and Staff creation.
- **CSV Bulk Import**: Plan-tiered per-row unit limits (`TRIAL/STARTER: 50`, `GROWTH: 500`, `PRO: 1000`), live row-by-row validation preview, and automatic skipping of invalid rows.
- **Subscriptions & Razorpay**: 14-day free trial (one per verified email/phone), monthly & discounted annual plans, verified idempotent webhooks, invoices, upgrade/cancel, and read-only mode with CSV/PDF export preserved on expiry.

---

## Folder Structure
```text
.
├── .env.example
├── README.md
├── backend/
│   ├── package.json
│   ├── src/
│   │   ├── app.js, server.js, dev-server.js
│   │   ├── config/        # env (Zod), db, cors
│   │   ├── middleware/    # auth, tenant, rbac, subscription, validate, rateLimit, upload, audit
│   │   ├── models/        # Shop, User, RefreshToken, EmailOtp, TrialClaim, Plan, Subscription,
│   │   │                  # Invoice, WebhookEvent, Product, Item, Sale, CustomerBill, AiScan, AuditLog
│   │   ├── services/      # vision/ (gemini, openai, mock), barcode, qr, cloudinary, razorpay, email (Brevo)
│   │   ├── controllers/   # auth, shop, product, item, ai, sale, customerBill, dashboard, staff, billing, admin
│   │   ├── routes/        # /api/v1/*
│   │   ├── validators/
│   │   └── seeds/seed.js
│   └── tests/             # tenancy.test.js, stock.test.js, billing.test.js
└── frontend/
    ├── package.json
    ├── vite.config.js
    └── src/
        ├── styles/        # tokens.css (Minimal Light), index.css (print styles)
        ├── context/       # AuthContext, ThemeContext
        ├── components/    # ui/, layout/ (AppShell), scanner/, qr/, billing/
        └── pages/         # Landing, Pricing, Auth, Dashboard, Inventory, ProductDetail,
                           # AddProduct, SellScan, SalesHistory, Reports, Staff, Billing, Settings, SuperAdmin
```

---

## Local Setup

### 1. Install Dependencies
```bash
npm install --prefix backend
npm install --prefix frontend
```

### 2. Configure Environment Variables
Copy `.env.example` to `backend/.env` and fill in your values:
```bash
cp .env.example backend/.env
```
- **Zero-config trial (no MongoDB install):** run `npm run dev:memory --prefix backend`.
- **Persistent DB (recommended):** paste a free **MongoDB Atlas M0** URI into `MONGO_URI`.
- **Vision AI:** `VISION_PROVIDER=mock` (free default) or `gemini` with `GEMINI_API_KEY` and `GEMINI_MODEL=gemini-3.5-flash-lite`.
- **Email & OTP (free 300/day):** set `BREVO_API_KEY` and verified `BREVO_SENDER_EMAIL`.
- **Images:** optional `CLOUDINARY_*` (falls back to inline data URLs in dev).
- **Payments:** optional `RAZORPAY_*` (falls back to test/sandbox checkout mode).

### 3. Run Servers
```bash
# Terminal 1 — Backend API (http://localhost:5000)
npm run dev --prefix backend

# Terminal 2 — Frontend (http://127.0.0.1:5173)
npm run dev --prefix frontend -- --host 127.0.0.1 --port 5173
```

---

## Seed Data
Run the idempotent seed script against your `MONGO_URI`:
```bash
npm run seed --prefix backend
```
Default seeded credentials:
| Role | Email | Password |
| :--- | :--- | :--- |
| **Super Admin** | `superadmin@tagtrack.app` | `SuperAdmin@123` |
| **Demo Admin** | `owner@demomart.app` | `Owner@1234` |
| **Demo Staff** | `cashier@demomart.app` | `Staff@1234` |

---

## Automated Tests
Runs 13 integration tests covering multi-tenant isolation, RBAC, atomic double-sell concurrency, undo, exchange price adjustment, customer billing, expired read-only mode, CSV plan limits, and Razorpay webhook idempotency (uses in-memory MongoDB — does not touch your live Atlas data):
```bash
npm test --prefix backend
```

---

## Production Deployment Guide

### 1. Database — MongoDB Atlas
1. Create a free M0 (or M10+ production) cluster on [MongoDB Atlas](https://www.mongodb.com/atlas).
2. Add a dedicated DB user and copy the SRV URI (`mongodb+srv://.../tagtrack?retryWrites=true&w=majority`).
3. Under **Network Access**, whitelist your backend host's egress IPs.

### 2. Backend API — Render / Railway / Fly.io
1. Create a new Node.js web service pointing to `backend/`.
2. Build command: `npm install`
3. Start command: `npm start`
4. Set all production environment variables from `.env.example`:
   - `NODE_ENV=production`
   - `TRUST_PROXY=1`
   - `COOKIE_SECURE=true`
   - `COOKIE_SAME_SITE=none` *(if frontend & backend are on different domains)*
   - `CORS_ORIGINS=https://your-frontend-domain.com`
   - Strong random `JWT_ACCESS_SECRET` (64+ chars)
   - Live `MONGO_URI`, `BREVO_API_KEY`, `BREVO_SENDER_EMAIL`, `GEMINI_API_KEY`, `CLOUDINARY_*`, `RAZORPAY_*`
5. Configure Razorpay webhook URL: `https://your-api-domain.com/api/v1/webhooks/razorpay` with your `RAZORPAY_WEBHOOK_SECRET`.
6. Run `npm run seed` once if you want the initial Super Admin account and default plans created.

### 3. Frontend — Vercel / Netlify / Cloudflare Pages
1. Connect the repo and set **Root Directory** to `frontend/`.
2. Build command: `npm run build`
3. Output directory: `dist`
4. Set environment variable: `VITE_API_BASE_URL=https://your-api-domain.com/api/v1`
5. Enable SPA rewrite fallback (`/* → /index.html`).

### 4. Security Checklist Before Go-Live
- Confirm `backend/.env` is never committed (`.gitignore` already excludes it).
- Rotate any API keys shared during development.
- Enable **HTTPS** on both frontend and backend (automatic on Vercel/Render).
- Restrict **Brevo** and **MongoDB Atlas** IP allowlists to your production server.
- Switch **Razorpay** from `rzp_test_*` to `rzp_live_*` keys and create matching Razorpay Plan IDs on the Super Admin Plans page.
