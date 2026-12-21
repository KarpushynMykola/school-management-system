import styles from "./TeacherMainPage.module.scss";

// ---COMPONENTS---
import { HeaderBlock } from "../../../components/ui/headerBlock/HeaderBlock";
import { ProfileSection } from "../../../components/widgets/profileSection/ProfileSection";

export const TeacherMainPage = () => {
  return (
    <div className={styles.container}>
      <HeaderBlock title="Головна" />
      <ProfileSection />
    </div>
  );
};
