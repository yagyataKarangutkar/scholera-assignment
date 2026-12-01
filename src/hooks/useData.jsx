import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';
import { DATA_VERSION, STORAGE_KEY } from '../data/schema';
import { createSeedData } from '../data/seed';
import { clearFiles, deleteFile } from '../utils/fileStore';
import { makeId } from '../utils/ids';
import { clearRecentActivity } from '../utils/recentActivity';
import { getCopyPreview, shiftIsoByDays } from '../utils/selectors';

const DataContext = createContext(null);
const TWENTY_FOUR_HOURS_MS = 24 * 60 * 60 * 1000;

function isValidData(value) {
  return (
    value &&
    typeof value === 'object' &&
    value.version === DATA_VERSION &&
    typeof value.seededAt === 'string' &&
    typeof value.userEdited === 'boolean' &&
    Array.isArray(value.courses) &&
    value.memberships &&
    Array.isArray(value.memberships.Professor) &&
    Array.isArray(value.memberships.Student) &&
    Array.isArray(value.modules) &&
    Array.isArray(value.materials) &&
    Array.isArray(value.announcements) &&
    value.studentState &&
    Array.isArray(value.studentState.readAnnouncementIds) &&
    Array.isArray(value.studentState.openedMaterialIds) &&
    Array.isArray(value.studentState.doneMaterialIds)
  );
}

function normalizeOnLoad(data) {
  const nowMs = Date.now();
  const nowIso = new Date(nowMs).toISOString();

  const materials = data.materials.map((mat) =>
    mat.uploadState === 'uploading' ? { ...mat, uploadState: 'failed' } : mat
  );

  const announcements = data.announcements.map((ann) => {
    if (ann.status === 'sending') {
      return {
        ...ann,
        status: 'sent',
        deliveredCount: ann.audienceCount,
        sentAt: ann.sentAt || nowIso,
      };
    }
    if (ann.status === 'scheduled' && ann.scheduledFor) {
      const schedMs = new Date(ann.scheduledFor).getTime();
      if (!Number.isNaN(schedMs) && schedMs <= nowMs) {
        return {
          ...ann,
          status: 'sent',
          deliveredCount: ann.audienceCount,
          sentAt: ann.scheduledFor,
        };
      }
    }
    return ann;
  });

  return {
    ...data,
    materials,
    announcements,
  };
}

function loadInitialData() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return normalizeOnLoad(createSeedData());
    }
    const parsed = JSON.parse(raw);
    if (!isValidData(parsed)) {
      return normalizeOnLoad(createSeedData());
    }
    const seededMs = new Date(parsed.seededAt).getTime();
    if (
      !parsed.userEdited &&
      (Number.isNaN(seededMs) || Date.now() - seededMs > TWENTY_FOUR_HOURS_MS)
    ) {
      return normalizeOnLoad(createSeedData());
    }
    return normalizeOnLoad(parsed);
  } catch {
    return normalizeOnLoad(createSeedData());
  }
}

