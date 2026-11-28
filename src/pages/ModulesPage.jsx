import { useAppState } from '../hooks/useAppState';

export default function ModulesPage() {
  const { role, course } = useAppState();

  return (
    <section className="space-y-3">
      <h1 className="text-2xl font-semibold text-navy">Modules</h1>
      <p className="text-base text-ink">
        Course modules and learning materials will live here.
      </p>
      <p className="text-sm text-ink-soft">
        Viewing as: {role} in {course}
      </p>
    </section>
  );
}
