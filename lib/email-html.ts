export const NIRMAAN_LOGO_PATH = "/logos/nirmaan-logo.png";
export const INSTAGRAM_ICON_PATH = "/logos/instagram-icon.png";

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
    trimmed === "cid:nirmaan-logo" ||
    trimmed === "cid:instagram-icon" ||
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

function renderParagraphBlock(lines: string[], safeInstaSrc: string): string {
  const cleanLines = lines.map((l) => l.trim()).filter(Boolean);
  if (cleanLines.length === 0) return "";

  if (isGreetingLine(cleanLines)) {
    return `<p style="margin:0 0 16px 0;font-family:Arial,Helvetica,sans-serif;font-size:15px;font-weight:700;line-height:1.5;color:#2c1e16;">${formatLineWithLinks(cleanLines[0])}</p>`;
  }

  if (isPickupLine(cleanLines)) {
    const html = cleanLines.map((l) => formatLineWithLinks(l)).join("<br/>");
    return `<p style="margin:0 0 14px 0;font-family:Arial,Helvetica,sans-serif;font-size:14.5px;font-weight:600;line-height:1.65;color:#2c1e16;">${html}</p>`;
  }

  if (isSummaryBlock(cleanLines)) {
    const heading = formatLineWithLinks(cleanLines[0]);
    const rest = cleanLines
      .slice(1)
      .map((l) => `<div style="margin-top:4px;">${formatLineWithLinks(l)}</div>`)
      .join("");
    return `<div style="margin:16px 0;padding-top:12px;border-top:1px solid #e5e7eb;font-family:Arial,Helvetica,sans-serif;font-size:14px;line-height:1.6;color:#2c1e16;"><div style="font-size:12px;font-weight:700;letter-spacing:0.05em;text-transform:uppercase;color:#c04520;margin-bottom:4px;">${heading}</div>${rest}</div>`;
  }

  if (isSignatureBlock(cleanLines)) {
    const html = cleanLines
      .map((l, idx) =>
        idx === cleanLines.length - 1
          ? `<strong style="color:#2c1e16;font-weight:700;">${formatLineWithLinks(l)}</strong>`
          : formatLineWithLinks(l)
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
          return `<div style="margin-top:8px;line-height:20px;">${iconHtml}<span style="vertical-align:middle;">${formatLineWithLinks(l)}</span></div>`;
        }
        return `<div style="font-size:13.5px;font-weight:600;color:#4a3527;margin-bottom:4px;">${formatLineWithLinks(l)}</div>`;
      })
      .join("");
    return `<div style="margin:18px 0 0 0;padding-top:14px;border-top:1px solid #e5e7eb;font-family:Arial,Helvetica,sans-serif;font-size:14px;line-height:1.6;color:#4a3527;">${content}</div>`;
  }

  const html = cleanLines.map((l) => formatLineWithLinks(l)).join("<br/>");
  return `<p style="margin:0 0 14px 0;font-family:Arial,Helvetica,sans-serif;font-size:14.5px;line-height:1.65;color:#2c1e16;">${html}</p>`;
}

/**
 * Builds a simple, box-free, Gmail-safe HTML email with the Nirmaan logo,
 * clickable hyperlinks, and Instagram icons next to Instagram links.
 * Preserves the exact wording of `body`.
 */
export function buildFormattedEmailHtml(
  body: string,
  logoSrc: string = NIRMAAN_LOGO_PATH,
  instagramIconSrc: string = INSTAGRAM_ICON_PATH
): string {
  const safeLogo = escapeAttr(sanitizeImageSrc(logoSrc, NIRMAAN_LOGO_PATH));
  const safeInsta = escapeAttr(
    sanitizeImageSrc(instagramIconSrc, INSTAGRAM_ICON_PATH)
  );
  const paragraphs = body
    .replace(/\r\n/g, "\n")
    .split(/\n{2,}/)
    .map((block) => block.split("\n"))
    .filter((lines) => lines.some((l) => l.trim().length > 0));

  const bodyHtml = paragraphs
    .map((lines) => renderParagraphBlock(lines, safeInsta))
    .join("\n");

  return `<div style="max-width:600px;background-color:#ffffff;font-family:Arial,Helvetica,sans-serif;color:#2c1e16;padding:8px 4px;">
  <div style="padding-bottom:14px;margin-bottom:18px;border-bottom:1px solid #e5e7eb;">
    <img src="${safeLogo}" alt="Nirmaan.org" width="160" style="display:block;width:160px;max-width:100%;height:auto;border:0;" />
  </div>
  ${bodyHtml}
</div>`;
}
