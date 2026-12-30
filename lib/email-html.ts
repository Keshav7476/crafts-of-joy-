export const NIRMAAN_LOGO_PATH = "/logos/nirmaan-logo.png";
export const JOGW_LOGO_PATH = "/logos/jogw-logo.png";
export const SAMRUDDHI_INLINE_PATH = "/logos/samruddhi-logo-inline.png";
export const INSTAGRAM_ICON_PATH = "/logos/instagram-icon.png";

export interface EmailAssetSources {
  nirmaanLogo: string;
  jogwLogo: string;
  samruddhiInline: string;
  instagramIcon: string;
}

const ALLOWED_CIDS = new Set([
  "cid:nirmaan-logo",
  "cid:jogw-logo",
  "cid:samruddhi-logo-inline",
  "cid:instagram-icon",
]);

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

function sanitizeImageSrc(src: string, fallbackPath: string): string {
  const trimmed = (src || "").trim();
  if (
    ALLOWED_CIDS.has(trimmed) ||
    trimmed.startsWith("/logos/") ||
    /^https:\/\//i.test(trimmed)
  ) {
    return trimmed;
  }
  return fallbackPath;
}

const LINK_STYLE =
  "color:#c04520;font-weight:600;text-decoration:underline;";

/**
 * Escapes plain text and replaces standalone word "Samruddhi" with the inline
 * transparent Samruddhi logo (same visual height as surrounding email text).
 */
function formatProseWithInlineLogo(
  rawText: string,
  safeSamruddhiSrc: string
): string {
  const escaped = escapeHtml(rawText);
  const logoHtml = `<img src="${safeSamruddhiSrc}" alt="Samruddhi" height="17" style="display:inline-block;height:17px;width:auto;vertical-align:-3px;border:0;margin:0 2px;" />`;
  return escaped.replace(/\bSamruddhi\b/g, logoHtml);
}

/**
 * Formats a single line of email text without altering its wording.
 * Converts:
 * - Markdown links `[Label](https://...)` -> clickable `<a href="...">Label</a>`
 * - `Label: https://...` -> clickable `<a href="...">Label</a>`
 * - Bare `https://...` URLs -> clickable `<a href="...">...</a>`
 * - Inline word `Samruddhi` in regular prose -> transparent Samruddhi logo
 */
