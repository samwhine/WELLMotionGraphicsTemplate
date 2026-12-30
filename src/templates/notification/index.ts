import type { TemplateDef } from "../../engine/types";
import { notificationBanner } from "./banner";
import { notificationStacked } from "./stacked";
import { notificationIncomingCall } from "./incoming-call";
import { notificationNowPlaying } from "./now-playing";

export const notificationTemplates: TemplateDef[] = [
  notificationBanner,
  notificationStacked,
  notificationIncomingCall,
  notificationNowPlaying,
];
