import type { TemplateDef } from "../../engine/types";
import { collageGrid } from "./grid";
import { collageBento } from "./bento";
import { collagePolaroid } from "./polaroid";
import { collageFilmstrip } from "./filmstrip";
import { collageCarousel3d } from "./carousel-3d";
import { collageSwipeCards } from "./swipe-cards";
import { collageLoopMarquee } from "./loop-marquee";
import { collageCarouselFeed } from "./carousel-feed";
import { collageSlideLeft } from "./slide-left";
import { collageSlideRight } from "./slide-right";
import { collageSlideUp } from "./slide-up";
import { collageSlideDown } from "./slide-down";
import { collageCardStack } from "./card-stack";
import { collageFlipDeck } from "./flip-deck";
import { collagePhotoTunnel } from "./photo-tunnel";
import { collageSplitDuo } from "./split-duo";
import { collageTriptych } from "./triptych";
import { collageOrbitRing } from "./orbit-ring";
import { collageEditorial } from "./editorial-collage";
import { collageScrapbook } from "./scrapbook";
import { collageMasonry } from "./masonry";
import { collagePhotoStrip } from "./photo-strip";
import { collageAccordion } from "./accordion";
import { collageReel } from "./reel";
import { collagePhotoCarousel } from "./photo-carousel";

export const collageTemplates: TemplateDef[] = [
  collageGrid,
  collageBento,
  collagePolaroid,
  collageFilmstrip,
  collageCarousel3d,
  collageSwipeCards,
  collageLoopMarquee,
  collageCarouselFeed,
  collageSlideLeft,
  collageSlideRight,
  collageSlideUp,
  collageSlideDown,
  collageCardStack,
  collageFlipDeck,
  collagePhotoTunnel,
  collageSplitDuo,
  collageTriptych,
  collageOrbitRing,
  collageEditorial,
  collageScrapbook,
  collageMasonry,
  collagePhotoStrip,
  collageAccordion,
  collageReel,
  collagePhotoCarousel,
];
