/** How many letters an avatar shows: two reads at a glance, three gets crowded. */
const MAX_INITIALS = 2;

/**
 * The letters an avatar shows for a name: the first letter of the first and last words
 * ("María del Carmen Pérez" → "MP"), one letter for a single word and "?" for an empty name,
 * so a customer loaded without a name still gets a face.
 */
export function getInitials(name: string): string {
  const words = name
    .trim()
    .split(/\s+/)
    .filter((word) => word !== '');
  if (words.length === 0) {
    return '?';
  }
  const picked = words.length > MAX_INITIALS ? [words[0], words[words.length - 1]] : words;
  return picked.map((word) => (word ?? '').charAt(0).toUpperCase()).join('');
}
