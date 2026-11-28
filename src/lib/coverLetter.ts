/** Longest cover letter the API accepts (applications and the library). */
export const COVER_LETTER_MAX = 5000;

/**
 * Tidy an AI-written cover letter before showing it in an editable field.
 *
 * The model sometimes answers in markdown and with template slots such as
 * "[Your Name]" or "[Company Address - if known, otherwise omit]". A plain
 * text box shows those literally, so: fill in the candidate's name where it
 * left a slot for it, drop lines that are only placeholders, remove markdown
 * emphasis/heading marks, and collapse extra blank lines. The server cleans
 * its output too; this keeps older responses readable.
 */
export function cleanCoverLetter(text: string, opts: { name?: string } = {}): string {
  const name = opts.name?.trim();
  let result = text.replace(/\r\n/g, "\n");
  if (name) result = result.replace(/\[(your )?(full )?name\]/gi, name);
  return result
    .split("\n")
    .filter((line) => !/^\s*(\[[^\]\n]*\]\s*,?\s*)+$/.test(line))
    .map((line) =>
      line
        .replace(/^\s{0,3}#{1,6}\s+/, "")
        .replace(/\*\*(.+?)\*\*/g, "$1")
        .replace(/__(.+?)__/g, "$1")
        .replace(/(^|\s)\*(\S[^*]*?)\*(?=\s|$|[.,;:!?])/g, "$1$2")
    )
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}
