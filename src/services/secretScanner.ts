export interface SecretFinding {
  type: string;
  match: string;
}

const SECRET_PATTERNS: { type: string; regex: RegExp; replaceWith: string }[] = [
  {
    type: 'Private Key',
    regex: /-----BEGIN (?:RSA |EC |OPENSSH |PGP )?PRIVATE KEY-----[\s\S]*?-----END (?:RSA |EC |OPENSSH |PGP )?PRIVATE KEY-----/g,
    replaceWith: '[REDACTED_PRIVATE_KEY]',
  },
  {
    type: 'AWS Access Key',
    regex: /\bAKIA[0-9A-Z]{16}\b/g,
    replaceWith: '[REDACTED_AWS_KEY]',
  },
  {
    type: 'Bearer Token',
    regex: /\bBearer\s+[A-Za-z0-9\-._~+/]+=*/gi,
    replaceWith: 'Bearer [REDACTED_TOKEN]',
  },
  {
    type: 'GitHub / API Token',
    regex: /\b(?:ghp|gho|ghu|ghs|sk|pk)_[A-Za-z0-9]{16,}\b/g,
    replaceWith: '[REDACTED_API_TOKEN]',
  },
  {
    type: 'Credential Assignment',
    regex: /\b(password|passwd|secret|api_key|apikey|access_token|auth_token)\s*[:=]\s*(['"]?)[^\s'"]{6,}\2/gi,
    replaceWith: '$1=[REDACTED]',
  },
];

export function scanSecrets(text: string): SecretFinding[] {
  const findings: SecretFinding[] = [];
  for (const pattern of SECRET_PATTERNS) {
    const regex = new RegExp(pattern.regex.source, pattern.regex.flags);
    let m: RegExpExecArray | null;
    while ((m = regex.exec(text)) !== null) {
      findings.push({ type: pattern.type, match: m[0].slice(0, 24) + (m[0].length > 24 ? '...' : '') });
    }
  }
  return findings;
}

export function redactSecrets(text: string): string {
  let result = text;
  for (const pattern of SECRET_PATTERNS) {
    const regex = new RegExp(pattern.regex.source, pattern.regex.flags);
    result = result.replace(regex, pattern.replaceWith);
  }
  return result;
}
