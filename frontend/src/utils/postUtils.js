// Helpers for rendering post markdown and metadata.

const SECTION_MARKER_PREFIX = "tech-archive-section";

function isSectionPair(value) {
  return (
    Array.isArray(value) &&
    value.length >= 2 &&
    typeof value[0] === "string" &&
    typeof value[1] === "string"
  );
}

/**
 * Stores the sections exactly as they were uploaded: an array of
 * [sectionTitle, sectionMarkdown] pairs, serialized into the post content.
 */
export function serializePostSections(sections = []) {
  const normalized = sections.map(([name, body]) => [
    String(name ?? "").trim() || "Untitled",
    typeof body === "string" ? body : "",
  ]);
  return JSON.stringify(normalized);
}

function blocksFromSectionPairs(sections) {
  return sections.map(([title, body], index) => ({
    id: `section-${index}`,
    title: String(title ?? "").trim() || "Untitled",
    level: 2,
    markdown: String(body ?? "").trim(),
  }));
}

/**
 * Reads the uploaded sections from post content.
 *
 * Current format: JSON array of [title, content] pairs.
 * Older posts used section markers, and plain markdown posts are treated as a
 * single content block. Markdown headings are never treated as sections.
 */
export function parseMarkdownSections(content = "") {
  const raw = String(content || "").trim();

  if (raw.startsWith("[")) {
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0 && parsed.every(isSectionPair)) {
        return blocksFromSectionPairs(parsed);
      }
    } catch {
      // Not a sections payload, fall through to markdown parsing.
    }
  }

  if (raw.includes(SECTION_MARKER_PREFIX)) {
    return parseMarkedSections(raw);
  }

  if (!raw) return [];

  return [
    {
      id: "intro",
      title: null,
      level: 0,
      markdown: raw,
    },
  ];
}

function parseSectionMarker(line) {
  const match = line.match(
    /^\s*<!--\s*tech-archive-section:\s*(.*?)\s*-->\s*$/i,
  );
  if (!match) return null;

  try {
    return decodeURIComponent(match[1]);
  } catch {
    return match[1];
  }
}

function parseMarkedSections(content) {
  const lines = String(content || "").split(/\r?\n/);
  const blocks = [];
  let current = null;
  let introLines = [];
  let inCodeBlock = false;

  const pushBlock = (block) => {
    blocks.push({
      id: block.id,
      title: block.title,
      level: block.level,
      markdown: block.lines.join("\n").trim(),
    });
  };

  for (const line of lines) {
    if (/^\s*(```|~~~)/.test(line)) {
      inCodeBlock = !inCodeBlock;
    }

    const markerTitle = !inCodeBlock ? parseSectionMarker(line) : null;

    if (markerTitle !== null) {
      if (current) {
        pushBlock(current);
      } else if (introLines.some((introLine) => introLine.trim())) {
        pushBlock({
          id: "intro",
          title: null,
          level: 0,
          lines: introLines,
        });
      }

      current = {
        id: `section-${blocks.length}`,
        title: markerTitle,
        level: 2,
        lines: [],
      };
      continue;
    }

    if (current) {
      current.lines.push(line);
    } else {
      introLines.push(line);
    }
  }

  if (current) {
    pushBlock(current);
  } else if (introLines.some((introLine) => introLine.trim())) {
    pushBlock({
      id: "intro",
      title: null,
      level: 0,
      lines: introLines,
    });
  }

  return blocks;
}

export function calculateReadTime(content = "") {
  const markdown = parseMarkdownSections(content)
    .map((block) => block.markdown)
    .join("\n");

  const words = String(markdown || "")
    .replace(/<!--\s*tech-archive-section:.*?-->/gi, " ")
    .replace(/[#*_`>\-\[\]()!]/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;

  if (words === 0) return 0;
  return Math.max(1, Math.ceil(words / 200));
}

export function formatPostDate(dateString) {
  if (!dateString) return "";
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString(undefined, {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

export function formatRelativeTime(dateString, now = new Date()) {
  if (!dateString) return "";
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return "";

  const diffMs = Math.max(0, now.getTime() - date.getTime());
  const totalMinutes = Math.floor(diffMs / 60000);

  if (totalMinutes < 1) return "Just now";

  const plural = (value, unit) =>
    `${value} ${unit}${value === 1 ? "" : "s"} ago`;

  if (totalMinutes < 60) return plural(totalMinutes, "minute");

  const totalHours = Math.floor(totalMinutes / 60);
  if (totalHours < 24) return plural(totalHours, "hour");

  const totalDays = Math.floor(totalHours / 24);
  if (totalDays < 7) return plural(totalDays, "day");

  if (totalDays < 30) return plural(Math.floor(totalDays / 7), "week");

  if (totalDays < 365) return plural(Math.floor(totalDays / 30), "month");

  return plural(Math.floor(totalDays / 365), "year");
}
