// Shared by the review form (browser) and the API (server).
export const REVIEW_LIMITS = { name: 60, textMin: 3, text: 1000 };

export type ReviewInput = { name: string; rating: number; text: string };

// control characters, plus the invisible marks that can flip the direction of the text around them
const HIDDEN = /[\u0000-\u0009\u000b-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/g;
const str = (v: unknown) => (typeof v === "string" ? v : "");
/** Has at least one letter, number or symbol, not only spaces and zero-width characters. */
const visible = (s: string) => /[\p{L}\p{N}\p{P}\p{S}]/u.test(s);

/** Cleans and checks a submitted review. Returns the clean values or a message for the customer. */
export function checkReview(b: { name?: unknown; rating?: unknown; text?: unknown }): { error: string } | { data: ReviewInput } {
  const name = str(b.name).replace(/\s+/g, " ").replace(HIDDEN, "").trim();
  const text = str(b.text).replace(/\r\n?/g, "\n").replace(/\t/g, " ").replace(HIDDEN, "").replace(/\n{3,}/g, "\n\n").trim();
  const rating = b.rating;
  if (typeof rating !== "number" || !Number.isInteger(rating) || rating < 1 || rating > 5) return { error: "Please choose a rating from 1 to 5 stars." };
  if (!visible(name)) return { error: "Please enter your name." };
  if (name.length > REVIEW_LIMITS.name) return { error: `Name can be at most ${REVIEW_LIMITS.name} characters.` };
  if (!visible(text) || text.length < REVIEW_LIMITS.textMin) return { error: "Please write a few words about the product." };
  if (text.length > REVIEW_LIMITS.text) return { error: `Review can be at most ${REVIEW_LIMITS.text} characters.` };
  return { data: { name, rating, text } };
}
