import {
  siDiscord,
  siImessage,
  siInstagram,
  siReddit,
  siTiktok,
  siWhatsapp,
  siX,
  siYoutube,
} from "simple-icons";

export type PlatformId =
  | "instagram"
  | "youtube"
  | "x"
  | "tiktok"
  | "whatsapp"
  | "imessage"
  | "discord"
  | "reddit";

export interface PlatformInfo {
  id: PlatformId;
  title: string;
  hex: string;
  path: string;
}

function info(id: PlatformId, data: { title: string; hex: string; path: string }): PlatformInfo {
  return { id, title: data.title, hex: `#${data.hex}`, path: data.path };
}

/** Official brand marks from simple-icons, used as-is only to identify platforms. */
export const PLATFORMS: Record<PlatformId, PlatformInfo> = {
  instagram: info("instagram", siInstagram),
  youtube: info("youtube", siYoutube),
  x: info("x", siX),
  tiktok: info("tiktok", siTiktok),
  whatsapp: info("whatsapp", siWhatsapp),
  imessage: info("imessage", siImessage),
  discord: info("discord", siDiscord),
  reddit: info("reddit", siReddit),
};

export const PLATFORM_OPTIONS: { value: PlatformId; label: string }[] = (
  Object.keys(PLATFORMS) as PlatformId[]
).map((id) => ({ value: id, label: PLATFORMS[id].title }));

/** Draws a platform logo from its official simple-icons SVG path (24×24 viewBox). */
export function drawPlatformIcon(
  ctx: CanvasRenderingContext2D,
  platform: PlatformId | string,
  cx: number,
  cy: number,
  size: number,
  color?: string,
): void {
  const info = PLATFORMS[platform as PlatformId] ?? PLATFORMS.instagram;
  ctx.save();
  ctx.translate(cx - size / 2, cy - size / 2);
  ctx.scale(size / 24, size / 24);
  ctx.fillStyle = color ?? "#ffffff";
  ctx.fill(new Path2D(info.path));
  ctx.restore();
}
