import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowLeftRight,
  ArrowRight,
  BarChart3,
  Barcode,
  Camera,
  Check,
  FileSpreadsheet,
  Lock,
  Mail,
  QrCode,
  Receipt,
  ShieldCheck,
  Smartphone,
  Store,
  Users,
} from 'lucide-react';
import { Button } from '../components/ui/Button.jsx';
import { Card, Eyebrow } from '../components/ui/Card.jsx';

const steps = [
  {
    step: '01',
    title: 'Add your shop items in seconds',
    desc: 'Take a photo with AI, scan the box barcode, type manually, or upload a CSV Excel file. TagTrack automatically gives every single physical piece its own unique ID and QR label.',
  },
  {
    step: '02',
    title: 'Bill customers fast at the counter',
    desc: 'Scan the QR sticker, box barcode, or search the item name. Add multiple products to one bill, apply discount or GST/tax, and choose Cash, UPI, or Card payment.',
  },
  {
    step: '03',
    title: 'Track stock & profit automatically',
    desc: 'Every sale reduces your real stock instantly so you never sell an out-of-stock item. Print bills, email PDF receipts to customers, and check daily sales & low-stock alerts anytime.',
  },
];

const featureGroups = [
  {
    icon: Camera,
    tag: 'AI Photo Scanner',
    title: 'Take a photo — AI fills the product form for you',
    desc: 'No more slow typing when new stock arrives. Just open your phone camera or webcam and click a photo of the product. TagTrack reads it and fills in the most likely details automatically.',
    points: [
      'Automatically fills product name, brand, category, description, and key details (color, size, material)',
      'Shows confidence score and 3 similar product suggestions — tap any one to fill the form instantly',
      'Saves the captured photo right as your product thumbnail in inventory',
      'Always lets you review and edit price & quantity before saving',
    ],
  },
  {
    icon: Barcode,
    tag: 'Universal Barcode Scanner',
    title: 'Works with phone camera AND USB shop scanners',
    desc: 'Already have packaged goods with barcodes? Scan them with your phone camera or plug in any standard USB/Bluetooth barcode gun.',
    points: [
      'Supports EAN-13, EAN-8, UPC-A, UPC-E, Code 128, Code 39, QR Code, and more',
      'Checks your own shop catalog first so you never create duplicate entries',
      'Searches free public barcode databases to auto-fill product name & brand',
      'If a barcode is brand new, opens a prefilled form with the barcode ready',
    ],
  },
  {
    icon: QrCode,
    tag: 'Unique QR Labels',
    title: 'Every single physical piece gets its own unique ID',
    desc: 'Instead of only counting "5 jackets", TagTrack tracks each jacket separately with its own printable QR code sticker (e.g., TT-4K9M-8X2P7Q).',
    points: [
      'Prevents selling the exact same piece twice or losing track of missing items',
      'One-click printable QR label sheet for your whole stock or new units',
      'View the complete history of any unit: when added, sold, returned, or exchanged',
      'Works with small, medium, or large label print sizes',
    ],
  },
  {
    icon: FileSpreadsheet,
    tag: 'Manual & CSV Bulk Import',
    title: 'Upload hundreds of products from Excel / CSV at once',
    desc: 'Setting up your shop for the first time? Import your existing product sheet in minutes — or add products one by one using the simple manual form.',
    points: [
      'Preview every row before importing — bad rows (like decimals or missing names) are highlighted in red',
      'Skip invalid rows and import all valid items in one click',
      'Optional product image upload for manual and barcode entries',
      'Toggle small product thumbnails on/off inside your Inventory list',
    ],
  },
  {
    icon: Receipt,
    tag: 'Customer Billing & PDF Receipts',
    title: 'Create clean multi-item bills — print or email as PDF',
    desc: 'Turn every checkout into a professional invoice for your customer. Both the Shop Owner and Staff can generate bills quickly at the counter.',
    points: [
      'Add multiple products & quantities to a single bill cart via QR, barcode, AI, or search',
      'Supports Cash, UPI, Card, discounts, and customizable tax / GST percentages',
      'One-tap Print Bill button ready for counter printers',
      'Download PDF or email the PDF invoice directly to your customer’s inbox',
    ],
  },
  {
    icon: ArrowLeftRight,
    tag: 'Exchanges, Returns & Undo',
    title: 'Handle customer swaps and mistakes without messy math',
    desc: 'When a customer wants a different size or returns an item, TagTrack updates both your stock and your money automatically.',
    points: [
      'Exchange any sold item for another product in your inventory',
      'Automatically calculates extra money to collect or refund to give back',
      'Choose whether to put the returned piece back into active stock or mark it damaged',
      'Every Undo, Return, Exchange, and manual removal asks for a confirmation warning first',
    ],
  },
  {
    icon: Users,
    tag: 'Separate Admin & Staff Accounts',
    title: 'Let staff bill customers while keeping profits private',
    desc: 'Give every cashier their own login verified by email OTP. Your shop’s earnings, stock value, and edit controls stay strictly with the owner.',
    points: [
      'Separate login tabs for Admin / Shop Owner and Staff / Sellers',
      'Only Shop Owners can sign up — Staff log in using credentials created by the owner',
      'Email OTP verification and strong password checks protect every account',
      'Staff can create bills and view stock, but cannot delete items or see revenue/profits',
    ],
  },
  {
    icon: BarChart3,
    tag: 'Live Dashboard & Exports',
    title: 'Know what’s selling and what’s running low every day',
    desc: 'No more guessing what to reorder or flipping through paper notebooks at closing time.',
    points: [
      'See total units in stock, stock retail & cost value, today’s sales, and profit at a glance',
      'Automatic Low-Stock Alerts before popular items run out',
      'Revenue trend charts (7 / 14 / 30 days) and Top Sellers leaderboard',
      'Download Inventory CSV, Sales CSV, and PDF Summary Reports anytime — even if your plan expires',
    ],
  },
  {
    icon: Smartphone,
    tag: 'Phone, Tablet & Desktop',
    title: 'Use your own phone as a scanner & billing machine',
    desc: 'No expensive billing computer required. TagTrack adapts smoothly to every screen size.',
    points: [
      'Phone view features a bottom navigation bar with a central Scan button',
      'Tables automatically turn into clean, easy-to-tap cards on mobile',
      'Large 44px+ buttons built for fast counter use with no sideways scrolling',
      'Desktop view offers a full sidebar you can minimize to icons whenever you want',
    ],
  },
  {
    icon: ShieldCheck,
    tag: 'Safe, Private & Never Deleted',
    title: 'Your shop’s data is locked to your account only',
    desc: 'Every shop runs in its own completely isolated workspace. Nothing is ever permanently erased by accident.',
    points: [
      'Sold or removed items are safely archived with full date, price, and staff history',
      'Atomic checkout prevents double-selling even when two staff scan at the same second',
      'Immutable activity log records every sale, edit, staff change, and removal',
      'If a plan expires, your data stays safe in read-only mode with full export access',
    ],
  },
];

