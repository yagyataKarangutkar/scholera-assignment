import { NavLink, Outlet } from 'react-router-dom';
import { BookOpen, Megaphone, Info } from 'lucide-react';
import { useAppState } from '../hooks/useAppState';

const navItems = [
  { to: '/modules', label: 'Modules', icon: BookOpen },
  { to: '/announcements', label: 'Announcements', icon: Megaphone },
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
            className={`rounded-full font-semibold transition-colors ${
              compact
                ? 'min-h-[44px] px-3 text-sm'
                : 'min-h-[36px] px-3 text-sm'
            } ${
              selected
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

export default function AppLayout() {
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
          {navItems.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-full px-[14px] py-[10px] text-base font-semibold transition-colors ${
                  isActive
                    ? 'bg-ink text-white'
                    : 'text-ink hover:bg-page'
                }`
              }
            >
              <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="space-y-4 border-t border-line p-4">
          <div>
            <p className="mb-1.5 text-sm font-semibold text-ink-soft">Role</p>
            <RoleSwitcher />
          </div>
          <NavLink
            to="/about"
            className={({ isActive }) =>
              `inline-flex items-center gap-1.5 rounded-full px-1 py-1 text-sm text-ink underline transition-colors ${
                isActive ? 'font-bold' : 'font-semibold'
              }`
            }
          >
            <Info className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>About this design</span>
          </NavLink>
        </div>
      </aside>

      {/* Mobile top bar */}
      <header className="sticky top-0 z-30 border-b border-line bg-card px-3 py-2.5 lg:hidden">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[22px] font-extrabold leading-none text-ink sm:text-[26px]">
            Scholera
          </span>
          <RoleSwitcher compact />
        </div>
        <div className="mt-2.5 flex items-center gap-2">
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
      </header>

      {/* Main content area */}
      <main
        id="main-content"
        tabIndex={-1}
        className="min-h-screen pb-24 lg:pb-8 lg:pl-56"
      >
        <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6 lg:px-9 lg:py-8">
          <Outlet />
        </div>
      </main>

      {/* Mobile bottom tab bar (at least 60px tall) */}
      <nav
        aria-label="Mobile navigation"
        className="fixed inset-x-0 bottom-0 z-30 flex border-t border-line bg-card lg:hidden"
      >
        {navItems.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              `flex min-h-[60px] flex-1 flex-col items-center justify-center gap-1 py-2 text-sm font-semibold text-ink transition-colors ${
                isActive ? 'bg-yellow-tint' : 'bg-card hover:bg-page'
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
