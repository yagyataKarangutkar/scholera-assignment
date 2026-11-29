import Card from '../components/Card';
import PageHeader from '../components/PageHeader';
import { useAppState } from '../hooks/useAppState';

export default function AnnouncementsPage() {
  const { role, course } = useAppState();

  return (
    <section>
      <PageHeader
        title="Announcements"
        subtitle={`Viewing as: ${role} in ${course}`}
      />
      <Card>
        <p className="text-base text-ink">
          Course announcements and updates will live here.
        </p>
      </Card>
    </section>
  );
}
