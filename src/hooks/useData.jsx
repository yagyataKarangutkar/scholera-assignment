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

const DataContext = createContext(null);

function isValidData(value) {
  return (
    value &&
    typeof value === 'object' &&
    value.version === DATA_VERSION &&
    Array.isArray(value.courses) &&
    Array.isArray(value.modules) &&
    Array.isArray(value.materials) &&
    Array.isArray(value.announcements) &&
    value.studentState &&
    Array.isArray(value.studentState.readAnnouncementIds) &&
    Array.isArray(value.studentState.openedMaterialIds)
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
        hasFile,
      };
      setData((prev) => ({
        ...prev,
        materials: [...prev.materials, newMaterial],
      }));
      return id;
    },
    []
  );

  const updateMaterial = useCallback((id, patch) => {
    setData((prev) => ({
      ...prev,
      materials: prev.materials.map((mat) =>
        mat.id === id ? { ...mat, ...patch } : mat
      ),
    }));
  }, []);

  const setMaterialStatus = useCallback((id, status) => {
    setData((prev) => ({
      ...prev,
      materials: prev.materials.map((mat) =>
        mat.id === id ? { ...mat, status } : mat
      ),
    }));
  }, []);

  const deleteMaterial = useCallback((id) => {
    deleteFile(id);
    setData((prev) => ({
      ...prev,
      materials: prev.materials.filter((mat) => mat.id !== id),
      studentState: {
        ...prev.studentState,
        openedMaterialIds: prev.studentState.openedMaterialIds.filter(
          (matId) => matId !== id
        ),
      },
    }));
  }, []);

  const createAnnouncement = useCallback((fields) => {
    const id = makeId();
    setData((prev) => {
      const course = prev.courses.find((c) => c.id === fields.courseId);
      const newAnnouncement = {
        id,
        courseId: fields.courseId,
        title: fields.title ?? '',
        body: fields.body ?? '',
        status: 'draft',
        createdAt: new Date().toISOString(),
        scheduledFor: null,
        sentAt: null,
        audienceCount: fields.audienceCount ?? course?.studentCount ?? 0,
        deliveredCount: 0,
        openedCount: 0,
        attachedMaterialId: fields.attachedMaterialId ?? null,
        authorName: fields.authorName ?? course?.professorName ?? 'Professor',
      };
      return {
        ...prev,
        announcements: [newAnnouncement, ...prev.announcements],
      };
    });
    return id;
  }, []);

  const updateAnnouncement = useCallback((id, patch) => {
    setData((prev) => ({
      ...prev,
      announcements: prev.announcements.map((ann) =>
        ann.id === id ? { ...ann, ...patch } : ann
      ),
    }));
  }, []);

  const deleteAnnouncement = useCallback((id) => {
    setData((prev) => ({
      ...prev,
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
      announcements: prev.announcements.map((ann) =>
        ann.id === id
          ? { ...ann, status: 'scheduled', scheduledFor }
          : ann
      ),
    }));
  }, []);

  const completeAnnouncement = useCallback((id) => {
    const sentAt = new Date().toISOString();
    setData((prev) => ({
      ...prev,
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
    }));
  }, []);

  const markAnnouncementRead = useCallback((id) => {
    setData((prev) => {
      if (prev.studentState.readAnnouncementIds.includes(id)) {
        return prev;
      }
      return {
        ...prev,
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
        studentState: {
          ...prev.studentState,
          openedMaterialIds: [...prev.studentState.openedMaterialIds, id],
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
      return changed ? { ...prev, announcements } : prev;
    });
  }, []);

  const resetData = useCallback(() => {
    clearFiles();
    const fresh = createSeedData();
    setData(fresh);
  }, []);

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
        processScheduled,
        resetData,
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
