const MAX_PHONE_DIGITS = 11;

export function onlyDigits(value: string | null | undefined): string {
  return (value ?? '').replace(/\D/g, '');
}

export function limitPhoneDigits(value: string | null | undefined): string {
  return onlyDigits(value).slice(0, MAX_PHONE_DIGITS);
}

export function formatPhone(value: string | null | undefined): string {
  let digits = onlyDigits(value);
  if (digits.length > MAX_PHONE_DIGITS && digits.startsWith('55')) {
    digits = digits.slice(2);
  }
  digits = digits.slice(0, MAX_PHONE_DIGITS);

  if (digits.length === 0) {
    return '';
  }
  if (digits.length <= 2) {
    return `(${digits}`;
  }
  const area = digits.slice(0, 2);
  const number = digits.slice(2);
  const split = digits.length > 10 ? 5 : 4;
  if (number.length <= split) {
    return `(${area}) ${number}`;
  }
  return `(${area}) ${number.slice(0, split)}-${number.slice(split)}`;
}
