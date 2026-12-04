/**
 * The one jargon rule for the small-business skin: security acronyms a player
 * should never see. Shared by packs.test.ts, copy.test.ts,
 * skins/smallbiz/screens.test.tsx and build/meta.test.ts, so adding a word
 * here tightens all of them.
 * Whole words, upper case only.
 */
export const JARGON =
  /\b(CVE|CVSS|EPSS|KEV|SSVC|NVD|RCE|SQL|SMB|TLS|MFA|VLAN|RDP|VPN|PSK|EOL|PII|PHI|PCI|DMARC|SPF|DKIM|CSP|SRI)\b/;
