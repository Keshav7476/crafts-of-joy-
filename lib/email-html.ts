export const NIRMAAN_LOGO_PATH = "/logos/nirmaan-logo.png";

function escapeHtml(text: string): string {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function escapeAttr(url: string): string {
  return url
    .replaceAll("&", "&amp;")
    .replaceAll('"', "&quot;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

function sanitizeLogoSrc(logoSrc: string): string {
  const trimmed = (logoSrc || "").trim();
  if (
    trimmed === "cid:nirmaan-logo" ||
    trimmed.startsWith("/logos/") ||
    /^https:\/\//i.test(trimmed)
  ) {
    return trimmed;
  }
  return NIRMAAN_LOGO_PATH;
}

const LINK_STYLE =
  "color:#c04520;font-weight:600;text-decoration:underline;";

/**
 * Formats a single line of email text without altering its wording.
 * Converts:
 * - Markdown links `[Label](https://...)` -> clickable `<a href="...">Label</a>`
 * - `Label: https://...` -> clickable `<a href="...">Label</a>`
 * - Bare `https://...` URLs -> clickable `<a href="...">...</a>`
 */
function formatLineWithLinks(rawLine: string): string {
  const trimmed = rawLine.trim();

  // Case 1: Entire line is `[Label](https://...)`
  const mdOnly = trimmed.match(/^\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)$/);
  if (mdOnly) {
    return `<a href="${escapeAttr(mdOnly[2])}" target="_blank" rel="noopener noreferrer" style="${LINK_STYLE}">${escapeHtml(mdOnly[1])}</a>`;
  }

  // Case 2: Entire line is `Label: https://...` (e.g. Instagram follow links)
  const labelUrl = trimmed.match(/^([^:]+):\s*(https?:\/\/\S+)$/);
  if (labelUrl) {
    return `<a href="${escapeAttr(labelUrl[2])}" target="_blank" rel="noopener noreferrer" style="${LINK_STYLE}">${escapeHtml(labelUrl[1].trim())}</a>`;
  }

  // Case 3: Inline markdown links or bare URLs inside prose
  const tokenRegex = /\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)|(https?:\/\/[^\s<]+)/g;
  let result = "";
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = tokenRegex.exec(rawLine)) !== null) {
    if (match.index > lastIndex) {
      result += escapeHtml(rawLine.slice(lastIndex, match.index));
    }
    if (match[1] && match[2]) {
      result += `<a href="${escapeAttr(match[2])}" target="_blank" rel="noopener noreferrer" style="${LINK_STYLE}">${escapeHtml(match[1])}</a>`;
    } else if (match[3]) {
      result += `<a href="${escapeAttr(match[3])}" target="_blank" rel="noopener noreferrer" style="${LINK_STYLE}">${escapeHtml(match[3])}</a>`;
    }
    lastIndex = match.index + match[0].length;
  }

  if (lastIndex < rawLine.length) {
    result += escapeHtml(rawLine.slice(lastIndex));
  }

  return result;
}

function isLinkLine(line: string): boolean {
  const trimmed = line.trim();
  return (
    /^\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)$/.test(trimmed) ||
    /^([^:]+):\s*(https?:\/\/\S+)$/.test(trimmed)
  );
}

function isPickupCallout(lines: string[]): boolean {
  const joined = lines.join(" ").toLowerCase();
  return joined.includes("you are requested to collect your gift");
}

function isSummaryBlock(lines: string[]): boolean {
  const first = (lines[0] || "").trim();
  return first === "Order Summary:" || first === "Delivery Details:";
}

function isGreetingLine(lines: string[]): boolean {
  const first = (lines[0] || "").trim();
  return (
    lines.length === 1 &&
    (first.startsWith("Greetings from ") || /^Hi\s+.+,$/.test(first))
  );
}

function isSignatureBlock(lines: string[]): boolean {
  const first = (lines[0] || "").trim().toLowerCase();
  return (
    first.startsWith("warm regards") ||
    first.startsWith("best regards") ||
    first.startsWith("regards")
  );
}

function isFollowUsBlock(lines: string[]): boolean {
  const joined = lines.join(" ").toLowerCase();
  return (
    joined.includes("follow us") || lines.some((l) => isLinkLine(l))
  );
}

