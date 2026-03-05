import { escapeXml } from './escapeXml.js';

export function el(
  name: string,
  content: string | number | undefined | null,
  attrs?: Record<string, string>
): string {
  if (content === undefined || content === null) return '';
  const a = attrs
    ? ' ' +
      Object.entries(attrs)
        .map(([k, v]) => `${k}="${escapeXml(String(v))}"`)
        .join(' ')
    : '';

  return `<${name}${a}>${escapeXml(String(content))}</${name}>`;
}
