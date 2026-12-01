import { useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useGSAP } from '@gsap/react';
import { Megaphone, Plus } from 'lucide-react';
import Button from '../Button';
import Card from '../Card';
import PageHeader from '../PageHeader';
import AnnouncementFeedRow from './AnnouncementFeedRow';
import { groupAnnouncements } from './announcementUtils';
import { useData } from '../../hooks/useData';
import { announcementsForRole } from '../../utils/selectors';
import { staggerIn } from '../../utils/motion';

const TABS = [
  { key: 'sent', label: 'Sent' },
  { key: 'scheduled', label: 'Scheduled' },
  { key: 'draft', label: 'Drafts' },
];

export default function ProfessorAnnouncementsList({ course }) {
  const { data, publishAnnouncement, updateAnnouncement } = useData();
  const navigate = useNavigate();
  const location = useLocation();

  const initialTab = location.state?.tab || 'sent';
  const [activeTab, setActiveTab] = useState(initialTab);
  const confirmationMessage = location.state?.confirmation || '';
  const listRef = useRef(null);

  useGSAP(
    () => {
      if (!listRef.current) return;
      staggerIn(listRef.current.querySelectorAll('[data-prof-ann-row]'), {
        y: 8,
        limit: 8,
        stagger: 0.04,
      });
    },
    { scope: listRef, dependencies: [activeTab, course.id] }
  );

  const allAnnouncements = announcementsForRole(data, course.id, 'Professor');
  const sent = allAnnouncements.filter(
    (a) => a.status === 'sent' || a.status === 'sending'
  );
  const scheduled = allAnnouncements.filter((a) => a.status === 'scheduled');
  const drafts = allAnnouncements.filter((a) => a.status === 'draft');

  const byTab = {
    sent,
    scheduled,
    draft: drafts,
  };

  const materialById = useMemo(
    () =>
      new Map(
        data.materials
          .filter((m) => m.courseId === course.id)
          .map((m) => [m.id, m])
      ),
    [data.materials, course.id]
  );

  if (allAnnouncements.length === 0) {
    return (
      <section>
        <PageHeader
          title="Announcements"
          subtitle={`${course.code} · ${course.studentCount} students`}
          action={
            <Button
              variant="primary"
              icon={Plus}
              onClick={() => navigate('/announcements/new')}
            >
              Write announcement
            </Button>
          }
        />
        <Card className="mx-auto max-w-lg py-10 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-sand text-ink">
            <Megaphone className="h-6 w-6" aria-hidden="true" />
          </div>
          <h2 className="mt-4 text-xl font-extrabold text-ink">
            No announcements yet
          </h2>
          <p className="mt-2 text-base text-ink-soft">
            Tell your class something important. They&apos;ll see it here.
          </p>
        </Card>
      </section>
    );
  }

  const visibleItems = byTab[activeTab] ?? sent;
  const groups = groupAnnouncements(visibleItems);

  const handleTabKeyDown = (e, index) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      setActiveTab(TABS[(index + 1) % TABS.length].key);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      setActiveTab(TABS[(index - 1 + TABS.length) % TABS.length].key);
    }
  };

  return (
    <section className="space-y-5">
      <PageHeader
        title="Announcements"
        subtitle={`${course.code} · ${course.studentCount} students`}
        action={
          <Button
            variant="primary"
            icon={Plus}
            onClick={() => navigate('/announcements/new')}
          >
            Write announcement
          </Button>
        }
      />

      {confirmationMessage && (
        <div
          role="status"
          className="rounded-xl border border-line bg-yellow-tint px-4 py-3 text-sm font-bold text-ink"
        >
          {confirmationMessage}
        </div>
      )}

      <div
        role="tablist"
        aria-label="Announcement status"
        className="flex gap-6 border-b border-line"
      >
        {TABS.map((tab, index) => {
          const selected = activeTab === tab.key;
          const count = byTab[tab.key].length;
          return (
            <button
              key={tab.key}
              id={`tab-${tab.key}`}
              type="button"
              role="tab"
              aria-selected={selected}
              aria-controls={`panel-${tab.key}`}
              tabIndex={selected ? 0 : -1}
              onClick={() => setActiveTab(tab.key)}
              onKeyDown={(e) => handleTabKeyDown(e, index)}
              className={`min-h-[44px] border-b-2 pb-2.5 text-base transition-colors ${
                selected
                  ? 'border-ink font-extrabold text-ink'
                  : 'border-transparent font-semibold text-ink-soft hover:text-ink'
              }`}
            >
              {tab.label} ({count})
            </button>
          );
        })}
      </div>

      <div
        ref={listRef}
        id={`panel-${activeTab}`}
        role="tabpanel"
        aria-labelledby={`tab-${activeTab}`}
      >
        {visibleItems.length === 0 ? (
          <Card className="py-8 text-center">
            <p className="text-base text-ink-soft">
              {activeTab === 'draft'
                ? 'No drafts'
                : activeTab === 'scheduled'
                  ? 'No scheduled announcements'
                  : 'No sent announcements'}
            </p>
          </Card>
        ) : (
          <Card className="overflow-hidden p-0">
            {groups.map((group) => (
              <div key={group.key}>
                <div className="border-b border-line bg-page px-4 py-2 text-sm font-semibold text-ink-soft lg:sticky lg:top-0 lg:z-10">
                  {group.label}
                </div>
                <div className="divide-y divide-line">
                  {group.items.map((ann) => {
                    const targetUrl =
                      ann.status === 'sent' || ann.status === 'sending'
                        ? `/announcements/${ann.id}`
                        : `/announcements/${ann.id}/edit`;
                    const att = ann.attachedMaterialId
                      ? materialById.get(ann.attachedMaterialId)
                      : null;

                    return (
                      <div key={ann.id} data-prof-ann-row>
                        <AnnouncementFeedRow
                          announcement={ann}
                          role="Professor"
                          attachmentName={att?.fileName || att?.title || ''}
                          onSelect={() => navigate(targetUrl)}
                          professorActions={
                            ann.status === 'scheduled' ? (
                              <>
                                <Button
                                  variant="secondary"
                                  onClick={() => {
                                    publishAnnouncement(ann.id);
                                    navigate(`/announcements/${ann.id}`);
                                  }}
                                >
                                  Publish now
                                </Button>
                                <Button
                                  variant="secondary"
                                  onClick={() =>
                                    updateAnnouncement(ann.id, {
                                      status: 'draft',
                                      scheduledFor: null,
                                    })
                                  }
                                >
                                  Cancel schedule
                                </Button>
                              </>
                            ) : null
                          }
                        />
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </Card>
        )}
      </div>
    </section>
  );
}
