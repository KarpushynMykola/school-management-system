import { Outlet } from "react-router-dom";
import styles from "./AdminPanelPage.module.scss";
import { useAuth } from "../../../context/AuthContext";

// ---COMPONENTS---
import { Header } from "../../../components/ui/header/Header";
import { Menu } from "../../../components/ui/menu/Menu";

export const AdminPanelPage = () => {
  const { user } = useAuth();

  return (
    <div className={styles.container}>
      <Header title="Панель адміна" />
      <div className={styles.admin_body}>
        <Menu user={user} />
        <main className={styles.admin_main}>
          <Outlet />
        </main>
      </div>
    </div>
  );
};
