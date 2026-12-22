import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import Field from '../../components/common/Field';
import AuthShell from './AuthShell';
import { authService } from '../../services/authService';
import { getErrorMessage, getFieldErrors } from '../../utils/errors';

export default function RegisterPage() {
  const navigate = useNavigate();
  const [serverError, setServerError] = useState(null);
  const { register, handleSubmit, getValues, setError, formState: { errors, isSubmitting } } = useForm({
    defaultValues: { fullName: '', email: '', password: '', confirm: '' },
  });

  const onSubmit = async ({ fullName, email, password }) => {
    setServerError(null);
    try {
      await authService.register({ fullName: fullName.trim(), email: email.trim(), password });
      toast.success('Account created. You can sign in now.');
      navigate('/login', { replace: true });
    } catch (err) {
      const fieldErrors = getFieldErrors(err);
      Object.entries(fieldErrors).forEach(([name, message]) => setError(name, { type: 'server', message }));
      setServerError(Object.keys(fieldErrors).length ? null : getErrorMessage(err));
    }
  };

  return (
    <AuthShell
      title="Create your account"
      subtitle="Customers can follow their shipments and notifications."
      footer={<p>Already registered? <Link to="/login" className="font-medium text-indigo-600 hover:underline">Sign in</Link></p>}
    >
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
        {serverError && <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">{serverError}</p>}
        <Field label="Full name" htmlFor="fullName" error={errors.fullName?.message}>
          <input id="fullName" autoComplete="name" className={`input ${errors.fullName ? 'input-error' : ''}`}
            {...register('fullName', { required: 'Full name is required', maxLength: { value: 100, message: 'Max 100 characters' } })} />
        </Field>
        <Field label="Email" htmlFor="email" error={errors.email?.message}>
          <input id="email" type="email" autoComplete="email" className={`input ${errors.email ? 'input-error' : ''}`}
            {...register('email', { required: 'Email is required', pattern: { value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, message: 'Enter a valid email address' } })} />
        </Field>
        <Field label="Password" htmlFor="password" error={errors.password?.message} hint="At least 8 characters">
          <input id="password" type="password" autoComplete="new-password" className={`input ${errors.password ? 'input-error' : ''}`}
            {...register('password', { required: 'Password is required', minLength: { value: 8, message: 'Password must be at least 8 characters' }, maxLength: { value: 72, message: 'Max 72 characters' } })} />
        </Field>
        <Field label="Confirm password" htmlFor="confirm" error={errors.confirm?.message}>
          <input id="confirm" type="password" autoComplete="new-password" className={`input ${errors.confirm ? 'input-error' : ''}`}
            {...register('confirm', { required: 'Please confirm your password', validate: (v) => v === getValues('password') || 'Passwords do not match' })} />
        </Field>
        <button type="submit" className="btn btn-primary w-full" disabled={isSubmitting}>{isSubmitting ? 'Creating account…' : 'Create account'}</button>
      </form>
    </AuthShell>
  );
}
