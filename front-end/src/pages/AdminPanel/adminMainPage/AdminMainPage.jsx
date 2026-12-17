import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  FaSchool,
  FaUserGraduate,
  FaChalkboardTeacher,
  FaExclamationTriangle,
  FaCheckCircle,
} from "react-icons/fa";
import styles from "./AdminMainPage.module.scss";
import { useAuth } from "../../../context/AuthContext";
import api from "../../../api/axios";

// ---COMPONENTS---
import { HeaderBlock } from "../../../components/ui/headerBlock/HeaderBlock";
import { Button_2 } from "../../../components/ui/buttons/button_2/Button_2";
import { Input_1 } from "../../../components/ui/inputs/input_1/Input_1";

// ---НАЛАШТУВАННЯ КАРТОК---
const STAT_CARDS = [
  {
    id: "classes",
    key: "activeClasses",
    label: "Активні класи",
    icon: FaSchool,
    color: "#2978b9",
  },
  {
    id: "students",
    key: "activeStudents",
    label: "Активні учні",
    icon: FaUserGraduate,
    color: "#29b68b",
  },
  {
    id: "teachers",
    key: "activeTeachers",
    label: "Активні вчителі",
    icon: FaChalkboardTeacher,
    color: "#7c5cbf",
  },
];

const ATTENTION_CONFIG = [
  {
    id: "classes_without_teacher",
    key: "classesWithoutTeacher",
    title: "Класи без класного керівника",
    description: "Призначте керівників, щоб клас мав відповідального",
    to: "/admin_panel/classes_list",
  },
  {
    id: "students_without_class",
    key: "studentsWithoutClass",
    title: "Учні без класу",
    description: "Зарахуйте учнів до відповідних класів",
    to: "/admin_panel/students_list",
  },
];

const PASSW_REGEX = /^(?=.*[a-z])(?=.*[A-Z]).{8,}$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const ROLE_LABELS = {
  admin: "Адміністратор",
  teacher: "Вчитель",
  student: "Учень",
};

