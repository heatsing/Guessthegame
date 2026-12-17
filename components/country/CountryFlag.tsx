import type { Country } from "@/lib/country/game";
import type { CSSProperties } from "react";

export function CountryFlag({country, mystery=false, width=52, className=""}:{country:Country;mystery?:boolean;width?:number;className?:string}) {
  const style:CSSProperties={
    display:"inline-block",flexShrink:0,width, maxWidth:"100%", aspectRatio:"220 / 150",
    backgroundImage:"url('/country-data/flags.webp')",backgroundSize:"1300% 1500%",
    backgroundPosition:`${country.flag%13/12*100}% ${Math.floor(country.flag/13)/14*100}%`,
    backgroundRepeat:"no-repeat",verticalAlign:"middle",
  };
  return <span className={className} style={style} role="img" aria-label={mystery?"Mystery national flag":`Flag of ${country.name}`}/>;
}
