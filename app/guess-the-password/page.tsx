import { connection } from "next/server";
import { ContinuousPage } from "@/components/continuous/ContinuousPage";
import { pageMetadata } from "@/lib/seo";
import { site } from "@/lib/site";

export const metadata = pageMetadata(
  "/guess-the-password",
  `Guess The Password: Play the 35-Rule Puzzle Game | ${site.name}`,
  "Make up a game password for Rolo the raccoon. Keep every rule true as you solve word clues, Roman numerals and number puzzles to open the treasure chest.",
  { absoluteTitle: true },
);

export default async function PasswordPage() {
  await connection();
  return <ContinuousPage game="password" />;
}
