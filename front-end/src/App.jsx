import { useAuth } from "./context/AuthContext.jsx";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import "./App.scss";

// ---PAGES---
import { MainPage } from "./pages/mainPage/MainPage.jsx";
import { AdminPanelPage } from "./pages/AdminPanel/adminPanelPage/AdminPanelPage.jsx";
import { TeacherPanelPage } from "./pages/TeacherPanel/teacherPanelPage/TeacherPanelPage.jsx";
import { StudentPanelPage } from "./pages/StudentPanel/studentPanelPage/StudentPanelPage.jsx";
import { TeacherListPage } from "./pages/AdminPanel/teacherListPage/TeacherListPage.jsx";
import { ClassListPage } from "./pages/AdminPanel/classListPage/ClassListPage.jsx";
import { StudentListPage } from "./pages/AdminPanel/studentListPage/StudentListPage.jsx";
import { AdminMainPage } from "./pages/AdminPanel/adminMainPage/AdminMainPage.jsx";
import { TeacherMainPage } from "./pages/TeacherPanel/teacherMainPage/TeacherMainPage.jsx";
import { StudentMainPage } from "./pages/StudentPanel/studentMainPage/StudentMainPage.jsx";
import { MyClassPage } from "./pages/shared/myClassPage/MyClassPage.jsx";
import { ClassArchivePage } from "./pages/shared/classArchivePage/ClassArchivePage.jsx";

const ROLE_HOME = {
  admin: "/admin_panel/main",
  teacher: "/teacher_panel/main",
  student: "/student_panel/main",
};

function PageLoader() {
  return (
    <div
      style={{
        minHeight: "100vh",
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        fontFamily: '"Segoe UI", Tahoma, Geneva, Verdana, sans-serif',
        color: "rgba(0, 0, 0, 0.5)",
      }}
    >
      Завантаження…
    </div>
  );
}

function GuestRoute({ user, loading, children }) {
  if (loading) return <PageLoader />;

  if (user && ROLE_HOME[user.role]) {
    return <Navigate to={ROLE_HOME[user.role]} replace />;
  }

  return children;
}

function ProtectedRoute({ user, loading, role, children }) {
  if (loading) return <PageLoader />;

  if (!user) {
    return <Navigate to="/" replace />;
  }

  if (user.role !== role) {
    return <Navigate to={ROLE_HOME[user.role] ?? "/"} replace />;
  }

  return children;
}

function App() {
  const { user, loading } = useAuth();

  return (
    <BrowserRouter>
      <Routes>
        <Route
          path="/"
          element={
            <GuestRoute user={user} loading={loading}>
              <MainPage />
            </GuestRoute>
          }
        />

        <Route
          path="/admin_panel"
          element={
            <ProtectedRoute user={user} loading={loading} role="admin">
              <AdminPanelPage />
            </ProtectedRoute>
          }
        >
          <Route index element={<Navigate to="main" replace />} />
          <Route path="main" element={<AdminMainPage />} />
          <Route path="classes_list" element={<ClassListPage />} />
          <Route path="classes_archive_list" element={<ClassArchivePage />} />
          <Route path="teachers_list" element={<TeacherListPage />} />
          <Route path="students_list" element={<StudentListPage />} />
        </Route>

        <Route
          path="/teacher_panel"
          element={
            <ProtectedRoute user={user} loading={loading} role="teacher">
              <TeacherPanelPage />
            </ProtectedRoute>
          }
        >
          <Route index element={<Navigate to="main" replace />} />
          <Route path="main" element={<TeacherMainPage />} />
          <Route path="my_class" element={<MyClassPage />} />
          <Route path="classes_archive_list" element={<ClassArchivePage />} />
        </Route>

        <Route
          path="/student_panel"
          element={
            <ProtectedRoute user={user} loading={loading} role="student">
              <StudentPanelPage />
            </ProtectedRoute>
          }
        >
          <Route index element={<Navigate to="main" replace />} />
          <Route path="main" element={<StudentMainPage />} />
          <Route path="my_class" element={<MyClassPage />} />
          <Route path="classes_archive_list" element={<ClassArchivePage />} />
        </Route>

        {/* Будь-який невідомий адрес веде на головну */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
