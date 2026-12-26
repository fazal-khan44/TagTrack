import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Check, Mail, Store, Users } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { api } from '../lib/api.js';
import { cn } from '../lib/utils.js';
import { Button } from '../components/ui/Button.jsx';
import { Input } from '../components/ui/Input.jsx';
import { Eyebrow } from '../components/ui/Card.jsx';

function getPasswordChecks(pw = '') {
  return [
    { label: '8+ characters', ok: pw.length >= 8 },
    { label: 'Uppercase (A-Z)', ok: /[A-Z]/.test(pw) },
    { label: 'Lowercase (a-z)', ok: /[a-z]/.test(pw) },
    { label: 'Number (0-9)', ok: /[0-9]/.test(pw) },
    { label: 'Special (@#$!)', ok: /[^A-Za-z0-9]/.test(pw) },
  ];
}

export function PasswordStrengthChecklist({ password }) {
  const checks = getPasswordChecks(password);
  return (
    <div className="flex flex-wrap gap-1.5 pt-1">
      {checks.map((c) => (
        <span
          key={c.label}
          className={cn(
            'inline-flex items-center gap-1 text-[10px] font-medium px-2 py-0.5 rounded-full border transition-colors',
            c.ok
              ? 'bg-[var(--status-success-bg)] text-[var(--status-success)] border-transparent'
              : 'bg-[var(--bg-pill-track)] text-[var(--text-muted)] border-[var(--border-subtle)]'
          )}
        >
          {c.ok && <Check className="w-2.5 h-2.5" />}
          {c.label}
        </span>
      ))}
    </div>
  );
}

