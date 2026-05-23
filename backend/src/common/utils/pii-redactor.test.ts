import { describe, it, expect } from 'vitest';
import { PIIRedactor } from './pii-redactor';

const redactor = new PIIRedactor();

describe('PIIRedactor', () => {
  it('redacts email addresses', () => {
    const input = 'Contact john.doe@example.com for help.';
    expect(redactor.redact(input)).toBe('Contact [EMAIL_REDACTED] for help.');
  });

  it('redacts +1-555-0199 style US phones', () => {
    const input = 'Phone number is +1-555-0199.';
    expect(redactor.redact(input)).toBe('Phone number is [PHONE_REDACTED].');
  });

  it('redacts standard US phones', () => {
    const input = 'Call (555) 555-0199 or 555-555-0199.';
    expect(redactor.redact(input)).toBe('Call [PHONE_REDACTED] or [PHONE_REDACTED].');
  });

  it('redacts PII in assignment starter prompt', () => {
    const input =
      'Hello, please review this user contact details. Email is john.doe@example.com and phone number is +1-555-0199.';
    const out = redactor.redact(input);
    expect(out).toContain('[EMAIL_REDACTED]');
    expect(out).toContain('[PHONE_REDACTED]');
    expect(out).not.toContain('john.doe@example.com');
    expect(out).not.toContain('+1-555-0199');
  });
});
