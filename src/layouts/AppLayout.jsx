import { NavLink, Outlet } from 'react-router-dom';
import { BookOpen, Megaphone, Info } from 'lucide-react';
import { useAppState } from '../hooks/useAppState';

const navItems = [
  { to: '/modules', label: 'Modules', icon: BookOpen },
  { to: '/announcements', label: 'Announcements', icon: Megaphone },
];

function CourseSelect({ id, className = '' }) {
  const { course, setCourse, courses } = useAppState();

  return (
    <select
      id={id}
      value={course}
      onChange={(e) => setCourse(e.target.value)}
      aria-label="Select course"
      className={`w-full rounded border border-line-strong bg-card px-3 py-2 text-base text-ink transition-colors hover:bg-hover ${className}`}
    >
      {courses.map((item) => (
        <option key={item} value={item}>
          {item}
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
      className="grid grid-cols-2 rounded border border-line-strong bg-page p-0.5"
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
            className={`rounded-sm px-3 text-sm font-medium transition-colors ${
              compact ? 'min-h-[44px]' : 'min-h-[36px]'
            } ${
              selected
                ? 'bg-navy text-white'
                : 'text-ink hover:bg-hover'
            }`}
          >
            {option}
          </button>
        );
      })}
    </div>
  );
}

export default function AppLayout() {
  return (
    <div className="min-h-screen bg-page text-ink">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded focus:bg-cobalt focus:px-4 focus:py-2 focus:text-base focus:font-medium focus:text-white"
      >
        Skip to content
      </a>

      {/* Desktop fixed left sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:flex lg:w-64 lg:flex-col lg:border-r lg:border-line lg:bg-card">
        <div className="border-b border-line p-4">
          <p className="mb-3 text-sm font-semibold uppercase tracking-wide text-ink-soft">
            Scholera
          </p>
          <label
            htmlFor="desktop-course-select"
            className="mb-1.5 block text-sm font-medium text-ink-soft"
          >
            Course
          </label>
          <CourseSelect id="desktop-course-select" />
        </div>

        <nav aria-label="Course navigation" className="flex-1 space-y-1 p-3">
          {navItems.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded px-3 py-2.5 text-base transition-colors ${
                  isActive
                    ? 'bg-focus-tint font-medium text-navy'
                    : 'text-ink hover:bg-hover'
                }`
              }
            >
              <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="space-y-3 border-t border-line p-4">
          <div>
            <p className="mb-1.5 text-sm font-medium text-ink-soft">Role</p>
            <RoleSwitcher />
          </div>
          <NavLink
            to="/about"
            className={({ isActive }) =>
              `inline-flex items-center gap-1.5 rounded px-1 py-1 text-sm transition-colors ${
                isActive
                  ? 'font-medium text-navy underline'
                  : 'text-ink-soft hover:text-cobalt-dark hover:underline'
              }`
            }
          >
            <Info className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>About this design</span>
          </NavLink>
        </div>
      </aside>

      {/* Mobile top bar */}
      <header className="sticky top-0 z-30 border-b border-line bg-card px-3 py-2 lg:hidden">
        <div className="flex items-center gap-2">
          <div className="min-w-0 flex-1">
            <CourseSelect id="mobile-course-select" className="min-h-[44px]" />
          </div>
          <NavLink
            to="/about"
            aria-label="About this design"
            className={({ isActive }) =>
              `flex h-11 w-11 shrink-0 items-center justify-center rounded border border-line transition-colors ${
                isActive
                  ? 'bg-focus-tint text-navy'
                  : 'bg-card text-ink hover:bg-hover'
              }`
            }
          >
            <Info className="h-5 w-5" aria-hidden="true" />
          </NavLink>
        </div>
        <div className="mt-2">
          <RoleSwitcher compact />
        </div>
      </header>

      {/* Main content area */}
      <main
        id="main-content"
        tabIndex={-1}
        className="min-h-screen pb-20 lg:pb-8 lg:pl-64"
      >
        <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          <Outlet />
        </div>
      </main>

      {/* Mobile bottom tab bar */}
      <nav
        aria-label="Mobile navigation"
        className="fixed inset-x-0 bottom-0 z-30 flex border-t border-line bg-card lg:hidden"
      >
        {navItems.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              `flex min-h-[44px] flex-1 flex-col items-center justify-center gap-0.5 py-2 text-sm transition-colors ${
                isActive
                  ? 'bg-focus-tint font-medium text-navy'
                  : 'text-ink hover:bg-hover'
              }`
            }
          >
            <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
