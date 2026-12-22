/** Readable message from an Axios error shaped like the backend's ApiError. */
export function getErrorMessage(error, fallback = 'Something went wrong. Please try again.') {
  if (!error) return fallback;
  if (error.response) {
    const data = error.response.data;
    if (data && typeof data === 'object' && data.message) return data.message;
    if (error.response.status === 403) return 'You do not have permission to do that.';
    if (error.response.status >= 500) return 'The server had a problem. Please try again.';
    return fallback;
  }
  if (error.request) return 'Cannot reach the server. Check that the backend is running.';
  return error.message || fallback;
}

/** Per-field validation messages from a 400 response: { fieldName: message }. */
export function getFieldErrors(error) {
  const errors = error?.response?.data?.errors;
  return errors && typeof errors === 'object' ? errors : {};
}
