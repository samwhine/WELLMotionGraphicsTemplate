import type { TemplateDef } from "../../engine/types";
import { imessageStyle } from "./imessage-style";
import { whatsappStyle } from "./whatsapp-style";
import { dmSosmed } from "./dm-sosmed";

export const chatTemplates: TemplateDef[] = [imessageStyle, whatsappStyle, dmSosmed];
