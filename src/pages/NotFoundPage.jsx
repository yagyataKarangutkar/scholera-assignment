import { Link } from 'react-router-dom';
import Card from '../components/Card';
import PageHeader from '../components/PageHeader';

export default function NotFoundPage() {
  return (
    <section>
      <PageHeader title="Page not found" />
      <Card className="space-y-4">
        <p className="text-base text-ink">
          The page you&apos;re looking for doesn&apos;t exist.
        </p>
        <div>
          <Link
            to="/courses"
            className="inline-flex min-h-[44px] items-center justify-center rounded-full bg-ink px-5 py-2.5 text-base font-bold text-white transition-colors hover:bg-ink/90"
          >
            Back to courses
          </Link>
        </div>
      </Card>
    </section>
  );
}
