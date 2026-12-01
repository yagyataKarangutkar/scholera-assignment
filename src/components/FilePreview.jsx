import { useEffect, useRef, useState } from 'react';
import { useGSAP } from '@gsap/react';
import { Download, ExternalLink, MessageSquare, X } from 'lucide-react';
import Button from './Button';
import FileTile from './FileTile';
import { useDialogA11y } from './modules/useDialogA11y';
import { formatRelativeDate } from '../utils/dates';
import { formatSize } from '../utils/files';
import { getFile } from '../utils/fileStore';
import { dialogPopIn } from '../utils/motion';

const TYPE_LABELS = {
  pdf: 'PDF',
  slides: 'Slides',
  video: 'Video',
  link: 'Link',
  document: 'Document',
};

export default function FilePreview({
  material,
  moduleTitle,
  onClose,
  onAskAboutFile,
}) {
  const dialogRef = useRef(null);
  const [fileUrl, setFileUrl] = useState(null);
  const [fileMime, setFileMime] = useState('');
  const [loadingFile, setLoadingFile] = useState(false);

  useDialogA11y(Boolean(material), onClose, dialogRef);

  useGSAP(
    () => {
      if (material && dialogRef.current) {
        dialogPopIn(dialogRef.current);
      }
    },
    { dependencies: [material?.id] }
  );

  useEffect(() => {
    if (!material || !material.hasFile) {
      setFileUrl(null);
      setFileMime('');
      return undefined;
    }

    let cancelled = false;
    let createdUrl = null;
    setLoadingFile(true);

    getFile(material.sourceFileId || material.id).then((blob) => {
      if (cancelled) return;
      setLoadingFile(false);
      if (blob) {
        createdUrl = URL.createObjectURL(blob);
        setFileUrl(createdUrl);
        setFileMime(blob.type || '');
      } else {
        setFileUrl(null);
        setFileMime('');
      }
    });

    return () => {
      cancelled = true;
      if (createdUrl) {
        URL.revokeObjectURL(createdUrl);
      }
    };
  }, [material]);

  if (!material) return null;

  const typeLabel = TYPE_LABELS[material.type] ?? 'Document';
  const isPdf =
    material.type === 'pdf' || fileMime === 'application/pdf';
  const isImage = fileMime.startsWith('image/');

  return (
    <div
      data-lenis-prevent
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="file-preview-title"
        tabIndex={-1}
        className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-line bg-card p-6"
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex min-w-0 items-start gap-3">
            <FileTile type={material.type} />
            <div className="min-w-0">
              <h2
                id="file-preview-title"
                className="break-words text-xl font-extrabold text-ink"
              >
                {material.title}
              </h2>
              <p className="mt-1 text-sm text-ink-soft">
                {typeLabel}
                {material.type !== 'link' && material.sizeKb > 0
                  ? ` · ${formatSize(material.sizeKb)}`
                  : ''}
                {moduleTitle ? ` · ${moduleTitle}` : ''}
                {material.addedAt
                  ? ` · Added ${formatRelativeDate(material.addedAt)}`
                  : ''}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close preview"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-line-strong bg-card text-ink transition-colors hover:bg-page"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {onAskAboutFile && (
          <div className="mt-4">
            <Button
              variant="secondary"
              icon={MessageSquare}
              onClick={() => {
                const current = material;
                onClose();
                onAskAboutFile(current);
              }}
            >
              Ask about this file
            </Button>
          </div>
        )}

        <div className="mt-5 rounded-xl border border-line bg-page p-4">
          {material.type === 'link' && material.url ? (
            <div className="space-y-3">
              <p className="break-all text-sm text-ink-soft">{material.url}</p>
              <a
                href={material.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full bg-ink px-5 py-2.5 text-base font-bold text-white transition-colors hover:bg-ink/90"
              >
                <ExternalLink className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Open link</span>
              </a>
            </div>
          ) : material.hasFile ? (
            loadingFile ? (
              <p className="text-base text-ink-soft">Loading file…</p>
            ) : fileUrl ? (
              <div className="space-y-3">
                {isPdf && (
                  <iframe
                    src={fileUrl}
                    title={material.title}
                    className="h-[55vh] w-full rounded-xl border border-line bg-card"
                  />
                )}
                {isImage && (
                  <img
                    src={fileUrl}
                    alt={material.title}
                    className="max-h-[55vh] w-full rounded-xl border border-line bg-card object-contain"
                  />
                )}
                <a
                  href={fileUrl}
                  download={material.fileName || material.title}
                  className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full border border-line-strong bg-card px-5 py-2.5 text-base font-bold text-ink transition-colors hover:bg-page"
                >
                  <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Download {material.fileName || material.title}</span>
                </a>
              </div>
            ) : (
              <p className="text-base font-semibold text-error">
                Couldn&apos;t load this file from browser storage. Storage may
                be blocked or full.
              </p>
            )
          ) : (
            <div className="space-y-2">
              <p className="text-base font-semibold text-ink">
                Preview isn&apos;t available in this demo
              </p>
              <p className="text-sm text-ink-soft">
                {material.fileName || material.title} ({typeLabel}
                {material.sizeKb > 0 ? `, ${formatSize(material.sizeKb)}` : ''})
              </p>
            </div>
          )}
        </div>

        <div className="mt-5 flex justify-end">
          <Button variant="secondary" onClick={onClose}>
            Close
          </Button>
        </div>
      </div>
    </div>
  );
}
