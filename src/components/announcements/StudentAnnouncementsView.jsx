import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Calendar, Megaphone } from 'lucide-react';
import Button from '../Button';
import Card from '../Card';
import FilePreview from '../FilePreview';
import PageHeader from '../PageHeader';
import AnnouncementReadingCard from './AnnouncementReadingCard';
import { useData } from '../../hooks/useData';
import { formatNeededByDate, formatRelativeDate } from '../../utils/dates';
import { announcementsForRole, unreadCount } from '../../utils/selectors';

export default function StudentAnnouncementsView({ course, selectedId }) {
  const navigate = useNavigate();
  const { data, markAnnouncementRead, markMaterialOpened } = useData();
  const [previewMaterial, setPreviewMaterial] = useState(null);

  const sentAnnouncements = useMemo(
    () => announcementsForRole(data, course.id, 'Student'),
    [data, course.id]
  );

  const readSet = useMemo(
    () => new Set(data.studentState?.readAnnouncementIds ?? []),
    [data.studentState]
  );

  const unread = unreadCount(data, course.id);

  // Mark explicit :id route as read when opened
  useEffect(() => {
    if (selectedId && sentAnnouncements.some((a) => a.id === selectedId)) {
      markAnnouncementRead(selectedId);
    }
  }, [selectedId, sentAnnouncements, markAnnouncementRead]);

  const moduleTitleById = useMemo(() => {
    const map = new Map();
    data.modules
      .filter((m) => m.courseId === course.id)
      .forEach((m) => {
        map.set(m.id, m.number === 0 ? m.title : `Week ${m.number}: ${m.title}`);
      });
    return map;
  }, [data.modules, course.id]);

  if (sentAnnouncements.length === 0) {
    return (
      <section>
        <PageHeader
          title="Announcements"
          subtitle={`${course.code} · ${course.name}`}
        />
        <Card className="mx-auto max-w-lg py-10 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-sand text-ink">
            <Megaphone className="h-6 w-6" aria-hidden="true" />
          </div>
          <h2 className="mt-4 text-xl font-extrabold text-ink">
            No announcements yet
          </h2>
          <p className="mt-2 text-base text-ink-soft">
            When your professor posts one, it will appear here.
          </p>
        </Card>
      </section>
    );
  }

  const defaultDesktopAnnouncement =
    sentAnnouncements.find((a) => !readSet.has(a.id)) ?? sentAnnouncements[0];

  const activeAnnouncement = selectedId
    ? sentAnnouncements.find((a) => a.id === selectedId) ??
      defaultDesktopAnnouncement
    : defaultDesktopAnnouncement;

  const attachedMaterial = activeAnnouncement?.attachedMaterialId
    ? data.materials.find(
        (m) => m.id === activeAnnouncement.attachedMaterialId
      ) ?? null
    : null;

  const attachedModuleTitle = attachedMaterial
    ? moduleTitleById.get(attachedMaterial.moduleId) ?? ''
    : '';

  const handleMarkAllRead = () => {
    sentAnnouncements.forEach((ann) => {
      if (!readSet.has(ann.id)) {
        markAnnouncementRead(ann.id);
      }
    });
  };

  const handleSelectAnnouncement = (ann) => {
    markAnnouncementRead(ann.id);
    navigate(`/announcements/${ann.id}`);
  };

  const isMobileDetail = Boolean(selectedId);

  return (
    <section className="space-y-5">
      {isMobileDetail && (
        <div className="lg:hidden">
          <Button
            variant="secondary"
            icon={ArrowLeft}
            onClick={() => navigate('/announcements')}
          >
            Back
          </Button>
        </div>
      )}

      <div className={isMobileDetail ? 'hidden lg:block' : 'block'}>
        <PageHeader
          title="Announcements"
          subtitle={unread > 0 ? `${unread} unread` : 'All caught up'}
          action={
            unread > 0 ? (
              <Button variant="secondary" onClick={handleMarkAllRead}>
                Mark all as read
              </Button>
            ) : null
          }
        />
      </div>

      <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
        {/* Feed column (360px on desktop; hidden on phone when reading a detail) */}
        <div
          className={`w-full lg:w-[360px] lg:shrink-0 ${
            isMobileDetail ? 'hidden lg:block' : 'block'
          }`}
        >
          <Card className="divide-y divide-line overflow-hidden p-0">
            {sentAnnouncements.map((ann) => {
              const isUnread = !readSet.has(ann.id);
              const isSelected = activeAnnouncement?.id === ann.id;
              return (
                <button
                  key={ann.id}
                  type="button"
                  onClick={() => handleSelectAnnouncement(ann)}
                  className={`flex min-h-[76px] w-full items-start gap-3 px-4 py-3.5 text-left transition-colors ${
                    isSelected
                      ? 'bg-yellow-tint'
                      : 'bg-card hover:bg-page'
                  }`}
                >
                  <span className="mt-2 flex h-2.5 w-2.5 shrink-0 items-center justify-center">
                    {isUnread && (
                      <>
                        <span
                          className="h-2 w-2 rounded-full bg-ink"
                          aria-hidden="true"
                        />
                        <span className="sr-only">Unread</span>
                      </>
                    )}
                  </span>

                  <div className="min-w-0 flex-1">
                    <p
                      className={`truncate text-base text-ink ${
                        isUnread ? 'font-bold' : 'font-semibold'
                      }`}
                    >
                      {ann.title}
                    </p>
                    <p className="mt-0.5 text-sm text-ink-soft">
                      {ann.authorName} · {formatRelativeDate(ann.sentAt)}
                    </p>
                    <p className="mt-1 line-clamp-2 text-sm text-ink-soft">
                      {ann.body}
                    </p>
                    {(ann.neededBy || ann.eventAt) && (
                      <p className="mt-1.5 flex items-center gap-1.5 text-sm text-ink-soft">
                        <Calendar
                          className="h-3.5 w-3.5 shrink-0"
                          aria-hidden="true"
                        />
                        <span>
                          Needed by{' '}
                          {formatNeededByDate(ann.neededBy || ann.eventAt)}
                        </span>
                      </p>
                    )}
                  </div>
                </button>
              );
            })}
          </Card>
        </div>

        {/* Reading view */}
        <div
          className={`min-w-0 flex-1 ${
            isMobileDetail ? 'block' : 'hidden lg:block'
          }`}
        >
          <AnnouncementReadingCard
            announcement={activeAnnouncement}
            isUnread={
              activeAnnouncement ? !readSet.has(activeAnnouncement.id) : false
            }
            attachedMaterial={attachedMaterial}
            attachedModuleTitle={attachedModuleTitle}
            onOpenAttachment={(mat) => {
              if (activeAnnouncement) {
                markAnnouncementRead(activeAnnouncement.id);
              }
              markMaterialOpened(mat.id);
              setPreviewMaterial(mat);
            }}
          />
        </div>
      </div>

      <FilePreview
        material={previewMaterial}
        moduleTitle={
          previewMaterial
            ? moduleTitleById.get(previewMaterial.moduleId) ?? ''
            : ''
        }
        onClose={() => setPreviewMaterial(null)}
      />
    </section>
  );
}
