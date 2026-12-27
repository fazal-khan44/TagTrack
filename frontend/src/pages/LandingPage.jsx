import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowDown,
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
  Sparkles,
  Store,
  Users,
} from 'lucide-react';
import { Button } from '../components/ui/Button.jsx';
import { Card, Eyebrow } from '../components/ui/Card.jsx';
import { cn } from '../lib/utils.js';

const tickerItems = [
  { icon: Camera, label: 'AI Photo Scan' },
  { icon: Barcode, label: 'EAN-13 · UPC · Code 128' },
  { icon: QrCode, label: 'Unique QR Labels' },
  { icon: Receipt, label: 'Multi-item PDF Bills' },
  { icon: FileSpreadsheet, label: 'CSV Bulk Import' },
  { icon: ArrowLeftRight, label: 'Exchanges & Returns' },
  { icon: Users, label: 'Admin vs Staff Roles' },
  { icon: Mail, label: 'Email OTP Security' },
  { icon: BarChart3, label: 'Live Profit Charts' },
  { icon: Smartphone, label: 'Phone · Tablet · Desktop' },
];

const featuredShowcase = [
  {
    id: 'ai-scan',
    icon: Camera,
    title: 'AI Photo & Barcode',
    desc: 'Snap a photo or scan any barcode — TagTrack auto-fills name, brand, category & thumbnail.',
    preview: (
      <div className="relative h-40 w-full rounded-2xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] p-4 flex items-center justify-center overflow-hidden">
        <div className="w-full max-w-[230px] rounded-xl bg-white border border-[var(--border-subtle)] shadow-sm p-3 space-y-2.5 transition-transform duration-300 group-hover:-translate-y-1.5 group-hover:-rotate-1">
          <div className="flex items-center justify-between text-[11px]">
            <span className="font-semibold text-[var(--text-primary)]">AI Match Confidence</span>
            <span className="font-mono font-bold text-[var(--accent)]">96%</span>
          </div>
          <div className="h-6 w-full rounded-lg bg-[var(--bg-pill-track)] overflow-hidden p-0.5">
            <div className="h-full w-[78%] group-hover:w-[96%] transition-all duration-500 ease-out rounded-md bg-[var(--accent)] flex items-center justify-end pr-1.5">
              <span className="text-[9px] font-bold text-white">AUTO</span>
            </div>
          </div>
          <div className="flex items-center justify-between text-[10px] text-[var(--text-muted)]">
            <span>EAN-13 · QR · Photo</span>
            <span className="text-[var(--status-success)] font-semibold">Ready to save</span>
          </div>
        </div>
        <div className="absolute -bottom-3 -right-3 w-16 h-16 rounded-full bg-[var(--accent)]/10 transition-transform duration-500 group-hover:scale-150" />
      </div>
    ),
  },
  {
    id: 'qr-labels',
    icon: QrCode,
    title: 'Unique QR Tracking',
    desc: 'Every physical piece gets its own QR sticker so nothing is double-sold or lost.',
    preview: (
      <div className="relative h-40 w-full rounded-2xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] p-4 flex items-center justify-center overflow-hidden">
        <div className="relative w-full max-w-[220px] h-28">
          {/* Back orange card */}
          <div className="absolute inset-x-3 top-0 h-16 rounded-xl bg-[var(--accent)] text-white p-2.5 flex items-start justify-between shadow-sm transition-transform duration-300 group-hover:-translate-y-2.5 group-hover:-rotate-2">
            <span className="text-[10px] font-semibold tracking-wide uppercase">TagTrack Unit</span>
            <QrCode className="w-4 h-4 opacity-90" />
          </div>
          {/* Middle dark card */}
          <div className="absolute inset-x-1.5 top-4 h-16 rounded-xl bg-[#111111] text-white p-2.5 flex items-start justify-between shadow-sm transition-transform duration-300 group-hover:-translate-y-1">
            <span className="font-mono text-[10px] tracking-wider text-white/80">TT-4K9M-8X2P7Q</span>
            <span className="w-2 h-2 rounded-full bg-[var(--accent)] mt-0.5" />
          </div>
          {/* Front elevated card */}
          <div className="absolute inset-x-0 bottom-0 h-16 rounded-xl bg-white border border-[var(--border-subtle)] shadow-md px-3.5 py-2.5 flex items-center justify-between transition-transform duration-300 group-hover:translate-y-1">
            <div>
              <p className="font-display font-bold text-lg leading-none text-[var(--text-primary)]">1,248</p>
              <p className="text-[10px] text-[var(--text-muted)] mt-1">Tracked pieces</p>
            </div>
            <span className="px-2 py-0.5 rounded-full bg-[var(--status-success-bg)] text-[var(--status-success)] text-[10px] font-semibold">
              In stock
            </span>
          </div>
        </div>
      </div>
    ),
  },
  {
    id: 'billing',
    icon: Receipt,
    title: 'Billing & PDF Receipts',
    desc: 'Build multi-item bills via scan or search, print on the spot, or email PDF invoices.',
    preview: (
      <div className="relative h-40 w-full rounded-2xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] p-4 flex items-center justify-center overflow-hidden">
        <div className="w-full max-w-[235px] rounded-xl bg-white border border-[var(--border-subtle)] shadow-sm p-3 space-y-2 transition-transform duration-300 group-hover:-translate-y-1">
          <div className="flex items-center justify-between pb-1.5 border-b border-[var(--border-subtle)]">
            <span className="text-[10px] font-semibold text-[var(--text-primary)]">Recent Bills</span>
            <span className="text-[9px] text-[var(--text-muted)]">Today</span>
          </div>
          <div className="flex items-center justify-between text-[10px] transition-transform duration-300 group-hover:translate-x-1">
            <div className="min-w-0">
              <p className="font-semibold text-[var(--text-primary)] truncate">BILL-0042 · UPI</p>
              <p className="text-[9px] text-[var(--text-muted)]">Emailed PDF</p>
            </div>
            <div className="text-right shrink-0">
              <p className="font-mono font-semibold text-[var(--text-primary)]">₹2,450</p>
              <span className="text-[9px] font-semibold text-[var(--status-success)]">Sent</span>
            </div>
          </div>
          <div className="flex items-center justify-between text-[10px] transition-transform duration-300 delay-75 group-hover:translate-x-1">
            <div className="min-w-0">
              <p className="font-semibold text-[var(--text-primary)] truncate">BILL-0043 · Cash</p>
              <p className="text-[9px] text-[var(--text-muted)]">Printed</p>
            </div>
            <div className="text-right shrink-0">
              <p className="font-mono font-semibold text-[var(--text-primary)]">₹890</p>
              <span className="text-[9px] font-semibold text-[var(--accent)]">Paid</span>
            </div>
          </div>
        </div>
      </div>
    ),
  },
];

