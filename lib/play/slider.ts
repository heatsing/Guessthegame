import { gradeAnswer, type GradeQuestion } from "./grading";

export function sliderIssue(question: GradeQuestion): string | undefined {
  const { answerConfig, gameSlug } = question;
  if (answerConfig.type !== "number" || answerConfig.slider === undefined) return;
  if (gameSlug !== "guess-the-size") return "slider is only available for Guess the Size.";

  const slider = answerConfig.slider;
  if (!slider || ![slider.min, slider.max, slider.step].every(Number.isFinite) ||
      slider.min < 0 || slider.max <= slider.min || slider.step <= 0 || slider.step > slider.max - slider.min) {
    return "slider needs finite non-negative bounds and a positive step no larger than its span.";
  }
  const { min, max, step } = slider;
  const { target } = answerConfig;
  if (target < min || target > max) return "slider must span the reference value.";

  const position = (target - min) / step;
  const upperBound = max + Number.EPSILON * Math.max(1, max);
  const nearest = [Math.floor(position), Math.ceil(position)].map((index) => min + index * step);
  if (!nearest.some((value) => value <= upperBound && gradeAnswer(question, Math.min(value, max), 0).status === "settled")) {
    return "slider must offer a value that passes the current scoring rule.";
  }
}
