import styles from "./GeoArt.module.css";
export function GeoArt({kind}:{kind:"country"|"flag"}) {
  return <div className={styles.art} aria-hidden="true">
    {kind==="country"?<><span className={styles.globe}>🌍</span><span className={styles.pin}>📍</span><span className={styles.compass}>🧭</span></>:<><span className={styles.flagOne}>🇯🇵</span><span className={styles.flagTwo}>🇧🇷</span><span className={styles.flagThree}>🇨🇦</span><span className={styles.question}>?</span></>}
  </div>;
}
