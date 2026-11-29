import ProfessorModulesView from '../components/modules/ProfessorModulesView';
import StudentModulesView from '../components/modules/StudentModulesView';
import { useAppState } from '../hooks/useAppState';

export default function ModulesPage() {
  const { role, currentCourse } = useAppState();

  return role === 'Professor' ? (
    <ProfessorModulesView course={currentCourse} />
  ) : (
    <StudentModulesView course={currentCourse} />
  );
}
