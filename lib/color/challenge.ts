import { dailyDate } from "../daily";
import { colorStage, type Color, type ColorResult, type ColorView } from "./model";

export { dailyDate as colorChallengeDate };

// An integer mixer keeps the generated palette repeatable on every Worker.
function colorSeed(day: string, stage: number, channel: number) {
  let value = Number(day.replaceAll("-", "")) + Math.imul(stage, 0x9e3779b9) + channel;
  value = Math.imul(value ^ (value >>> 16), 0x85ebca6b);
  value = Math.imul(value ^ (value >>> 13), 0xc2b2ae35);
  return (value ^ (value >>> 16)) >>> 0;
}

function leafColor(day: string, stage: number): Color {
  // Spread the daily colors around the hue wheel and vary each day's palette.
  const rotation = colorSeed(day, 0, 0) % 360;
  return {
    hue: (rotation + stage * 51 + colorSeed(day, stage, 1) % 45) % 360,
    saturation: 28 + colorSeed(day, stage, 2) % 61,
    lightness: 34 + colorSeed(day, stage, 3) % 33,
  };
}

export function colorView(day: string, stage: number): ColorView {
  const leaf = leafColor(day, stage);
  const initial = { ...leaf };
  const neutral = { hue: 264, saturation: 52, lightness: 52 };

  for (const { key } of colorStage(stage).controls) {
    initial[key] = neutral[key];
  }

  return { leaf, initial };
}

function rgb({ hue, saturation, lightness }: Color) {
  const light = lightness / 100;
  const amount = (saturation / 100) * Math.min(light, 1 - light);

  return [0, 8, 4].map((offset) => {
    const angle = (offset + hue / 30) % 12;
    return light - amount * Math.max(-1, Math.min(angle - 3, 9 - angle, 1));
  });
}

export function checkColor(day: string, stage: number, picked: Color): ColorResult {
  const { leaf, initial } = colorView(day, stage);
  for (const { key } of colorStage(stage).controls) {
    initial[key] = picked[key];
  }

  const answer = rgb(leaf);
  const guess = rgb(initial);
  const distance = Math.hypot(...answer.map((channel, index) => channel - guess[index]));
  const score = Math.round(100 * (1 - distance / Math.sqrt(3)));
  return { leaf, score: distance === 0 ? 100 : Math.min(99, score) };
}
