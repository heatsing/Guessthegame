import styles from "./SongPlayer.module.css";

export function SongArt({ playing = false }: { playing?: boolean }) {
  return (
    <div className={styles.art} aria-hidden="true" data-playing={playing}>
      <span className={styles.musicLeft}>♪</span>
      <div className={styles.recordSleeve}>
        <span className={styles.sleeveLines} />
        <span className={styles.sleeveStar}>✦</span>
      </div>
      <div className={styles.record}>
        <span className={styles.recordLabel}><i /></span>
      </div>
      <span className={styles.musicRight}>♫</span>
      <span className={styles.artSpark}>✧</span>
    </div>
  );
}
