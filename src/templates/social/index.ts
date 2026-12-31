import type { TemplateDef } from "../../engine/types";
import { igProfileCard } from "./ig-profile-card";
import { igFollow } from "./ig-follow";
import { igComment } from "./ig-comment";
import { igStory } from "./ig-story";
import { igStoryShare } from "./ig-story-share";
import { igPostPopup } from "./ig-post-popup";
import { igDm } from "./ig-dm";
import { iosChat } from "./ios-chat";
import { iosNotification } from "./ios-notification";
import { iosIncomingCall } from "./ios-incoming-call";
import { ytSubscribe } from "./yt-subscribe";
import { ytChannelCard } from "./yt-channel-card";
import { ytComment } from "./yt-comment";
import { ytProgressChapter } from "./yt-progress-chapter";
import { ytLikeCounter } from "./yt-like-counter";
import { xPostCard } from "./x-post-card";
import { xProfileCard } from "./x-profile-card";
import { xFollow } from "./x-follow";
import { xRepost } from "./x-repost";
import { tiktokComment } from "./tiktok-comment";
import { tiktokLikeCounter } from "./tiktok-like-counter";
import { tiktokCaption } from "./tiktok-caption";
import { waChat } from "./wa-chat";
import { discordNotification } from "./discord-notification";
import { redditPost } from "./reddit-post";
import { iosSpotlight } from "./ios-spotlight";
import { iosWeather } from "./ios-weather";
import { iosNotes } from "./ios-notes";
import { iosReminders } from "./ios-reminders";
import { iosPhotos } from "./ios-photos";
import { iosCalculator } from "./ios-calculator";
import { iosFaceTime } from "./ios-facetime";
import { iosAlarm } from "./ios-alarm";
import { iosWallet } from "./ios-wallet";
import { iosDynamicIsland } from "./ios-dynamic-island";
import { iosAppOpen } from "./ios-app-open";

export const socialTemplates: TemplateDef[] = [
  igProfileCard,
  igFollow,
  igComment,
  igStory,
  igStoryShare,
  igPostPopup,
  igDm,
  iosChat,
  iosNotification,
  iosIncomingCall,
  ytSubscribe,
  ytChannelCard,
  ytComment,
  ytProgressChapter,
  ytLikeCounter,
  xPostCard,
  xProfileCard,
  xFollow,
  xRepost,
  tiktokComment,
  tiktokLikeCounter,
  tiktokCaption,
  waChat,
  discordNotification,
  redditPost,
  iosSpotlight,
  iosWeather,
  iosNotes,
  iosReminders,
  iosPhotos,
  iosCalculator,
  iosFaceTime,
  iosAlarm,
  iosWallet,
  iosDynamicIsland,
  iosAppOpen,
];
