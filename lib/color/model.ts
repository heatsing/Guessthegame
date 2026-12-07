export type Color = {
  hue: number;
  saturation: number;
  lightness: number;
};

export const COLOR_VIEW_MS = 3_000;

const channels = {
  hue: { label: "Hue", max: 359, unit: "°" },
  saturation: { label: "Saturation", max: 100, unit: "%" },
  lightness: { label: "Lightness", max: 100, unit: "%" },
} as const;

const stages = [
  { prompt: "Start with hue. Find the color you remember.", controls: ["hue"] },
  { prompt: "Match how vivid or muted the leaf looked.", controls: ["saturation"] },
  { prompt: "Match how light or dark the leaf looked.", controls: ["lightness"] },
  { prompt: "Mix the hue and saturation.", controls: ["hue", "saturation"] },
  { prompt: "Mix the hue and lightness.", controls: ["hue", "lightness"] },
  { prompt: "This time, all three sliders are yours!", controls: ["hue", "saturation", "lightness"] },
  { prompt: "One last leaf. Fine-tune all three sliders.", controls: ["hue", "saturation", "lightness"] },
] as const satisfies { prompt: string; controls: readonly (keyof Color)[] }[];

export const COLOR_STAGES = stages.length;

export function colorStage(stage: number) {
  const current = stages[stage - 1];
  return { prompt: current.prompt, controls: current.controls.map((key) => ({ key, ...channels[key] })) };
}

export function hsl(color: Color) {
  return `hsl(${color.hue} ${color.saturation}% ${color.lightness}%)`;
}

export type ColorView = { leaf: Color; initial: Color };
export type ColorResult = { leaf: Color; score: number };
