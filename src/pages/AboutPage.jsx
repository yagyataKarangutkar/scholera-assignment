import { useRef, useState } from 'react';
import { useGSAP } from '@gsap/react';
import Card from '../components/Card';
import PageHeader from '../components/PageHeader';
import { ResetDemoDialog } from '../layouts/AppLayout';
import { useAppState } from '../hooks/useAppState';
import { useData } from '../hooks/useData';
import { DURATION, EASE, gsap, shouldAnimate } from '../utils/motion';

export default function AboutPage() {
  const { role, course } = useAppState();
  const { resetData } = useData();
  const [resetOpen, setResetOpen] = useState(false);
  const sectionRef = useRef(null);

  useGSAP(
    () => {
      if (!sectionRef.current || !shouldAnimate()) return;
      const blocks = sectionRef.current.querySelectorAll('[data-reveal]');
      blocks.forEach((el) => {
        gsap.fromTo(
          el,
          { opacity: 0, y: 10 },
          {
            opacity: 1,
            y: 0,
            duration: DURATION.base,
            ease: EASE,
            clearProps: 'transform,opacity',
            scrollTrigger: {
              trigger: el,
              start: 'top 85%',
              once: true,
            },
          }
        );
      });
    },
    { scope: sectionRef }
  );

  return (
    <section ref={sectionRef} className="space-y-6">
      <div data-reveal>
        <PageHeader
          title="About this design"
          subtitle={`Viewing as: ${role} in ${course}`}
        />
      </div>

      <div data-reveal>
        <Card className="space-y-4">
        <p className="text-base text-ink">
          Research notes and design decisions for Scholera will live here.
        </p>

        <div className="pt-2">
          <button
            type="button"
            onClick={() => setResetOpen(true)}
            className="min-h-[44px] rounded px-1 text-sm font-semibold text-ink underline"
          >
            Reset demo data
          </button>
        </div>
      </Card>
      </div>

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
