import type { TemplateDef } from "../../engine/types";
import { notificationBanner } from "./banner";
import { notificationStacked } from "./stacked";
import { notificationIncomingCall } from "./incoming-call";
import { notificationNowPlaying } from "./now-playing";
import { toastAlert } from "./toast-alert";
import { followerAlert } from "./follower-alert";
import { orderTicket } from "./order-ticket";
import { iosCallBanner } from "./ios-call-banner";
import { iosAlert } from "./ios-alert";
import { iosControlCenter } from "./ios-control-center";
import { iosMusicPlayer } from "./ios-music-player";
import { iosShareSheet } from "./ios-share-sheet";
import { iosWidget } from "./ios-widget";
import { locationPill } from "./location-pill";
import { creditCard } from "./credit-card";

export const notificationTemplates: TemplateDef[] = [
  notificationBanner,
  notificationStacked,
  notificationIncomingCall,
  notificationNowPlaying,
  toastAlert,
  followerAlert,
  orderTicket,
  iosCallBanner,
  iosAlert,
  iosControlCenter,
  iosMusicPlayer,
  iosShareSheet,
  iosWidget,
  locationPill,
  creditCard,
];
