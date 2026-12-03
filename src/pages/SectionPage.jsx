import styles from "./SectionPage.module.css";

const SectionPage = ({ title, description, emptyMessage }) => {
  return (
    <main className={styles.page}>
      <p className={styles.eyebrow}>HOSHI · ТВОЯ ВСЕЛЕННАЯ АНИМЕ</p>
      <h1 className={styles.title}>{title}</h1>
      <p className={styles.description}>{description}</p>
      <p className={styles.emptyState}>{emptyMessage}</p>
    </main>
  );
};

export default SectionPage;
