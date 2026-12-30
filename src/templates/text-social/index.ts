import type { TemplateDef } from "../../engine/types";
import { lowerThird } from "./lower-third";
import { textReveal } from "./text-reveal";
import { followSubscribe } from "./follow-subscribe";
import { counter } from "./counter";

export const textSocialTemplates: TemplateDef[] = [lowerThird, textReveal, followSubscribe, counter];