export function DataProvider({ children }) {
  const [data, setData] = useState(loadInitialData);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      // Ignore storage quota or private browsing errors
    }
  }, [data]);

  const createModule = useCallback(({ courseId, title, number }) => {
    const id = makeId();
    const newModule = {
      id,
      courseId,
      number,
      title,
      status: 'published',
      createdAt: new Date().toISOString(),
    };
    setData((prev) => ({
      ...prev,
      userEdited: true,
      modules: [...prev.modules, newModule],
    }));
    return id;
  }, []);

  const addMaterial = useCallback(
    ({
      courseId,
      moduleId,
      title,
      fileName = '',
      type = 'document',
      sizeKb = 0,
      url = null,
      status = 'published',
      neededBy = null,
      hasFile = false,
    }) => {
      const id = makeId();
      const newMaterial = {
        id,
        courseId,
        moduleId,
        title,
        fileName,
        type,
        sizeKb,
        url,
        status,
        uploadState: 'uploading',
        addedAt: new Date().toISOString(),
        neededBy,
        hasFile,
      };
      setData((prev) => ({
        ...prev,
        userEdited: true,
        materials: [...prev.materials, newMaterial],
      }));
      return id;
    },
    []
  );

  const updateMaterial = useCallback((id, patch) => {
    setData((prev) => ({
      ...prev,
      userEdited: true,
      materials: prev.materials.map((mat) =>
        mat.id === id ? { ...mat, ...patch } : mat
      ),
    }));
  }, []);

  const setMaterialStatus = useCallback((id, status) => {
    setData((prev) => ({
      ...prev,
      userEdited: true,
      materials: prev.materials.map((mat) =>
        mat.id === id ? { ...mat, status } : mat
      ),
    }));
  }, []);

  const deleteMaterial = useCallback((id) => {
    deleteFile(id);
    setData((prev) => ({
      ...prev,
      userEdited: true,
      materials: prev.materials.filter((mat) => mat.id !== id),
      studentState: {
        ...prev.studentState,
        openedMaterialIds: prev.studentState.openedMaterialIds.filter(
          (matId) => matId !== id
        ),
        doneMaterialIds: prev.studentState.doneMaterialIds.filter(
          (matId) => matId !== id
        ),
      },
    }));
  }, []);

  const createAnnouncement = useCallback((fields) => {
    const id = makeId();
    setData((prev) => {
      const course = prev.courses.find((c) => c.id === fields.courseId);
      const attachments = Array.isArray(fields.attachments)
        ? fields.attachments.slice(0, 5)
        : fields.attachedMaterialId
          ? [fields.attachedMaterialId]
          : [];
      const newAnnouncement = {
        id,
        courseId: fields.courseId,
        title: fields.title ?? '',
        body: fields.body ?? '',
        status: 'draft',
        createdAt: new Date().toISOString(),
        scheduledFor: null,
        sentAt: null,
        neededBy: fields.neededBy ?? fields.eventAt ?? null,
        eventAt: fields.eventAt ?? fields.neededBy ?? null,
        audienceCount: fields.audienceCount ?? course?.studentCount ?? 0,
        deliveredCount: 0,
        openedCount: 0,
        attachedMaterialId: attachments[0] ?? null,
        attachments,
        authorName: fields.authorName ?? course?.professorName ?? 'Professor',
        category: fields.category ?? (fields.attachedMaterialId ? 'New material' : 'Announcement'),
        important: Boolean(fields.important),
      };
      return {
        ...prev,
        userEdited: true,
        announcements: [
          newAnnouncement,
          ...prev.announcements.map((ann) =>
            newAnnouncement.important && ann.courseId === newAnnouncement.courseId
              ? { ...ann, important: false }
              : ann
          ),
        ],
      };
    });
    return id;
  }, []);

  const updateAnnouncement = useCallback((id, patch) => {
    setData((prev) => {
      const target = prev.announcements.find((a) => a.id === id);
      const clearOthers = Boolean(patch.important && target);
      return {
        ...prev,
        userEdited: true,
        announcements: prev.announcements.map((ann) => {
          if (ann.id === id) return { ...ann, ...patch };
          if (clearOthers && ann.courseId === target.courseId && ann.important) {
            return { ...ann, important: false };
          }
          return ann;
        }),
      };
    });
  }, []);

  const deleteAnnouncement = useCallback((id) => {
    setData((prev) => ({
      ...prev,
      userEdited: true,
      announcements: prev.announcements.filter((ann) => ann.id !== id),
      studentState: {
        ...prev.studentState,
        readAnnouncementIds: prev.studentState.readAnnouncementIds.filter(
          (annId) => annId !== id
        ),
      },
    }));
  }, []);

  const publishAnnouncement = useCallback((id) => {
    setData((prev) => ({
      ...prev,
      userEdited: true,
      announcements: prev.announcements.map((ann) =>
        ann.id === id
          ? { ...ann, status: 'sending', scheduledFor: null }
          : ann
      ),
    }));
  }, []);

  const scheduleAnnouncement = useCallback((id, date) => {
    const scheduledFor =
      date instanceof Date ? date.toISOString() : String(date);
    setData((prev) => ({
      ...prev,
      userEdited: true,
      announcements: prev.announcements.map((ann) =>
        ann.id === id
          ? { ...ann, status: 'scheduled', scheduledFor }
          : ann
      ),
    }));
  }, []);

  const completeAnnouncement = useCallback((id) => {
    const sentAt = new Date().toISOString();
    setData((prev) => {
      const target = prev.announcements.find((a) => a.id === id);
      const attachedIds = new Set(
        Array.isArray(target?.attachments) && target.attachments.length > 0
          ? target.attachments
          : target?.attachedMaterialId
            ? [target.attachedMaterialId]
            : []
      );
      return {
        ...prev,
        userEdited: true,
        announcements: prev.announcements.map((ann) =>
          ann.id === id
            ? {
                ...ann,
                status: 'sent',
                deliveredCount: ann.audienceCount,
                sentAt,
              }
            : ann
        ),
        materials:
          attachedIds.size > 0
            ? prev.materials.map((mat) =>
                attachedIds.has(mat.id)
                  ? { ...mat, announcedAt: sentAt, announcementId: id }
                  : mat
              )
            : prev.materials,
      };
    });
  }, []);

  const markAnnouncementRead = useCallback((id) => {
    setData((prev) => {
      if (prev.studentState.readAnnouncementIds.includes(id)) {
        return prev;
      }
      return {
        ...prev,
        userEdited: true,
        studentState: {
          ...prev.studentState,
          readAnnouncementIds: [...prev.studentState.readAnnouncementIds, id],
        },
      };
    });
  }, []);

  const markMaterialOpened = useCallback((id) => {
    setData((prev) => {
      if (prev.studentState.openedMaterialIds.includes(id)) {
        return prev;
      }
      return {
        ...prev,
        userEdited: true,
        studentState: {
          ...prev.studentState,
          openedMaterialIds: [...prev.studentState.openedMaterialIds, id],
        },
      };
    });
  }, []);

  const toggleMaterialDone = useCallback((id) => {
    setData((prev) => {
      const exists = prev.studentState.doneMaterialIds.includes(id);
      return {
        ...prev,
        userEdited: true,
        studentState: {
          ...prev.studentState,
          doneMaterialIds: exists
            ? prev.studentState.doneMaterialIds.filter((matId) => matId !== id)
            : [...prev.studentState.doneMaterialIds, id],
        },
      };
    });
  }, []);

  const processScheduled = useCallback(() => {
    const nowMs = Date.now();
    setData((prev) => {
      let changed = false;
      const announcements = prev.announcements.map((ann) => {
        if (ann.status === 'scheduled' && ann.scheduledFor) {
          const schedMs = new Date(ann.scheduledFor).getTime();
          if (!Number.isNaN(schedMs) && schedMs <= nowMs) {
            changed = true;
            return {
              ...ann,
              status: 'sent',
              deliveredCount: ann.audienceCount,
              sentAt: ann.scheduledFor,
            };
          }
        }
        return ann;
      });
      return changed ? { ...prev, userEdited: true, announcements } : prev;
    });
  }, []);

  const resetData = useCallback(() => {
    clearFiles();
    clearRecentActivity();
    const fresh = createSeedData();
    setData(fresh);
  }, []);

  const copyClassContent = useCallback(
    ({ sourceClassId, targetClassId, moduleIds, newStartDate }) => {
      let result = { firstModuleId: null, copiedFilesCount: 0, sourceLabel: '' };
      setData((prev) => {
        const sourceCourse = prev.courses.find((c) => c.id === sourceClassId);
        if (!sourceCourse) return prev;

        const preview = getCopyPreview({
          data: prev,
          sourceClassId,
          targetClassId,
          moduleIds,
          newStartDate,
        });

        const sourceLabel = `${sourceCourse.code}${
          sourceCourse.section ? ` Section ${sourceCourse.section}` : ''
        }`;
        const copiedFromNote = `Copied from ${sourceLabel}`;

        const newModules = [];
        const newMaterials = [];

        for (const item of preview.items) {
          if (!item.selected) continue;
          const oldMod = item.module;
          const newModId = makeId();
          if (!result.firstModuleId) {
            result.firstModuleId = newModId;
          }

          newModules.push({
            id: newModId,
            courseId: targetClassId,
            number: oldMod.number,
            title: oldMod.title,
            status: 'draft',
            createdAt: item.newDate || new Date().toISOString(),
            copiedFrom: copiedFromNote,
            copiedFromCourseId: sourceClassId,
          });

          const modMaterials = prev.materials.filter(
            (m) => m.moduleId === oldMod.id
          );
          for (const mat of modMaterials) {
            newMaterials.push({
              ...mat,
              id: makeId(),
              courseId: targetClassId,
              moduleId: newModId,
              status: 'draft',
              uploadState: mat.uploadState === 'failed' ? 'ready' : mat.uploadState,
              addedAt:
                shiftIsoByDays(mat.addedAt, preview.shiftDays) ||
                new Date().toISOString(),
              neededBy: shiftIsoByDays(mat.neededBy, preview.shiftDays),
              sourceFileId: mat.hasFile
                ? mat.sourceFileId || mat.id
                : null,
            });
            result.copiedFilesCount += 1;
          }
        }

        result.sourceLabel = sourceLabel;

        return {
          ...prev,
          userEdited: true,
          modules: [...prev.modules, ...newModules],
          materials: [...prev.materials, ...newMaterials],
        };
      });
      return result;
    },
    []
  );

  useEffect(() => {
    const intervalId = setInterval(() => {
      processScheduled();
    }, 30000);
    return () => clearInterval(intervalId);
  }, [processScheduled]);

  return (
    <DataContext.Provider
      value={{
        data,
        createModule,
        addMaterial,
        updateMaterial,
        setMaterialStatus,
        deleteMaterial,
        createAnnouncement,
        updateAnnouncement,
        deleteAnnouncement,
        publishAnnouncement,
        scheduleAnnouncement,
        completeAnnouncement,
        markAnnouncementRead,
        markMaterialOpened,
        toggleMaterialDone,
        processScheduled,
        resetData,
        copyClassContent,
      }}
    >
      {children}
    </DataContext.Provider>
  );
}

export function useData() {
  const context = useContext(DataContext);
  if (!context) {
    throw new Error('useData must be used within a DataProvider');
  }
  return context;
}
