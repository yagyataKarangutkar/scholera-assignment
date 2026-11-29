import { useState } from 'react';
import Card from '../components/Card';
import PageHeader from '../components/PageHeader';
import { ResetDemoDialog } from '../layouts/AppLayout';
import { useAppState } from '../hooks/useAppState';
import { useData } from '../hooks/useData';

export default function AboutPage() {
  const { role, course } = useAppState();
  const { resetData } = useData();
  const [resetOpen, setResetOpen] = useState(false);

  return (
    <section className="space-y-6">
      <PageHeader
        title="About this design"
        subtitle={`Viewing as: ${role} in ${course}`}
      />

      <Card className="space-y-4">
        <p className="text-base text-ink">
          Research notes and design decisions for Scholera will live here.
        </p>

        <div className="pt-2 lg:hidden">
          <button
            type="button"
            onClick={() => setResetOpen(true)}
            className="min-h-[44px] rounded px-1 text-sm font-semibold text-ink underline"
          >
            Reset demo data
          </button>
        </div>
      </Card>

      <ResetDemoDialog
        isOpen={resetOpen}
        onConfirm={() => {
          resetData();
          setResetOpen(false);
        }}
        onClose={() => setResetOpen(false)}
      />
    </section>
  );
}
