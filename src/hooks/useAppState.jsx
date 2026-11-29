import { createContext, useContext, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { coursesForRole } from '../utils/selectors';
import { useData } from './useData';
import { useLocalStorage } from './useLocalStorage';

export const ROLES = ['Professor', 'Student'];

const AppStateContext = createContext(null);

function formatCourseLabel(course) {
  return `${course.code} - ${course.name}${
    course.section ? ` (Section ${course.section})` : ''
  }`;
}

export function AppStateProvider({ children }) {
  const { data } = useData();
  const navigate = useNavigate();
  const [storedRole, setStoredRole] = useLocalStorage(
    'scholera.role',
    'Professor'
  );
  const [storedCourse, setStoredCourse] = useLocalStorage(
    'scholera.course',
    'cs301'
  );

  const role = ROLES.includes(storedRole) ? storedRole : 'Professor';

  const courses = useMemo(
    () =>
      coursesForRole(data, role).map((c) => ({
        ...c,
        label: formatCourseLabel(c),
      })),
    [data, role]
  );

  const currentCourse =
    storedCourse !== null && storedCourse !== ''
      ? courses.find(
          (c) => c.id === storedCourse || c.label === storedCourse
        ) ?? null
      : null;

  const setCourse = (idOrLabel) => {
    if (!idOrLabel) {
      setStoredCourse(null);
      return;
    }
    const match = courses.find(
      (c) => c.id === idOrLabel || c.label === idOrLabel
    );
    setStoredCourse(match ? match.id : null);
  };

  const setRole = (nextRole) => {
    const validRole = ROLES.includes(nextRole) ? nextRole : 'Professor';
    const nextCourses = coursesForRole(data, validRole);
    setStoredRole(validRole);

    if (
      currentCourse &&
      !nextCourses.some((c) => c.id === currentCourse.id)
    ) {
      setStoredCourse(null);
      navigate('/courses', { replace: true });
    }
  };

  return (
    <AppStateContext.Provider
      value={{
        role,
        setRole,
        course: currentCourse?.label ?? '',
        courseId: currentCourse?.id ?? '',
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
