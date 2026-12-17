import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { FaEye, FaEyeSlash } from "react-icons/fa";
import { useAuth } from "../../../context/AuthContext.jsx";
import api from "../../../api/axios.js";
import styles from "./LoginWidget.module.scss";

// ---COMPONENTS---
import { Input_1 } from "../../ui/inputs/input_1/Input_1.jsx";
import { Button_2 } from "../../ui/buttons/button_2/Button_2.jsx";

export const LoginWidget = () => {
  const navigate = useNavigate();
  const { setUser } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (loading) return;

    setError("");
    setLoading(true);

    try {
      const res = await api.post("/auth/login", {
        email: email.trim(),
        password,
      });

      localStorage.setItem("token", res.data.token);
      setUser(res.data.user);
      navigate("/panel");
    } catch (err) {
      setError(err.response?.data?.message || "Помилка з’єднання із сервером");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={styles.card}>
      <div className={styles.head}>
        <h2>Вхід у систему</h2>
        <p>Для учнів, вчителів та адміністрації</p>
      </div>

      <form className={styles.form} onSubmit={handleSubmit}>
        <Input_1
          type="email"
          placeholder="Електронна пошта"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />

        <div className={styles.password}>
          <Input_1
            type={showPassword ? "text" : "password"}
            placeholder="Пароль"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
          <button
            type="button"
            className={styles.password__toggle}
            onClick={() => setShowPassword((prev) => !prev)}
            aria-label={showPassword ? "Сховати пароль" : "Показати пароль"}
          >
            {showPassword ? <FaEyeSlash /> : <FaEye />}
          </button>
        </div>

        {error && (
          <div className={styles.error} role="alert">
            {error}
          </div>
        )}

        <div className={styles.submit}>
          <Button_2 text={loading ? "Вхід…" : "Увійти"} />
        </div>
      </form>

      <p className={styles.hint}>
        Забули пароль або немає доступу? Зверніться до адміністратора школи.
      </p>
    </div>
  );
};
