import { describe, expect, it } from 'vitest';
import { emptyToUndefined, formatDate } from './format';
import { getErrorMessage, getFieldErrors } from './errors';
import { SHIPMENT_TRANSITIONS, statusLabel } from './status';

describe('status helpers', () => {
  it('formats enum values as readable labels', () => {
    expect(statusLabel('OUT_FOR_DELIVERY')).toBe('Out for delivery');
    expect(statusLabel('ROLE_DELIVERY_AGENT')).toBe('Delivery agent');
    expect(statusLabel(undefined)).toBe('—');
  });

  it('offers no next status for final states', () => {
    expect(SHIPMENT_TRANSITIONS.DELIVERED).toEqual([]);
    expect(SHIPMENT_TRANSITIONS.CREATED).toContain('PICKED_UP');
  });
});

describe('error helpers', () => {
  it('prefers the backend message', () => {
    expect(getErrorMessage({ response: { status: 409, data: { message: 'Tracking number already exists' } } })).toBe('Tracking number already exists');
  });
  it('explains network failures', () => {
    expect(getErrorMessage({ request: {} })).toMatch(/Cannot reach the server/);
  });
  it('hides server internals on 500', () => {
    expect(getErrorMessage({ response: { status: 500, data: '' } })).toMatch(/server had a problem/);
  });
  it('extracts per-field errors', () => {
    expect(getFieldErrors({ response: { data: { errors: { email: 'Invalid email' } } } })).toEqual({ email: 'Invalid email' });
    expect(getFieldErrors(null)).toEqual({});
  });
});

describe('format helpers', () => {
  it('omits blank values from request bodies', () => {
    expect(emptyToUndefined({ a: '', b: null, c: 0, d: false, e: 'x' })).toEqual({ a: undefined, b: undefined, c: 0, d: false, e: 'x' });
  });
  it('returns a dash for missing or invalid dates', () => {
    expect(formatDate(null)).toBe('—');
    expect(formatDate('not-a-date')).toBe('—');
  });
});
