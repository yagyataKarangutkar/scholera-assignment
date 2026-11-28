import { useAppState } from '../hooks/useAppState';

export default function AboutPage() {
  const { role, course } = useAppState();

  return (
    <section className="space-y-3">
      <h1 className="text-2xl font-semibold text-navy">About this design</h1>
      <p className="text-base text-ink">
        Research notes and design decisions for Scholera will live here.
      </p>
      <p className="text-sm text-ink-soft">
        Viewing as: {role} in {course}
      </p>
    </section>
  );
}
