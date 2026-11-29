import { Navigate, useParams } from 'react-router-dom';
import ProfessorAnnouncementsList from '../components/announcements/ProfessorAnnouncementsList';
import ProfessorComposerView from '../components/announcements/ProfessorComposerView';
import StudentAnnouncementsView from '../components/announcements/StudentAnnouncementsView';
import { useAppState } from '../hooks/useAppState';
import { useData } from '../hooks/useData';

export default function AnnouncementsPage({ mode = 'list' }) {
  const { id } = useParams();
  const { role, currentCourse } = useAppState();
  const { data } = useData();

  if (!currentCourse) {
    return <Navigate to="/courses" replace />;
  }

  if (role === 'Student') {
    return (
      <StudentAnnouncementsView course={currentCourse} selectedId={id} />
    );
  }

  if (mode === 'new') {
    return <ProfessorComposerView course={currentCourse} />;
  }

  if (mode === 'detail' || mode === 'edit') {
    const existing =
      data.announcements.find(
        (ann) => ann.id === id && ann.courseId === currentCourse.id
      ) ?? null;

    if (!existing) {
      return <ProfessorAnnouncementsList course={currentCourse} />;
    }

    return (
      <ProfessorComposerView
        key={existing.id}
        course={currentCourse}
        existingAnnouncement={existing}
      />
    );
  }

  return <ProfessorAnnouncementsList course={currentCourse} />;
}
