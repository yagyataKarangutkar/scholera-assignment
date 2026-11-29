/**
 * Scholera frontend data model (stored under localStorage key "scholera.v1").
 *
 * @typedef {Object} Course
 * @property {string} id
 * @property {string} code
 * @property {string} name
 * @property {number} currentWeek
 * @property {number} studentCount
 * @property {string} professorName
 *
 * @typedef {Object} Module
 * @property {string} id
 * @property {string} courseId
 * @property {number} number - Week number; 0 means course information
 * @property {string} title
 * @property {'published' | 'draft'} status
 * @property {string} createdAt - ISO timestamp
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
 * @property {boolean} hasFile - True only when a real file is in IndexedDB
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
 * @property {number} audienceCount
 * @property {number} deliveredCount
 * @property {number} openedCount
 * @property {string | null} attachedMaterialId
 * @property {string} authorName
 *
 * @typedef {Object} StudentState
 * @property {string[]} readAnnouncementIds
 * @property {string[]} openedMaterialIds
 *
 * @typedef {Object} ScholeraData
 * @property {number} version
 * @property {Course[]} courses
 * @property {Module[]} modules
 * @property {Material[]} materials
 * @property {Announcement[]} announcements
 * @property {StudentState} studentState
 */

export const STORAGE_KEY = 'scholera.v1';
export const DATA_VERSION = 1;
