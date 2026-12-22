import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Check } from 'lucide-react';
import { api } from '../lib/api.js';
import { formatPaise, cn } from '../lib/utils.js';
import { Button } from '../components/ui/Button.jsx';
import { Card, Eyebrow } from '../components/ui/Card.jsx';
import { Badge } from '../components/ui/Badge.jsx';
import { ErrorState, LoadingState } from '../components/ui/States.jsx';

export function PricingPage() {
  const [interval, setInterval] = useState('MONTHLY');

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['public-plans'],
    queryFn: () => api.get('/plans'),
  });

  return (
    <div className="min-h-screen flex flex-col">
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
          <div className="flex items-center gap-2">
            <Link to="/login">
              <Button variant="ghost" size="sm">Log in</Button>
            </Link>
            <Link to="/signup">
              <Button size="sm">Start Free</Button>
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-6xl mx-auto w-full px-4 sm:px-6 py-12 sm:py-16">
        <div className="text-center max-w-2xl mx-auto space-y-4">
          <Eyebrow>Simple, transparent pricing</Eyebrow>
          <h1 className="font-display text-3xl sm:text-5xl font-bold">Plans that grow with your shop</h1>
          <p className="text-sm sm:text-base text-[var(--text-secondary)]">
            Start with a 14-day free trial (no card required). Save 20% with annual billing.
          </p>

          {/* Interval Toggle */}
          <div className="inline-flex items-center p-1 rounded-full bg-[var(--bg-pill-track)] border border-[var(--border-subtle)] mt-4">
            <button
              type="button"
              onClick={() => setInterval('MONTHLY')}
              className={cn(
                'min-h-[40px] px-5 rounded-full text-sm font-medium transition-colors cursor-pointer',
                interval === 'MONTHLY' ? 'bg-[var(--bg-pill-active)] text-white' : 'text-[var(--text-secondary)]'
              )}
            >
              Monthly
            </button>
            <button
              type="button"
              onClick={() => setInterval('ANNUAL')}
              className={cn(
                'min-h-[40px] px-5 rounded-full text-sm font-medium transition-colors cursor-pointer flex items-center gap-2',
                interval === 'ANNUAL' ? 'bg-[var(--bg-pill-active)] text-white' : 'text-[var(--text-secondary)]'
              )}
            >
              Annual
              <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-[var(--accent)] text-white">-20%</span>
            </button>
          </div>
        </div>

        <div className="mt-12">
          {isLoading && <LoadingState label="Loading plans..." />}
          {error && <ErrorState message={error.message} onRetry={refetch} />}
          {!isLoading && !error && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {(data?.plans || []).map((plan) => {
                const isTrial = plan.code === 'TRIAL';
                const pricePaise = interval === 'ANNUAL' ? plan.annualPricePaise : plan.monthlyPricePaise;
                return (
                  <Card
                    key={plan._id}
                    className={cn(
                      'flex flex-col gap-5',
                      plan.isHighlighted && 'border-[var(--accent)] ring-1 ring-[var(--accent)]/30'
                    )}
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <h2 className="font-display font-bold text-lg">{plan.name}</h2>
                        {plan.isHighlighted && <Badge tone="accent">Popular</Badge>}
                      </div>
                      <p className="text-xs text-[var(--text-secondary)] min-h-[34px]">{plan.description}</p>
                    </div>

                    <div>
                      <p className="font-display text-3xl font-bold">
                        {isTrial ? 'Free' : formatPaise(pricePaise, plan.currency)}
                      </p>
                      <p className="text-xs text-[var(--text-muted)] mt-1">
                        {isTrial ? '14 days · no card' : interval === 'ANNUAL' ? 'per year' : 'per month'}
                      </p>
                    </div>

                    <ul className="space-y-2.5 flex-1">
                      {(plan.features || []).map((feat) => (
                        <li key={feat} className="flex items-start gap-2 text-xs text-[var(--text-secondary)]">
                          <span className="mt-0.5 w-4 h-4 rounded-full bg-[var(--accent-soft)] text-[var(--accent)] flex items-center justify-center shrink-0">
                            <Check className="w-2.5 h-2.5" />
                          </span>
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>

                    <Link to="/signup" className="w-full">
                      <Button variant={plan.isHighlighted ? 'accent' : 'primary'} className="w-full">
                        {isTrial ? 'Start Free Trial' : `Choose ${plan.name}`}
                      </Button>
                    </Link>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
