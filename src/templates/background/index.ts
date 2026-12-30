import type { TemplateDef } from "../../engine/types";
import { bgGradientMesh } from "./gradient-mesh";
import { bgGrid } from "./grid";
import { bgDotWave } from "./dot-wave";
import { bgAurora } from "./aurora";
import { bgParticles } from "./particles";

export const backgroundTemplates: TemplateDef[] = [bgGradientMesh, bgGrid, bgDotWave, bgAurora, bgParticles];
