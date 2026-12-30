import type { Guide } from "./content";
import styles from "../content.module.css";

export function GuideCard({
  guide,
  showDescription = true,
}: {
  guide: Guide;
  showDescription?: boolean;
}) {
  return (
    <a className={`${styles.tile} ${styles.guideTile}`} href={`/guides/${guide.slug}`}>
      <img src={guide.image} alt="" />
      <strong>{guide.title}</strong>
      {showDescription ? <span>{guide.description}</span> : null}
    </a>
  );
}
