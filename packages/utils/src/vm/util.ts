/** The text of a field as a write carries it: trimmed, and null when empty. */
export const written = (value: string): string | null => {
  const text = value.trim();
  return text === "" ? null : text;
};