const adminPermissions = [
  'Create shop account & manage settings / tax',
  'Add products via AI Photo, Barcode, Manual, or CSV',
  'Print QR labels & add/remove physical units',
  'Create customer bills, print & email PDFs',
  'View revenue, stock value, profit, charts & top sellers',
  'Process direct sales, undo, returns & exchanges',
  'Add/deactivate Staff accounts (with Email OTP)',
  'Manage subscription billing & export CSV/PDF reports',
];

const staffPermissions = [
  'Log in safely via dedicated Staff Login portal',
  'Scan QR, Barcode, AI Match, or Search inventory',
  'Create multi-item customer bills (Cash / UPI / Card)',
  'Print bills or email PDF invoices to customers',
  'Handle customer item exchanges with price adjustment',
  'Check available stock counts & low-stock items',
];

const staffRestrictions = [
  'Cannot view revenue, profit, stock value, or today’s sales total',
  'Cannot add, edit, archive, or remove products/units',
  'Cannot sell directly outside a bill or undo/return completed sales',
  'Cannot access Staff, Reports, or Subscription Billing pages',
];

const shopTypes = [
  'Grocery & Kirana Stores',
  'Mobile & Electronics Shops',
  'Clothing & Footwear Boutiques',
  'Hardware & Auto Parts',
  'Cosmetics & General Retail',
  'Gift, Toy & Stationery Stores',
];

