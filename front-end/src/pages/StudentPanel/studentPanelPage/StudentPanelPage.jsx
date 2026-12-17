import { Outlet } from "react-router-dom";
import styles from "./StudentPanelPage.module.scss";
import { useAuth } from "../../../context/AuthContext";

// ---COMPONENTS---
import { Header } from "../../../components/ui/header/Header";
import { Menu } from "../../../components/ui/menu/Menu";

export const StudentPanelPage = () => {
  const { user } = useAuth();

  return (
    <div className={styles.container}>
      <Header title="Панель учня" />
      <div className={styles.admin_body}>
        <Menu user={user} />
        <main className={styles.admin_main}>
          <Outlet />
        </main>
      </div>
    </div>
  );
};
