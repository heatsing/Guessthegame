import styles from "./GameEmblem.module.css";

type Props = { game: string; verdict?: boolean; solved?: boolean };

export function GameEmblem({ game, verdict, solved = false }: Props) {
  let art;
  switch (game) {
    case "guess-the-movie":
      art = <span className={styles.clapper}><i /></span>;
      break;
    case "guess-the-book":
      art = <span className={styles.book}><i /></span>;
      break;
    case "guess-the-word":
      art = <span className={styles.tiles}>{["A", "B", "C"].map(letter => <i key={letter}>{letter}</i>)}</span>;
      break;
    case "guess-the-plant":
      art = <span className={styles.plant}><i /><b /></span>;
      break;
    case "guess-the-size":
      art = <span className={styles.tape}><i /></span>;
      break;
    case "yes-or-no":
      art = <span className={styles.coin}>{verdict === undefined ? "?" : verdict ? "Yes" : "No"}</span>;
      break;
    default:
      return null;
  }
  return <span aria-hidden="true" className={styles.stage} data-game={game} data-solved={solved}>{art}</span>;
}
