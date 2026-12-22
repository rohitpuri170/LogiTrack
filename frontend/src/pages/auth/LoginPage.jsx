import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import Field from '../../components/common/Field';
import AuthShell from './AuthShell';
import { homePathFor, useAuth } from '../../context/AuthContext';
import { getErrorMessage } from '../../utils/errors';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [serverError, setServerError] = useState(null);
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({ defaultValues: { email: '', password: '' } });

  const onSubmit = async ({ email, password }) => {
    setServerError(null);
    try {
      const me = await login(email.trim(), password);
      navigate(location.state?.from || homePathFor(me.role), { replace: true });
    } catch (err) {
      setServerError(getErrorMessage(err, 'Unable to sign in.'));
    }
  };

  return (
    <AuthShell
      title="Sign in"
      subtitle="Welcome back. Enter your credentials to continue."
      footer={(
        <>
          <p>No account yet? <Link to="/register" className="font-medium text-indigo-600 hover:underline">Create one</Link></p>
          <p className="mt-1">Just want to track a parcel? <Link to="/track" className="font-medium text-indigo-600 hover:underline">Track a shipment</Link></p>
        </>
      )}
    >
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
        {serverError && <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">{serverError}</p>}
        <Field label="Email" htmlFor="email" error={errors.email?.message}>
          <input id="email" type="email" autoComplete="email" className={`input ${errors.email ? 'input-error' : ''}`}
            {...register('email', { required: 'Email is required', pattern: { value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, message: 'Enter a valid email address' } })} />
        </Field>
        <Field label="Password" htmlFor="password" error={errors.password?.message}>
          <input id="password" type="password" autoComplete="current-password" className={`input ${errors.password ? 'input-error' : ''}`}
            {...register('password', { required: 'Password is required' })} />
        </Field>
        <button type="submit" className="btn btn-primary w-full" disabled={isSubmitting}>{isSubmitting ? 'Signing in…' : 'Sign in'}</button>
      </form>
    </AuthShell>
  );
}
