import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Mail, Plus, UserCheck, Users, UserX } from 'lucide-react';
import { api } from '../lib/api.js';
import { formatDate } from '../lib/utils.js';
import { AppShell } from '../components/layout/AppShell.jsx';
import { Card, Eyebrow } from '../components/ui/Card.jsx';
import { Badge } from '../components/ui/Badge.jsx';
import { Button } from '../components/ui/Button.jsx';
import { Input } from '../components/ui/Input.jsx';
import { BottomSheet } from '../components/ui/BottomSheet.jsx';
import { EmptyState, ErrorState, LoadingState } from '../components/ui/States.jsx';
import { PasswordStrengthChecklist } from './AuthPage.jsx';

export function StaffPage() {
  const queryClient = useQueryClient();
  const [addOpen, setAddOpen] = useState(false);
  const [form, setForm] = useState({
    name: '',
    email: '',
    otp: '',
    phone: '',
    address: '',
    designation: 'Sales Staff',
    password: '',
  });
  const [otpSent, setOtpSent] = useState(false);
  const [otpSending, setOtpSending] = useState(false);
  const [otpMsg, setOtpMsg] = useState('');
  const [formError, setFormError] = useState('');

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['staff'],
    queryFn: () => api.get('/staff'),
  });

  const handleSendStaffOtp = async () => {
    if (!form.email.trim()) {
      setFormError('Enter staff email address first.');
      return;
    }
    setOtpSending(true);
    setFormError('');
    setOtpMsg('');
    try {
      const res = await api.post('/auth/send-otp', {
        email: form.email.trim(),
        purpose: 'STAFF_CREATE',
      });
      setOtpSent(true);
      setOtpMsg(
        res.devOtp
          ? `OTP generated (dev mode): ${res.devOtp}`
          : res.message || `6-digit OTP sent to ${form.email}`
      );
    } catch (err) {
      setFormError(err.message);
    } finally {
      setOtpSending(false);
    }
  };

  const createMutation = useMutation({
    mutationFn: (payload) => api.post('/staff', payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['staff'] });
      setAddOpen(false);
      setForm({ name: '', email: '', otp: '', phone: '', address: '', designation: 'Sales Staff', password: '' });
      setOtpSent(false);
      setOtpMsg('');
      setFormError('');
    },
    onError: (err) => setFormError(err.message),
  });

  const toggleMutation = useMutation({
    mutationFn: ({ id, isActive }) => api.patch(`/staff/${id}`, { isActive }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['staff'] }),
    onError: (err) => setFormError(err.message),
  });

  const staff = data?.staff || [];
  const quota = data?.quota || { activeCount: 0, maxUsers: 1 };

  return (
    <AppShell
      title="Staff Management"
      subtitle={`${quota.activeCount} / ${quota.maxUsers} active team seats used`}
      actions={
        <Button
          size="sm"
          onClick={() => {
            setFormError('');
            setAddOpen(true);
          }}
        >
          <Plus className="w-4 h-4" />
          Add Staff
        </Button>
      }
    >
      <div className="space-y-4">
        {formError && !addOpen && (
          <div className="p-3 rounded-[var(--radius-input)] bg-[var(--status-danger-bg)] text-[var(--status-danger)] text-xs font-medium">
            {formError}
          </div>
        )}

        {isLoading && <LoadingState label="Loading team..." />}
        {error && <ErrorState message={error.message} onRetry={refetch} />}

        {!isLoading && !error && staff.length === 0 && (
          <EmptyState
            icon={Users}
            title="No team members yet"
            description="Add staff accounts so cashiers can scan and sell products without accessing billing or settings."
            actionLabel="Add Staff"
            onAction={() => setAddOpen(true)}
          />
        )}

        {!isLoading && !error && staff.length > 0 && (
          <>
            <div className="hidden md:block sl-card overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-[var(--border-subtle)] text-xs text-[var(--text-muted)]">
                    <th className="py-3 px-4 font-medium">Name</th>
                    <th className="py-3 px-4 font-medium">Email</th>
                    <th className="py-3 px-4 font-medium">Role</th>
                    <th className="py-3 px-4 font-medium">Status</th>
                    <th className="py-3 px-4 font-medium">Joined</th>
                    <th className="py-3 px-4 font-medium text-right">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {staff.map((u) => (
                    <tr key={u.id} className="border-b border-[var(--border-subtle)] last:border-b-0">
                      <td className="py-3 px-4 font-medium">{u.name}</td>
                      <td className="py-3 px-4 text-xs text-[var(--text-secondary)]">{u.email}</td>
                      <td className="py-3 px-4">
                        <Badge tone={u.role === 'ADMIN' ? 'accent' : 'neutral'}>{u.role}</Badge>
                      </td>
                      <td className="py-3 px-4">
                        <Badge tone={u.isActive ? 'success' : 'danger'}>
                          {u.isActive ? 'Active' : 'Inactive'}
                        </Badge>
                      </td>
                      <td className="py-3 px-4 text-xs text-[var(--text-secondary)]">
                        {formatDate(u.createdAt)}
                      </td>
                      <td className="py-3 px-4 text-right">
                        {u.role !== 'ADMIN' && (
                          <Button
                            variant={u.isActive ? 'ghost' : 'secondary'}
                            size="sm"
                            loading={toggleMutation.isPending}
                            onClick={() => toggleMutation.mutate({ id: u.id, isActive: !u.isActive })}
                          >
                            {u.isActive ? (
                              <>
                                <UserX className="w-3.5 h-3.5" />
                                Deactivate
                              </>
                            ) : (
                              <>
                                <UserCheck className="w-3.5 h-3.5" />
                                Activate
                              </>
                            )}
                          </Button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="grid grid-cols-1 gap-3 md:hidden">
              {staff.map((u) => (
                <Card key={u.id} className="p-4 space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-semibold text-sm truncate">{u.name}</p>
                      <p className="text-xs text-[var(--text-muted)] truncate">{u.email}</p>
                    </div>
                    <Badge tone={u.isActive ? 'success' : 'danger'}>
                      {u.isActive ? 'Active' : 'Inactive'}
                    </Badge>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <Badge tone={u.role === 'ADMIN' ? 'accent' : 'neutral'}>{u.role}</Badge>
                    {u.role !== 'ADMIN' && (
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => toggleMutation.mutate({ id: u.id, isActive: !u.isActive })}
                      >
                        {u.isActive ? 'Deactivate' : 'Activate'}
                      </Button>
                    )}
                  </div>
                </Card>
              ))}
            </div>
          </>
        )}
      </div>

      <BottomSheet open={addOpen} onClose={() => setAddOpen(false)} title="Add Staff Member">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            createMutation.mutate(form);
          }}
          className="space-y-4"
        >
          <Eyebrow>Staff can create bills only · Email OTP verified</Eyebrow>
          {formError && (
            <div className="p-3 rounded-[var(--radius-input)] bg-[var(--status-danger-bg)] text-[var(--status-danger)] text-xs">
              {formError}
            </div>
          )}
          {otpMsg && (
            <div className="p-3 rounded-[var(--radius-input)] bg-[var(--status-success-bg)] text-[var(--status-success)] text-xs">
              {otpMsg}
            </div>
          )}
          <Input
            label="Full name"
            value={form.name}
            onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
            required
          />
          <div className="flex items-end gap-2">
            <div className="flex-1">
              <Input
                label="Email address"
                type="email"
                value={form.email}
                onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
                required
              />
            </div>
            <Button
              type="button"
              variant="secondary"
              loading={otpSending}
              onClick={handleSendStaffOtp}
              className="shrink-0"
            >
              <Mail className="w-4 h-4" />
              {otpSent ? 'Resend' : 'Send OTP'}
            </Button>
          </div>
          <Input
            label="Email Verification OTP (6 digits)"
            inputMode="numeric"
            maxLength={6}
            placeholder="Enter 6-digit OTP sent to staff email"
            value={form.otp}
            onChange={(e) => setForm((p) => ({ ...p, otp: e.target.value }))}
            required
          />
          <Input
            label="Phone number *"
            type="tel"
            placeholder="e.g. +91 98765 43210"
            value={form.phone}
            onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
            required
          />
          <Input
            label="Full address *"
            placeholder="Staff residential address"
            value={form.address}
            onChange={(e) => setForm((p) => ({ ...p, address: e.target.value }))}
            required
          />
          <Input
            label="Designation / Role title"
            placeholder="e.g. Cashier, Sales Associate"
            value={form.designation}
            onChange={(e) => setForm((p) => ({ ...p, designation: e.target.value }))}
          />
          <div>
            <Input
              label="Strong password"
              type="password"
              placeholder="Create a strong password"
              value={form.password}
              onChange={(e) => setForm((p) => ({ ...p, password: e.target.value }))}
              required
            />
            <PasswordStrengthChecklist password={form.password} />
          </div>
          <Button type="submit" loading={createMutation.isPending} className="w-full">
            Verify OTP &amp; Create Staff Account
          </Button>
        </form>
      </BottomSheet>
    </AppShell>
  );
}