const compactFeatures = [
  {
    icon: FileSpreadsheet,
    tag: 'CSV Import',
    title: 'Bulk Excel / CSV Upload',
    desc: 'Preview rows before import, highlight errors in red, skip bad rows in one click.',
  },
  {
    icon: ArrowLeftRight,
    tag: 'Swaps & Refunds',
    title: 'Exchanges, Returns & Undo',
    desc: 'Swap any item and auto-adjust extra payment or refund with safety warnings.',
  },
  {
    icon: Users,
    tag: 'Private Roles',
    title: 'Admin & Staff Logins',
    desc: 'Staff create bills with OTP-verified logins while profits stay owner-only.',
  },
  {
    icon: BarChart3,
    tag: 'Live Insights',
    title: 'Dashboard & Exports',
    desc: '7/14/30-day revenue trends, low-stock alerts, CSV & PDF reports anytime.',
  },
  {
    icon: Smartphone,
    tag: 'Responsive',
    title: 'Phone, Tablet & Desktop',
    desc: 'Mobile bottom nav with central scan button and collapsible desktop sidebar.',
  },
  {
    icon: ShieldCheck,
    tag: 'Safe Data',
    title: 'Atomic & Never Lost',
    desc: 'Isolated shop data, double-sell protection, immutable history & read-only exports.',
  },
];

