import { useRef, useState } from 'react';
import { useGSAP } from '@gsap/react';
import { Link2, Upload, X } from 'lucide-react';
import Button from '../Button';
import DateSelectField from '../DateSelectField';
import { useDialogA11y } from './useDialogA11y';
import { formatSize, typeFromFileName } from '../../utils/files';
import { slideInPanel } from '../../utils/motion';
import { recordRecentActivity, removeRecentActivity } from '../../utils/recentActivity';
import { upcomingMeetings } from '../../utils/selectors';

export default function AddMaterialPanel({
  isOpen,
  course,
  modules,
  defaultModuleId,
  onClose,
  onSubmitFiles,
  onSubmitLink,
}) {
  const panelRef = useRef(null);
  const fileInputRef = useRef(null);
  const defaultNeededBy =
    upcomingMeetings(course, 1, new Date())[0]?.start.toISOString() ?? null;

  const [mode, setMode] = useState('files');
  const [moduleId, setModuleId] = useState(
    defaultModuleId || modules[0]?.id || ''
  );
  const [neededBy, setNeededBy] = useState(defaultNeededBy);
  const [queuedFiles, setQueuedFiles] = useState([]);
  const [linkTitle, setLinkTitle] = useState('');
  const [linkUrl, setLinkUrl] = useState('');
  const [isDragging, setIsDragging] = useState(false);

  const handleClose = () => {
    if (mode === 'files' && queuedFiles.length > 0) {
      recordRecentActivity('Professor', course.id, {
        id: 'unsaved-upload',
        kind: 'unsaved-upload',
        title: queuedFiles[0].title || queuedFiles[0].file.name,
        moduleId,
      });
    } else if (mode === 'link' && linkTitle.trim()) {
      recordRecentActivity('Professor', course.id, {
        id: 'unsaved-upload',
        kind: 'unsaved-upload',
        title: linkTitle.trim(),
        moduleId,
      });
    }
    onClose();
  };

  useDialogA11y(isOpen, handleClose, panelRef);

  useGSAP(
    () => {
      if (isOpen && panelRef.current) {
        const side =
          typeof window !== 'undefined' && window.innerWidth < 1024
            ? 'bottom'
            : 'right';
        slideInPanel(panelRef.current, side);
      }
    },
    { dependencies: [isOpen] }
  );

  if (!isOpen) return null;

  const addPickedFiles = (fileList) => {
    const incoming = Array.from(fileList || []).map((file) => ({
      key: `${file.name}-${file.size}-${Math.random().toString(36).slice(2, 7)}`,
      file,
      title: file.name,
      type: typeFromFileName(file.name),
      sizeKb: Math.max(1, Math.round(file.size / 1024)),
    }));
    if (incoming.length > 0) {
      setQueuedFiles((prev) => [...prev, ...incoming]);
    }
  };

  const canSubmit =
    mode === 'files'
      ? queuedFiles.length > 0 && Boolean(moduleId)
      : Boolean(linkTitle.trim() && linkUrl.trim() && moduleId);

  const handleSubmit = (status) => {
    if (!canSubmit) return;
    removeRecentActivity('Professor', course.id, 'unsaved-upload');
    if (mode === 'files') {
      onSubmitFiles({
        moduleId,
        status,
        neededBy,
        items: queuedFiles.map((item) => ({
          file: item.file,
          title: item.title.trim() || item.file.name,
          fileName: item.file.name,
          type: item.type,
          sizeKb: item.sizeKb,
        })),
      });
    } else {
      onSubmitLink({
        moduleId,
        status,
        neededBy,
        title: linkTitle.trim(),
        url: linkUrl.trim(),
      });
    }
  };

  return (
    <div
      data-lenis-prevent
      className="fixed inset-0 z-50 flex justify-end bg-ink/40"
      onClick={(e) => {
        if (e.target === e.currentTarget) handleClose();
      }}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="add-material-heading"
        tabIndex={-1}
        className="flex h-full w-full flex-col bg-card lg:max-w-[460px] lg:border-l lg:border-line"
      >
        <div className="flex items-center justify-between border-b border-line px-5 py-4">
          <h2
            id="add-material-heading"
            className="text-xl font-extrabold text-ink"
          >
            Add material
          </h2>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close add material panel"
            className="flex h-11 w-11 items-center justify-center rounded-full border border-line-strong bg-card text-ink transition-colors hover:bg-page"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto px-5 py-5">
          <div>
            <label
              htmlFor="upload-to-module"
              className="mb-1.5 block text-sm font-semibold text-ink"
            >
              Upload to
            </label>
            <select
              id="upload-to-module"
              value={moduleId}
              onChange={(e) => setModuleId(e.target.value)}
              className="min-h-[44px] w-full rounded-xl border border-line-strong bg-card px-3 py-2 text-base text-ink"
            >
              {modules.map((mod) => (
                <option key={mod.id} value={mod.id}>
                  {mod.number === 0
                    ? mod.title
                    : `Week ${mod.number}: ${mod.title}`}
                </option>
              ))}
            </select>
          </div>

          <DateSelectField
            id="material-needed-by"
            label="Needed by"
            course={course}
            value={neededBy}
            onChange={setNeededBy}
          />

          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-ink-soft">
              {mode === 'files' ? 'Files' : 'External link'}
            </span>
            <button
              type="button"
              onClick={() =>
                setMode((prev) => (prev === 'files' ? 'link' : 'files'))
              }
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full px-2 text-sm font-bold text-ink underline"
            >
              <Link2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>
                {mode === 'files'
                  ? 'Add a link instead'
                  : 'Upload files instead'}
              </span>
            </button>
          </div>

          {mode === 'files' ? (
            <>
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsDragging(false);
                  addPickedFiles(e.dataTransfer.files);
                }}
                className={`rounded-2xl border-2 border-dashed p-6 text-center transition-colors ${isDragging
                  ? 'border-ink bg-yellow-tint'
                  : 'border-line-strong bg-page'
                  }`}
              >
                <Upload
                  className="mx-auto h-6 w-6 text-ink"
                  aria-hidden="true"
                />
                <p className="mt-2 text-base font-semibold text-ink">
                  Drag files here or choose files
                </p>
                <p className="mt-1 text-sm text-ink-soft">
                  You can select multiple files at once
                </p>
                <input
                  ref={fileInputRef}
                  type="file"
                  multiple
                  onChange={(e) => {
                    addPickedFiles(e.target.files);
                    e.target.value = '';
                  }}
                  className="sr-only"
                  id="material-file-input"
                />
                <div className="mt-4">
                  <Button
                    variant="secondary"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    Choose files
                  </Button>
                </div>
              </div>

              {queuedFiles.length > 0 && (
                <div className="space-y-3">
                  <p className="text-sm font-semibold text-ink-soft">
                    Selected files ({queuedFiles.length})
                  </p>
                  {queuedFiles.map((item) => (
                    <div
                      key={item.key}
                      className="rounded-xl border border-line bg-page p-3"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          <label
                            htmlFor={`file-title-${item.key}`}
                            className="mb-1 block text-sm font-semibold text-ink"
                          >
                            Title
                          </label>
                          <input
                            id={`file-title-${item.key}`}
                            type="text"
                            value={item.title}
                            onChange={(e) =>
                              setQueuedFiles((prev) =>
                                prev.map((f) =>
                                  f.key === item.key
                                    ? { ...f, title: e.target.value }
                                    : f
                                )
                              )
                            }
                            className="min-h-[44px] w-full rounded-xl border border-line-strong bg-card px-3 py-2 text-base text-ink"
                          />
                        </div>
                        <button
                          type="button"
                          aria-label={`Remove ${item.title}`}
                          onClick={() =>
                            setQueuedFiles((prev) =>
                              prev.filter((f) => f.key !== item.key)
                            )
                          }
                          className="mt-6 flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-line-strong bg-card text-ink hover:bg-page"
                        >
                          <X className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>
                      <p className="mt-1.5 text-sm text-ink-soft">
                        {item.type.toUpperCase()} · {formatSize(item.sizeKb)}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </>
          ) : (
            <div className="space-y-4">
              <div>
                <label
                  htmlFor="link-url-input"
                  className="mb-1.5 block text-sm font-semibold text-ink"
                >
                  URL
                </label>
                <input
                  id="link-url-input"
                  type="url"
                  value={linkUrl}
                  onChange={(e) => setLinkUrl(e.target.value)}
                  placeholder="https://example.com/reading"
                  className="min-h-[44px] w-full rounded-xl border border-line-strong bg-card px-3 py-2 text-base text-ink"
                />
              </div>
              <div>
                <label
                  htmlFor="link-title-input"
                  className="mb-1.5 block text-sm font-semibold text-ink"
                >
                  Title
                </label>
                <input
                  id="link-title-input"
                  type="text"
                  value={linkTitle}
                  onChange={(e) => setLinkTitle(e.target.value)}
                  placeholder="e.g. Reading: Chapter 15"
                  className="min-h-[44px] w-full rounded-xl border border-line-strong bg-card px-3 py-2 text-base text-ink"
                />
              </div>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2 border-t border-line bg-card px-5 py-4 pb-[calc(1rem+env(safe-area-inset-bottom))]">
          <Button variant="secondary" onClick={handleClose}>
            Cancel
          </Button>
          <Button
            variant="secondary"
            disabled={!canSubmit}
            onClick={() => handleSubmit('draft')}
            className="disabled:cursor-not-allowed disabled:opacity-50"
          >
            Save as draft
          </Button>
          <Button
            variant="primary"
            disabled={!canSubmit}
            onClick={() => handleSubmit('published')}
            className="disabled:cursor-not-allowed disabled:opacity-50"
          >
            Upload and publish
          </Button>
        </div>
      </div>
    </div>
  );
}
