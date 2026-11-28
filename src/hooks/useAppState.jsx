import { createContext, useContext } from 'react';
import { COURSES } from '../data/courses';
import { useLocalStorage } from './useLocalStorage';

export const ROLES = ['Professor', 'Student'];

const AppStateContext = createContext(null);

export function AppStateProvider({ children }) {
  const [storedRole, setStoredRole] = useLocalStorage(
    'scholera.role',
    'Professor'
  );
  const [storedCourse, setStoredCourse] = useLocalStorage(
    'scholera.course',
    COURSES[0]
  );

  const role = ROLES.includes(storedRole) ? storedRole : 'Professor';
  const course = COURSES.includes(storedCourse) ? storedCourse : COURSES[0];

  return (
    <AppStateContext.Provider
      value={{
        role,
        setRole: setStoredRole,
        course,
        setCourse: setStoredCourse,
        roles: ROLES,
        courses: COURSES,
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
