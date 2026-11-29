import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Megaphone, Paperclip, Plus } from 'lucide-react';
import Button from '../Button';
import Card from '../Card';
import PageHeader from '../PageHeader';
import StatusChip from '../StatusChip';
import { useData } from '../../hooks/useData';
import { formatDateTime, formatRelativeDate } from '../../utils/dates';
import { announcementsForRole } from '../../utils/selectors';

const TABS = [
  { key: 'draft', label: 'Drafts' },
  { key: 'scheduled', label: 'Scheduled' },
  { key: 'sent', label: 'Sent' },
];

export default function ProfessorAnnouncementsList({ course }) {
  const { data, publishAnnouncement, updateAnnouncement } = useData();
  const navigate = useNavigate();
  const location = useLocation();

  const initialTab = location.state?.tab || 'sent';
  const [activeTab, setActiveTab] = useState(initialTab);
  const confirmationMessage = location.state?.confirmation || '';

  const allAnnouncements = announcementsForRole(data, course.id, 'Professor');
  const drafts = allAnnouncements.filter((a) => a.status === 'draft');
  const scheduled = allAnnouncements.filter((a) => a.status === 'scheduled');
  const sent = allAnnouncements.filter(
    (a) => a.status === 'sent' || a.status === 'sending'
  );

  const byTab = {
    draft: drafts,
    scheduled,
    sent,
  };

  if (allAnnouncements.length === 0) {
    return (
      <section>
        <PageHeader
          title="Announcements"
          subtitle={`${course.code} · ${course.studentCount} students`}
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
          <div className="mt-6">
            <Button
              variant="primary"
              icon={Plus}
              onClick={() => navigate('/announcements/new')}
            >
              New announcement
            </Button>
          </div>
        </Card>
      </section>
    );
  }

  const visibleItems = byTab[activeTab] ?? sent;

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
            New announcement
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
          <Card className="divide-y divide-line p-0">
            {visibleItems.map((ann) => {
              const targetUrl =
                ann.status === 'sent' || ann.status === 'sending'
                  ? `/announcements/${ann.id}`
                  : `/announcements/${ann.id}/edit`;

              const dateLabel =
                ann.status === 'scheduled'
                  ? formatDateTime(ann.scheduledFor)
                  : formatRelativeDate(ann.sentAt || ann.createdAt);

              return (
                <div
                  key={ann.id}
                  className="flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <button
                    type="button"
                    onClick={() => navigate(targetUrl)}
                    className="min-w-0 flex-1 rounded text-left"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-base font-extrabold text-ink hover:underline">
                        {ann.title || 'Untitled draft'}
                      </span>
                      {ann.attachedMaterialId && (
                        <Paperclip
                          className="h-4 w-4 shrink-0 text-ink-soft"
                          aria-label="Has attachment"
                        />
                      )}
                    </div>
                    <p className="mt-1 truncate text-sm text-ink-soft">
                      {ann.body || 'No message yet'}
                    </p>
                    <p className="mt-1 text-sm text-ink-soft">
                      {dateLabel}
                      {ann.status === 'sent'
                        ? ` · ${ann.openedCount} of ${ann.audienceCount} opened`
                        : ''}
                    </p>
                  </button>

                  <div className="flex flex-wrap items-center gap-2 sm:shrink-0">
                    {ann.status === 'sent' && (
                      <StatusChip status="published" label="Sent" />
                    )}
                    {ann.status === 'sending' && (
                      <StatusChip status="scheduled" label="Sending" />
                    )}
                    {ann.status === 'scheduled' && (
                      <>
                        <StatusChip status="scheduled" />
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
                    )}
                    {ann.status === 'draft' && <StatusChip status="draft" />}
                  </div>
                </div>
              );
            })}
          </Card>
        )}
      </div>
    </section>
  );
}
