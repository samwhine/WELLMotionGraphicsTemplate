import type { TemplateDef } from "../../engine/types";
import { kineticTypography } from "./kinetic-typography";
import { quoteCard } from "./quote-card";
import { countdown } from "./countdown";
import { yearChange } from "./year-change";
import { endCredits } from "./end-credits";

export const titleTemplates: TemplateDef[] = [kineticTypography, quoteCard, countdown, yearChange, endCredits];
