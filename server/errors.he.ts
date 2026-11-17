import { AiError } from "./ai/claude.js";

const COPY: Record<AiError["code"], string> = {
  refused: "Claude לא ענה על זה. נסח את השאלה אחרת.",
  rate_limited: "יותר מדי בקשות כרגע. נסה שוב בעוד דקה.",
  auth: "מפתח ה-API של Claude חסר או לא תקין (limud-transcript / limud-chat).",
  overloaded: "השירות של Claude עמוס כרגע. נסה שוב בעוד רגע.",
  too_large: "הבקשה גדולה מדי. נסה לסמן קטע קטן יותר.",
  failed: "משהו השתבש. נסה שוב.",
};
export const heError = (e: unknown) => (e instanceof AiError ? COPY[e.code] : COPY.failed);
export const errCode = (e: unknown) => (e instanceof AiError ? e.code : "failed");