function formatLineWithLinks(
  rawLine: string,
  safeSamruddhiSrc: string
): string {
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
      result += formatProseWithInlineLogo(
        rawLine.slice(lastIndex, match.index),
        safeSamruddhiSrc
      );
    }
    if (match[1] && match[2]) {
      result += `<a href="${escapeAttr(match[2])}" target="_blank" rel="noopener noreferrer" style="${LINK_STYLE}">${escapeHtml(match[1])}</a>`;
    } else if (match[3]) {
      result += `<a href="${escapeAttr(match[3])}" target="_blank" rel="noopener noreferrer" style="${LINK_STYLE}">${escapeHtml(match[3])}</a>`;
    }
    lastIndex = match.index + match[0].length;
  }

  if (lastIndex < rawLine.length) {
    result += formatProseWithInlineLogo(
      rawLine.slice(lastIndex),
      safeSamruddhiSrc
    );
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

function isInstagramLinkLine(line: string): boolean {
  return line.toLowerCase().includes("instagram.com");
}

function isPickupLine(lines: string[]): boolean {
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
  return joined.includes("follow us") || lines.some((l) => isLinkLine(l));
}

function renderParagraphBlock(
  lines: string[],
  safeSamruddhiSrc: string,
  safeInstaSrc: string
): string {
  const cleanLines = lines.map((l) => l.trim()).filter(Boolean);
  if (cleanLines.length === 0) return "";

  if (isGreetingLine(cleanLines)) {
    return `<p style="margin:0 0 16px 0;font-family:Arial,Helvetica,sans-serif;font-size:15px;font-weight:700;line-height:1.5;color:#2c1e16;">${formatLineWithLinks(cleanLines[0], safeSamruddhiSrc)}</p>`;
  }

  if (isPickupLine(cleanLines)) {
    const html = cleanLines.map((l) => formatLineWithLinks(l, safeSamruddhiSrc)).join("<br/>");
    return `<p style="margin:0 0 14px 0;font-family:Arial,Helvetica,sans-serif;font-size:14.5px;font-weight:700;line-height:1.65;color:#2c1e16;"><span style="background-color:#fef3c7;padding:2px 6px;border-radius:4px;">${html}</span></p>`;
  }

  if (isSummaryBlock(cleanLines)) {
    const heading = formatLineWithLinks(cleanLines[0], safeSamruddhiSrc);
    const rest = cleanLines
      .slice(1)
      .map(
        (l) =>
          `<div style="margin-top:4px;">${formatLineWithLinks(l, safeSamruddhiSrc)}</div>`
      )
      .join("");
    return `<div style="margin:16px 0;padding-top:12px;border-top:1px solid #e5e7eb;font-family:Arial,Helvetica,sans-serif;font-size:14px;line-height:1.6;color:#2c1e16;"><div style="font-size:12px;font-weight:700;letter-spacing:0.05em;text-transform:uppercase;color:#c04520;margin-bottom:4px;">${heading}</div>${rest}</div>`;
  }

  if (isSignatureBlock(cleanLines)) {
    const html = cleanLines
      .map((l, idx) =>
        idx === cleanLines.length - 1
          ? `<strong style="color:#c04520;font-weight:700;">${formatLineWithLinks(l, safeSamruddhiSrc)}</strong>`
          : formatLineWithLinks(l, safeSamruddhiSrc)
      )
      .join("<br/>");
    return `<p style="margin:20px 0 16px 0;font-family:Arial,Helvetica,sans-serif;font-size:14.5px;line-height:1.6;color:#2c1e16;">${html}</p>`;
  }

  if (isFollowUsBlock(cleanLines)) {
    const content = cleanLines
      .map((l) => {
        if (isLinkLine(l)) {
          const iconHtml = isInstagramLinkLine(l)
            ? `<img src="${safeInstaSrc}" alt="Instagram" width="16" height="16" style="display:inline-block;width:16px;height:16px;border:0;vertical-align:middle;margin-right:7px;" />`
            : "";
          return `<div style="margin-top:8px;line-height:20px;">${iconHtml}<span style="vertical-align:middle;">${formatLineWithLinks(l, safeSamruddhiSrc)}</span></div>`;
        }
        return `<div style="font-size:13.5px;font-weight:600;color:#4a3527;margin-bottom:4px;">${formatLineWithLinks(l, safeSamruddhiSrc)}</div>`;
      })
      .join("");
    return `<div style="margin:18px 0 0 0;padding-top:14px;border-top:1px solid #e5e7eb;font-family:Arial,Helvetica,sans-serif;font-size:14px;line-height:1.6;color:#4a3527;">${content}</div>`;
  }

  const html = cleanLines
    .map((l) => formatLineWithLinks(l, safeSamruddhiSrc))
    .join("<br/>");
  return `<p style="margin:0 0 14px 0;font-family:Arial,Helvetica,sans-serif;font-size:14.5px;line-height:1.65;color:#2c1e16;">${html}</p>`;
}

/**
 * Builds a simple, box-free, Gmail-safe HTML email with:
 * - Centered Nirmaan logo at the top
 * - Inline Samruddhi logo replacing the word "Samruddhi" in prose
 * - Instagram icon PNGs beside Instagram hyperlinks
 * - Nirmaan, JOGW, and Samruddhi logos cleanly aligned at the bottom
 * Preserves the exact wording of `body`.
 */
export function buildFormattedEmailHtml(
  body: string,
  assets: Partial<EmailAssetSources> = {}
): string {
  const safeNirmaan = escapeAttr(
    sanitizeImageSrc(assets.nirmaanLogo || "", NIRMAAN_LOGO_PATH)
  );
  const safeJogw = escapeAttr(
    sanitizeImageSrc(assets.jogwLogo || "", JOGW_LOGO_PATH)
  );
  const safeSamruddhi = escapeAttr(
    sanitizeImageSrc(assets.samruddhiInline || "", SAMRUDDHI_INLINE_PATH)
  );
  const safeInsta = escapeAttr(
    sanitizeImageSrc(assets.instagramIcon || "", INSTAGRAM_ICON_PATH)
  );

  const paragraphs = body
    .replace(/\r\n/g, "\n")
    .split(/\n{2,}/)
    .map((block) => block.split("\n"))
    .filter((lines) => lines.some((l) => l.trim().length > 0));

  const bodyHtml = paragraphs
    .map((lines) => renderParagraphBlock(lines, safeSamruddhi, safeInsta))
    .join("\n");

  return `<div style="max-width:600px;background-color:#ffffff;font-family:Arial,Helvetica,sans-serif;color:#2c1e16;padding:8px 4px;">
  <div style="text-align:center;padding-bottom:14px;margin-bottom:18px;border-bottom:1px solid #e5e7eb;">
    <img src="${safeNirmaan}" alt="Nirmaan.org" width="170" style="display:block;width:170px;max-width:100%;height:auto;border:0;margin:0 auto;" />
  </div>
  ${bodyHtml}
  <div style="margin-top:22px;padding-top:8px;">
    <table role="presentation" cellspacing="0" cellpadding="0" border="0" style="border-collapse:collapse;">
      <tr>
        <td style="vertical-align:middle;padding-right:16px;">
          <img src="${safeNirmaan}" alt="Nirmaan.org" height="34" style="display:block;height:34px;width:auto;border:0;" />
        </td>
        <td style="vertical-align:middle;padding:0 16px;border-left:1px solid #e5e7eb;">
          <img src="${safeJogw}" alt="JOGW — Joy of Giving Week" height="36" style="display:block;height:36px;width:auto;border:0;" />
        </td>
        <td style="vertical-align:middle;padding-left:16px;border-left:1px solid #e5e7eb;">
          <img src="${safeSamruddhi}" alt="Samruddhi SHG" height="20" style="display:block;height:20px;width:auto;border:0;" />
        </td>
      </tr>
    </table>
  </div>
</div>`;
}
