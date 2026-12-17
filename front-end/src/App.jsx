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
// ---WIDGET---
import { LoginWidget } from "./components/widgets/loginWidgets/LoginWidget.jsx";
import { AdminMainPage } from "./pages/AdminPanel/adminMainPage/AdminMainPage.jsx";

function GuestRoute({ user, children }) {
  if (user && user.role == "admin") {
    return <Navigate to="/admin_panel/main" replace />;
  } else if (user && user.role == "teacher") {
    return <Navigate to="/teacher_panel/main" replace />;
  } else if (user && user.role == "student") {
    return <Navigate to="/student_panel/main" replace />;
  }
  return children;
}

function ProtectedRoute({ user, children }) {
  if (!user) {
    return <Navigate to="/" replace />;
  }
  return children;
}

function App() {
  const { user } = useAuth();

  return (
    <BrowserRouter>
      <Routes>
        <Route
          path="/"
          element={
            <GuestRoute user={user}>
              <MainPage />
            </GuestRoute>
          }
        >
          <Route path="login" element={<LoginWidget />} />
        </Route>
        <Route
          path="/admin_panel"
          element={
            <ProtectedRoute user={user}>
              <AdminPanelPage />
            </ProtectedRoute>
          }
        >
          <Route path="main" element={<AdminMainPage />} />
          <Route path="classes_list" element={<ClassListPage />} />
          <Route path="teachers_list" element={<TeacherListPage />} />
          <Route path="students_list" element={<StudentListPage />} />
        </Route>
        <Route
          path="/teacher_panel"
          element={
            <ProtectedRoute user={user}>
              <TeacherPanelPage />
            </ProtectedRoute>
          }
        >
          <Route path="main" element={<h1>Статистика</h1>} />
        </Route>
        <Route
          path="/student_panel"
          element={
            <ProtectedRoute user={user}>
              <StudentPanelPage />
            </ProtectedRoute>
          }
        >
          <Route path="main" element={<h1>Статистика</h1>} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;
