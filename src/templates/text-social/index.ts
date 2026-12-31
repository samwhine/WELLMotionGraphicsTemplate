import type { TemplateDef } from "../../engine/types";
import { lowerThird } from "./lower-third";
import { textReveal } from "./text-reveal";
import { followSubscribe } from "./follow-subscribe";
import { counter } from "./counter";
import { greenCounter } from "./green-counter";
import { greenCounterPop } from "./green-counter-pop";
import { dynamicCaption } from "./dynamic-caption";
import { tickerTape } from "./ticker-tape";
import { greenCounterDigits } from "./green-counter-digits";

export const textSocialTemplates: TemplateDef[] = [
  lowerThird,
  textReveal,
  followSubscribe,
  counter,
  greenCounter,
  greenCounterPop,
  dynamicCaption,
  tickerTape,
  greenCounterDigits,
];
