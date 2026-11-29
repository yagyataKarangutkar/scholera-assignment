import { Navigate } from 'react-router-dom';
import ProfessorModulesView from '../components/modules/ProfessorModulesView';
import StudentModulesView from '../components/modules/StudentModulesView';
import { useAppState } from '../hooks/useAppState';

export default function ModulesPage() {
  const { role, currentCourse } = useAppState();

  if (!currentCourse) {
    return <Navigate to="/courses" replace />;
  }

  return role === 'Professor' ? (
    <ProfessorModulesView course={currentCourse} />
  ) : (
    <StudentModulesView course={currentCourse} />
  );
}
