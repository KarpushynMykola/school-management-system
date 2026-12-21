import styles from "./StudentMainPage.module.scss";

// ---COMPONENTS---
import { HeaderBlock } from "../../../components/ui/headerBlock/HeaderBlock";
import { ProfileSection } from "../../../components/widgets/profileSection/ProfileSection";
import { ClassHistorySection } from "../../../components/widgets/classHistorySection/ClassHistorySection";

export const StudentMainPage = () => {
  return (
    <div className={styles.container}>
      <HeaderBlock title="Головна" />
      <ProfileSection />
      <ClassHistorySection />
    </div>
  );
};
