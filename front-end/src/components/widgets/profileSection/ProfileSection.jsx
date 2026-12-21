import { useState } from "react";
import styles from "./ProfileSection.module.scss";
import { useAuth } from "../../../context/AuthContext.jsx";
import api from "../../../api/axios.js";

// ---COMPONENTS---
import { Input_1 } from "../../ui/inputs/input_1/Input_1.jsx";
import { Button_2 } from "../../ui/buttons/button_2/Button_2.jsx";

const PASSW_REGEX = /^(?=.*[a-z])(?=.*[A-Z]).{8,}$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const ROLE_LABELS = {
  admin: "Адміністратор",
  teacher: "Вчитель",
  student: "Учень",
};

const STATUS_LABELS = {
  active: "Активний",
  inactive: "Не активний",
  graduated: "Випущений",
};

const formatDate = (value) => {
  if (!value) return "";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "" : date.toLocaleDateString("uk-UA");
};

export const ProfileSection = () => {
  const { user, setUser } = useAuth();

  const isStudent = user?.role === "student";

  const [isEditing, setIsEditing] = useState(false);
  const [form, setForm] = useState({
    firstname: "",
    surname: "",
    patronymic: "",
    email: "",
    phone: "",
    subjects: "",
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
    subjects: Array.isArray(user?.subjects) ? user.subjects.join(", ") : "",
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
    };

    if (!isStudent) {
      payload.phone = form.phone.trim();
      payload.subjects = form.subjects
        .split(",")
        .map((subject) => subject.trim())
        .filter(Boolean);
    }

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

  if (!user) return null;

  const initials =
    `${user.surname?.[0] ?? ""}${user.firstname?.[0] ?? ""}`.toUpperCase() ||
    "?";
  const fullName =
    [user.surname, user.firstname, user.patronymic].filter(Boolean).join(" ") ||
    "Користувач";

  const fields = [
    { label: "Прізвище", value: user.surname },
    { label: "Ім'я", value: user.firstname },
    { label: "По-батькові", value: user.patronymic },
    { label: "Електронна пошта", value: user.email },
    ...(isStudent
      ? [{ label: "Дата народження", value: formatDate(user.birthDate) }]
      : [
          { label: "Номер телефону", value: user.phone },
          {
            label: "Предмети",
            value: Array.isArray(user.subjects) ? user.subjects.join(", ") : "",
          },
        ]),
    { label: "Роль", value: ROLE_LABELS[user.role] },
    {
      label: "Статус",
      value: STATUS_LABELS[user.status] ?? STATUS_LABELS.active,
    },
  ];

  return (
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
            {ROLE_LABELS[user.role] ?? "Користувач"}
          </span>
        </div>
      </div>

      {profileError && (
        <div className={styles.error} role="alert">
          {profileError}
        </div>
      )}
      {profileSuccess && <div className={styles.success}>{profileSuccess}</div>}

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
          {!isStudent && (
            <>
              <Input_1
                placeholder="Номер телефону"
                value={form.phone}
                onChange={handleFormChange("phone")}
              />
              <Input_1
                placeholder="Предмети (через кому)"
                value={form.subjects}
                onChange={handleFormChange("subjects")}
              />
            </>
          )}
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
          {fields.map((field) => (
            <div className={styles.field} key={field.label}>
              <span className={styles.field__label}>{field.label}</span>
              <span className={styles.field__value}>
                {field.value || "Не вказано"}
              </span>
            </div>
          ))}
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
  );
};
