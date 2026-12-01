import { useRef, useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { useGSAP } from '@gsap/react';
import { BookOpen, Calendar, Info, LayoutGrid, Megaphone } from 'lucide-react';
import Button from '../components/Button';
import GlobalSearch from '../components/GlobalSearch';
import { useDialogA11y } from '../components/modules/useDialogA11y';
import { useAppState } from '../hooks/useAppState';
import { useData } from '../hooks/useData';
import { dialogPopIn, DURATION, fadeSlideIn } from '../utils/motion';
import { unreadCount } from '../utils/selectors';

const desktopNavItems = [
  { to: '/courses', label: 'Courses', icon: LayoutGrid },
  { to: '/modules', label: 'Modules', icon: BookOpen },
  { to: '/announcements', label: 'Announcements', icon: Megaphone },
  { to: '/calendar', label: 'Calendar', icon: Calendar },
];

const mobileTabItems = [
  { to: '/modules', label: 'Modules', icon: BookOpen },
  { to: '/announcements', label: 'Announcements', icon: Megaphone },
  { to: '/calendar', label: 'Calendar', icon: Calendar },
];

function CourseSelect({ id, className = '' }) {
  const { courseId, setCourse, courses } = useAppState();

  return (
    <select
      id={id}
      value={courseId}
      onChange={(e) => setCourse(e.target.value)}
      aria-label="Select course"
      className={`min-h-[44px] w-full rounded-xl border border-line-strong bg-card px-3 py-2 text-base text-ink transition-colors hover:bg-page ${className}`}
    >
      {!courseId && (
        <option value="" disabled>
          Select a course…
        </option>
      )}
      {courses.map((item) => (
        <option key={item.id} value={item.id}>
          {item.label}
        </option>
      ))}
    </select>
  );
}

function RoleSwitcher({ compact = false }) {
  const { role, setRole, roles } = useAppState();

  return (
    <div
      role="radiogroup"
      aria-label="View as role"
      className="inline-grid grid-cols-2 rounded-full border border-line-strong bg-card p-1"
    >
      {roles.map((option) => {
        const selected = role === option;
        return (
          <button
            key={option}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => setRole(option)}
            className={`rounded-full font-semibold transition-colors focus:outline-none ${compact
              ? 'min-h-[44px] px-3 text-sm'
              : 'min-h-[36px] px-3 text-sm'
              } ${selected
                ? 'bg-ink text-white'
                : 'bg-transparent text-ink hover:bg-page'
              }`}
          >
            {option}
          </button>
        );
      })}
    </div>
  );
}

export function ResetDemoDialog({ isOpen, onConfirm, onClose }) {
  const dialogRef = useRef(null);
  useDialogA11y(isOpen, onClose, dialogRef);

  useGSAP(
    () => {
      if (isOpen && dialogRef.current) {
        dialogPopIn(dialogRef.current);
      }
    },
    { dependencies: [isOpen] }
  );

  if (!isOpen) return null;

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
        aria-labelledby="reset-demo-title"
        tabIndex={-1}
        className="w-full max-w-md rounded-2xl border border-line bg-card p-6"
      >
        <h2
          id="reset-demo-title"
          className="text-xl font-extrabold text-ink"
        >
          Reset demo data?
        </h2>
        <p className="mt-2 text-base text-ink-soft">
          This clears your changes and uploaded files and restores the original
          sample courses.
        </p>
        <div className="mt-5 flex flex-wrap justify-end gap-2.5">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" onClick={onConfirm}>
            Reset data
          </Button>
        </div>
      </div>
    </div>
  );
}

