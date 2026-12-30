import type { TemplateDef } from "../../engine/types";
import { barChart } from "./bar-chart";
import { lineChart } from "./line-chart";
import { areaChart } from "./area-chart";
import { donutChart } from "./donut-chart";
import { candlestickChart } from "./candlestick-chart";
import { progressRing } from "./progress-ring";

export const chartTemplates: TemplateDef[] = [barChart, lineChart, areaChart, donutChart, candlestickChart, progressRing];
