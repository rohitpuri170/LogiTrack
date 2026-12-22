import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import { LogOut } from 'lucide-react';
import { toast } from 'sonner';
import PageHeader from '../../components/common/PageHeader';
import Field from '../../components/common/Field';
import StatusBadge from '../../components/common/StatusBadge';
import { useAuth } from '../../context/AuthContext';
import { authService } from '../../services/authService';
import { getErrorMessage, getFieldErrors } from '../../utils/errors';
import { formatDate } from '../../utils/format';
import { getPreferences, savePreferences } from '../../utils/preferences';

function ProfileForm() {
  const { user, refreshUser } = useAuth();
  const { register, handleSubmit, setError, formState: { errors, isSubmitting, isDirty } } = useForm({ defaultValues: { fullName: user.fullName || '' } });
  const onSubmit = async ({ fullName }) => {
    try {
      await authService.updateProfile(fullName.trim());
      await refreshUser();
      toast.success('Profile updated');
    } catch (err) {
      const fe = getFieldErrors(err);
      if (fe.fullName) setError('fullName', { message: fe.fullName }); else toast.error(getErrorMessage(err));
    }
  };
  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
      <Field label="Full name" htmlFor="fullName" error={errors.fullName?.message}>
        <input id="fullName" className={`input ${errors.fullName ? 'input-error' : ''}`} {...register('fullName', { required: 'Full name is required', maxLength: { value: 100, message: 'Max 100 characters' } })} />
      </Field>
      <Field label="Email" htmlFor="email"><input id="email" className="input" value={user.email} disabled readOnly /></Field>
      <button type="submit" className="btn btn-primary" disabled={isSubmitting || !isDirty}>{isSubmitting ? 'Saving…' : 'Save profile'}</button>
    </form>
  );
}

function PasswordForm() {
  const { register, handleSubmit, getValues, reset, setError, formState: { errors, isSubmitting } } = useForm({ defaultValues: { currentPassword: '', newPassword: '', confirm: '' } });
  const onSubmit = async ({ currentPassword, newPassword }) => {
    try {
      await authService.changePassword(currentPassword, newPassword);
      toast.success('Password updated');
      reset();
    } catch (err) {
      const fe = getFieldErrors(err);
      if (fe.newPassword) setError('newPassword', { message: fe.newPassword });
      else setError('currentPassword', { message: getErrorMessage(err) });
    }
  };
  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
      <Field label="Current password" htmlFor="currentPassword" error={errors.currentPassword?.message}>
        <input id="currentPassword" type="password" autoComplete="current-password" className={`input ${errors.currentPassword ? 'input-error' : ''}`} {...register('currentPassword', { required: 'Current password is required' })} />
      </Field>
      <Field label="New password" htmlFor="newPassword" error={errors.newPassword?.message} hint="At least 8 characters">
        <input id="newPassword" type="password" autoComplete="new-password" className={`input ${errors.newPassword ? 'input-error' : ''}`} {...register('newPassword', { required: 'New password is required', minLength: { value: 8, message: 'Password must be at least 8 characters' }, maxLength: { value: 72, message: 'Max 72 characters' } })} />
      </Field>
      <Field label="Confirm new password" htmlFor="confirm" error={errors.confirm?.message}>
        <input id="confirm" type="password" autoComplete="new-password" className={`input ${errors.confirm ? 'input-error' : ''}`} {...register('confirm', { required: 'Please confirm the new password', validate: (v) => v === getValues('newPassword') || 'Passwords do not match' })} />
      </Field>
      <button type="submit" className="btn btn-primary" disabled={isSubmitting}>{isSubmitting ? 'Updating…' : 'Change password'}</button>
    </form>
  );
}

export default function ProfilePage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [pageSize, setPageSize] = useState(getPreferences().pageSize);

  const changePageSize = (value) => {
    setPageSize(value);
    savePreferences({ pageSize: value });
    toast.success('Preference saved. It applies the next time a list is opened.');
  };

  return (
    <>
      <PageHeader title="Profile & settings" subtitle="Your account and application preferences." />
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="card p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900">Account</h2>
            <StatusBadge status={user.role} />
          </div>
          <ProfileForm />
        </section>
        <section className="card p-5">
          <h2 className="mb-4 text-sm font-semibold text-slate-900">Change password</h2>
          <PasswordForm />
        </section>
        <section className="card p-5">
          <h2 className="mb-4 text-sm font-semibold text-slate-900">Application settings</h2>
          <Field label="Rows per page" htmlFor="pageSize" hint="Applies to tables across the app">
            <select id="pageSize" className="input sm:w-40" value={pageSize} onChange={(e) => changePageSize(Number(e.target.value))}>
              {[10, 20, 50].map((n) => <option key={n} value={n}>{n}</option>)}
            </select>
          </Field>
        </section>
        <section className="card p-5">
          <h2 className="mb-2 text-sm font-semibold text-slate-900">Session</h2>
          <p className="mb-4 text-sm text-slate-500">Signed in as {user.email}.</p>
          <button type="button" className="btn btn-secondary" onClick={() => { logout(); navigate('/login', { replace: true }); }}><LogOut className="h-4 w-4" /> Sign out</button>
        </section>
      </div>
    </>
  );
}
