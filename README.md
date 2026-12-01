# Scholera: Modules and Announcements redesign

A front-end prototype redesigning two pages of the Scholera learning management system for professors and students.

## Live prototype

https://assignment-five.vercel.app

The full research and reasoning are on the About page of the live site (`/about`).

## The problem this design focuses on

This prototype is built around two high-pressure moments in week 14 of a large lecture course (15 modules, 120 materials, 200 students in the main demo class):

- **Professor:** uploading next week's materials, setting a needed-by date, and sending an announcement to 200 students the night before class without losing track of drafts or failed uploads.
- **Student:** finding one required reading among 100+ files twenty minutes before class on a phone, and catching important schedule changes without digging through weeks of posts.

## What is in the prototype

| Area | Professor | Student |
| --- | --- | --- |
| Courses (`/`, `/courses`) | Course cards with draft, scheduled, and failed-upload counts | Course cards with unread count, new files, and next class time |
| Modules (`/modules`) | Triage strip, search, add/edit/delete files or links, reuse from another class, create modules, publish/draft toggles, announce from file | Search, Pick up where you left off, Needed before next class, week accordions grouped by file type, mark done, preview, scripted file Q&A |
| Announcements (`/announcements`, `/announcements/new`) | Sent, Scheduled, and Drafts tabs; composer with importance/category, date scheduling, and multi-file attachments; simulated delivery and open counts | Date-grouped feed with unread and Important chips, master-detail reading view, mark all as read, attached file preview and module jump |
| Calendar (`/calendar`) | Month grid with dot legend and day agenda showing scheduled/draft announcements, due dates, new materials, and class sessions | Month grid and day agenda showing published announcements, class sessions, due items, and new materials |
| About (`/about`) | Role/course summary and Reset demo data dialog | Role/course summary and Reset demo data dialog |

### How to try it

- **Switch roles:** use the **Professor / Student** toggle in the left sidebar (desktop) or top header (mobile).
- **Trigger a failed upload:** add a file whose name contains `fail` (for example `notes-fail.pdf`) or a file larger than 25 MB (`25 * 1024` KB).
- **View an empty class:** switch to **CS 301 - Machine Learning (Section B)** as Professor, or **MA 202 - Linear Algebra** as Student.
- **Reset demo data:** open **About** (`/about` on desktop, or the info button in the mobile header) and click **Reset demo data**. This clears `localStorage` and IndexedDB and restores the initial seed.
- **File previews:** seeded sample files show a "Preview isn't available in this demo" message; links open externally and files you upload in the browser preview and download from IndexedDB.

## Design decisions in brief

- **Organized around the week:** modules default to newest week first (`Week 14` down to `Week 0`) and group materials inside each week by file type (Slides, PDF, Video, Link, Document).
- **Status always shown with icon and label:** `StatusChip` pairs a Lucide icon with text (`Published`, `Draft`, `Scheduled`, `Upload failed`, `Important`, `New`) so status never relies on color alone.
- **Search first for students:** `GlobalSearch` sits at the top of the workspace and filters materials and announcements in real time across the active course.
- **One primary button per screen:** the main action (such as `Add material` or `Write announcement`) uses the dark primary pill while secondary actions use outlined pills.
- **Pastel colors only as status fills:** `#FFDF7C` (yellow), `#BDE3D4` (mint), `#FFB3BD` (pink), and `#B3D9FE` (sky) are reserved for chips, badges, and calendar dots on a `#F9F5F0` warm paper surface.
- **Projector and daylight readability:** primary text uses `#111111` ink on `#FFFFFF` and `#F9F5F0` surfaces with crisp `#E5E1DD` and `#C7C4C0` borders instead of low-contrast shadows.
- **Phone layout for Student Modules:** mobile replaces the sidebar with a 3-tab bottom bar (`Modules`, `Announcements`, `Calendar`) and surfaces "Pick up where you left off" and "Needed before next class" above the full module list.

## What we cut on purpose

- **Grading workspace:** out of scope; the prototype focuses only on Modules and Announcements.
- **Personal study planner:** replaced by "Needed before next class" and the read-only Calendar agenda.
- **Real AI features:** "Ask about this file" uses prewritten keyword-matched answers for sample files rather than a live model.
- **Push/email notification system:** replaced by unread badges and simulated delivery counts.
- **Per-student read lists:** only aggregate opened counts are shown to the professor.
- **Drag-and-drop module reordering:** omitted in favor of week-numbered ordering and explicit move/date controls.
- **Comments on announcements:** announcements are one-way broadcasts to keep the feed scannable.
- **Calendar editing and external sync:** the calendar reflects existing course meetings, materials, and announcements in read-only form.
- **Backend and sign-in:** replaced by a client-side role toggle and browser storage so evaluators can test both roles immediately.

## Tech stack

- `react` (`^18.3.1`) and `react-dom` (`^18.3.1`)
- `react-router-dom` (`^6.28.0`)
- `vite` (`^5.4.11`) and `@vitejs/plugin-react` (`^4.3.4`)
- `tailwindcss` (`^3.4.15`), `postcss` (`^8.4.49`), and `autoprefixer` (`^10.4.20`)
- `lucide-react` (`^0.460.0`)
- `gsap` (`^3.15.1`), `@gsap/react` (`^2.1.2`), and `lenis` (`^1.3.29`)
- No backend and no authentication.

