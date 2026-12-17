import styles from "./Button_2.module.scss";

export const Button_2 = ({ text, onClick }) => {
  return (
    <button className={styles.button} onClick={onClick}>
      {text}
    </button>
  );
};
