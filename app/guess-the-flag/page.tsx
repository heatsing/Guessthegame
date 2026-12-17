import { GeographyPage } from "@/components/country/GeographyPage";
import { pageMetadata } from "@/lib/seo";

export const metadata=pageMetadata("/guess-the-flag","Guess the Flag: Free Daily World Flag Quiz | Guess the Game","Can you identify these national flags? Play seven daily flags, compare similar flags, unlock clues, and practice 195 countries by continent and difficulty.",{absoluteTitle:true});
export default function Page({searchParams}:PageProps<"/guess-the-flag">){return <GeographyPage kind="flag" searchParams={searchParams}/>;}
