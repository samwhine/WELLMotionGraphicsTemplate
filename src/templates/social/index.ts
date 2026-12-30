import type { TemplateDef } from "../../engine/types";
import { igProfileCard } from "./ig-profile-card";
import { igFollow } from "./ig-follow";
import { igComment } from "./ig-comment";
import { igStory } from "./ig-story";
import { igPostPopup } from "./ig-post-popup";
import { igDm } from "./ig-dm";
import { iosChat } from "./ios-chat";
import { iosNotification } from "./ios-notification";
import { iosIncomingCall } from "./ios-incoming-call";
import { ytSubscribe } from "./yt-subscribe";
import { ytChannelCard } from "./yt-channel-card";
import { ytComment } from "./yt-comment";
import { ytProgressChapter } from "./yt-progress-chapter";
import { xPostCard } from "./x-post-card";
import { xProfileCard } from "./x-profile-card";
import { xFollow } from "./x-follow";
import { tiktokComment } from "./tiktok-comment";
import { tiktokLikeCounter } from "./tiktok-like-counter";
import { tiktokCaption } from "./tiktok-caption";
import { waChat } from "./wa-chat";
import { discordNotification } from "./discord-notification";
import { redditPost } from "./reddit-post";

export const socialTemplates: TemplateDef[] = [
  igProfileCard,
  igFollow,
  igComment,
  igStory,
  igPostPopup,
  igDm,
  iosChat,
  iosNotification,
  iosIncomingCall,
  ytSubscribe,
  ytChannelCard,
  ytComment,
  ytProgressChapter,
  xPostCard,
  xProfileCard,
  xFollow,
  tiktokComment,
  tiktokLikeCounter,
  tiktokCaption,
  waChat,
  discordNotification,
  redditPost,
];