export function LandingPage() {
  return (
    <div className="min-h-screen flex flex-col">
      {/* Top Header */}
      <header className="sticky top-0 z-30 h-16 border-b border-[var(--border-subtle)] bg-[var(--bg-topbar)] backdrop-blur-md">
        <div className="max-w-6xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-3">
          <Link to="/" className="flex items-center gap-2.5">
            <img
              src="/logo.png"
              alt="TagTrack logo"
              className="w-11 h-11 object-contain shrink-0 rounded-lg"
            />
            <span className="font-display font-bold text-xl tracking-tight">TagTrack</span>
          </Link>

          <nav className="hidden md:flex items-center gap-6 text-sm text-[var(--text-secondary)]">
            <a href="#how-it-works" className="hover:text-[var(--text-primary)] transition-colors">
              How it works
            </a>
            <a href="#features" className="hover:text-[var(--text-primary)] transition-colors">
              Features
            </a>
            <a href="#roles" className="hover:text-[var(--text-primary)] transition-colors">
              Admin vs Staff
            </a>
            <Link to="/pricing" className="hover:text-[var(--text-primary)] transition-colors">
              Pricing
            </Link>
          </nav>

          <div className="flex items-center gap-1.5 sm:gap-2">
            <Link to="/pricing" className="md:hidden">
              <Button variant="ghost" size="sm" className="px-2.5 text-xs">
                Pricing
              </Button>
            </Link>
            <Link to="/login">
              <Button variant="ghost" size="sm" className="px-3 sm:px-4">
                Log in
              </Button>
            </Link>
            <Link to="/signup">
              <Button size="sm" className="px-3 sm:px-4">
                <span className="sm:hidden">Start</span>
                <span className="hidden sm:inline">Start Free Trial</span>
              </Button>
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-6xl mx-auto w-full px-4 sm:px-6">
        {/* Hero */}
        <section className="py-12 sm:py-20 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="lg:col-span-7 space-y-6"
          >
            <Eyebrow>Simple Inventory &amp; Billing for Local Shops</Eyebrow>
            <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-bold leading-[1.06] text-[var(--text-primary)]">
              Run your whole shop from one phone or computer.
            </h1>
            <p className="text-base sm:text-lg text-[var(--text-secondary)] max-w-xl leading-relaxed">
              Take a photo to add stock with AI, print QR stickers for every piece, scan barcodes to make customer bills, email PDF invoices, and keep your shop’s profits private from staff — no technical skills needed.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Link to="/signup">
                <Button size="lg">
                  Start 14-day free trial
                  <ArrowRight className="w-4 h-4" />
                </Button>
              </Link>
              <Link to="/pricing">
                <Button variant="secondary" size="lg">
                  View pricing
                </Button>
              </Link>
            </div>
            <p className="text-xs text-[var(--text-muted)]">
              No credit card required · Up to 20,000 items &amp; 50 AI scans free · Works on phone, tablet &amp; desktop
            </p>
          </motion.div>

          {/* Visual Preview Panel */}
          <motion.div
            initial={{ opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5, delay: 0.08 }}
            className="lg:col-span-5"
          >
            <div className="sl-panel p-5 sm:p-6 space-y-4">
              <div className="flex items-center justify-between">
                <Eyebrow>Live Shop Snapshot</Eyebrow>
                <span className="w-2 h-2 rounded-full bg-[var(--accent)]" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <Card className="p-4">
                  <p className="text-xs text-[var(--text-muted)]">Units in stock</p>
                  <p className="font-display text-2xl font-bold mt-1">1,248</p>
                  <p className="text-[11px] text-[var(--status-success)] mt-1">Every piece has a QR</p>
                </Card>
                <Card className="p-4 border-[var(--accent)]/40 bg-[var(--accent-soft)]">
                  <p className="text-xs text-[var(--text-secondary)]">Today&apos;s sales</p>
                  <p className="font-display text-2xl font-bold mt-1">₹38,400</p>
                  <p className="text-[11px] text-[var(--accent)] mt-1">Owner only · private</p>
                </Card>
              </div>
              <Card className="p-4 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs text-[var(--text-muted)]">Last AI Scan · 96% match</p>
                  <p className="text-sm font-semibold truncate mt-0.5">Sony WH-1000XM5 Headphones</p>
                </div>
                <span className="w-8 h-8 rounded-full bg-[var(--accent)] text-white flex items-center justify-center shrink-0">
                  <QrCode className="w-4 h-4" />
                </span>
              </Card>
              <Card className="p-3.5 flex items-center justify-between gap-3 text-xs">
                <span className="flex items-center gap-2 text-[var(--text-secondary)]">
                  <Mail className="w-4 h-4 text-[var(--accent)]" />
                  <span>Bill <strong className="font-mono text-[var(--text-primary)]">BILL-2026-0042</strong> emailed as PDF</span>
                </span>
                <span className="text-[var(--status-success)] font-medium shrink-0">Sent</span>
              </Card>
            </div>
          </motion.div>
        </section>

        {/* How it works — 3 simple steps */}
        <section id="how-it-works" className="py-14 border-t border-[var(--border-subtle)]">
          <div className="max-w-2xl mb-8 space-y-2">
            <Eyebrow>How it works</Eyebrow>
            <h2 className="font-display text-2xl sm:text-3xl font-bold">
              From shelf to customer bill in 3 easy steps
            </h2>
            <p className="text-sm text-[var(--text-secondary)]">
              Designed so you and your shop staff can learn it in 5 minutes — without any training manual.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {steps.map(({ step, title, desc }) => (
              <Card key={step} className="space-y-3">
                <span className="font-display text-3xl font-bold text-[var(--accent)]">{step}</span>
                <h3 className="font-display font-semibold text-lg leading-snug">{title}</h3>
                <p className="text-sm text-[var(--text-secondary)] leading-relaxed">{desc}</p>
              </Card>
            ))}
          </div>
        </section>

        {/* Every Feature Explained Simply */}
        <section id="features" className="py-14 border-t border-[var(--border-subtle)]">
          <div className="max-w-2xl mb-10 space-y-2">
            <Eyebrow>Every Feature Explained</Eyebrow>
            <h2 className="font-display text-2xl sm:text-4xl font-bold">
              Everything your shop needs to track stock, bill faster, and stop losses
            </h2>
            <p className="text-sm sm:text-base text-[var(--text-secondary)]">
              Here is exactly what TagTrack does for your business in plain, everyday language.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {featureGroups.map(({ icon: Icon, tag, title, desc, points }) => (
              <Card key={title} hover className="flex flex-col gap-4 p-6">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-[var(--bg-pill-track)] border border-[var(--border-subtle)] flex items-center justify-center text-[var(--accent)] shrink-0">
                    <Icon className="w-4 h-4" />
                  </div>
                  <span className="text-xs font-semibold uppercase tracking-wide text-[var(--accent)]">
                    {tag}
                  </span>
                </div>

                <div className="space-y-2">
                  <h3 className="font-display font-bold text-lg leading-snug text-[var(--text-primary)]">
                    {title}
                  </h3>
                  <p className="text-sm text-[var(--text-secondary)] leading-relaxed">{desc}</p>
                </div>

                <ul className="space-y-2 pt-1 border-t border-[var(--border-subtle)]">
                  {points.map((pt) => (
                    <li key={pt} className="flex items-start gap-2.5 text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed">
                      <span className="mt-0.5 w-4 h-4 rounded-full bg-[var(--accent-soft)] text-[var(--accent)] flex items-center justify-center shrink-0">
                        <Check className="w-2.5 h-2.5" />
                      </span>
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>
              </Card>
            ))}
          </div>
        </section>

        {/* Admin vs Staff Side-by-Side */}
        <section id="roles" className="py-14 border-t border-[var(--border-subtle)]">
          <div className="max-w-2xl mb-8 space-y-2">
            <Eyebrow>Built-in Privacy &amp; Control</Eyebrow>
            <h2 className="font-display text-2xl sm:text-3xl font-bold">
              Clear separation between Shop Owner and Staff
            </h2>
            <p className="text-sm text-[var(--text-secondary)]">
              Hand a phone to your cashier without worrying about them seeing your profits or accidentally deleting inventory.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <Card className="p-6 space-y-4 border-[var(--accent)]/40">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-[var(--accent)] text-white flex items-center justify-center shrink-0">
                  <Store className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-display font-bold text-lg">Admin (Shop Owner)</h3>
                  <p className="text-xs text-[var(--text-muted)]">Full control · Signs up with Email OTP</p>
                </div>
              </div>
              <ul className="space-y-2.5">
                {adminPermissions.map((item) => (
                  <li key={item} className="flex items-start gap-2.5 text-sm text-[var(--text-secondary)]">
                    <span className="mt-1 w-4 h-4 rounded-full bg-[var(--status-success-bg)] text-[var(--status-success)] flex items-center justify-center shrink-0">
                      <Check className="w-2.5 h-2.5" />
                    </span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </Card>

            <Card className="p-6 space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-[var(--bg-pill-track)] border border-[var(--border-subtle)] text-[var(--text-primary)] flex items-center justify-center shrink-0">
                  <Users className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-display font-bold text-lg">Staff (Seller / Cashier)</h3>
                  <p className="text-xs text-[var(--text-muted)]">Billing only · Created by Shop Owner</p>
                </div>
              </div>
              <ul className="space-y-2.5">
                {staffPermissions.map((item) => (
                  <li key={item} className="flex items-start gap-2.5 text-sm text-[var(--text-secondary)]">
                    <span className="mt-1 w-4 h-4 rounded-full bg-[var(--status-success-bg)] text-[var(--status-success)] flex items-center justify-center shrink-0">
                      <Check className="w-2.5 h-2.5" />
                    </span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
              <div className="pt-3 border-t border-[var(--border-subtle)] space-y-2">
                <p className="text-xs font-semibold text-[var(--text-muted)] flex items-center gap-1.5">
                  <Lock className="w-3.5 h-3.5" />
                  Protected from Staff
                </p>
                <ul className="space-y-1.5">
                  {staffRestrictions.map((item) => (
                    <li key={item} className="text-xs text-[var(--text-muted)]">
                      • {item}
                    </li>
                  ))}
                </ul>
              </div>
            </Card>
          </div>
        </section>

        {/* Ideal For Local Shops */}
        <section className="py-12 border-t border-[var(--border-subtle)]">
          <div className="text-center max-w-2xl mx-auto space-y-3 mb-7">
            <Eyebrow>Made for Everyday Businesses</Eyebrow>
            <h2 className="font-display text-2xl sm:text-3xl font-bold">
              Whether you sell 50 items or 200,000 units
            </h2>
          </div>
          <div className="flex flex-wrap justify-center gap-2.5">
            {shopTypes.map((type) => (
              <span
                key={type}
                className="px-4 py-2 rounded-full text-xs sm:text-sm font-medium bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--text-primary)]"
              >
                {type}
              </span>
            ))}
          </div>
        </section>

        {/* Final Call to Action */}
        <section className="my-12 sm:my-16">
          <div className="sl-panel p-8 sm:p-12 text-center space-y-5">
            <Eyebrow>Start in under 2 minutes</Eyebrow>
            <h2 className="font-display text-3xl sm:text-4xl font-bold max-w-2xl mx-auto leading-tight">
              Try TagTrack free for 14 days — no card, no risk.
            </h2>
            <p className="text-sm sm:text-base text-[var(--text-secondary)] max-w-xl mx-auto">
              Create your shop account with email OTP verification, add your first items with AI or barcode scan, and print your first customer bill today.
            </p>
            <div className="flex flex-wrap justify-center gap-3 pt-2">
              <Link to="/signup">
                <Button size="lg">
                  Create Your Free Shop
                  <ArrowRight className="w-4 h-4" />
                </Button>
              </Link>
              <Link to="/login">
                <Button variant="secondary" size="lg">
                  Admin / Staff Login
                </Button>
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-[var(--border-subtle)] py-8 px-4 sm:px-6 text-center text-xs text-[var(--text-muted)]">
        TagTrack © {new Date().getFullYear()} · Simple AI Inventory &amp; Billing for Local Businesses
      </footer>
    </div>
  );
}
