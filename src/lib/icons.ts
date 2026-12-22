// A category's icon is an emoji kept in `image_url`. The API only accepts https
// links there, so the emoji is wrapped in a fake one (".invalid" never resolves).
const PREFIX = "https://icon.invalid/";

export const iconUrl = (emoji: string) => PREFIX + encodeURIComponent(emoji);

/** The emoji stored in `url`, or null when it is a normal picture link. */
export function iconFrom(url: string): string | null {
  if (!url.startsWith(PREFIX)) return null;
  try {
    return decodeURIComponent(url.slice(PREFIX.length));
  } catch {
    return null;
  }
}

export const ICON_GROUPS: { title: string; icons: string[] }[] = [
  { title: "Tops & outerwear", icons: ["👕", "👚", "👔", "🧥", "🎽", "🦺", "🥼", "🥋"] },
  { title: "Bottoms, dresses & swim", icons: ["👖", "🩳", "👗", "👘", "🥻", "🩱", "👙", "🩲"] },
  { title: "Shoes", icons: ["👟", "👞", "🥾", "🥿", "👠", "👡", "👢", "🩴"] },
  { title: "Bags", icons: ["👜", "👛", "👝", "🎒", "💼", "🧳", "🛍️"] },
  { title: "Accessories", icons: ["🧢", "👒", "🎩", "🧣", "🧤", "🧦", "🕶️", "👓", "⌚", "💍", "📿", "👑", "🌂", "💄"] },
  { title: "Other", icons: ["👶", "🧸", "⚽", "🏀", "🎧", "📷", "📚", "🏠", "🎁", "✨", "🔥", "🏷️"] },
];
