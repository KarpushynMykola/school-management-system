import { Link } from "react-router-dom";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../../context/AuthContext.jsx";
import styles from "./Header.module.scss";

// ---BUTTONS---
import { Button_2 } from "../buttons/button_2/Button_2.jsx";

export const Header = ({ title = "Сторінка" }) => {
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  const handleToLogin = () => {
    navigate("/login");
  };

  return (
    <header className={styles.conteiner}>
      <h1>{title}</h1>
      {user ? (
        <div className={styles.user_case}>
          <span className={styles.span} a>
            {!user || user.firstname} {!user || user.surname}{" "}
            {!user || user.patronymic}
          </span>
          <Button_2 text="Вихід" onClick={logout} />
        </div>
      ) : (
        <Button_2 text="Авторизація" onClick={handleToLogin} />
      )}
    </header>
  );
};
