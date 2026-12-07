import { z } from "zod";

import { checkColor, colorChallengeDate, colorView } from "@/lib/color/challenge";
import { COLOR_STAGES } from "@/lib/color/model";

const attempt = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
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
  if (date !== colorChallengeDate()) {
    return reply({ message: "A different daily challenge is active. Reload to play it." }, 409);
  }

  return data.data.action === "start"
    ? reply(colorView(date, stage))
    : reply(checkColor(date, stage, data.data.guess));
}
