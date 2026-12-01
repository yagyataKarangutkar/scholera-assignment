import { useEffect, useRef, useState } from 'react';
import { useGSAP } from '@gsap/react';
import { ArrowLeft, X } from 'lucide-react';
import Button from '../Button';
import { useDialogA11y } from './useDialogA11y';
import { getFileAnswers, matchFileAnswer } from '../../data/fileAnswers';
import { slideInPanel } from '../../utils/motion';

const TYPE_LABELS = {
  pdf: 'PDF',
  slides: 'Slides',
  video: 'Video',
  link: 'Link',
  document: 'Document',
};

export default function AskAboutFilePanel({ material, onClose }) {
  const panelRef = useRef(null);
  const timerRef = useRef(null);
  const [question, setQuestion] = useState('');
  const [looking, setLooking] = useState(false);
  const [entries, setEntries] = useState([]);

  useDialogA11y(Boolean(material), onClose, panelRef);

  useGSAP(
    () => {
      if (material && panelRef.current) {
        const side =
          typeof window !== 'undefined' && window.innerWidth < 1024
            ? 'bottom'
            : 'right';
        slideInPanel(panelRef.current, side);
      }
    },
    { dependencies: [material?.id] }
  );

  useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
    };
  }, []);

  if (!material) return null;

  const scripted = getFileAnswers(material.id);
  const typeLabel = TYPE_LABELS[material.type] ?? 'Document';

  const submitQuestion = (text) => {
    const trimmed = text.trim();
    if (!trimmed || looking) return;

    if (timerRef.current) {
      clearTimeout(timerRef.current);
    }

    setQuestion('');
    setLooking(true);

    timerRef.current = setTimeout(() => {
      const match = matchFileAnswer(material.id, trimmed);
      setEntries((prev) => [
        {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          question: trimmed,
          match,
        },
        ...prev,
      ]);
      setLooking(false);
    }, 400);
  };

  return (
    <div
      data-lenis-prevent
      className="fixed inset-0 z-50 flex justify-end bg-ink/40"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="ask-file-heading"
        tabIndex={-1}
        className="flex h-full w-full flex-col bg-page lg:max-w-[420px] lg:border-l lg:border-line"
      >
        {/* Header */}
        <div className="border-b border-line bg-card px-5 py-4">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="mb-2 lg:hidden">
                <button
                  type="button"
                  onClick={onClose}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full px-1 text-sm font-bold text-ink underline"
                >
                  <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                  <span>Back</span>
                </button>
              </div>
              <h2
                id="ask-file-heading"
                className="text-xl font-extrabold text-ink"
              >
                Ask about this file
              </h2>
              <p className="mt-1 truncate text-base font-semibold text-ink">
                {material.title}
              </p>
              <span className="mt-1.5 inline-block rounded-full bg-sand px-2.5 py-0.5 text-[13px] font-bold text-ink">
                {typeLabel}
              </span>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close panel"
              className="hidden h-11 w-11 shrink-0 items-center justify-center rounded-full border border-line-strong bg-card text-ink transition-colors hover:bg-page lg:flex"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>

          <p className="mt-3 text-sm text-ink-soft">
            Sample answers for this prototype. Real answers would come from the
            file&apos;s content.
          </p>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-5 overflow-y-auto px-5 py-5">
          {scripted ? (
            <div className="space-y-2">
              <p className="text-sm font-semibold text-ink-soft">
                Suggested questions
              </p>
              {scripted.suggestions.map((suggestion) => (
                <button
                  key={suggestion}
                  type="button"
                  onClick={() => submitQuestion(suggestion)}
                  className="flex min-h-[44px] w-full items-center rounded-xl border border-line bg-card px-3.5 py-2.5 text-left text-base font-semibold text-ink transition-colors hover:bg-page"
                >
                  {suggestion}
                </button>
              ))}
            </div>
          ) : (
            <p className="text-base text-ink-soft">
              No sample answers are set up for this file in the prototype.
            </p>
          )}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              submitQuestion(question);
            }}
            className="space-y-2.5"
          >
            <label
              htmlFor="ask-file-input"
              className="block text-sm font-semibold text-ink"
            >
              Your question
            </label>
            <div className="flex items-center gap-2">
              <input
                id="ask-file-input"
                type="text"
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder="Type a question about this file…"
                className="min-h-[44px] min-w-0 flex-1 rounded-xl border border-line-strong bg-card px-3 py-2 text-base text-ink placeholder:text-ink-soft"
              />
              <Button type="submit" variant="primary">
                Ask
              </Button>
            </div>
          </form>

          <div aria-live="polite" className="space-y-3">
            {looking && (
              <div className="rounded-xl border border-line bg-card p-4 text-base text-ink-soft">
                Looking in this file
              </div>
            )}

            {entries.map((entry) => (
              <div
                key={entry.id}
                className="space-y-2 rounded-xl border border-line bg-card p-4"
              >
                <p className="text-base font-bold text-ink">{entry.question}</p>
                {entry.match ? (
                  <>
                    <p className="text-base leading-relaxed text-ink">
                      {entry.match.answer}
                    </p>
                    <p className="text-sm text-ink-soft">
                      {entry.match.source}
                    </p>
                  </>
                ) : (
                  <div className="space-y-3">
                    <p className="text-base text-ink">
                      I couldn&apos;t find that in this file. Ask your
                      professor.
                    </p>
                    <Button variant="secondary" onClick={onClose}>
                      Ask in announcements
                    </Button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