const onboardingSteps = [
  {
    num: 1,
    title: 'Add your shop items in seconds',
    desc: 'Snap a photo with AI, scan a barcode, upload a CSV sheet, or type manually. Every piece gets its own unique QR label.',
    badge: 'Step 01 · Stock In',
    stat: '500 items',
    sub: 'Imported & labeled in 1 click',
    accent: 'AI Photo · Barcode · CSV',
  },
  {
    num: 2,
    title: 'Bill customers fast at the counter',
    desc: 'Scan QR stickers, box barcodes, or search items. Build multi-item bills with GST/discounts and take Cash, UPI, or Card.',
    badge: 'Step 02 · Checkout',
    stat: 'BILL-0042',
    sub: 'Printed & emailed as PDF',
    accent: 'Cash · UPI · Card',
  },
  {
    num: 3,
    title: 'Track stock & profit automatically',
    desc: 'Every bill updates stock instantly. Handle exchanges, monitor low-stock alerts, and check daily profits privately.',
    badge: 'Step 03 · Grow',
    stat: '₹38,400',
    sub: "Owner-only today's sales",
    accent: 'Reports · Alerts · Logs',
  },
];

const adminPermissions = [
  'Add products via AI, Barcode, Manual & CSV',
  'Print QR labels & manage units',
  'View revenue, profit & stock value',
  'Create Staff logins with Email OTP',
  'Undo, return, exchange & export reports',
];

const staffPermissions = [
  'Dedicated Staff Login portal',
  'Search / scan inventory (view only)',
  'Create multi-item customer bills',
  'Print or email PDF invoices',
  'Revenue, profits & deletes stay locked',
];

const shopTypes = [
  'Grocery & Kirana',
  'Electronics',
  'Clothing & Footwear',
  'Auto Parts',
  'Cosmetics',
  'Stationery',
];

