import styles from "./Button_1.module.scss";

export const Button_1 = ({ text, type = "button" }) => {
  return (
    <button className={styles.button} type={type}>
      {text}
    </button>
  );
};
