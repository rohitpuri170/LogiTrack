import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import Modal from './Modal';
import Field from './Field';
import { emptyToUndefined } from '../../utils/format';
import { getErrorMessage, getFieldErrors } from '../../utils/errors';

/**
 * Config-driven form in a modal (React Hook Form).
 * field: { name, label, type?: text|email|password|number|date|textarea|select|checkbox, required?, maxLength?,
 *          minLength?, min?, pattern?, patternMessage?, options?: [{value,label}], numeric?, hint?, span?: 2, validate? }
 * onSubmit(values) must return a promise; a rejected Axios error is shown inline (field errors are mapped back to inputs).
 */
export default function FormModal({ open, title, fields, defaults = {}, submitLabel = 'Save', onSubmit, onClose, size = 'md' }) {
  const { register, handleSubmit, reset, setError, getValues, formState: { errors, isSubmitting } } = useForm({ defaultValues: defaults });
  const [formError, setFormError] = useState(null);

  useEffect(() => {
    if (open) { reset(defaults); setFormError(null); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const submit = async (values) => {
    setFormError(null);
    try {
      await onSubmit(emptyToUndefined(values));
    } catch (err) {
      const fieldErrors = getFieldErrors(err);
      const known = Object.keys(fieldErrors).filter((k) => fields.some((f) => f.name === k));
      known.forEach((k) => setError(k, { type: 'server', message: fieldErrors[k] }));
      setFormError(known.length ? 'Please fix the highlighted fields.' : getErrorMessage(err));
    }
  };

  const rulesFor = (f) => {
    const rules = {};
    if (f.required) rules.required = `${f.label} is required`;
    if (f.maxLength) rules.maxLength = { value: f.maxLength, message: `Max ${f.maxLength} characters` };
    if (f.minLength) rules.minLength = { value: f.minLength, message: `At least ${f.minLength} characters` };
    if (f.pattern) rules.pattern = { value: f.pattern, message: f.patternMessage || 'Invalid format' };
    if (f.type === 'email') rules.pattern = { value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, message: 'Enter a valid email address' };
    if (f.type === 'number') {
      rules.setValueAs = (v) => (v === '' || v === null || v === undefined ? undefined : Number(v));
      if (f.min !== undefined) rules.validate = (v) => v === undefined || v >= f.min || `Must be at least ${f.min}`;
      if (f.positive) rules.validate = (v) => v === undefined || v > 0 || 'Must be greater than 0';
    }
    if (f.numeric) rules.setValueAs = (v) => (v === '' || v === null || v === undefined ? '' : Number(v));
    if (f.validate) rules.validate = (v) => f.validate(v, getValues());
    return rules;
  };

  const control = (f) => {
    const id = `f-${f.name}`;
    const cls = `input ${errors[f.name] ? 'input-error' : ''}`;
    const common = { id, ...register(f.name, rulesFor(f)), 'aria-invalid': Boolean(errors[f.name]) };
    if (f.type === 'textarea') return <textarea rows={3} className={cls} {...common} />;
    if (f.type === 'select') {
      return (
        <select className={cls} {...common}>
          <option value="">{f.placeholder || (f.required ? 'Select…' : 'None')}</option>
          {(f.options || []).map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
      );
    }
    if (f.type === 'checkbox') {
      return (
        <label className="flex items-center gap-2 text-sm text-slate-700">
          <input type="checkbox" className="h-4 w-4 rounded border-slate-300 text-indigo-600" {...common} /> {f.checkboxLabel || f.label}
        </label>
      );
    }
    return <input type={f.type || 'text'} step={f.type === 'number' ? 'any' : undefined} autoComplete={f.type === 'password' ? 'new-password' : 'off'} className={cls} {...common} />;
  };

  return (
    <Modal
      open={open}
      title={title}
      onClose={isSubmitting ? undefined : onClose}
      size={size}
      footer={(
        <>
          <button type="button" className="btn btn-secondary" onClick={onClose} disabled={isSubmitting}>Cancel</button>
          <button type="submit" form="form-modal" className="btn btn-primary" disabled={isSubmitting}>{isSubmitting ? 'Saving…' : submitLabel}</button>
        </>
      )}
    >
      <form id="form-modal" onSubmit={handleSubmit(submit)} noValidate className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {formError && (
          <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700 sm:col-span-2">{formError}</p>
        )}
        {fields.map((f) => (
          <Field key={f.name} label={f.type === 'checkbox' ? undefined : f.label} htmlFor={`f-${f.name}`} error={errors[f.name]?.message} hint={f.hint} className={f.span === 2 || f.type === 'textarea' ? 'sm:col-span-2' : ''}>
            {control(f)}
          </Field>
        ))}
      </form>
    </Modal>
  );
}
