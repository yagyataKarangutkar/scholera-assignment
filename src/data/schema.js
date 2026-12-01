/**
 * Scholera frontend data model (stored under localStorage key "scholera.v1").
 *
 * @typedef {Object} Meeting
 * @property {string} day - Mon, Tue, Wed, Thu, Fri, Sat, Sun
 * @property {string} start - HH:MM (24h local)
 * @property {string} end - HH:MM (24h local)
 * @property {string} room
 *
 * @typedef {Object} Course
 * @property {string} id
 * @property {string} code
 * @property {string} name
 * @property {string | null} [section]
 * @property {number} currentWeek
 * @property {number} studentCount
 * @property {string} professorName
 * @property {Meeting[]} meetings
 *
 * @typedef {Object} Module
 * @property {string} id
 * @property {string} courseId
 * @property {number} number - Week number; 0 means course information
 * @property {string} title
 * @property {'published' | 'draft'} status
 * @property {string} createdAt - ISO timestamp
 * @property {string | null} [copiedFrom]
 * @property {string | null} [copiedFromCourseId]
 *
 * @typedef {Object} Material
 * @property {string} id
 * @property {string} courseId
 * @property {string} moduleId
 * @property {string} title
 * @property {string} fileName
 * @property {'pdf' | 'slides' | 'video' | 'link' | 'document'} type
 * @property {number} sizeKb
 * @property {string | null} url - Links only
 * @property {'published' | 'draft'} status
 * @property {'ready' | 'uploading' | 'failed'} uploadState
 * @property {string} addedAt - ISO timestamp
 * @property {string | null} neededBy - ISO timestamp or null
 * @property {boolean} hasFile - True only when a real file is in IndexedDB
 * @property {string | null} [sourceFileId] - Optional IndexedDB blob reference when copied
 * @property {string | null} [announcedAt] - ISO timestamp when announced
 * @property {string | null} [announcementId] - Latest announcement id
 *
 * @typedef {Object} Announcement
 * @property {string} id
 * @property {string} courseId
 * @property {string} title
 * @property {string} body
 * @property {'draft' | 'scheduled' | 'sending' | 'sent'} status
 * @property {string} createdAt - ISO timestamp
 * @property {string | null} scheduledFor - ISO timestamp or null
 * @property {string | null} sentAt - ISO timestamp or null
 * @property {string | null} neededBy - ISO timestamp or null
 * @property {string | null} [eventAt] - Alias for neededBy
 * @property {number} audienceCount
 * @property {number} deliveredCount
 * @property {number} openedCount
 * @property {string | null} attachedMaterialId
 * @property {string[]} [attachments] - Material ids (max 5)
 * @property {string} authorName
 * @property {'Announcement' | 'New material' | 'Schedule change' | 'Reminder'} [category]
 * @property {boolean} [important]
 *
 * @typedef {Object} StudentState
 * @property {string[]} readAnnouncementIds
 * @property {string[]} openedMaterialIds
 * @property {string[]} doneMaterialIds
 *
 * @typedef {Object} Memberships
 * @property {string[]} Professor
 * @property {string[]} Student
 *
 * @typedef {Object} ScholeraData
 * @property {number} version
 * @property {string} seededAt - ISO timestamp
 * @property {boolean} userEdited
 * @property {Course[]} courses
 * @property {Memberships} memberships
 * @property {Module[]} modules
 * @property {Material[]} materials
 * @property {Announcement[]} announcements
 * @property {StudentState} studentState
 */

export const STORAGE_KEY = 'scholera.v1';
export const DATA_VERSION = 1;
