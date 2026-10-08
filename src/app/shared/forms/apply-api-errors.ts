import { AbstractControl } from '@angular/forms';

import { ApiError } from '../../core/http/api-error';

export function applyApiErrors(form: AbstractControl, error: ApiError): string | null {
  const fields = error.fields ?? [];
  if (fields.length === 0) {
    return error.message;
  }

  const unmatched: string[] = [];
  for (const { field, message } of fields) {
    const control = field ? form.get(field) : null;
    if (control) {
      control.setErrors({ ...(control.errors ?? {}), server: message });
      control.markAsTouched();
    } else {
      unmatched.push(message);
    }
  }
  return unmatched.length > 0 ? unmatched.join(' ') : null;
}
