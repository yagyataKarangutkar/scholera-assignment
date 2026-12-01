import { useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AlertTriangle, ArrowLeft, X } from 'lucide-react';
import Button from '../Button';
import Card from '../Card';
import DateSelectField from '../DateSelectField';
import FileTile from '../FileTile';
import PageHeader from '../PageHeader';
import AnnouncementReadingCard from './AnnouncementReadingCard';
import { ANNOUNCEMENT_CATEGORIES } from './announcementUtils';
import ConfirmSendDialog from './ConfirmSendDialog';
import ProfessorAnnouncementStatusPanel from './ProfessorAnnouncementStatusPanel';
import { useAppState } from '../../hooks/useAppState';
import { useData } from '../../hooks/useData';
import { formatDateTime, formatMonthDay } from '../../utils/dates';
import { formatSize } from '../../utils/files';
import { upcomingMeetings } from '../../utils/selectors';
import { useDialogA11y } from '../modules/useDialogA11y';

function defaultFutureDateTime() {
  const d = new Date(Date.now() + 24 * 60 * 60 * 1000);
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return { date: `${yyyy}-${mm}-${dd}`, time: '09:00' };
}

export default function ProfessorComposerView({ course, existingAnnouncement }) {
  const navigate = useNavigate();
  const location = useLocation();
  const prefill = !existingAnnouncement ? location.state?.prefill : null;
  const { setRole } = useAppState();
  const {
    data,
    createAnnouncement,
    updateAnnouncement,
    publishAnnouncement,
    scheduleAnnouncement,
  } = useData();

  const isSentOrSending =
    existingAnnouncement &&
    (existingAnnouncement.status === 'sent' ||
      existingAnnouncement.status === 'sending');

  const initialSchedule = useMemo(() => {
    if (existingAnnouncement?.scheduledFor) {
      const d = new Date(existingAnnouncement.scheduledFor);
      if (!Number.isNaN(d.getTime())) {
        const yyyy = d.getFullYear();
        const mm = String(d.getMonth() + 1).padStart(2, '0');
        const dd = String(d.getDate()).padStart(2, '0');
        const hh = String(d.getHours()).padStart(2, '0');
        const min = String(d.getMinutes()).padStart(2, '0');
        return { date: `${yyyy}-${mm}-${dd}`, time: `${hh}:${min}` };
      }
    }
    return defaultFutureDateTime();
  }, [existingAnnouncement]);

  const initialTitle = existingAnnouncement?.title ?? prefill?.title ?? '';
  const initialBody = existingAnnouncement?.body ?? prefill?.body ?? '';
  const initialAttachments = existingAnnouncement
    ? Array.isArray(existingAnnouncement.attachments) &&
      existingAnnouncement.attachments.length > 0
      ? existingAnnouncement.attachments
      : existingAnnouncement.attachedMaterialId
        ? [existingAnnouncement.attachedMaterialId]
        : []
    : Array.isArray(prefill?.attachments) && prefill.attachments.length > 0
      ? prefill.attachments
      : prefill?.attachedMaterialId
        ? [prefill.attachedMaterialId]
        : [];

  const [title, setTitle] = useState(initialTitle);
  const [body, setBody] = useState(initialBody);
  const [attachments, setAttachments] = useState(initialAttachments);
  const [discardConfirmOpen, setDiscardConfirmOpen] = useState(false);
  const discardDialogRef = useRef(null);
  useDialogA11y(
    discardConfirmOpen,
    () => setDiscardConfirmOpen(false),
    discardDialogRef
  );
  const defaultNextClassIso =
    upcomingMeetings(course, 1, new Date())[0]?.start.toISOString() ?? null;

  const [eventAt, setEventAt] = useState(
    existingAnnouncement
      ? existingAnnouncement.neededBy ?? existingAnnouncement.eventAt ?? null
      : prefill?.eventAt ?? defaultNextClassIso
  );
  const [category, setCategory] = useState(
    existingAnnouncement?.category ??
      prefill?.category ??
      (initialAttachments.length > 0 ? 'New material' : 'Announcement')
  );
  const [important, setImportant] = useState(
    Boolean(existingAnnouncement?.important)
  );
  const [confirmReplaceImportant, setConfirmReplaceImportant] = useState(false);
  const [when, setWhen] = useState(
    existingAnnouncement?.status === 'scheduled' ? 'schedule' : 'now'
  );
  const [schedDate, setSchedDate] = useState(initialSchedule.date);
  const [schedTime, setSchedTime] = useState(initialSchedule.time);
  const [errors, setErrors] = useState({});
  const [confirmOpen, setConfirmOpen] = useState(false);

  const titleRef = useRef(null);
  const bodyRef = useRef(null);
  const dateRef = useRef(null);

  const publishedMaterials = useMemo(
    () =>
      data.materials.filter(
        (m) =>
          m.courseId === course.id &&
          m.status === 'published' &&
          m.uploadState === 'ready'
      ),
    [data.materials, course.id]
  );

  const moduleTitleById = useMemo(() => {
    const map = new Map();
    data.modules
      .filter((m) => m.courseId === course.id)
      .forEach((m) => {
        map.set(m.id, m.number === 0 ? m.title : `Week ${m.number}: ${m.title}`);
      });
    return map;
  }, [data.modules, course.id]);

  const selectedMaterials = useMemo(
    () =>
      attachments
        .map((id) => publishedMaterials.find((m) => m.id === id))
        .filter(Boolean),
    [publishedMaterials, attachments]
  );

  const alreadyAnnouncedMaterial = useMemo(
    () => selectedMaterials.find((m) => Boolean(m.announcedAt)) ?? null,
    [selectedMaterials]
  );

  const isDirty = title !== initialTitle || body !== initialBody;

  const handleRequestClose = () => {
    if (isDirty) {
      setDiscardConfirmOpen(true);
    } else {
      navigate('/announcements');
    }
  };

  const existingImportant = useMemo(
    () =>
      data.announcements.find(
        (a) =>
          a.courseId === course.id &&
          a.important &&
          a.id !== existingAnnouncement?.id
      ) ?? null,
    [data.announcements, course.id, existingAnnouncement?.id]
  );

  // Stage 2 & 3 detail view for sent/sending announcements
  if (isSentOrSending) {
    const annIds =
      Array.isArray(existingAnnouncement.attachments) &&
      existingAnnouncement.attachments.length > 0
        ? existingAnnouncement.attachments
        : existingAnnouncement.attachedMaterialId
          ? [existingAnnouncement.attachedMaterialId]
          : [];
    const annMaterials = annIds.map((id) => {
      const mat = data.materials.find((m) => m.id === id) ?? null;
      return {
        id,
        material: mat,
        moduleTitle: mat ? moduleTitleById.get(mat.moduleId) ?? '' : '',
      };
    });

    return (
      <section className="space-y-5">
        <div>
          <Link
            to="/announcements"
            className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-bold text-ink underline"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Back to announcements</span>
          </Link>
        </div>

        <PageHeader
          title="Announcement"
          subtitle={`${course.code} · ${course.studentCount} students`}
        />

        <div className="max-w-3xl">
          <AnnouncementReadingCard
            announcement={existingAnnouncement}
            attachedMaterials={annMaterials}
            deliveryBlock={
              <ProfessorAnnouncementStatusPanel
                announcement={existingAnnouncement}
                onViewAsStudent={() => {
                  setRole('Student');
                  navigate(`/announcements/${existingAnnouncement.id}`);
                }}
              />
            }
          />
        </div>
      </section>
    );
  }

  const getScheduledIso = () => {
    if (!schedDate || !schedTime) return null;
    const d = new Date(`${schedDate}T${schedTime}`);
    return Number.isNaN(d.getTime()) ? null : d.toISOString();
  };

  const validateForSend = () => {
    const nextErrors = {};
    if (!title.trim()) {
      nextErrors.title = 'Title is required.';
    }
    if (!body.trim()) {
      nextErrors.body = 'Message is required.';
    }
    if (when === 'schedule') {
      const iso = getScheduledIso();
      if (!iso || new Date(iso).getTime() <= Date.now()) {
        nextErrors.schedule = 'Scheduled time must be in the future.';
      }
    }
    if (important && existingImportant && !confirmReplaceImportant) {
      nextErrors.important =
        'Confirm replacing the current important announcement.';
    }

    setErrors(nextErrors);
    if (nextErrors.title) {
      titleRef.current?.focus();
      return false;
    }
    if (nextErrors.body) {
      bodyRef.current?.focus();
      return false;
    }
    if (nextErrors.schedule) {
      dateRef.current?.focus();
      return false;
    }
    if (nextErrors.important) {
      return false;
    }
    return true;
  };

  const upsertDraft = () => {
    const fields = {
      courseId: course.id,
      title: title.trim(),
      body: body.trim(),
      attachedMaterialId: attachments[0] ?? null,
      attachments,
      neededBy: eventAt || null,
      eventAt: eventAt || null,
      category,
      important,
      audienceCount: course.studentCount,
      authorName: course.professorName,
    };

    if (existingAnnouncement) {
      updateAnnouncement(existingAnnouncement.id, fields);
      return existingAnnouncement.id;
    }
    return createAnnouncement(fields);
  };

  const handleSaveDraft = () => {
    if (!title.trim()) {
      setErrors({ title: 'Title is required to save a draft.' });
      titleRef.current?.focus();
      return;
    }
    const id = upsertDraft();
    updateAnnouncement(id, { status: 'draft', scheduledFor: null });
    navigate('/announcements', { state: { tab: 'draft' } });
  };

  const handleConfirmSend = () => {
    const id = upsertDraft();
    setConfirmOpen(false);
    if (when === 'schedule') {
      const iso = getScheduledIso();
      scheduleAnnouncement(id, iso);
      navigate('/announcements', {
        state: {
          tab: 'scheduled',
          confirmation: `Announcement scheduled for ${formatDateTime(iso)}.`,
        },
      });
    } else {
      publishAnnouncement(id);
      navigate(`/announcements/${id}`);
    }
  };

  const scheduledIso = getScheduledIso();
  const primaryLabel =
    when === 'schedule'
      ? `Schedule for ${scheduledIso ? formatDateTime(scheduledIso) : 'later'}`
      : `Send to ${course.studentCount} students`;

  const previewAnnouncement = {
    id: existingAnnouncement?.id ?? 'preview',
    courseId: course.id,
    title: title.trim() || 'Untitled announcement',
    body: body.trim() || 'Your message will appear here.',
    authorName: course.professorName,
    audienceCount: course.studentCount,
    attachedMaterialId: attachments[0] ?? null,
    attachments,
    neededBy: eventAt || null,
    eventAt: eventAt || null,
    category,
    important,
    sentAt: null,
  };

  const previewMaterials = selectedMaterials.map((mat) => ({
    id: mat.id,
    material: mat,
    moduleTitle: moduleTitleById.get(mat.moduleId) ?? '',
  }));

  return (
    <section className="space-y-5">
      <div>
        <button
          type="button"
          onClick={handleRequestClose}
          className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-bold text-ink underline"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back to announcements</span>
        </button>
      </div>

      <PageHeader
        title={existingAnnouncement ? 'Edit announcement' : 'New announcement'}
        subtitle={`${course.code} · ${course.studentCount} students`}
      />

      {alreadyAnnouncedMaterial && (
        <div
          role="note"
          className="rounded-xl border border-line bg-yellow-tint px-4 py-3 text-sm font-semibold text-ink"
        >
          You already announced this file on{' '}
          {formatMonthDay(alreadyAnnouncedMaterial.announcedAt)}.
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr] lg:items-start">
        <Card className="space-y-5">
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label
                htmlFor="ann-title"
                className="text-sm font-semibold text-ink"
              >
                Title
              </label>
              <span className="text-sm text-ink-soft">
                {title.length}/120
              </span>
            </div>
            <input
              ref={titleRef}
              id="ann-title"
              type="text"
              maxLength={120}
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (errors.title) setErrors((prev) => ({ ...prev, title: '' }));
              }}
              placeholder="e.g. Lab 14 handout is up"
              className="min-h-[44px] w-full rounded-xl border border-line-strong bg-card px-3 py-2 text-base text-ink"
            />
            {errors.title && (
              <p className="mt-1.5 flex items-center gap-1.5 text-sm font-semibold text-error">
                <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{errors.title}</span>
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="ann-body"
              className="mb-1.5 block text-sm font-semibold text-ink"
            >
              Message
            </label>
            <textarea
              ref={bodyRef}
              id="ann-body"
              rows={5}
              value={body}
              onChange={(e) => {
                setBody(e.target.value);
                if (errors.body) setErrors((prev) => ({ ...prev, body: '' }));
              }}
              placeholder="Write a clear message for your students…"
              className="w-full rounded-xl border border-line-strong bg-card px-3 py-2.5 text-base text-ink"
            />
            {errors.body && (
              <p className="mt-1.5 flex items-center gap-1.5 text-sm font-semibold text-error">
                <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{errors.body}</span>
              </p>
            )}
          </div>

          <div className="space-y-3">
            <label
              htmlFor="ann-attachment"
              className="block text-sm font-semibold text-ink"
            >
              Attach materials (optional, up to 5)
            </label>
            {selectedMaterials.map((mat) => (
              <div
                key={mat.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-page p-3"
              >
                <div className="flex min-w-0 flex-1 items-center gap-3">
                  <FileTile type={mat.type} />
                  <div className="min-w-0">
                    <p className="truncate text-base font-semibold text-ink">
                      {mat.fileName || mat.title}
                    </p>
                    <p className="text-sm text-ink-soft">
                      {mat.type.toUpperCase()}
                      {mat.type !== 'link' && mat.sizeKb > 0
                        ? ` · ${formatSize(mat.sizeKb)}`
                        : ''}
                    </p>
                  </div>
                </div>
                <Button
                  variant="secondary"
                  icon={X}
                  onClick={() =>
                    setAttachments((prev) => prev.filter((id) => id !== mat.id))
                  }
                >
                  Remove
                </Button>
              </div>
            ))}
            {attachments.length < 5 && (
              <select
                id="ann-attachment"
                value=""
                onChange={(e) => {
                  const nextId = e.target.value;
                  if (!nextId || attachments.includes(nextId)) return;
                  setAttachments((prev) => [...prev, nextId].slice(0, 5));
                  if (!eventAt) {
                    const mat = publishedMaterials.find((m) => m.id === nextId);
                    if (mat?.neededBy) {
                      setEventAt(mat.neededBy);
                    }
                  }
                }}
                className="min-h-[44px] w-full rounded-xl border border-line-strong bg-card px-3 py-2 text-base text-ink"
              >
                <option value="">
                  {attachments.length > 0 ? 'Add another material…' : 'None'}
                </option>
                {publishedMaterials
                  .filter((mat) => !attachments.includes(mat.id))
                  .map((mat) => (
                    <option key={mat.id} value={mat.id}>
                      {mat.title}
                    </option>
                  ))}
              </select>
            )}
          </div>

          <DateSelectField
            id="ann-event-at"
            label="Needed by (optional)"
            course={course}
            value={eventAt}
            onChange={setEventAt}
          />

          <div>
            <label
              htmlFor="ann-category"
              className="mb-1.5 block text-sm font-semibold text-ink"
            >
              Category
            </label>
            <select
              id="ann-category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="min-h-[44px] w-full rounded-xl border border-line-strong bg-card px-3 py-2 text-base text-ink"
            >
              {ANNOUNCEMENT_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-2 rounded-xl border border-line bg-page p-3.5">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-base font-bold text-ink">Important</p>
                <p className="text-sm text-ink-soft">
                  Pins to the top. One per class.
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={important}
                aria-label="Mark as important"
                onClick={() => {
                  const next = !important;
                  setImportant(next);
                  if (!next) {
                    setConfirmReplaceImportant(false);
                    setErrors((prev) => ({ ...prev, important: '' }));
                  }
                }}
                className={`relative inline-flex h-8 w-14 shrink-0 items-center rounded-full border transition-colors ${
                  important
                    ? 'border-ink bg-ink'
                    : 'border-line-strong bg-card'
                }`}
              >
                <span
                  className={`inline-block h-6 w-6 rounded-full transition-transform ${
                    important
                      ? 'translate-x-7 bg-white'
                      : 'translate-x-1 bg-ink'
                  }`}
                />
              </button>
            </div>

            {important && existingImportant && (
              <div className="space-y-2 border-t border-line pt-2.5">
                <p className="flex items-center gap-1.5 text-sm font-semibold text-error">
                  <AlertTriangle
                    className="h-4 w-4 shrink-0"
                    aria-hidden="true"
                  />
                  <span>
                    This will replace the current important announcement (
                    {existingImportant.title})
                  </span>
                </p>
                <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 text-sm font-semibold text-ink">
                  <input
                    type="checkbox"
                    checked={confirmReplaceImportant}
                    onChange={(e) => {
                      setConfirmReplaceImportant(e.target.checked);
                      if (e.target.checked && errors.important) {
                        setErrors((prev) => ({ ...prev, important: '' }));
                      }
                    }}
                    className="h-4 w-4 accent-ink"
                  />
                  <span>Confirm replacing important announcement</span>
                </label>
                {errors.important && (
                  <p className="text-sm font-semibold text-error">
                    {errors.important}
                  </p>
                )}
              </div>
            )}
          </div>

          <div className="text-sm font-semibold text-ink">
            To: All {course.studentCount} students in {course.code}
          </div>

          <fieldset className="space-y-3">
            <legend className="text-sm font-semibold text-ink">When</legend>
            <div className="flex flex-wrap gap-4">
              <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 text-base text-ink">
                <input
                  type="radio"
                  name="when"
                  value="now"
                  checked={when === 'now'}
                  onChange={() => setWhen('now')}
                  className="h-4 w-4 accent-ink"
                />
                <span>Publish now</span>
              </label>
              <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 text-base text-ink">
                <input
                  type="radio"
                  name="when"
                  value="schedule"
                  checked={when === 'schedule'}
                  onChange={() => setWhen('schedule')}
                  className="h-4 w-4 accent-ink"
                />
                <span>Schedule for later</span>
              </label>
            </div>

            {when === 'schedule' && (
              <div className="space-y-2">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="ann-date"
                      className="mb-1 block text-sm font-semibold text-ink-soft"
                    >
                      Date
                    </label>
                    <input
                      ref={dateRef}
                      id="ann-date"
                      type="date"
                      value={schedDate}
                      onChange={(e) => {
                        setSchedDate(e.target.value);
                        if (errors.schedule) {
                          setErrors((prev) => ({ ...prev, schedule: '' }));
                        }
                      }}
                      className="min-h-[44px] w-full rounded-xl border border-line-strong bg-card px-3 py-2 text-base text-ink"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="ann-time"
                      className="mb-1 block text-sm font-semibold text-ink-soft"
                    >
                      Time
                    </label>
                    <input
                      id="ann-time"
                      type="time"
                      value={schedTime}
                      onChange={(e) => {
                        setSchedTime(e.target.value);
                        if (errors.schedule) {
                          setErrors((prev) => ({ ...prev, schedule: '' }));
                        }
                      }}
                      className="min-h-[44px] w-full rounded-xl border border-line-strong bg-card px-3 py-2 text-base text-ink"
                    />
                  </div>
                </div>
                {errors.schedule && (
                  <p className="flex items-center gap-1.5 text-sm font-semibold text-error">
                    <AlertTriangle
                      className="h-4 w-4 shrink-0"
                      aria-hidden="true"
                    />
                    <span>{errors.schedule}</span>
                  </p>
                )}
              </div>
            )}
          </fieldset>

          <div className="sticky bottom-0 z-20 -mx-5 flex flex-wrap items-center gap-3 border-t border-line bg-card px-5 py-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] lg:static lg:mx-0 lg:border-0 lg:bg-transparent lg:px-0 lg:py-0 lg:pt-2">
            <Button
              variant="primary"
              onClick={() => {
                if (validateForSend()) {
                  setConfirmOpen(true);
                }
              }}
            >
              {primaryLabel}
            </Button>
            <Button variant="secondary" onClick={handleSaveDraft}>
              Save draft
            </Button>
            <button
              type="button"
              onClick={handleRequestClose}
              className="inline-flex min-h-[44px] items-center px-2 text-base font-semibold text-ink underline"
            >
              Cancel
            </button>
          </div>
        </Card>

        {/* Stage 1: live Student preview */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold uppercase tracking-wide text-ink-soft">
              Student preview
            </h2>
          </div>
          <AnnouncementReadingCard
            announcement={previewAnnouncement}
            attachedMaterials={previewMaterials}
          />
          <p className="text-sm font-semibold text-ink-soft">
            {course.studentCount} students will be notified.
          </p>
        </div>
      </div>

      <ConfirmSendDialog
        isOpen={confirmOpen}
        isScheduling={when === 'schedule'}
        studentCount={course.studentCount}
        title={title.trim()}
        attachmentName={
          selectedMaterials.length > 0
            ? selectedMaterials
                .map((m) => m.fileName || m.title)
                .join(', ')
            : ''
        }
        whenLabel={
          when === 'schedule' && scheduledIso
            ? formatDateTime(scheduledIso)
            : 'Immediately'
        }
        onConfirm={handleConfirmSend}
        onClose={() => setConfirmOpen(false)}
      />

      {discardConfirmOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setDiscardConfirmOpen(false);
          }}
        >
          <div
            ref={discardDialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="discard-ann-title"
            tabIndex={-1}
            className="w-full max-w-md rounded-2xl border border-line bg-card p-6"
          >
            <h2
              id="discard-ann-title"
              className="text-xl font-extrabold text-ink"
            >
              Discard this announcement?
            </h2>
            <p className="mt-2 text-base text-ink-soft">
              Your changes haven&apos;t been saved.
            </p>
            <div className="mt-5 flex flex-wrap justify-end gap-2.5">
              <Button
                variant="secondary"
                onClick={() => setDiscardConfirmOpen(false)}
              >
                Keep editing
              </Button>
              <Button
                variant="primary"
                onClick={() => navigate('/announcements')}
              >
                Discard
              </Button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
