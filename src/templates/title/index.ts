import type { TemplateDef } from "../../engine/types";
import { kineticTypography } from "./kinetic-typography";
import { quoteCard } from "./quote-card";
import { countdown } from "./countdown";
import { yearChange } from "./year-change";
import { endCredits } from "./end-credits";
import { chapterCard } from "./chapter-card";
import { questionReveal } from "./question-reveal";
import { promoFlash } from "./promo-flash";
import { matchCutNews } from "./match-cut-news";
import { matchCutBook } from "./match-cut-book";

export const titleTemplates: TemplateDef[] = [
  kineticTypography,
  quoteCard,
  countdown,
  yearChange,
  endCredits,
  chapterCard,
  questionReveal,
  promoFlash,
  matchCutNews,
  matchCutBook,
];
