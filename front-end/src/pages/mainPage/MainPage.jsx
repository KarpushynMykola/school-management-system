import { Navigate } from "react-router-dom";
import {
  FaUserGraduate,
  FaChalkboardTeacher,
  FaUserShield,
  FaCheckCircle,
  FaUsers,
  FaSchool,
  FaArchive,
} from "react-icons/fa";
import styles from "./MainPage.module.scss";

import { LoginWidget } from "../../components/widgets/loginWidgets/LoginWidget.jsx";

const INTRO_POINTS = [
  {
    icon: FaUsers,
    title: "Єдиний облік",
    text: "Учні, вчителі й класи в одному місці замість окремих списків.",
  },
  {
    icon: FaSchool,
    title: "Актуальний склад класів",
    text: "Зарахування, переведення й класні керівники завжди під рукою.",
  },
  {
    icon: FaArchive,
    title: "Архів",
    text: "Випущені класи зберігаються й доступні для перегляду.",
  },
];

const ROLES_INFO = [
  {
    icon: FaUserGraduate,
    title: "Учень",
    description: "Для тих, хто навчається",
    color: "#29b68b",
    features: [
      "Перегляд свого класу, однокласників і класного керівника",
      "Доступ до архіву класів",
      "Перегляд профілів вчителів",
      "Оновлення власного профілю",
    ],
  },
  {
    icon: FaChalkboardTeacher,
    title: "Вчитель",
    description: "Для класних керівників і педагогів",
    color: "#7c5cbf",
    features: [
      "Перегляд свого класу та списку учнів",
      "Перегляд профілів учнів свого класу",
      "Доступ до архіву класів",
      "Оновлення власного профілю",
    ],
  },
  {
    icon: FaUserShield,
    title: "Адміністратор",
    description: "Для адміністрації школи",
    color: "#2978b9",
    features: [
      "Реєстрація учнів і вчителів",
      "Створення класів і призначення класних керівників",
      "Зарахування та переведення учнів між класами",
      "Випуск класів в архів і керування статусами",
    ],
  },
];

export const MainPage = () => {
  return (
    <div className={styles.container}>
      <main className={styles.main}>
        <section className={styles.intro}>
          <div className={styles.login}>
            <LoginWidget />
          </div>

          <div className={styles.hero}>
            <h1 className={styles.hero__title}>
              Система обліку учнів та навчальних класів
            </h1>
            <p className={styles.hero__text}>
              Система призначена для обліку учнів, вчителів і навчальних класів
              школи. Вона зберігає склад класів, закріплення класних керівників
              та архів випущених класів, а кожен користувач бачить лише те, що
              потрібно його ролі.
            </p>

            <ul className={styles.hero__list}>
              {INTRO_POINTS.map((point) => {
                const Icon = point.icon;

                return (
                  <li className={styles.hero__point} key={point.title}>
                    <div className={styles.hero__icon}>
                      <Icon size={20} />
                    </div>
                    <div>
                      <div className={styles.hero__pointTitle}>
                        {point.title}
                      </div>
                      <div className={styles.hero__pointText}>{point.text}</div>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        </section>

        <section className={styles.section}>
          <div className={styles.section__head}>
            <h2>Можливості системи</h2>
            <p>Доступ надає адміністрація школи</p>
          </div>

          <div className={styles.roles}>
            {ROLES_INFO.map((role) => {
              const Icon = role.icon;

              return (
                <article
                  className={styles.role}
                  key={role.title}
                  style={{ "--accent": role.color }}
                >
                  <div className={styles.role__icon}>
                    <Icon size={26} />
                  </div>
                  <h3 className={styles.role__title}>{role.title}</h3>
                  <p className={styles.role__description}>{role.description}</p>
                  <ul className={styles.role__list}>
                    {role.features.map((feature) => (
                      <li key={feature}>
                        <FaCheckCircle className={styles.role__check} />
                        <span>{feature}</span>
                      </li>
                    ))}
                  </ul>
                </article>
              );
            })}
          </div>
        </section>
      </main>

      <footer className={styles.footer}>
        © {new Date().getFullYear()} Система обліку учнів та навчальних класів
      </footer>
    </div>
  );
};
