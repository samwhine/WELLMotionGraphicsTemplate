import type { TemplateDef } from "../../engine/types";
import { notificationBanner } from "./banner";
import { notificationStacked } from "./stacked";
import { notificationIncomingCall } from "./incoming-call";
import { notificationNowPlaying } from "./now-playing";
import { toastAlert } from "./toast-alert";
import { followerAlert } from "./follower-alert";
import { orderTicket } from "./order-ticket";

export const notificationTemplates: TemplateDef[] = [
  notificationBanner,
  notificationStacked,
  notificationIncomingCall,
  notificationNowPlaying,
  toastAlert,
  followerAlert,
  orderTicket,
];
