import { connection } from "next/server";
import { ContinuousPage } from "@/components/continuous/ContinuousPage";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata(
  "/guess-the-password",
  "Guess the Password – A 35-Rule Puzzle",
  "Make up a game password for Rolo the raccoon. Keep every rule true as you solve word clues, Roman numerals and number puzzles to open the treasure chest.",
);

export default async function PasswordPage() {
  await connection();
  return <ContinuousPage game="password" />;
}