export function LandingPage() {
  const [activeStep, setActiveStep] = useState(2);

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
            <a href="#features" className="hover:text-[var(--text-primary)] transition-colors">
              Features
            </a>
            <a href="#how-it-works" className="hover:text-[var(--text-primary)] transition-colors">
              How it works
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
        {/* Hero — Centered with Floating Orbit Preview Cards */}
        <section className="pt-10 sm:pt-14 pb-8 text-center">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="max-w-3xl mx-auto space-y-5"
          >
            <div className="flex justify-center">
              <Eyebrow>Smart Inventory &amp; Billing for Local Shops</Eyebrow>
            </div>
            <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-bold leading-[1.06] text-[var(--text-primary)]">
              Inventory intelligence for modern local shops
            </h1>
            <p className="text-sm sm:text-base text-[var(--text-secondary)] max-w-xl mx-auto leading-relaxed">
              Add stock with AI photos, track every piece with unique QR labels, bill customers faster with PDF receipts, and keep profits private from staff.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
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
              No credit card required · Up to 20,000 items &amp; 50 AI scans free
            </p>
          </motion.div>

          {/* Moving Orbit Showcase Stage */}
          <div className="relative mt-10 sm:mt-12 mx-auto max-w-4xl">
            {/* Desktop/Tablet Floating Stage */}
            <div className="hidden md:flex relative h-[260px] items-center justify-center overflow-hidden rounded-[28px] border border-[var(--border-subtle)] bg-[var(--bg-surface)]/80 shadow-sm">
              {/* Rotating dashed orbit rings */}
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ duration: 48, repeat: Infinity, ease: 'linear' }}
                className="w-[460px] h-[220px] rounded-full border border-dashed border-[var(--border-strong)] opacity-60 absolute"
              />
              <motion.div
                animate={{ rotate: -360 }}
                transition={{ duration: 60, repeat: Infinity, ease: 'linear' }}
                className="w-[620px] h-[280px] rounded-full border border-[var(--accent)]/20 absolute"
              />

              {/* Centerpiece */}
              <motion.div
                animate={{ y: [0, -6, 0] }}
                transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut' }}
                whileHover={{ scale: 1.08, rotate: 4 }}
                className="relative z-10 w-28 h-28 rounded-3xl bg-[#111111] shadow-xl flex flex-col items-center justify-center gap-1.5 cursor-pointer border-2 border-[var(--accent)]/60"
              >
                <img src="/logo.png" alt="TagTrack" className="w-14 h-14 object-contain rounded-lg" />
                <span className="text-[10px] font-mono text-white/80 tracking-wider">LIVE SYNC</span>
              </motion.div>

              {/* Top-left floating card */}
              <motion.div
                animate={{ y: [0, -10, 0] }}
                transition={{ duration: 4.2, repeat: Infinity, ease: 'easeInOut' }}
                whileHover={{ scale: 1.06, rotate: 0, zIndex: 20 }}
                className="absolute left-8 lg:left-14 top-7 -rotate-3 sl-card p-3 w-48 text-left cursor-pointer hover:border-[var(--accent)]/60 transition-colors"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-[var(--text-primary)]">₹38,400</span>
                  <span className="px-1.5 py-0.5 rounded-full bg-[var(--status-success-bg)] text-[var(--status-success)] text-[9px] font-semibold">
                    ▲ 14.6%
                  </span>
                </div>
                <p className="text-[10px] text-[var(--text-muted)] mt-0.5">Today&apos;s sales · Owner only</p>
                <div className="h-1.5 mt-2 rounded-full bg-[var(--bg-pill-track)] overflow-hidden">
                  <div className="h-full w-4/5 rounded-full bg-[var(--accent)]" />
                </div>
              </motion.div>

              {/* Bottom-left floating card */}
              <motion.div
                animate={{ y: [0, 8, 0] }}
                transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut', delay: 0.4 }}
                whileHover={{ scale: 1.06, rotate: 0, zIndex: 20 }}
                className="absolute left-12 lg:left-24 bottom-6 rotate-2 sl-card p-3 w-40 text-left cursor-pointer hover:border-[var(--accent)]/60 transition-colors"
              >
                <p className="text-[10px] text-[var(--text-muted)]">Tracked Stock</p>
                <div className="flex items-end justify-between mt-0.5">
                  <span className="font-display font-bold text-xl leading-none">1,248</span>
                  <span className="text-[9px] font-semibold text-[var(--accent)]">QR Ready</span>
                </div>
              </motion.div>

              {/* Top-right floating mini bar chart */}
              <motion.div
                animate={{ y: [0, -8, 0] }}
                transition={{ duration: 4.8, repeat: Infinity, ease: 'easeInOut', delay: 0.2 }}
                whileHover={{ scale: 1.06, rotate: 0, zIndex: 20 }}
                className="absolute right-8 lg:right-14 top-6 rotate-2 sl-card p-3 w-44 text-left cursor-pointer hover:border-[var(--accent)]/60 transition-colors"
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[10px] font-semibold text-[var(--text-primary)]">Weekly Sales</span>
                  <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-[var(--accent-soft)] text-[var(--accent)] font-semibold">
                    Live
                  </span>
                </div>
                <div className="flex items-end gap-1.5 h-10">
                  {[40, 62, 50, 88, 72].map((h, idx) => (
                    <motion.div
                      key={idx}
                      initial={{ height: '20%' }}
                      animate={{ height: `${h}%` }}
                      transition={{ duration: 1.2, delay: idx * 0.1 }}
                      className={cn(
                        'flex-1 rounded-t-sm',
                        idx === 3 ? 'bg-[var(--accent)]' : 'bg-[#111111]/80'
                      )}
                    />
                  ))}
                </div>
              </motion.div>

              {/* Bottom-right floating card */}
              <motion.div
                animate={{ y: [0, 9, 0] }}
                transition={{ duration: 4.4, repeat: Infinity, ease: 'easeInOut', delay: 0.6 }}
                whileHover={{ scale: 1.06, rotate: 0, zIndex: 20 }}
                className="absolute right-10 lg:right-20 bottom-6 -rotate-2 sl-card p-3 w-48 text-left cursor-pointer hover:border-[var(--accent)]/60 transition-colors"
              >
                <div className="flex items-center gap-2">
                  <span className="w-7 h-7 rounded-full bg-[var(--accent-soft)] text-[var(--accent)] flex items-center justify-center shrink-0">
                    <Mail className="w-3.5 h-3.5" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-[10px] font-semibold text-[var(--text-primary)] truncate">BILL-0042.pdf</p>
                    <p className="text-[9px] text-[var(--status-success)] font-medium">Emailed to customer</p>
                  </div>
                </div>
              </motion.div>
            </div>

            {/* Phone Compact Grid (zero overlap) */}
            <div className="md:hidden grid grid-cols-2 gap-2.5">
              <div className="sl-card p-3 text-left">
                <p className="text-[10px] text-[var(--text-muted)]">Tracked Stock</p>
                <p className="font-display font-bold text-xl mt-0.5">1,248</p>
                <p className="text-[10px] text-[var(--status-success)] font-medium">QR per piece</p>
              </div>
              <div className="sl-card p-3 text-left border-[var(--accent)]/40 bg-[var(--accent-soft)]">
                <p className="text-[10px] text-[var(--text-secondary)]">Today&apos;s Sales</p>
                <p className="font-display font-bold text-xl mt-0.5">₹38,400</p>
                <p className="text-[10px] text-[var(--accent)] font-medium">Owner only</p>
              </div>
              <div className="col-span-2 sl-card p-3 flex items-center justify-between text-left">
                <div className="min-w-0">
                  <p className="text-[10px] text-[var(--text-muted)]">Last AI Scan · 96% match</p>
                  <p className="text-xs font-semibold truncate">Sony WH-1000XM5 Headphones</p>
                </div>
                <span className="w-8 h-8 rounded-full bg-[var(--accent)] text-white flex items-center justify-center shrink-0">
                  <QrCode className="w-4 h-4" />
                </span>
              </div>
            </div>
          </div>

          {/* Infinite Moving Ticker Strip */}
          <div className="mt-6 tt-marquee overflow-hidden rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] py-3 shadow-sm">
            <div className="tt-marquee-track gap-8 pr-8">
              {[...tickerItems, ...tickerItems].map(({ icon: Icon, label }, idx) => (
                <span
                  key={`${label}-${idx}`}
                  className="inline-flex items-center gap-2 text-xs sm:text-sm font-medium text-[var(--text-secondary)] whitespace-nowrap"
                >
                  <Icon className="w-4 h-4 text-[var(--accent)]" />
                  {label}
                </span>
              ))}
            </div>
          </div>
        </section>

        {/* Animated Statement Band */}
        <section className="py-12 sm:py-16 relative text-center overflow-hidden">
          <div className="relative max-w-2xl mx-auto px-2 py-4">
            <motion.span
              animate={{ y: [0, -6, 0] }}
              transition={{ duration: 3.6, repeat: Infinity, ease: 'easeInOut' }}
              className="hidden sm:inline-flex items-center gap-1.5 absolute -left-8 lg:-left-16 top-0 px-3 py-1.5 rounded-full bg-[var(--accent)] text-white text-xs font-semibold shadow-sm -rotate-6"
            >
              <Sparkles className="w-3.5 h-3.5" />
              Smart Inventory
            </motion.span>
            <motion.div
              animate={{ y: [0, 7, 0] }}
              transition={{ duration: 4.2, repeat: Infinity, ease: 'easeInOut', delay: 0.3 }}
              className="hidden sm:flex items-center justify-center absolute -right-4 lg:-right-14 -top-2 w-11 h-11 rounded-2xl bg-[#111111] text-white shadow-md rotate-12"
            >
              <Check className="w-5 h-5 text-[var(--accent)]" />
            </motion.div>
            <motion.div
              animate={{ y: [0, -5, 0] }}
              transition={{ duration: 4.6, repeat: Infinity, ease: 'easeInOut', delay: 0.5 }}
              className="hidden sm:flex flex-col items-start absolute -right-10 lg:-right-20 bottom-2 px-3 py-2 rounded-xl bg-white border border-[var(--border-subtle)] shadow-sm text-[11px] font-medium rotate-3"
            >
              <span className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-[var(--status-success)]" /> Stock
              </span>
              <span className="flex items-center gap-1.5 mt-0.5">
                <span className="w-2 h-2 rounded-full bg-[var(--accent)]" /> Sales
              </span>
            </motion.div>

            <h2 className="font-display text-3xl sm:text-5xl font-bold leading-[1.08] tracking-tight text-[var(--text-primary)]">
              Connecting Your Shop Stock to Smarter Growth
            </h2>
          </div>
        </section>

        {/* Compact Features Showcase */}
        <section id="features" className="py-10 sm:py-14 border-t border-[var(--border-subtle)] space-y-8">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
            <div className="md:col-span-7 space-y-2">
              <Eyebrow>Core Features</Eyebrow>
              <h2 className="font-display text-3xl sm:text-4xl font-bold leading-tight">
                Smarter tools for everyday shops
              </h2>
            </div>
            <p className="md:col-span-5 text-sm text-[var(--text-secondary)] leading-relaxed">
              Everything you need to add stock fast, bill cleanly, prevent losses, and keep profits private — packed into one simple screen.
            </p>
          </div>

          {/* 3 Animated Preview Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {featuredShowcase.map(({ id, icon: Icon, title, desc, preview }, idx) => (
              <motion.div
                key={id}
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.25 }}
                transition={{ duration: 0.4, delay: idx * 0.08 }}
                className="group sl-card p-5 flex flex-col gap-3.5 transition-all duration-300 hover:-translate-y-1.5 hover:border-[var(--accent)]/50 hover:shadow-lg cursor-default"
              >
                <div className="w-9 h-9 rounded-xl bg-[var(--bg-pill-track)] border border-[var(--border-subtle)] flex items-center justify-center text-[var(--text-primary)] transition-all duration-300 group-hover:bg-[var(--accent)] group-hover:text-white group-hover:border-transparent group-hover:rotate-6">
                  <Icon className="w-4 h-4" />
                </div>
                <div className="space-y-1">
                  <h3 className="font-display font-bold text-lg leading-snug">{title}</h3>
                  <p className="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed">{desc}</p>
                </div>
                <div className="mt-auto pt-1">{preview}</div>
              </motion.div>
            ))}
          </div>

          {/* Compact 3-Column Bento Grid of Remaining Features */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {compactFeatures.map(({ icon: Icon, tag, title, desc }, idx) => (
              <motion.div
                key={title}
                initial={{ opacity: 0, y: 14 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.35, delay: idx * 0.05 }}
                whileHover={{ y: -4 }}
                className="group sl-card p-4 flex items-start gap-3.5 transition-colors duration-250 hover:border-[var(--accent)]/50 cursor-default"
              >
                <div className="w-10 h-10 rounded-xl bg-[var(--bg-pill-track)] border border-[var(--border-subtle)] flex items-center justify-center text-[var(--accent)] shrink-0 transition-all duration-300 group-hover:bg-[var(--accent)] group-hover:text-white group-hover:scale-105 group-hover:-rotate-3">
                  <Icon className="w-4 h-4" />
                </div>
                <div className="min-w-0 space-y-1">
                  <span className="text-[10px] font-semibold uppercase tracking-wide text-[var(--accent)]">
                    {tag}
                  </span>
                  <h3 className="font-display font-bold text-sm sm:text-[15px] leading-snug text-[var(--text-primary)]">
                    {title}
                  </h3>
                  <p className="text-xs text-[var(--text-secondary)] leading-relaxed">{desc}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </section>

        {/* Interactive 3-Step Expanding Accordion */}
        <section id="how-it-works" className="py-12 sm:py-16 border-t border-[var(--border-subtle)]">
          <div className="text-center max-w-2xl mx-auto space-y-3 mb-8">
            <h2 className="font-display text-3xl sm:text-5xl font-bold leading-tight">
              Three simple steps to get started
            </h2>
            <p className="text-sm text-[var(--text-secondary)]">
              Tap any step below to see how your shop goes from shelf to customer bill in minutes.
            </p>
            <motion.button
              type="button"
              onClick={() => setActiveStep((prev) => (prev % 3) + 1)}
              animate={{ y: [0, 4, 0] }}
              transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
              aria-label="Next step"
              className="mx-auto w-11 h-7 rounded-full bg-[var(--accent)] text-white inline-flex items-center justify-center shadow-sm cursor-pointer hover:opacity-90"
            >
              <ArrowDown className="w-3.5 h-3.5" />
            </motion.button>
          </div>

          {/* Desktop / Tablet Expanding Pillars */}
          <div className="hidden md:flex items-stretch gap-3 h-[260px]">
            {onboardingSteps.map((step) => {
              const isOpen = activeStep === step.num;
              return (
                <motion.button
                  key={step.num}
                  type="button"
                  layout
                  onClick={() => setActiveStep(step.num)}
                  onMouseEnter={() => setActiveStep(step.num)}
                  transition={{ type: 'spring', stiffness: 260, damping: 28 }}
                  className={cn(
                    'relative rounded-3xl overflow-hidden text-left cursor-pointer border transition-colors flex flex-col justify-between p-5',
                    isOpen
                      ? 'flex-[4] bg-[#111111] text-white border-[#111111] shadow-xl'
                      : 'flex-1 bg-[var(--bg-surface)] text-[var(--text-primary)] border-[var(--border-subtle)] hover:border-[var(--accent)]/50'
                  )}
                >
                  {isOpen ? (
                    <AnimatePresence mode="wait">
                      <motion.div
                        key={step.num}
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -6 }}
                        transition={{ duration: 0.25 }}
                        className="h-full flex flex-col justify-between"
                      >
                        <div className="flex items-start justify-between gap-4">
                          <div className="space-y-2 max-w-md">
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/10 text-[10px] font-semibold text-[var(--accent)]">
                              {step.badge}
                            </span>
                            <h3 className="font-display font-bold text-2xl leading-snug">
                              {step.title}
                            </h3>
                            <p className="text-xs sm:text-sm text-white/75 leading-relaxed">
                              {step.desc}
                            </p>
                          </div>
                          <div className="shrink-0 w-44 rounded-2xl bg-white text-[var(--text-primary)] p-3.5 shadow-lg space-y-1.5">
                            <p className="text-[10px] font-semibold uppercase tracking-wide text-[var(--accent)]">
                              Live Preview
                            </p>
                            <p className="font-display font-bold text-xl">{step.stat}</p>
                            <p className="text-[10px] text-[var(--text-secondary)]">{step.sub}</p>
                            <p className="text-[9px] font-mono text-[var(--text-muted)] pt-1 border-t border-[var(--border-subtle)]">
                              {step.accent}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2.5">
                          <span className="w-7 h-7 rounded-lg bg-[var(--accent)] text-white text-xs font-bold flex items-center justify-center">
                            {step.num}
                          </span>
                          <span className="text-xs text-white/70">Active step</span>
                        </div>
                      </motion.div>
                    </AnimatePresence>
                  ) : (
                    <div className="h-full flex flex-col justify-between items-center">
                      <span className="w-2 h-2 rounded-full bg-[var(--border-strong)]" />
                      <span className="w-8 h-8 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-xs font-bold flex items-center justify-center">
                        {step.num}
                      </span>
                    </div>
                  )}
                </motion.button>
              );
            })}
          </div>

          {/* Mobile Compact Accordion */}
          <div className="md:hidden space-y-2.5">
            {onboardingSteps.map((step) => {
              const isOpen = activeStep === step.num;
              return (
                <button
                  key={step.num}
                  type="button"
                  onClick={() => setActiveStep(step.num)}
                  className={cn(
                    'w-full text-left rounded-2xl border p-4 transition-all cursor-pointer',
                    isOpen
                      ? 'bg-[#111111] text-white border-[#111111]'
                      : 'bg-[var(--bg-surface)] text-[var(--text-primary)] border-[var(--border-subtle)]'
                  )}
                >
                  <div className="flex items-center gap-3">
                    <span
                      className={cn(
                        'w-7 h-7 rounded-lg text-xs font-bold flex items-center justify-center shrink-0',
                        isOpen ? 'bg-[var(--accent)] text-white' : 'bg-[var(--bg-pill-track)] text-[var(--text-primary)]'
                      )}
                    >
                      {step.num}
                    </span>
                    <span className="font-display font-bold text-sm leading-snug">{step.title}</span>
                  </div>
                  {isOpen && (
                    <div className="mt-3 pt-3 border-t border-white/15 space-y-2">
                      <p className="text-xs text-white/75 leading-relaxed">{step.desc}</p>
                      <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-white/10 text-[10px] font-mono text-[var(--accent)]">
                        {step.stat} · {step.accent}
                      </div>
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </section>

        {/* Compact Admin vs Staff */}
        <section id="roles" className="py-10 sm:py-12 border-t border-[var(--border-subtle)]">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Card hover className="p-5 space-y-3 border-[var(--accent)]/40">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-[var(--accent)] text-white flex items-center justify-center shrink-0">
                  <Store className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-display font-bold text-base">Admin (Shop Owner)</h3>
                  <p className="text-[11px] text-[var(--text-muted)]">Full control · Signs up with Email OTP</p>
                </div>
              </div>
              <ul className="space-y-1.5">
                {adminPermissions.map((item) => (
                  <li key={item} className="flex items-center gap-2 text-xs sm:text-sm text-[var(--text-secondary)]">
                    <Check className="w-3.5 h-3.5 text-[var(--status-success)] shrink-0" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </Card>

            <Card hover className="p-5 space-y-3">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-[#111111] text-white flex items-center justify-center shrink-0">
                  <Users className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-display font-bold text-base">Staff (Seller / Cashier)</h3>
                  <p className="text-[11px] text-[var(--text-muted)]">Billing only · Created by Admin</p>
                </div>
              </div>
              <ul className="space-y-1.5">
                {staffPermissions.map((item, idx) => (
                  <li key={item} className="flex items-center gap-2 text-xs sm:text-sm text-[var(--text-secondary)]">
                    {idx === staffPermissions.length - 1 ? (
                      <Lock className="w-3.5 h-3.5 text-[var(--accent)] shrink-0" />
                    ) : (
                      <Check className="w-3.5 h-3.5 text-[var(--status-success)] shrink-0" />
                    )}
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </Card>
          </div>

          <div className="flex flex-wrap justify-center gap-2 mt-6">
            {shopTypes.map((type) => (
              <span
                key={type}
                className="px-3.5 py-1.5 rounded-full text-xs font-medium bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:border-[var(--accent)] hover:text-[var(--text-primary)] transition-colors cursor-default"
              >
                {type}
              </span>
            ))}
          </div>
        </section>

        {/* Final Call to Action */}
        <section className="my-10 sm:my-14">
          <div className="sl-panel p-7 sm:p-10 text-center space-y-4">
            <div className="flex justify-center">
              <Eyebrow>Start in under 2 minutes</Eyebrow>
            </div>
            <h2 className="font-display text-2xl sm:text-4xl font-bold max-w-xl mx-auto leading-tight">
              Try TagTrack free for 14 days — no card, no risk.
            </h2>
            <div className="flex flex-wrap justify-center gap-3 pt-1">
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

      <footer className="border-t border-[var(--border-subtle)] py-6 px-4 sm:px-6 text-center text-xs text-[var(--text-muted)]">
        TagTrack © {new Date().getFullYear()} · Simple AI Inventory &amp; Billing for Local Businesses
      </footer>
    </div>
  );
}
