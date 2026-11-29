import { createContext, useContext, useMemo } from 'react';
import { useData } from './useData';
import { useLocalStorage } from './useLocalStorage';

export const ROLES = ['Professor', 'Student'];

const AppStateContext = createContext(null);

export function AppStateProvider({ children }) {
  const { data } = useData();
  const [storedRole, setStoredRole] = useLocalStorage(
    'scholera.role',
    'Professor'
  );
  const [storedCourse, setStoredCourse] = useLocalStorage(
    'scholera.course',
    'cs301'
  );

  const courses = useMemo(
    () =>
      data.courses.map((c) => ({
        ...c,
        label: `${c.code} - ${c.name}`,
      })),
    [data.courses]
  );

  const role = ROLES.includes(storedRole) ? storedRole : 'Professor';

  const currentCourse =
    courses.find((c) => c.id === storedCourse || c.label === storedCourse) ??
    courses[0];

  const setCourse = (idOrLabel) => {
    const match = courses.find(
      (c) => c.id === idOrLabel || c.label === idOrLabel
    );
    setStoredCourse(match ? match.id : courses[0].id);
  };

  return (
    <AppStateContext.Provider
      value={{
        role,
        setRole: setStoredRole,
        course: currentCourse.label,
        courseId: currentCourse.id,
        currentCourse,
        setCourse,
        roles: ROLES,
        courses,
      }}
    >
      {children}
    </AppStateContext.Provider>
  );
}

export function useAppState() {
  const context = useContext(AppStateContext);
  if (!context) {
    throw new Error('useAppState must be used within an AppStateProvider');
  }
  return context;
}
