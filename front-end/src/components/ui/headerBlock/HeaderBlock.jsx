import styles from "./HeaderBlock.module.scss";

export const HeaderBlock = ({ title = "Сторінка" }) => {
  return (
    <div className={styles.title}>
      <h1>{title}</h1>
    </div>
  );
};
