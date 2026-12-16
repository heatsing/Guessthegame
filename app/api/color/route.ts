import { z } from "zod";

import { checkColor, colorChallengeDate, colorView } from "@/lib/color/challenge";
import { COLOR_STAGES } from "@/lib/color/model";
import { getQuestionStore } from "@/lib/play/store";

const attempt = z.object({
  date: z.string().date(),
  stage: z.number().int().min(1).max(COLOR_STAGES),
});

const action = z.discriminatedUnion("action", [
  attempt.extend({ action: z.literal("start") }).strict(),
  attempt.extend({
    action: z.literal("check"),
    guess: z.object({
      hue: z.number().int().min(0).max(359),
      saturation: z.number().int().min(0).max(100),
      lightness: z.number().int().min(0).max(100),
    }).strict(),
  }).strict(),
]);

function reply(body: unknown, status = 200) {
  return Response.json(body, {
    status,
    headers: { "Cache-Control": "private, no-store", "X-Robots-Tag": "noindex" },
  });
}

export async function POST(request: Request) {
  if (Number(request.headers.get("content-length")) > 1_000) {
    return reply({ message: "This request is too large." }, 413);
  }

  const data = action.safeParse(await request.json().catch(() => null));
  if (!data.success) return reply({ message: "Check the stage and colors, then try again." }, 400);

  const { date, stage } = data.data;
  const today = colorChallengeDate();
  const unavailable = { message: "This challenge is unavailable. Choose another day." };
  if (date > today) return reply(unavailable, 409);
  try {
    const store = await getQuestionStore();
    const status = await store.editionStatus(date);
    if (status === "blocked" || (date < today && status !== "active")) return reply(unavailable, 409);
  } catch {
    return reply({ message: "The challenge is temporarily unavailable. Try again later." }, 503);
  }

  return data.data.action === "start"
    ? reply(colorView(date, stage))
    : reply(checkColor(date, stage, data.data.guess));
}
