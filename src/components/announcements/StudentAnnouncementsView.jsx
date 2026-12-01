import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useGSAP } from '@gsap/react';
import { ArrowLeft, Megaphone } from 'lucide-react';
import Button from '../Button';
import Card from '../Card';
import FilePreview from '../FilePreview';
import PageHeader from '../PageHeader';
import AnnouncementFeedRow from './AnnouncementFeedRow';
import AnnouncementReadingCard from './AnnouncementReadingCard';
import { groupAnnouncements } from './announcementUtils';
import { useData } from '../../hooks/useData';
import { announcementsForRole, unreadCount } from '../../utils/selectors';
import { fadeSlideIn, slideInPanel, staggerIn } from '../../utils/motion';

export default function StudentAnnouncementsView({ course, selectedId }) {
  const navigate = useNavigate();
  const { data, markAnnouncementRead, markMaterialOpened } = useData();
  const [previewMaterial, setPreviewMaterial] = useState(null);
  const feedRef = useRef(null);
  const readingRef = useRef(null);

  const sentAnnouncements = useMemo(
    () => announcementsForRole(data, course.id, 'Student'),
    [data, course.id]
  );

  const readSet = useMemo(
    () => new Set(data.studentState?.readAnnouncementIds ?? []),
    [data.studentState]
  );

  const unread = unreadCount(data, course.id);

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

  const materialById = useMemo(
    () =>
      new Map(
        data.materials
          .filter((m) => m.courseId === course.id)
          .map((m) => [m.id, m])
      ),
    [data.materials, course.id]
  );

  const groups = useMemo(
    () => groupAnnouncements(sentAnnouncements),
    [sentAnnouncements]
  );

  // Determine which up-to-3 unread announcements get the "New" yellow chip
  const newChipIds = useMemo(() => {
    const ids = new Set();
    for (const group of groups) {
      for (const ann of group.items) {
        if (!readSet.has(ann.id) && !ann.important) {
          ids.add(ann.id);
          if (ids.size >= 3) return ids;
        }
      }
    }
    return ids;
  }, [groups, readSet]);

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

  const activeAnnouncement = selectedId
    ? sentAnnouncements.find((a) => a.id === selectedId) ?? null
    : null;

  const activeAttachmentIds = activeAnnouncement
    ? Array.isArray(activeAnnouncement.attachments) &&
      activeAnnouncement.attachments.length > 0
      ? activeAnnouncement.attachments
      : activeAnnouncement.attachedMaterialId
        ? [activeAnnouncement.attachedMaterialId]
        : []
    : [];

  const attachedMaterials = activeAttachmentIds.map((id) => {
    const mat = materialById.get(id) ?? null;
    return {
      id,
      material: mat,
      moduleTitle: mat ? moduleTitleById.get(mat.moduleId) ?? '' : '',
    };
  });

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

  const isMobileDetail = Boolean(selectedId && activeAnnouncement);

  useGSAP(
    () => {
      if (!feedRef.current) return;
      staggerIn(feedRef.current.querySelectorAll('[data-ann-row]'), {
        y: 8,
        limit: 8,
        stagger: 0.04,
      });
    },
    { scope: feedRef, dependencies: [course.id] }
  );

  useGSAP(
    () => {
      if (!readingRef.current || !activeAnnouncement) return;
      const isDesktop =
        typeof window !== 'undefined' && window.innerWidth >= 1024;
      if (isDesktop) {
        fadeSlideIn(readingRef.current, { y: 8, duration: 0.2 });
      } else {
        slideInPanel(readingRef.current, 'right');
      }
    },
    { scope: readingRef, dependencies: [activeAnnouncement?.id, isMobileDetail] }
  );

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
        {/* Feed column (420px on desktop; hidden on phone when reading a detail) */}
        <div
          ref={feedRef}
          className={`w-full lg:w-[420px] lg:shrink-0 ${
            isMobileDetail ? 'hidden lg:block' : 'block'
          }`}
        >
          <Card className="overflow-hidden p-0">
            {groups.map((group) => (
              <div key={group.key}>
                <div className="border-b border-line bg-page px-4 py-2 text-sm font-semibold text-ink-soft lg:sticky lg:top-0 lg:z-10">
                  {group.label}
                </div>
                <div className="divide-y divide-line">
                  {group.items.map((ann) => {
                    const isUnread = !readSet.has(ann.id);
                    const isSelected = activeAnnouncement?.id === ann.id;
                    const att = ann.attachedMaterialId
                      ? materialById.get(ann.attachedMaterialId)
                      : null;

                    return (
                      <div key={ann.id} data-ann-row>
                        <AnnouncementFeedRow
                          announcement={ann}
                          role="Student"
                          isSelected={isSelected}
                          isUnread={isUnread}
                          showNewChip={newChipIds.has(ann.id)}
                          attachmentName={att?.fileName || att?.title || ''}
                          onSelect={() => handleSelectAnnouncement(ann)}
                        />
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </Card>
        </div>

        {/* Reading pane */}
        <div
          ref={readingRef}
          className={`min-w-0 flex-1 ${
            isMobileDetail ? 'block' : 'hidden lg:block'
          }`}
        >
          {activeAnnouncement ? (
            <AnnouncementReadingCard
              announcement={activeAnnouncement}
              isUnread={!readSet.has(activeAnnouncement.id)}
              attachedMaterials={attachedMaterials}
              onOpenAttachment={(mat) => {
                markAnnouncementRead(activeAnnouncement.id);
                markMaterialOpened(mat.id);
                setPreviewMaterial(mat);
              }}
              onShowInModule={(mat) => {
                markAnnouncementRead(activeAnnouncement.id);
                navigate('/modules', {
                  state: { focusMaterialId: mat.id },
                });
              }}
            />
          ) : (
            <Card className="py-12 text-center">
              <p className="text-base text-ink-soft">
                Select an announcement to read it.
              </p>
            </Card>
          )}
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
