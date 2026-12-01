import { Route, Routes } from 'react-router-dom';
import { DataProvider } from './hooks/useData';
import { AppStateProvider } from './hooks/useAppState';
import SmoothScroll from './components/SmoothScroll';
import AppLayout from './layouts/AppLayout';
import CoursesPage from './pages/CoursesPage';
import ModulesPage from './pages/ModulesPage';
import AnnouncementsPage from './pages/AnnouncementsPage';
import CalendarPage from './pages/CalendarPage';
import AboutPage from './pages/AboutPage';
import NotFoundPage from './pages/NotFoundPage';

export default function App() {
  return (
    <SmoothScroll>
      <DataProvider>
        <AppStateProvider>
          <Routes>
          <Route element={<AppLayout />}>
            <Route path="/" element={<CoursesPage />} />
            <Route path="/courses" element={<CoursesPage />} />
            <Route path="/modules" element={<ModulesPage />} />
            <Route path="/announcements" element={<AnnouncementsPage />} />
            <Route
              path="/announcements/new"
              element={<AnnouncementsPage mode="new" />}
            />
            <Route
              path="/announcements/:id"
              element={<AnnouncementsPage mode="detail" />}
            />
            <Route
              path="/announcements/:id/edit"
              element={<AnnouncementsPage mode="edit" />}
            />
            <Route path="/calendar" element={<CalendarPage />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Route>
        </Routes>
        </AppStateProvider>
      </DataProvider>
    </SmoothScroll>
  );
}