## Getting started

Requires a current LTS version of Node.js and npm.

```bash
npm install
npm run dev
```

Build and preview the production bundle locally:

```bash
npm run build
npm run preview
```

## Project structure

```text
src/
  App.jsx                 Route definitions wrapped in providers
  main.jsx                BrowserRouter entry point
  index.css               Tailwind base, focus rings, reduced motion
  layouts/
    AppLayout.jsx         Desktop sidebar, mobile nav, role switcher
  pages/
    CoursesPage.jsx       Course picker for both roles
    ModulesPage.jsx       Switches Professor and Student views
    AnnouncementsPage.jsx Routes list, composer, and detail views
    CalendarPage.jsx      Month grid and day agenda
    AboutPage.jsx         Prototype notes and demo reset
    NotFoundPage.jsx      Fallback 404 page
  components/
    GlobalSearch.jsx      Course-wide material and announcement search
    FilePreview.jsx       Dialog for links and IndexedDB files
    SmoothScroll.jsx      Desktop-only Lenis + GSAP ticker setup
    modules/              Module cards, triage, upload/reuse/Q&A panels
    announcements/        Feed rows, composer, status, reading card
  data/
    schema.js             JSDoc types and storage key constant
    seed.js               Relative-date demo courses and content
    fileAnswers.js        Scripted Q&A responses for sample files
  hooks/
    useData.jsx           Course data state, mutations, seed reset
    useAppState.jsx       Active role and selected course state
    useLocalStorage.js    Synced localStorage hook
  utils/
    fileStore.js          IndexedDB read, write, delete, clear
    selectors.js          Filtered course, module, and meeting queries
    calendar.js           Monthly event builder and day grouping
    search.js             Title/filename/body substring search
    motion.js             GSAP helpers and reduced-motion guards
    dates.js, files.js, ids.js, recentActivity.js
```

## How data works

- **Browser persistence:** course records and student read/opened/done state are stored in `localStorage` under `scholera.v1`, UI role/course under `scholera.role` and `scholera.course`, and recent items under `scholera.recent.v1`. Uploaded file blobs are stored locally in IndexedDB (`scholera-files`). Nothing leaves the browser.
- **Seed data:**
  - `cs301` (CS 301 - Machine Learning, Section A): 200 students, week 14, 15 modules (Week 0 + Weeks 1–14), 120 materials, 17 announcements.
  - `cs301b` (CS 301 - Machine Learning, Section B, Professor only): 90 students, 0 modules, 0 materials, 0 announcements.
  - `ma202` (MA 202 - Linear Algebra, Student only): 180 students, 0 modules, 0 materials, 0 announcements.
  - `ph110` (PH 110 - Physics I, Student only): 120 students, 4 modules, 16 materials, 2 announcements.
- **Relative dates:** `createSeedData` generates timestamps relative to the current time (`offsetIso` / `upcomingMeetings`) so "Today", "Yesterday", and upcoming class dates stay fresh.
- **Resetting:** clearing browser site data or clicking **Reset demo data** on the About page clears `localStorage` and IndexedDB and regenerates the seed.

## Deployment

Deployed as a static Vite single-page app on Vercel. Both `vercel.json` and `public/_redirects` rewrite all routes (`/(.*)` and `/*`) to `/index.html` so direct links and browser refreshes work across all routes.

## Accessibility notes

- **Contrast:** `#111111` ink and `#5C5C5C` secondary ink on `#F9F5F0` and `#FFFFFF` surfaces.
- **Non-color status cues:** `StatusChip` renders both an icon and a text label for every state.
- **Keyboard navigation:** global `:focus-visible` `2px` ink ring (`src/index.css`), a `Skip to content` link to `#main-content`, and focus/Escape handling in dialogs via `useDialogA11y`.
- **Reduced motion:** `@media (prefers-reduced-motion: reduce)` in `src/index.css` plus `prefersReducedMotion()` guards in `src/utils/motion.js` and `SmoothScroll.jsx` disable GSAP animations and Lenis smooth scrolling when requested.
- **Sizing and targets:** `16px` base font (`html { font-size: 16px }`) and `min-h-[44px]` / `h-11` (`44px`) touch targets on buttons, tabs, and icon controls.

## Known limitations

- Announcement delivery to 200 students and gradual reader open counts are simulated with client-side timers (`ProfessorAnnouncementStatusPanel.jsx`).
- "Ask about this file" returns scripted keyword-matched responses from `src/data/fileAnswers.js` for specific seeded files, and a generic fallback for other files.
- There is no backend, authentication, or cross-device sync; all edits stay in the current browser.
- Search matches substrings on titles, file names, announcement bodies, and module headings only (`src/utils/search.js`), not inside uploaded document contents.
- Uploaded files are stored in IndexedDB without a live preview renderer for formats other than PDF, images, and links (other uploaded types offer download).

## How AI tools were used

Claude was used for research, brainstorming, and writing step-by-step build prompts. Antigravity generated code from those prompts. The product direction, palette, feature scope, and cuts were the author's decisions, and the prototype was tested by the author on a real phone.
