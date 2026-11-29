import { Navigate, Route, Routes } from 'react-router-dom';
import { DataProvider } from './hooks/useData';
import { AppStateProvider } from './hooks/useAppState';
import AppLayout from './layouts/AppLayout';
import ModulesPage from './pages/ModulesPage';
import AnnouncementsPage from './pages/AnnouncementsPage';
import AboutPage from './pages/AboutPage';

export default function App() {
  return (
    <DataProvider>
      <AppStateProvider>
        <Routes>
          <Route element={<AppLayout />}>
            <Route path="/" element={<Navigate to="/modules" replace />} />
            <Route path="/modules" element={<ModulesPage />} />
            <Route path="/announcements" element={<AnnouncementsPage />} />
            <Route path="/about" element={<AboutPage />} />
          </Route>
        </Routes>
      </AppStateProvider>
    </DataProvider>
  );
}
