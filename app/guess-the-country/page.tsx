import { GeographyPage } from "@/components/country/GeographyPage";
import { pageMetadata } from "@/lib/seo";

export const metadata=pageMetadata("/guess-the-country","Guess the Country: Daily Geography Guessing Game | Guess the Game","Guess the mystery country from map distance, direction, languages, flag colors and more. Solve three new countries daily or practice unlimited geography.",{absoluteTitle:true});
export default function Page({searchParams}:PageProps<"/guess-the-country">){return <GeographyPage kind="country" searchParams={searchParams}/>;}
