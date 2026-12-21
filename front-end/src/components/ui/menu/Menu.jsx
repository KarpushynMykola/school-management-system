import { NavLink } from "react-router-dom";
import {
  FaChartBar,
  FaSchool,
  FaArchive,
  FaChalkboardTeacher,
  FaUserGraduate,
} from "react-icons/fa";
import styles from "./Menu.module.scss";

const MENU_ELEMENTS = {
  admin: [
    {
      items: [
        {
          id: "main",
          label: "Головна",
          icon: FaChartBar,
          to: "/admin_panel/main",
        },
      ],
    },
    {
      title: "Керування класами",
      items: [
        {
          id: "classes_list",
          label: "Список класів",
          icon: FaSchool,
          to: "/admin_panel/classes_list",
        },
        {
          id: "class_archive",
          label: "Архів класів",
          icon: FaArchive,
          to: "/admin_panel/classes_archive_list",
        },
      ],
    },
    {
      title: "Учасники",
      items: [
        {
          id: "teachers_list",
          label: "Список вчителів",
          icon: FaChalkboardTeacher,
          to: "/admin_panel/teachers_list",
        },
        {
          id: "students_list",
          label: "Список учнів",
          icon: FaUserGraduate,
          to: "/admin_panel/students_list",
        },
      ],
    },
  ],
  teacher: [
    {
      items: [
        {
          id: "main",
          label: "Головна",
          icon: FaChartBar,
          to: "/teacher_panel/main",
        },
      ],
    },
    {
      title: "Мій клас",
      items: [
        {
          id: "my_class",
          label: "Мій клас",
          icon: FaSchool,
          to: "/teacher_panel/my_class",
        },
        {
          id: "class_archive",
          label: "Архів класів",
          icon: FaArchive,
          to: "/teacher_panel/classes_archive_list",
        },
      ],
    },
  ],
  student: [
    {
      items: [
        {
          id: "main",
          label: "Головна",
          icon: FaChartBar,
          to: "/student_panel/main",
        },
      ],
    },
    {
      title: "Мій клас",
      items: [
        {
          id: "my_class",
          label: "Мій клас",
          icon: FaSchool,
          to: "/student_panel/my_class",
        },
        {
          id: "class_archive",
          label: "Архів класів",
          icon: FaArchive,
          to: "/student_panel/classes_archive_list",
        },
      ],
    },
  ],
};

export const Menu = ({ user }) => {
  const sections = MENU_ELEMENTS[user.role] ?? [];

  return (
    <aside className={styles.menu}>
      <nav aria-label="Головне меню">
        {sections.map((section, index) => (
          <div
            className={styles.block}
            key={section.title ?? `section-${index}`}
          >
            {section.title && (
              <div className={styles.block__title}>{section.title}</div>
            )}
            <div className={styles.block__items}>
              {section.items.map((item) => {
                const Icon = item.icon;

                if (!item.to) {
                  return (
                    <span
                      key={item.id}
                      className={`${styles.item} ${styles.item_disabled}`}
                      aria-disabled="true"
                    >
                      <Icon className={styles.item__icon} />
                      {item.label}
                    </span>
                  );
                }

                return (
                  <NavLink
                    key={item.id}
                    to={item.to}
                    className={({ isActive }) =>
                      `${styles.item} ${isActive ? styles.item_active : ""}`
                    }
                  >
                    <Icon className={styles.item__icon} />
                    {item.label}
                  </NavLink>
                );
              })}
            </div>
          </div>
        ))}
      </nav>
    </aside>
  );
};