function renderParagraphBlock(lines: string[]): string {
  const cleanLines = lines.map((l) => l.trim()).filter(Boolean);
  if (cleanLines.length === 0) return "";

  if (isGreetingLine(cleanLines)) {
    return `<p style="margin:0 0 18px 0;font-family:Arial,Helvetica,sans-serif;font-size:16px;font-weight:700;line-height:1.5;color:#2c1e16;">${formatLineWithLinks(cleanLines[0])}</p>`;
  }

  if (isPickupCallout(cleanLines)) {
    const html = cleanLines.map((l) => formatLineWithLinks(l)).join("<br/>");
    return `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin:18px 0;background-color:#fdf3e4;border-left:4px solid #c04520;border-radius:8px;"><tr><td style="padding:14px 18px;font-family:Arial,Helvetica,sans-serif;font-size:15px;font-weight:600;line-height:1.6;color:#2c1e16;">${html}</td></tr></table>`;
  }

  if (isSummaryBlock(cleanLines)) {
    const heading = formatLineWithLinks(cleanLines[0]);
    const rest = cleanLines
      .slice(1)
      .map((l) => `<div style="margin-top:6px;">${formatLineWithLinks(l)}</div>`)
      .join("");
    return `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin:16px 0;background-color:#fbf7f0;border:1px solid #e7ddd1;border-radius:10px;"><tr><td style="padding:14px 18px;font-family:Arial,Helvetica,sans-serif;font-size:14px;line-height:1.55;color:#2c1e16;"><div style="font-size:12px;font-weight:700;letter-spacing:0.06em;text-transform:uppercase;color:#c04520;margin-bottom:6px;">${heading}</div>${rest}</td></tr></table>`;
  }

  if (isSignatureBlock(cleanLines)) {
    const html = cleanLines
      .map((l, idx) =>
        idx === cleanLines.length - 1
          ? `<strong style="color:#c04520;font-weight:700;">${formatLineWithLinks(l)}</strong>`
          : formatLineWithLinks(l)
      )
      .join("<br/>");
    return `<p style="margin:22px 0 18px 0;font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.65;color:#2c1e16;">${html}</p>`;
  }

  if (isFollowUsBlock(cleanLines)) {
    const content = cleanLines
      .map((l) =>
        isLinkLine(l)
          ? `<div style="margin-top:6px;">&#8594; ${formatLineWithLinks(l)}</div>`
          : `<div style="font-weight:600;color:#4a3527;margin-bottom:6px;">${formatLineWithLinks(l)}</div>`
      )
      .join("");
    return `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin:18px 0 0 0;border-top:1px solid #e7ddd1;"><tr><td style="padding-top:16px;font-family:Arial,Helvetica,sans-serif;font-size:14px;line-height:1.6;color:#4a3527;">${content}</td></tr></table>`;
  }

  const html = cleanLines.map((l) => formatLineWithLinks(l)).join("<br/>");
  return `<p style="margin:0 0 15px 0;font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.65;color:#3b291f;">${html}</p>`;
}

/**
 * Builds a Gmail-safe, inline-styled HTML email with the Nirmaan logo header
 * and clickable hyperlinks, while preserving the exact wording of `body`.
 */
export function buildFormattedEmailHtml(
  body: string,
  logoSrc: string = NIRMAAN_LOGO_PATH
): string {
  const safeLogo = escapeAttr(sanitizeLogoSrc(logoSrc));
  const paragraphs = body
    .replace(/\r\n/g, "\n")
    .split(/\n{2,}/)
    .map((block) => block.split("\n"))
    .filter((lines) => lines.some((l) => l.trim().length > 0));

  const bodyHtml = paragraphs.map(renderParagraphBlock).join("\n");

  return `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#f6f1ea;padding:24px 12px;font-family:Arial,Helvetica,sans-serif;">
  <tr>
    <td align="center">
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:600px;background-color:#ffffff;border:1px solid #e7ddd1;border-radius:14px;overflow:hidden;">
        <tr>
          <td style="height:4px;background-color:#c04520;font-size:0;line-height:0;">&nbsp;</td>
        </tr>
        <tr>
          <td align="center" style="padding:24px 28px 18px 28px;border-bottom:1px solid #f0e8dd;background-color:#ffffff;">
            <img src="${safeLogo}" alt="Nirmaan.org" width="190" style="display:block;width:190px;max-width:100%;height:auto;border:0;margin:0 auto;" />
            <p style="margin:10px 0 0 0;font-family:Arial,Helvetica,sans-serif;font-size:11px;font-weight:700;letter-spacing:0.1em;text-transform:uppercase;color:#8c6852;">
              Crafts of Joy &middot; Joy of Giving Week (JOGW)
            </p>
          </td>
        </tr>
        <tr>
          <td style="padding:26px 28px 22px 28px;">
            ${bodyHtml}
          </td>
        </tr>
        <tr>
          <td align="center" style="padding:14px 24px;background-color:#fbf7f0;border-top:1px solid #e7ddd1;font-family:Arial,Helvetica,sans-serif;font-size:12px;line-height:1.5;color:#7a5b47;">
            Nirmaan Goa Chapter &middot; Samruddhi SHG &middot; BITS Pilani K.K. Birla Goa Campus
          </td>
        </tr>
      </table>
    </td>
  </tr>
</table>`;
}