export function AuthPage({ mode = 'login' }) {
  const isSignup = mode === 'signup';
  const navigate = useNavigate();
  const { login, signup } = useAuth();

  // Separate login portals: ADMIN (shop owner) vs STAFF (cashier/seller)
  const [loginRole, setLoginRole] = useState('ADMIN');
  const [forgotMode, setForgotMode] = useState(false);

  const [form, setForm] = useState({
    shopName: '',
    businessType: '',
    gstNumber: '',
    shopAddress: '',
    city: '',
    taxPercent: '0',
    currency: 'INR',
    name: '',
    email: '',
    otp: '',
    phone: '',
    password: '',
  });
  const [otpSent, setOtpSent] = useState(false);
  const [otpSending, setOtpSending] = useState(false);
  const [otpMsg, setOtpMsg] = useState('');
  const [error, setError] = useState('');
  const [suggestForgot, setSuggestForgot] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const openForgotPassword = () => {
    setForgotMode(true);
    setSuggestForgot(false);
    setError('');
    setOtpMsg('');
    setOtpSent(false);
    setFieldErrors({});
    setForm((prev) => ({ ...prev, otp: '', password: '' }));
  };

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
    setFieldErrors((prev) => ({ ...prev, [e.target.name]: undefined }));
    setError('');
    setSuggestForgot(false);
  };

  const handleSendOtp = async () => {
    if (!form.email.trim()) {
      setError('Enter your email address first.');
      return;
    }
    setOtpSending(true);
    setError('');
    setOtpMsg('');
    try {
      const res = await api.post('/auth/send-otp', {
        email: form.email.trim(),
        purpose: forgotMode ? 'PASSWORD_RESET' : 'SIGNUP',
      });
      setOtpSent(true);
      setOtpMsg(
        res.devOtp
          ? `OTP generated (dev mode): ${res.devOtp}`
          : res.message || `6-digit OTP sent to ${form.email}`
      );
    } catch (err) {
      setError(err.message);
    } finally {
      setOtpSending(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    setFieldErrors({});

    try {
      if (forgotMode && !isSignup) {
        const res = await api.post('/auth/reset-password', {
          email: form.email.trim(),
          otp: form.otp.trim(),
          newPassword: form.password,
          expectedRole: loginRole,
        });
        setForgotMode(false);
        setOtpSent(false);
        setForm((prev) => ({ ...prev, otp: '', password: '' }));
        setOtpMsg(res.message || 'Password reset successfully. Please sign in.');
        return;
      }

      const data = isSignup
        ? await signup({ ...form, taxPercent: Number(form.taxPercent) || 0 })
        : await login({
            email: form.email,
            password: form.password,
            expectedRole: loginRole,
          });
      const target =
        data.user?.role === 'SUPER_ADMIN'
          ? '/super-admin'
          : data.user?.role === 'STAFF'
          ? '/sell'
          : '/dashboard';
      navigate(target, { replace: true });
    } catch (err) {
      const msg = err.message || 'Authentication failed';
      setError(msg);
      if (!isSignup && !forgotMode && /invalid|incorrect|wrong|password|credential/i.test(msg)) {
        setSuggestForgot(true);
      }
      if (err.details) setFieldErrors(err.details);
    } finally {
      setSubmitting(false);
    }
  };

  const isPasswordStrong = getPasswordChecks(form.password).every((c) => c.ok);
  const showOtpFields = isSignup || forgotMode;

  return (
    <div className="min-h-screen flex flex-col">
      <header className="h-16 px-4 sm:px-6 flex items-center justify-between border-b border-[var(--border-subtle)]">
        <Link to="/" className="flex items-center gap-2.5">
          <img
            src="/logo.png"
            alt="TagTrack logo"
            className="w-11 h-11 object-contain shrink-0 rounded-lg"
          />
          <span className="font-display font-bold text-xl tracking-tight">TagTrack</span>
        </Link>
      </header>

      <main className="flex-1 flex items-center justify-center p-4 sm:p-6">
        <div className="w-full max-w-md sl-panel p-6 sm:p-8 space-y-6">
          <div className="space-y-2">
            <Eyebrow>
              {isSignup
                ? 'Admin / Shop Registration Only'
                : forgotMode
                ? 'Password Recovery'
                : 'Sign In Portal'}
            </Eyebrow>
            <h1 className="font-display text-2xl sm:text-3xl font-bold">
              {isSignup
                ? 'Create your shop'
                : forgotMode
                ? loginRole === 'STAFF'
                  ? 'Reset Staff Password'
                  : 'Reset Admin Password'
                : loginRole === 'STAFF'
                ? 'Staff Login'
                : 'Admin / Shop Login'}
            </h1>
            <p className="text-sm text-[var(--text-secondary)]">
              {isSignup
                ? 'Verify your email with OTP to start your 14-day free trial. Staff cannot sign up here.'
                : forgotMode
                ? 'Enter your registered email to receive a 6-digit OTP and set a new strong password.'
                : loginRole === 'STAFF'
                ? 'Use the email & password created by your shop admin.'
                : 'Manage your shop inventory, billing, staff & reports.'}
            </p>
          </div>

          {/* Separate Login Portal Tabs */}
          {!isSignup && (
            <div className="grid grid-cols-2 gap-2 p-1 rounded-full bg-[var(--bg-pill-track)] border border-[var(--border-subtle)]">
              {[
                { id: 'ADMIN', label: 'Admin / Shop', icon: Store },
                { id: 'STAFF', label: 'Staff Login', icon: Users },
              ].map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    setLoginRole(id);
                    setError('');
                    setSuggestForgot(false);
                    setOtpMsg('');
                    setOtpSent(false);
                    setFieldErrors({});
                  }}
                  className={cn(
                    'min-h-[42px] rounded-full text-xs sm:text-sm font-medium inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer',
                    loginRole === id
                      ? 'bg-[var(--bg-pill-active)] text-white'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  )}
                >
                  <Icon className="w-4 h-4" />
                  {label}
                </button>
              ))}
            </div>
          )}

          {error && (
            <div className="p-3 rounded-[var(--radius-input)] bg-[var(--status-danger-bg)] text-[var(--status-danger)] text-xs font-medium space-y-2">
              <p>{error}</p>
              {suggestForgot && !isSignup && !forgotMode && (
                <div className="pt-2 border-t border-[var(--status-danger)]/20 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[var(--text-primary)] font-normal">
                    Forgot your password? Reset it with an email OTP.
                  </span>
                  <button
                    type="button"
                    onClick={openForgotPassword}
                    className="font-semibold text-[var(--accent)] hover:underline cursor-pointer"
                  >
                    Forgot password?
                  </button>
                </div>
              )}
            </div>
          )}
          {otpMsg && (
            <div className="p-3 rounded-[var(--radius-input)] bg-[var(--status-success-bg)] text-[var(--status-success)] text-xs font-medium">
              {otpMsg}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {isSignup && (
              <>
                <Input
                  label="Shop name *"
                  name="shopName"
                  placeholder="e.g. Apex Electronics"
                  value={form.shopName}
                  onChange={handleChange}
                  error={fieldErrors.shopName?.[0]}
                  required
                />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <Input
                    label="Business type *"
                    name="businessType"
                    placeholder="e.g. Auto Parts, Grocery"
                    value={form.businessType}
                    onChange={handleChange}
                    required
                  />
                  <Input
                    label="City *"
                    name="city"
                    placeholder="e.g. Mumbai"
                    value={form.city}
                    onChange={handleChange}
                    required
                  />
                </div>
                <Input
                  label="Shop address *"
                  name="shopAddress"
                  placeholder="Full shop address"
                  value={form.shopAddress}
                  onChange={handleChange}
                  required
                />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <Input
                    label="GST / Tax number (optional)"
                    name="gstNumber"
                    placeholder="e.g. 27ABCDE1234F1Z5"
                    value={form.gstNumber}
                    onChange={handleChange}
                  />
                  <Input
                    label="Default Tax / GST (%)"
                    name="taxPercent"
                    type="number"
                    min="0"
                    max="100"
                    step="0.01"
                    value={form.taxPercent}
                    onChange={handleChange}
                  />
                </div>
                <Input
                  label="Admin full name *"
                  name="name"
                  placeholder="e.g. Fazal Khan"
                  value={form.name}
                  onChange={handleChange}
                  error={fieldErrors.name?.[0]}
                  required
                />
              </>
            )}

            <div className={showOtpFields ? 'flex items-end gap-2' : ''}>
              <div className="flex-1">
                <Input
                  label="Email address"
                  name="email"
                  type="email"
                  placeholder="you@yourshop.com"
                  value={form.email}
                  onChange={handleChange}
                  error={fieldErrors.email?.[0]}
                  required
                />
              </div>
              {showOtpFields && (
                <Button
                  type="button"
                  variant="secondary"
                  loading={otpSending}
                  onClick={handleSendOtp}
                  className="shrink-0"
                >
                  <Mail className="w-4 h-4" />
                  {otpSent ? 'Resend' : 'Send OTP'}
                </Button>
              )}
            </div>

            {showOtpFields && (
              <Input
                label="Email Verification OTP (6 digits)"
                name="otp"
                inputMode="numeric"
                maxLength={6}
                placeholder="Enter 6-digit OTP from email"
                value={form.otp}
                onChange={handleChange}
                error={fieldErrors.otp?.[0]}
                required
              />
            )}

            {isSignup && (
              <Input
                label="Phone number (optional)"
                name="phone"
                type="tel"
                placeholder="+91 98765 43210"
                value={form.phone}
                onChange={handleChange}
                error={fieldErrors.phone?.[0]}
              />
            )}

            <div>
              <Input
                label={forgotMode && !isSignup ? 'New password' : 'Password'}
                name="password"
                type="password"
                placeholder={
                  showOtpFields ? 'Create a strong password' : 'Enter your password'
                }
                value={form.password}
                onChange={handleChange}
                error={fieldErrors.password?.[0] || fieldErrors.newPassword?.[0]}
                required
              />
              {showOtpFields && <PasswordStrengthChecklist password={form.password} />}
              {!isSignup && !forgotMode && (
                <div className="flex justify-end pt-1.5">
                  <button
                    type="button"
                    onClick={openForgotPassword}
                    className="text-xs font-medium text-[var(--accent)] hover:underline cursor-pointer"
                  >
                    Forgot password?
                  </button>
                </div>
              )}
            </div>

            <Button
              type="submit"
              loading={submitting}
              disabled={showOtpFields && !isPasswordStrong}
              className="w-full"
              size="lg"
            >
              {isSignup
                ? 'Verify & Create Shop'
                : forgotMode
                ? 'Verify OTP & Reset Password'
                : loginRole === 'STAFF'
                ? 'Sign in as Staff'
                : 'Sign in as Admin'}
            </Button>
          </form>

          <p className="text-center text-xs text-[var(--text-secondary)]">
            {isSignup ? (
              <>
                Already registered (or Staff)?{' '}
                <Link to="/login" className="font-semibold text-[var(--accent)] hover:underline">
                  Sign in
                </Link>
              </>
            ) : forgotMode ? (
              <button
                type="button"
                onClick={() => {
                  setForgotMode(false);
                  setError('');
                  setOtpMsg('');
                  setOtpSent(false);
                  setFieldErrors({});
                  setForm((prev) => ({ ...prev, otp: '', password: '' }));
                }}
                className="font-semibold text-[var(--accent)] hover:underline cursor-pointer"
              >
                Back to {loginRole === 'STAFF' ? 'Staff' : 'Admin / Shop'} Login
              </button>
            ) : loginRole === 'ADMIN' ? (
              <>
                New shop owner?{' '}
                <Link to="/signup" className="font-semibold text-[var(--accent)] hover:underline">
                  Register your shop
                </Link>
              </>
            ) : (
              <span>Staff accounts are created by your Shop Admin.</span>
            )}
          </p>
        </div>
      </main>
    </div>
  );
}
