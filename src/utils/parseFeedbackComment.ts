/** Parses supervisor feedback text that often mixes bracket tags and section labels in one line. */

export type FeedbackSection = { title: string; body: string };

export function parseFeedbackComment(raw: string | undefined | null): {
  preamble: string;
  sections: FeedbackSection[];
} {
  if (!raw?.trim()) return { preamble: '', sections: [] };
  let text = raw.trim().replace(/^\[[^\]]*]\s*/, '').trim();

  const splitRe =
    /(?=(?:Intro|Strengths|Areas\s+for\s+improvement|Objectives|Recommendations)\s*:)/i;
  const chunks = text.split(splitRe).map((c) => c.trim()).filter(Boolean);

  const sections: FeedbackSection[] = [];
  let preamble = '';

  for (const chunk of chunks) {
    const m = chunk.match(
      /^(Intro|Strengths|Areas\s+for\s+improvement|Objectives|Recommendations)\s*:\s*([\s\S]*)$/i
    );
    if (m) {
      sections.push({ title: normalizeTitle(m[1]), body: (m[2] ?? '').trim() });
    } else if (!sections.length) {
      preamble = chunk;
    } else {
      sections[sections.length - 1].body = [sections[sections.length - 1].body, chunk]
        .filter(Boolean)
        .join(' ')
        .trim();
    }
  }

  if (!sections.length && text) {
    return { preamble: text, sections: [] };
  }
  return { preamble, sections };
}

function normalizeTitle(s: string): string {
  const t = s.trim();
  if (/^areas\s+for\s+improvement$/i.test(t)) return 'Areas for improvement';
  return t.charAt(0).toUpperCase() + t.slice(1).toLowerCase();
}
