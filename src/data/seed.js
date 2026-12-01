import { DATA_VERSION } from './schema.js';
import { upcomingMeetings } from '../utils/selectors.js';

const CS301_WEEK_TITLES = [
  'Introduction to machine learning',
  'Linear regression',
  'Gradient descent',
  'Logistic regression',
  'Classification metrics',
  'Decision trees',
  'Ensemble methods',
  'Midterm review',
  'Support vector machines',
  'Neural network basics',
  'Backpropagation',
  'Convolutional networks',
  'Model evaluation',
  'Regularization and model selection',
];

const CS301_SENT_ANNOUNCEMENTS = [
  {
    title: 'Lab 14 handout is up',
    body: 'Hi all, the Lab 14 handout is now in Week 14. Please read pages 1 to 4 before Tuesday’s class and bring your laptop.',
    openedCount: 142,
    hoursAgo: 3,
    attachLab14: true,
    category: 'New material',
    important: false,
  },
  {
    title: 'Class moved to Room 204',
    body: 'Thursday’s lecture will meet in Room 204 instead of the main hall. Same time, same schedule.',
    openedCount: 178,
    daysAgo: 1,
    category: 'Schedule change',
    important: true,
  },
  {
    title: 'Midterm grades posted',
    body: 'Midterm grading is complete and scores are available under Grades. Review the solution key before office hours if you have questions.',
    openedCount: 194,
    daysAgo: 6,
  },
  {
    title: 'Week 13 office hours extended',
    body: 'TAs will hold an extra hour of office hours on Friday from 3 to 4 PM in Lab B to help with model evaluation.',
    openedCount: 168,
    daysAgo: 10,
  },
  {
    title: 'Problem set 12 clarification',
    body: 'For Question 3, normalize the input features before running your convolutional layer comparison. An updated note is in the Week 12 folder.',
    openedCount: 181,
    daysAgo: 16,
  },
  {
    title: 'Guest talk on Friday',
    body: 'Dr. Nair from the vision lab will join us for the second half of Friday’s class to walk through a real deployment case.',
    openedCount: 163,
    daysAgo: 23,
  },
  {
    title: 'Backpropagation starter notebook',
    body: 'The starter notebook for Lab 11 has been updated with cleaner test assertions. Please pull the latest copy before starting.',
    openedCount: 175,
    daysAgo: 30,
  },
  {
    title: 'Quiz 4 review session',
    body: 'We will spend the first 20 minutes of Wednesday’s class reviewing common mistakes from Quiz 4.',
    openedCount: 186,
    daysAgo: 37,
  },
  {
    title: 'Midterm review materials',
    body: 'Practice problems and past exam questions are now posted under Week 8. Solutions will be discussed in Thursday’s review.',
    openedCount: 198,
    daysAgo: 44,
  },
  {
    title: 'Ensemble methods reading',
    body: 'Please skim Chapter 7 before Monday’s lecture so we can spend more time comparing bagging and boosting in class.',
    openedCount: 159,
    daysAgo: 51,
  },
  {
    title: 'Lab 6 submission window',
    body: 'The submission portal for Lab 6 will remain open until Sunday at 11:59 PM due to campus network maintenance.',
    openedCount: 189,
    daysAgo: 58,
  },
  {
    title: 'Classification metrics worksheet',
    body: 'We will work through precision-recall trade-offs together tomorrow. Download Problem set 5 ahead of time if you can.',
    openedCount: 171,
    daysAgo: 65,
  },
  {
    title: 'Gradient descent visualization',
    body: 'I added an extra notes packet in Week 3 showing step-size oscillations. Take a look before starting Problem set 3.',
    openedCount: 166,
    daysAgo: 79,
  },
  {
    title: 'Welcome to CS 301',
    body: 'Welcome to Machine Learning! Please review the Syllabus and Lab setup guide in Course information before our first lab.',
    openedCount: 196,
    daysAgo: 96,
  },
];

function offsetIso(baseMs, { daysAgo = 0, hoursAgo = 0, daysAhead = 0 } = {}) {
  const ms =
    baseMs -
    daysAgo * 24 * 60 * 60 * 1000 -
    hoursAgo * 60 * 60 * 1000 +
    daysAhead * 24 * 60 * 60 * 1000;
  return new Date(ms).toISOString();
}

