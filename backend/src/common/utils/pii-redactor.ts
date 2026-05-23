/**
 * PII Redactor — Regex-based redaction of common PII patterns.
 * Applied to message content_redacted and inference log previews before storage.
 */

interface RedactionRule {
  name: string;
  pattern: RegExp;
  replacement: string;
}

/** Order matters: more specific patterns before general ones. */
const REDACTION_RULES: RedactionRule[] = [
  {
    name: 'email',
    pattern: /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g,
    replacement: '[EMAIL_REDACTED]',
  },
  {
    name: 'phone_us_e164_short',
    /** +1-555-0199 (country + 3 + 4 digits) */
    pattern: /\+1[-.\s]?\d{3}[-.\s]?\d{4}\b/g,
    replacement: '[PHONE_REDACTED]',
  },
  {
    name: 'phone_us',
    /** (555) 555-0199, 555-555-0199, +1 (555) 555-0199 */
    pattern: /(?:\+?1[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}/g,
    replacement: '[PHONE_REDACTED]',
  },
  {
    name: 'phone_intl',
    pattern: /\+\d{1,3}[-.\s]?\d{4,14}/g,
    replacement: '[PHONE_REDACTED]',
  },
  {
    name: 'ssn',
    pattern: /\b\d{3}[-.\s]?\d{2}[-.\s]?\d{4}\b/g,
    replacement: '[SSN_REDACTED]',
  },
  {
    name: 'credit_card',
    pattern: /\b(?:\d{4}[-.\s]?){3}\d{4}\b/g,
    replacement: '[CC_REDACTED]',
  },
  {
    name: 'ipv4',
    pattern: /\b(?:\d{1,3}\.){3}\d{1,3}\b/g,
    replacement: '[IP_REDACTED]',
  },
];

export class PIIRedactor {
  private rules: RedactionRule[];

  constructor(customRules?: RedactionRule[]) {
    this.rules = customRules || REDACTION_RULES;
  }

  redact(text: string): string {
    let redacted = text;
    for (const rule of this.rules) {
      redacted = redacted.replace(rule.pattern, rule.replacement);
    }
    return redacted;
  }

  containsPII(text: string): boolean {
    return this.rules.some((rule) => {
      rule.pattern.lastIndex = 0;
      return rule.pattern.test(text);
    });
  }

  redactedPreview(text: string, maxLength = 200): string {
    const redacted = this.redact(text);
    return redacted.length > maxLength
      ? redacted.substring(0, maxLength) + '...'
      : redacted;
  }
}

export const piiRedactor = new PIIRedactor();