export default function AppLayout() {
  const { role, courseId } = useAppState();
  const { data, resetData } = useData();
  const location = useLocation();
  const [resetOpen, setResetOpen] = useState(false);
  const routeContainerRef = useRef(null);

  useGSAP(
    () => {
      if (routeContainerRef.current) {
        fadeSlideIn(routeContainerRef.current, {
          y: 8,
          duration: DURATION.base,
        });
      }
    },
    { dependencies: [location.pathname, role] }
  );

  const studentUnread =
    role === 'Student' && courseId ? unreadCount(data, courseId) : 0;

  return (
    <div className="min-h-screen bg-page text-ink">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-2 focus:top-2 focus:z-50 focus:rounded-full focus:bg-ink focus:px-4 focus:py-2 focus:text-base focus:font-bold focus:text-white"
      >
        Skip to content
      </a>

      {/* Desktop fixed left sidebar (224px) */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:flex lg:w-56 lg:flex-col lg:border-r lg:border-line lg:bg-card">
        <div className="p-4">
          <p className="mb-4 text-[26px] font-extrabold leading-none text-ink">
            Scholera
          </p>
          <label
            htmlFor="desktop-course-select"
            className="mb-1.5 block text-sm font-semibold text-ink-soft"
          >
            Course
          </label>
          <CourseSelect id="desktop-course-select" />
        </div>

        <nav aria-label="Course navigation" className="flex-1 space-y-1.5 px-3 py-2">
          {desktopNavItems.map(({ to, label, icon: Icon }) => {
            const showUnread = to === '/announcements' && studentUnread > 0;
            const forceCoursesActive =
              to === '/courses' && location.pathname === '/';
            return (
              <NavLink
                key={to}
                to={to}
                aria-current={forceCoursesActive ? 'page' : undefined}
                className={({ isActive }) => {
                  const active = isActive || forceCoursesActive;
                  return `flex items-center justify-between gap-2 rounded-full px-[14px] py-[10px] text-base font-semibold transition-colors ${active ? 'bg-ink text-white' : 'text-ink hover:bg-page'
                    }`;
                }}
              >
                <span className="flex items-center gap-3">
                  <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
                  <span>{label}</span>
                </span>
                {showUnread && (
                  <span
                    aria-label={`${studentUnread} unread`}
                    className="rounded-full bg-yellow px-2 py-0.5 text-xs font-extrabold leading-none text-ink"
                  >
                    {studentUnread}
                  </span>
                )}
              </NavLink>
            );
          })}
        </nav>

        <div className="space-y-3 border-t border-line p-4">
          <div>
            <p className="mb-1.5 text-sm font-semibold text-ink-soft">Role</p>
            <RoleSwitcher />
          </div>
          <div className="flex flex-col items-start gap-1">
            <NavLink
              to="/about"
              className={({ isActive }) =>
                `inline-flex items-center gap-1.5 rounded-full px-1 py-1 text-sm text-ink underline transition-colors ${isActive ? 'font-bold' : 'font-semibold'
                }`
              }
            >
              <Info className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>About this design</span>
            </NavLink>
            <button
              type="button"
              onClick={() => setResetOpen(true)}
              className="rounded px-1 py-1 text-sm font-semibold text-ink-soft underline hover:text-ink"
            >
              Reset demo data
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile sticky top bar (slim single row) */}
      <header className="sticky top-0 z-30 border-b border-line bg-card px-4 py-2 lg:hidden">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[22px] font-extrabold leading-none text-ink sm:text-[26px]">
            Scholera
          </span>
          <RoleSwitcher compact />
        </div>
      </header>

      {/* Mobile non-sticky course selector row */}
      <div className="border-b border-line bg-card px-4 py-2.5 lg:hidden">
        <div className="flex items-center gap-2">
          <NavLink
            to="/courses"
            aria-label="Courses"
            aria-current={location.pathname === '/' ? 'page' : undefined}
            className={({ isActive }) => {
              const active = isActive || location.pathname === '/';
              return `flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-line-strong transition-colors ${
                active ? 'bg-ink text-white' : 'bg-card text-ink hover:bg-page'
              }`;
            }}
          >
            <LayoutGrid className="h-5 w-5" aria-hidden="true" />
            <span className="sr-only">Courses</span>
          </NavLink>
          <div className="min-w-0 flex-1">
            <CourseSelect id="mobile-course-select" />
          </div>
          <NavLink
            to="/about"
            aria-label="About this design"
            className={({ isActive }) =>
              `flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-line-strong transition-colors ${
                isActive
                  ? 'bg-ink text-white'
                  : 'bg-card text-ink hover:bg-page'
              }`
            }
          >
            <Info className="h-5 w-5" aria-hidden="true" />
          </NavLink>
        </div>
      </div>

      {/* Main content area */}
      <main
        id="main-content"
        tabIndex={-1}
        className="min-h-screen pb-[calc(5rem+env(safe-area-inset-bottom))] lg:pb-8 lg:pl-56"
      >
        <div
          ref={routeContainerRef}
          className="mx-auto max-w-5xl px-4 py-4 sm:px-6 lg:px-9 lg:py-8"
        >
          <GlobalSearch>
            <Outlet />
          </GlobalSearch>
        </div>
      </main>

      {/* Mobile bottom tab bar (Modules, Announcements, Calendar) */}
      <nav
        aria-label="Mobile navigation"
        className="fixed inset-x-0 bottom-0 z-30 flex border-t border-line bg-card pb-[env(safe-area-inset-bottom)] lg:hidden"
      >
        {mobileTabItems.map(({ to, label, icon: Icon }) => {
          const showUnread = to === '/announcements' && studentUnread > 0;
          return (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `flex min-h-[56px] flex-1 flex-col items-center justify-center gap-1 py-2 text-sm font-semibold text-ink transition-colors duration-150 ${
                  isActive ? 'bg-yellow-tint' : 'bg-card hover:bg-page'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <span className="relative inline-flex items-center justify-center">
                    <Icon
                      className={`h-5 w-5 shrink-0 transition-transform duration-150 ${
                        isActive ? 'scale-105' : ''
                      }`}
                      aria-hidden="true"
                    />
                    {showUnread && (
                      <span
                        aria-label={`${studentUnread} unread`}
                        className="absolute -right-4 -top-1.5 rounded-full bg-yellow px-1.5 py-0.5 text-[11px] font-extrabold leading-none text-ink"
                      >
                        {studentUnread}
                      </span>
                    )}
                  </span>
                  <span>{label}</span>
                </>
              )}
            </NavLink>
          );
        })}
      </nav>

      <ResetDemoDialog
        isOpen={resetOpen}
        onConfirm={() => {
          resetData();
          setResetOpen(false);
        }}
        onClose={() => setResetOpen(false)}
      />
    </div>
  );
}