/**
 * Generates deterministic sample data relative to the current timestamp.
 * @param {Date} [now]
 * @returns {import('./schema').ScholeraData}
 */
export function createSeedData(now = new Date()) {
  const baseMs = now.getTime();

  const courses = [
    {
      id: 'cs301',
      code: 'CS 301',
      name: 'Machine Learning',
      section: 'A',
      currentWeek: 14,
      studentCount: 200,
      professorName: 'Prof. Rao',
      meetings: [
        { day: 'Tue', start: '10:00', end: '11:00', room: 'Room 204' },
        { day: 'Thu', start: '10:00', end: '11:00', room: 'Room 204' },
      ],
    },
    {
      id: 'cs301b',
      code: 'CS 301',
      name: 'Machine Learning',
      section: 'B',
      currentWeek: 14,
      studentCount: 90,
      professorName: 'Prof. Rao',
      meetings: [
        { day: 'Mon', start: '14:00', end: '15:00', room: 'Room 105' },
        { day: 'Wed', start: '14:00', end: '15:00', room: 'Room 105' },
      ],
    },
    {
      id: 'ma202',
      code: 'MA 202',
      name: 'Linear Algebra',
      section: null,
      currentWeek: 14,
      studentCount: 180,
      professorName: 'Prof. Mehta',
      meetings: [
        { day: 'Mon', start: '09:00', end: '10:00', room: 'Room 302' },
        { day: 'Wed', start: '09:00', end: '10:00', room: 'Room 302' },
        { day: 'Fri', start: '09:00', end: '10:00', room: 'Room 302' },
      ],
    },
    {
      id: 'ph110',
      code: 'PH 110',
      name: 'Physics I',
      section: null,
      currentWeek: 14,
      studentCount: 120,
      professorName: 'Prof. Iyer',
      meetings: [
        { day: 'Tue', start: '13:00', end: '14:00', room: 'Room 108' },
        { day: 'Thu', start: '13:00', end: '14:00', room: 'Room 108' },
      ],
    },
  ];

  const memberships = {
    Professor: ['cs301', 'cs301b'],
    Student: ['cs301', 'ma202', 'ph110'],
  };

  const csMeetings = upcomingMeetings(courses[0], 2, now);
  const nextClassIso = csMeetings[0]?.start.toISOString() ?? offsetIso(baseMs, { daysAhead: 1 });
  const followingClassIso = csMeetings[1]?.start.toISOString() ?? offsetIso(baseMs, { daysAhead: 3 });
  const quizNeededDate = new Date(baseMs + 8 * 24 * 60 * 60 * 1000);
  quizNeededDate.setHours(10, 0, 0, 0);
  const quizNeededIso = quizNeededDate.toISOString();

  const modules = [];
  const materials = [];
  const announcements = [];
  const openedMaterialIds = [];
  const readAnnouncementIds = [];

  // --- CS 301: 15 modules (0..14) ---
  const csCourseInfoId = 'cs301-mod-0';
  const courseInfoCreatedAt = offsetIso(baseMs, { daysAgo: 98 });
  modules.push({
    id: csCourseInfoId,
    courseId: 'cs301',
    number: 0,
    title: 'Course information',
    status: 'published',
    createdAt: courseInfoCreatedAt,
  });

  const courseInfoItems = [
    { title: 'Syllabus.pdf', fileName: 'Syllabus.pdf', type: 'pdf', sizeKb: 420, url: null },
    { title: 'Grading policy.pdf', fileName: 'Grading policy.pdf', type: 'pdf', sizeKb: 260, url: null },
    { title: 'Course schedule.pdf', fileName: 'Course schedule.pdf', type: 'pdf', sizeKb: 310, url: null },
    { title: 'Academic integrity policy.pdf', fileName: 'Academic integrity policy.pdf', type: 'pdf', sizeKb: 195, url: null },
    { title: 'Lab setup guide.pdf', fileName: 'Lab setup guide.pdf', type: 'pdf', sizeKb: 640, url: null },
    { title: 'Welcome video', fileName: 'Welcome video.mp4', type: 'video', sizeKb: 84000, url: null },
    { title: 'Textbook list', fileName: '', type: 'link', sizeKb: 0, url: 'https://example.com/cs301/textbooks' },
    { title: 'Office hours', fileName: '', type: 'link', sizeKb: 0, url: 'https://example.com/cs301/office-hours' },
  ];

  courseInfoItems.forEach((item, index) => {
    const id = `cs301-mat-0-${index + 1}`;
    materials.push({
      id,
      courseId: 'cs301',
      moduleId: csCourseInfoId,
      title: item.title,
      fileName: item.fileName,
      type: item.type,
      sizeKb: item.sizeKb,
      url: item.url,
      status: 'published',
      uploadState: 'ready',
      addedAt: courseInfoCreatedAt,
      neededBy: null,
      hasFile: false,
    });
    openedMaterialIds.push(id);
  });

  let lab14HandoutId = null;
  const lab14SentAt = offsetIso(baseMs, { hoursAgo: 3 });

  CS301_WEEK_TITLES.forEach((weekTitle, idx) => {
    const n = idx + 1;
    const moduleId = `cs301-mod-${n}`;
    const weeksAgoDays = (14 - n) * 7;
    const weekCreatedAt = offsetIso(baseMs, { daysAgo: weeksAgoDays });

    modules.push({
      id: moduleId,
      courseId: 'cs301',
      number: n,
      title: weekTitle,
      status: 'published',
      createdAt: weekCreatedAt,
    });

    const weekItems = [
      {
        title: `Lecture ${n} slides.pptx`,
        fileName: `Lecture ${n} slides.pptx`,
        type: 'slides',
        sizeKb: 2400 + n * 50,
        url: null,
        isNewWeek14: n === 14,
        neededBy: n === 14 ? nextClassIso : null,
        addedAt: n === 14 ? offsetIso(baseMs, { hoursAgo: 4 }) : weekCreatedAt,
      },
      {
        title: `Lecture ${n} notes.pdf`,
        fileName: `Lecture ${n} notes.pdf`,
        type: 'pdf',
        sizeKb: 820 + n * 20,
        url: null,
        addedAt: n === 14 ? offsetIso(baseMs, { daysAgo: 4 }) : weekCreatedAt,
      },
      {
        title: `Lecture ${n} recording`,
        fileName: `Lecture ${n} recording.mp4`,
        type: 'video',
        sizeKb: 145000 + n * 1200,
        url: null,
        addedAt: n === 14 ? offsetIso(baseMs, { daysAgo: 4 }) : weekCreatedAt,
      },
      {
        title: `Reading: Chapter ${n}`,
        fileName: '',
        type: 'link',
        sizeKb: 0,
        url: `https://example.com/cs301/chapter-${n}`,
        neededBy: n === 14 ? nextClassIso : null,
        addedAt: n === 14 ? offsetIso(baseMs, { daysAgo: 5 }) : weekCreatedAt,
      },
      {
        title: `Lab ${n} handout.pdf`,
        fileName: `Lab ${n} handout.pdf`,
        type: 'pdf',
        sizeKb: 540 + n * 15,
        url: null,
        isNewWeek14: n === 14,
        isLab14: n === 14,
        neededBy: n === 14 ? nextClassIso : null,
        addedAt: n === 14 ? offsetIso(baseMs, { daysAgo: 1 }) : weekCreatedAt,
      },
      {
        title: `Problem set ${n}.pdf`,
        fileName: `Problem set ${n}.pdf`,
        type: 'pdf',
        sizeKb: 410 + n * 10,
        url: null,
        addedAt: n === 14 ? offsetIso(baseMs, { daysAgo: 5 }) : weekCreatedAt,
      },
      {
        title: `Lab ${n} starter notebook.ipynb`,
        fileName: `Lab ${n} starter notebook.ipynb`,
        type: 'document',
        sizeKb: 180 + n * 5,
        url: null,
        addedAt: n === 14 ? offsetIso(baseMs, { daysAgo: 5 }) : weekCreatedAt,
      },
      {
        title: `Week ${n} practice quiz.pdf`,
        fileName: `Week ${n} practice quiz.pdf`,
        type: 'pdf',
        sizeKb: 310 + n * 8,
        url: null,
        status: n === 14 ? 'draft' : 'published',
        neededBy: n === 14 ? quizNeededIso : null,
        addedAt: n === 14 ? offsetIso(baseMs, { hoursAgo: 2 }) : weekCreatedAt,
      },
    ];

    weekItems.forEach((item, mIdx) => {
      const matId = `cs301-mat-${n}-${mIdx + 1}`;
      if (item.isLab14) {
        lab14HandoutId = matId;
      }
      materials.push({
        id: matId,
        courseId: 'cs301',
        moduleId,
        title: item.title,
        fileName: item.fileName,
        type: item.type,
        sizeKb: item.sizeKb,
        url: item.url,
        status: item.status ?? 'published',
        uploadState: n === 14 && mIdx === 6 ? 'failed' : 'ready',
        addedAt: item.addedAt,
        neededBy: item.neededBy ?? null,
        hasFile: false,
        announcedAt: item.isLab14 ? lab14SentAt : null,
        announcementId: item.isLab14 ? 'cs301-ann-sent-1' : null,
      });

      if (!item.isNewWeek14) {
        openedMaterialIds.push(matId);
      }
    });
  });

  // --- CS 301: 14 sent, 2 scheduled, 1 draft announcements ---
  CS301_SENT_ANNOUNCEMENTS.forEach((item, index) => {
    const id = `cs301-ann-sent-${index + 1}`;
    const sentAt = offsetIso(baseMs, {
      daysAgo: item.daysAgo ?? 0,
      hoursAgo: item.hoursAgo ?? 0,
    });
    const eventAt =
      index === 0 ? nextClassIso : index === 1 ? followingClassIso : null;
    announcements.push({
      id,
      courseId: 'cs301',
      title: item.title,
      body: item.body,
      status: 'sent',
      createdAt: sentAt,
      scheduledFor: null,
      sentAt,
      neededBy: eventAt,
      eventAt,
      audienceCount: 200,
      deliveredCount: 200,
      openedCount: item.openedCount,
      attachedMaterialId: item.attachLab14 ? lab14HandoutId : null,
      attachments: item.attachLab14 && lab14HandoutId ? [lab14HandoutId] : [],
      authorName: 'Prof. Rao',
      category: item.category ?? 'Announcement',
      important: Boolean(item.important),
    });

    if (index >= 2) {
      readAnnouncementIds.push(id);
    }
  });

  announcements.push(
    {
      id: 'cs301-ann-sched-1',
      courseId: 'cs301',
      title: 'Quiz 5 next week',
      body: 'Quiz 5 will take place next week. Review the Week 14 practice quiz and lecture slides ahead of time.',
      status: 'scheduled',
      createdAt: offsetIso(baseMs, { hoursAgo: 6 }),
      scheduledFor: offsetIso(baseMs, { daysAhead: 1 }),
      sentAt: null,
      neededBy: offsetIso(baseMs, { daysAhead: 7 }),
      eventAt: offsetIso(baseMs, { daysAhead: 7 }),
      audienceCount: 200,
      deliveredCount: 0,
      openedCount: 0,
      attachedMaterialId: null,
      authorName: 'Prof. Rao',
      category: 'Reminder',
      important: false,
    },
    {
      id: 'cs301-ann-sched-2',
      courseId: 'cs301',
      title: 'Final project showcase details',
      body: 'Presentation slots and poster board assignments for next week’s showcase are finalized. Check your team’s time slot.',
      status: 'scheduled',
      createdAt: offsetIso(baseMs, { daysAgo: 1 }),
      scheduledFor: offsetIso(baseMs, { daysAhead: 5 }),
      sentAt: null,
      neededBy: null,
      eventAt: null,
      audienceCount: 200,
      deliveredCount: 0,
      openedCount: 0,
      attachedMaterialId: null,
      authorName: 'Prof. Rao',
      category: 'Announcement',
      important: false,
    },
    {
      id: 'cs301-ann-draft-1',
      courseId: 'cs301',
      title: 'Final exam room assignments',
      body: 'Room assignments by last name are ready to share once the registrar confirms Building C availability.',
      status: 'draft',
      createdAt: offsetIso(baseMs, { hoursAgo: 1 }),
      scheduledFor: null,
      sentAt: null,
      neededBy: null,
      eventAt: null,
      audienceCount: 200,
      deliveredCount: 0,
      openedCount: 0,
      attachedMaterialId: null,
      authorName: 'Prof. Rao',
      category: 'Schedule change',
      important: false,
    }
  );

  // --- PH 110: small course (4 modules, 16 materials, 2 sent announcements) ---
  const phModules = [
    { number: 0, title: 'Course information', daysAgo: 28 },
    { number: 1, title: 'Kinematics in one dimension', daysAgo: 21 },
    { number: 2, title: 'Newton’s laws of motion', daysAgo: 14 },
    { number: 3, title: 'Work and energy', daysAgo: 7 },
  ];

  phModules.forEach((mod) => {
    const moduleId = `ph110-mod-${mod.number}`;
    const createdAt = offsetIso(baseMs, { daysAgo: mod.daysAgo });
    modules.push({
      id: moduleId,
      courseId: 'ph110',
      number: mod.number,
      title: mod.title,
      status: 'published',
      createdAt,
    });

    const prefix = mod.number === 0 ? 'Course' : `Week ${mod.number}`;
    const items = [
      {
        title: `${prefix} overview.pdf`,
        fileName: `${prefix} overview.pdf`,
        type: 'pdf',
        sizeKb: 380,
        url: null,
      },
      {
        title: `${prefix} slides.pptx`,
        fileName: `${prefix} slides.pptx`,
        type: 'slides',
        sizeKb: 1850,
        url: null,
      },
      {
        title: `${prefix} problem set.pdf`,
        fileName: `${prefix} problem set.pdf`,
        type: 'pdf',
        sizeKb: 420,
        url: null,
      },
      {
        title: `${prefix} reference`,
        fileName: '',
        type: 'link',
        sizeKb: 0,
        url: `https://example.com/ph110/module-${mod.number}`,
      },
    ];

    items.forEach((item, i) => {
      const matId = `ph110-mat-${mod.number}-${i + 1}`;
      materials.push({
        id: matId,
        courseId: 'ph110',
        moduleId,
        title: item.title,
        fileName: item.fileName,
        type: item.type,
        sizeKb: item.sizeKb,
        url: item.url,
        status: 'published',
        uploadState: 'ready',
        addedAt: createdAt,
        neededBy: null,
        hasFile: false,
      });
      openedMaterialIds.push(matId);
    });
  });

  const phAnn1Id = 'ph110-ann-1';
  const phAnn2Id = 'ph110-ann-2';
  announcements.push(
    {
      id: phAnn1Id,
      courseId: 'ph110',
      title: 'Lab safety briefing reminder',
      body: 'Please bring closed-toe shoes for this week’s mechanics lab in Room 108.',
      status: 'sent',
      createdAt: offsetIso(baseMs, { daysAgo: 5 }),
      scheduledFor: null,
      sentAt: offsetIso(baseMs, { daysAgo: 5 }),
      eventAt: null,
      audienceCount: 120,
      deliveredCount: 120,
      openedCount: 112,
      attachedMaterialId: null,
      authorName: 'Prof. Iyer',
      category: 'Reminder',
      important: false,
    },
    {
      id: phAnn2Id,
      courseId: 'ph110',
      title: 'Welcome to Physics I',
      body: 'Course syllabus and the Week 1 problem set are now available in Modules.',
      status: 'sent',
      createdAt: offsetIso(baseMs, { daysAgo: 21 }),
      scheduledFor: null,
      sentAt: offsetIso(baseMs, { daysAgo: 21 }),
      eventAt: null,
      audienceCount: 120,
      deliveredCount: 120,
      openedCount: 118,
      attachedMaterialId: null,
      authorName: 'Prof. Iyer',
      category: 'Announcement',
      important: false,
    }
  );
  readAnnouncementIds.push(phAnn1Id, phAnn2Id);

  return {
    version: DATA_VERSION,
    seededAt: now.toISOString(),
    userEdited: false,
    courses,
    memberships,
    modules,
    materials,
    announcements,
    studentState: {
      readAnnouncementIds,
      openedMaterialIds,
      doneMaterialIds: [],
    },
  };
}