export const AdminMainPage = () => {
  const { user, setUser } = useAuth();
  const navigate = useNavigate();
  const [stats, setStats] = useState(null);
  const [statsLoading, setStatsLoading] = useState(true);
  const [statsError, setStatsError] = useState("");

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const token = localStorage.getItem("token");
        const { data } = await api.get("/admin/stats", {
          headers: { Authorization: `Bearer ${token}` },
        });
        setStats(data);
      } catch (err) {
        setStatsError(
          err.response?.data?.message || "Не вдалося завантажити статистику",
        );
      } finally {
        setStatsLoading(false);
      }
    };

    fetchStats();
  }, []);

  const [isEditing, setIsEditing] = useState(false);
  const [form, setForm] = useState({
    firstname: "",
    surname: "",
    patronymic: "",
    email: "",
    phone: "",
  });
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileError, setProfileError] = useState("");
  const [profileSuccess, setProfileSuccess] = useState("");

  const [isPasswordOpen, setIsPasswordOpen] = useState(false);
  const [passwords, setPasswords] = useState({
    current: "",
    next: "",
    confirm: "",
  });
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [passwordError, setPasswordError] = useState("");
  const [passwordSuccess, setPasswordSuccess] = useState("");

  const getFormFromUser = () => ({
    firstname: user?.firstname ?? "",
    surname: user?.surname ?? "",
    patronymic: user?.patronymic ?? "",
    email: user?.email ?? "",
    phone: user?.phone ?? "",
  });

  const handleFormChange = (field) => (e) =>
    setForm((prev) => ({ ...prev, [field]: e.target.value }));

  const handlePasswordChange = (field) => (e) =>
    setPasswords((prev) => ({ ...prev, [field]: e.target.value }));

  const startEditing = () => {
    setForm(getFormFromUser());
    setProfileError("");
    setProfileSuccess("");
    setIsEditing(true);
  };

  const cancelEditing = () => {
    setProfileError("");
    setIsEditing(false);
  };

  const saveProfile = async () => {
    if (profileSaving) return;

    setProfileError("");
    setProfileSuccess("");

    const payload = {
      firstname: form.firstname.trim(),
      surname: form.surname.trim(),
      patronymic: form.patronymic.trim(),
      email: form.email.trim(),
      phone: form.phone.trim(),
    };

    if (!payload.firstname || !payload.surname || !payload.patronymic) {
      setProfileError("Заповніть прізвище, ім'я та по-батькові");
      return;
    }

    if (!EMAIL_REGEX.test(payload.email)) {
      setProfileError("Вкажіть коректну електронну пошту");
      return;
    }

    setProfileSaving(true);

    try {
      const token = localStorage.getItem("token");
      const { data } = await api.patch("/user/profile", payload, {
        headers: { Authorization: `Bearer ${token}` },
      });

      setUser(data.user);
      setProfileSuccess(data.message || "Профіль оновлено");
      setIsEditing(false);
    } catch (err) {
      setProfileError(
        err.response?.data?.message || "Помилка з’єднання із сервером",
      );
    } finally {
      setProfileSaving(false);
    }
  };

  const cancelPassword = () => {
    setPasswords({ current: "", next: "", confirm: "" });
    setPasswordError("");
    setIsPasswordOpen(false);
  };

  const savePassword = async () => {
    if (passwordSaving) return;

    setPasswordError("");
    setPasswordSuccess("");

    if (!passwords.current || !passwords.next || !passwords.confirm) {
      setPasswordError("Заповніть усі поля");
      return;
    }

    if (!PASSW_REGEX.test(passwords.next)) {
      setPasswordError(
        "Пароль має містити від 8 символів, хоча б одну велику та одну маленьку літеру",
      );
      return;
    }

    if (passwords.next !== passwords.confirm) {
      setPasswordError("Новий пароль і підтвердження не збігаються");
      return;
    }

    if (passwords.next === passwords.current) {
      setPasswordError("Новий пароль має відрізнятися від поточного");
      return;
    }

    setPasswordSaving(true);

    try {
      const token = localStorage.getItem("token");
      const { data } = await api.patch(
        "/user/password",
        {
          currentPassword: passwords.current,
          newPassword: passwords.next,
        },
        { headers: { Authorization: `Bearer ${token}` } },
      );

      setPasswordSuccess(data.message || "Пароль змінено");
      setPasswords({ current: "", next: "", confirm: "" });
      setIsPasswordOpen(false);
    } catch (err) {
      setPasswordError(
        err.response?.data?.message || "Помилка з’єднання із сервером",
      );
    } finally {
      setPasswordSaving(false);
    }
  };

  const initials =
    `${user?.surname?.[0] ?? ""}${user?.firstname?.[0] ?? ""}`.toUpperCase() ||
    "?";
  const fullName =
    [user?.surname, user?.firstname, user?.patronymic]
      .filter(Boolean)
      .join(" ") || "Користувач";

  const distribution = stats?.distribution ?? [];
  const maxCount = Math.max(...distribution.map((c) => c.count), 1);
  const attentionItems = ATTENTION_CONFIG.map((item) => ({
    ...item,
    count: stats?.attention?.[item.key] ?? 0,
  })).filter((item) => item.count > 0);

  return (
    <div className={styles.container}>
      <HeaderBlock title="Головна" />

      {/* ---1. ПРОФІЛЬ--- */}
      <div className={styles.block}>
        <div className={styles.block__head}>
          <h2>Мій профіль</h2>
          {!isEditing && <Button_2 text="Редагувати" onClick={startEditing} />}
        </div>

        <div className={styles.profile}>
          <div className={styles.avatar}>{initials}</div>
          <div className={styles.profile__info}>
            <div className={styles.profile__name}>{fullName}</div>
            <span className={styles.badge}>
              {ROLE_LABELS[user?.role] ?? "Користувач"}
            </span>
          </div>
        </div>

        {profileError && (
          <div className={styles.error} role="alert">
            {profileError}
          </div>
        )}
        {profileSuccess && (
          <div className={styles.success}>{profileSuccess}</div>
        )}

        {isEditing ? (
          <div className={styles.editForm}>
            <Input_1
              placeholder="Прізвище"
              value={form.surname}
              onChange={handleFormChange("surname")}
              required
            />
            <Input_1
              placeholder="Ім'я"
              value={form.firstname}
              onChange={handleFormChange("firstname")}
              required
            />
            <Input_1
              placeholder="По-батькові"
              value={form.patronymic}
              onChange={handleFormChange("patronymic")}
              required
            />
            <Input_1
              type="email"
              placeholder="Електронна пошта"
              value={form.email}
              onChange={handleFormChange("email")}
              required
            />
            <Input_1
              placeholder="Номер телефону"
              value={form.phone}
              onChange={handleFormChange("phone")}
            />
            <div className={styles.actions}>
              <Button_2
                text={profileSaving ? "Збереження…" : "Зберегти"}
                onClick={saveProfile}
              />
              <button className={styles.cancel} onClick={cancelEditing}>
                Скасувати
              </button>
            </div>
          </div>
        ) : (
          <div className={styles.fields}>
            <div className={styles.field}>
              <span className={styles.field__label}>Прізвище</span>
              <span className={styles.field__value}>
                {user?.surname || "Не вказано"}
              </span>
            </div>
            <div className={styles.field}>
              <span className={styles.field__label}>Ім'я</span>
              <span className={styles.field__value}>
                {user?.firstname || "Не вказано"}
              </span>
            </div>
            <div className={styles.field}>
              <span className={styles.field__label}>По-батькові</span>
              <span className={styles.field__value}>
                {user?.patronymic || "Не вказано"}
              </span>
            </div>
            <div className={styles.field}>
              <span className={styles.field__label}>Електронна пошта</span>
              <span className={styles.field__value}>
                {user?.email || "Не вказано"}
              </span>
            </div>
            <div className={styles.field}>
              <span className={styles.field__label}>Номер телефону</span>
              <span className={styles.field__value}>
                {user?.phone || "Не вказано"}
              </span>
            </div>
            <div className={styles.field}>
              <span className={styles.field__label}>Роль</span>
              <span className={styles.field__value}>
                {ROLE_LABELS[user?.role] ?? "Не вказано"}
              </span>
            </div>
            <div className={styles.field}>
              <span className={styles.field__label}>Статус</span>
              <span className={styles.field__value}>
                {user?.status === "inactive" ? "Не активний" : "Активний"}
              </span>
            </div>
          </div>
        )}

        <div className={styles.divider} />

        <div className={styles.password}>
          <div className={styles.password__head}>
            <div>
              <div className={styles.password__title}>Пароль</div>
              <div className={styles.password__text}>
                Змінюйте пароль, якщо підозрюєте, що його хтось дізнався
              </div>
            </div>
            {!isPasswordOpen && (
              <Button_2
                text="Змінити пароль"
                onClick={() => setIsPasswordOpen(true)}
              />
            )}
          </div>

          {passwordError && (
            <div className={styles.error} role="alert">
              {passwordError}
            </div>
          )}
          {passwordSuccess && (
            <div className={styles.success}>{passwordSuccess}</div>
          )}

          {isPasswordOpen && (
            <div className={styles.editForm}>
              <Input_1
                type="password"
                placeholder="Поточний пароль"
                value={passwords.current}
                onChange={handlePasswordChange("current")}
                required
              />
              <div />
              <Input_1
                type="password"
                placeholder="Новий пароль"
                value={passwords.next}
                onChange={handlePasswordChange("next")}
                required
              />
              <Input_1
                type="password"
                placeholder="Підтвердіть новий пароль"
                value={passwords.confirm}
                onChange={handlePasswordChange("confirm")}
                required
              />
              <div className={styles.actions}>
                <Button_2
                  text={passwordSaving ? "Збереження…" : "Зберегти пароль"}
                  onClick={savePassword}
                />
                <button className={styles.cancel} onClick={cancelPassword}>
                  Скасувати
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ---2. СТАТИСТИКА--- */}
      <div className={styles.block}>
        <div className={styles.block__head}>
          <h2>Статистика</h2>
        </div>

        {statsLoading && <div className={styles.status}>Завантаження…</div>}
        {statsError && <div className={styles.error}>{statsError}</div>}

        <div className={styles.stats}>
          {STAT_CARDS.map((stat) => {
            const Icon = stat.icon;

            return (
              <div
                className={styles.stat}
                key={stat.id}
                style={{ "--accent": stat.color }}
              >
                <div className={styles.stat__icon}>
                  <Icon size={24} />
                </div>
                <div>
                  <div className={styles.stat__value}>
                    {stats?.totals?.[stat.key] ?? "—"}
                  </div>
                  <div className={styles.stat__label}>{stat.label}</div>
                </div>
              </div>
            );
          })}
        </div>

        <h3 className={styles.subtitle}>Розподіл учнів по класах</h3>
        <div className={styles.bars}>
          {distribution.length === 0 && !statsLoading && !statsError && (
            <div className={styles.status}>Активних класів ще немає</div>
          )}
          {distribution.map((row) => (
            <div className={styles.bar} key={row.classId}>
              <span className={styles.bar__name}>{row.name}</span>
              <div className={styles.bar__track}>
                <div
                  className={styles.bar__fill}
                  style={{ width: `${(row.count / maxCount) * 100}%` }}
                />
              </div>
              <span className={styles.bar__count}>{row.count}</span>
            </div>
          ))}
        </div>
      </div>

      {/* ---3. ПОТРЕБУЄ УВАГИ--- */}
      <div className={styles.block}>
        <div className={styles.block__head}>
          <h2>Потребує уваги</h2>
        </div>

        {attentionItems.length > 0 ? (
          <div className={styles.attention}>
            {attentionItems.map((item) => (
              <div className={styles.attention__item} key={item.id}>
                <div className={styles.attention__icon}>
                  <FaExclamationTriangle size={20} />
                </div>
                <div className={styles.attention__text}>
                  <div className={styles.attention__title}>{item.title}</div>
                  <div className={styles.attention__description}>
                    {item.description}
                  </div>
                </div>
                <div className={styles.attention__count}>{item.count}</div>
                <Button_2
                  text="Переглянути"
                  onClick={() => navigate(item.to)}
                />
              </div>
            ))}
          </div>
        ) : stats ? (
          <div className={styles.empty}>
            <FaCheckCircle size={22} />
            <span>Усе гаразд, нічого не потребує уваги</span>
          </div>
        ) : null}
      </div>
    </div>
  );
};
