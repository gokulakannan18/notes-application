const API_URL = "/api/notes";
let notificationPermissionGranted = false;

const notesContainer = document.getElementById("notesContainer");
const noteForm = document.getElementById("noteForm");
const noteFormContainer = document.getElementById("noteFormContainer");
const addNoteBtn = document.getElementById("addNoteBtn");
const cancelBtn = document.getElementById("cancelBtn");
const addFolderBtn = document.getElementById("addFolderBtn");
const noteTitle = document.getElementById("noteTitle");
const noteDescription = document.getElementById("noteDescription");
const noteTags = document.getElementById("noteTags");
const noteCategory = document.getElementById("noteCategory");
const addCategoryBtn = document.getElementById("addCategoryBtn");
const noteFolder = document.getElementById("noteFolder");
const categoryFilters = document.getElementById("categoryFilters");
const searchInput = document.getElementById("searchInput");
const noteCount = document.getElementById("noteCount");
const sectionTitle = document.getElementById("sectionTitle");
const formTitle = document.getElementById("formTitle");
const categoriesToggle = document.getElementById("categoriesToggle");
const categorySection = document.getElementById("categorySection");

const foldersToggle = document.getElementById("foldersToggle");
const folderSection = document.getElementById("folderSection");
const reminderToggle = document.getElementById("reminderToggle");
const reminderFields = document.getElementById("reminderFields");
const reminderDate = document.getElementById("reminderDate");
const reminderTime = document.getElementById("reminderTime");
const reminderNotification = document.getElementById("reminderNotification");
const reminderNotificationMessage = document.getElementById("reminderNotificationMessage");
const newTaskInput = document.getElementById("newTaskInput");
const newTaskDate = document.getElementById("newTaskDate");
const addTaskBtn = document.getElementById("addTaskBtn");
const formChecklistItems = document.getElementById("formChecklistItems");
const formChecklistCount = document.getElementById("formChecklistCount");
const formChecklistProgress = document.getElementById("formChecklistProgress");
const dailyTasksNav = document.getElementById("dailyTasksNav");
const dailyTaskCount = document.getElementById("dailyTaskCount");
const dailyTasksDashboard = document.getElementById("dailyTasksDashboard");
const dailyDatePicker = document.getElementById("dailyDatePicker");
const dailyDateLabel = document.getElementById("dailyDateLabel");
const dailyTasksSubtitle = document.getElementById("dailyTasksSubtitle");
const dailyTodayBtn = document.getElementById("dailyTodayBtn");
const dailyTasksList = document.getElementById("dailyTasksList");
const dailyProgressText = document.getElementById("dailyProgressText");
const dailyProgressPercent = document.getElementById("dailyProgressPercent");
const dailyProgressBar = document.getElementById("dailyProgressBar");
const attachmentInput = document.getElementById("attachmentInput");
const attachmentDropZone = document.getElementById("attachmentDropZone");
const formAttachmentsList = document.getElementById("formAttachmentsList");
const formAttachmentsCount = document.getElementById("formAttachmentsCount");
const imagePreviewModal = document.getElementById("imagePreviewModal");
const previewModalImg = document.getElementById("previewModalImg");
const previewModalTitle = document.getElementById("previewModalTitle");
const closePreviewModal = document.getElementById("closePreviewModal");
const autoSaveStatus = document.getElementById("autoSaveStatus");
const shareModal = document.getElementById("shareModal");
const closeShareModal = document.getElementById("closeShareModal");
const shareModalNoteName = document.getElementById("shareModalNoteName");
const shareEmailInput = document.getElementById("shareEmailInput");
const shareEmailRole = document.getElementById("shareEmailRole");
const shareEmailBtn = document.getElementById("shareEmailBtn");
const shareLinkRole = document.getElementById("shareLinkRole");
const generateShareLinkBtn = document.getElementById("generateShareLinkBtn");
const revokeShareLinkBtn = document.getElementById("revokeShareLinkBtn");
const shareLinkBox = document.getElementById("shareLinkBox");
const shareLinkInput = document.getElementById("shareLinkInput");
const copyShareLinkBtn = document.getElementById("copyShareLinkBtn");
const sharedUsersList = document.getElementById("sharedUsersList");
const emptyTrashBtn = document.getElementById("emptyTrashBtn");
const showAllNotesBtn = document.getElementById("showAllNotesBtn");
const versionHistoryModal = document.getElementById("versionHistoryModal");
const closeVersionModal = document.getElementById("closeVersionModal");
const versionModalNoteName = document.getElementById("versionModalNoteName");
const versionsList = document.getElementById("versionsList");
const adminNav = document.getElementById("adminNav");
const adminDashboard = document.getElementById("adminDashboard");
const adminRefreshBtn = document.getElementById("adminRefreshBtn");
const adminStatUsers = document.getElementById("adminStatUsers");
const adminStatUsersSub = document.getElementById("adminStatUsersSub");
const adminStatNotes = document.getElementById("adminStatNotes");
const adminStatNotesSub = document.getElementById("adminStatNotesSub");
const adminStatShared = document.getElementById("adminStatShared");
const adminStatRemindersSub = document.getElementById("adminStatRemindersSub");
const adminStatAttachments = document.getElementById("adminStatAttachments");
const adminStatStorageSub = document.getElementById("adminStatStorageSub");
const adminUsersPanel = document.getElementById("adminUsersPanel");
const adminActivitiesPanel = document.getElementById("adminActivitiesPanel");
const adminNotesPanel = document.getElementById("adminNotesPanel");
const adminUserSearch = document.getElementById("adminUserSearch");
const adminUserRoleFilter = document.getElementById("adminUserRoleFilter");
const adminUserStatusFilter = document.getElementById("adminUserStatusFilter");
const adminUsersTableBody = document.getElementById("adminUsersTableBody");
const adminActivitySearch = document.getElementById("adminActivitySearch");
const adminActivityCategoryFilter = document.getElementById("adminActivityCategoryFilter");
const adminActivityList = document.getElementById("adminActivityList");
const adminNotesSearch = document.getElementById("adminNotesSearch");
const adminNotesTableBody = document.getElementById("adminNotesTableBody");
const appContainer = document.getElementById("appContainer");
const sidebar = document.getElementById("sidebar");
const sidebarBackdrop = document.getElementById("sidebarBackdrop");
const sidebarToggleBtn = document.getElementById("sidebarToggleBtn");
const sidebarCloseBtn = document.getElementById("sidebarCloseBtn");

let notes = [];
let folders = [];
let editingId = null;
let currentUserId = null;
let currentUserRole = "user";
let currentShareNoteId = null;
let currentVersionNoteId = null;
let currentReminderNoteId = null;
let adminDataCache = { users: [], recentNotes: [], activities: [] };
let currentFilter = "all";
let formChecklist = [];
let pendingFiles = [];
let savedFormAttachments = [];
let autoSaveTimer = null;
let activeSavePromise = null;
let formSessionId = 0;
let loadedReminderKey = "";

const urlShareToken = new URLSearchParams(window.location.search).get("share");
if (urlShareToken) {
    sessionStorage.setItem("pendingShareToken", urlShareToken);
}

const ALLOWED_EXTENSIONS = [".jpg", ".jpeg", ".png", ".webp", ".pdf", ".doc", ".docx", ".txt"];
const MAX_FILE_SIZE = 10 * 1024 * 1024;

function getTodayDateString() {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const day = String(now.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
}

function getChecklistStats(checklist = []) {
    const total = checklist.length;
    const completed = checklist.filter(item => item.completed).length;
    const percent = total === 0 ? 0 : Math.round((completed / total) * 100);
    return { total, completed, percent };
}

function getNoteRole(note) {
    if (!note.user || !currentUserId || note.user === currentUserId) {
        return "owner";
    }

    const match = (note.sharedWith || []).find(entry => entry.user === currentUserId);
    return match ? match.role : "viewer";
}

function showNotesPage() {
    document.getElementById("notesPage").classList.remove("hidden");
    document.getElementById("remindersDashboard").classList.add("hidden");
    dailyTasksDashboard.classList.add("hidden");
    if (adminDashboard) {
        adminDashboard.classList.add("hidden");
    }
    document.getElementById("remindersNav").classList.remove("active");
    dailyTasksNav.classList.remove("active");
    if (adminNav) {
        adminNav.classList.remove("active");
    }
}

function syncUpdatedNote(updatedNote) {
    const index = notes.findIndex(n => n._id === updatedNote._id);

    if (index !== -1) {
        notes[index] = updatedNote;
    } else {
        notes.unshift(updatedNote);
    }

    if (editingId === updatedNote._id) {
        formChecklist = (updatedNote.checklist || []).map(item => ({ ...item }));
        renderFormChecklist();
        savedFormAttachments = [...(updatedNote.attachments || [])];
        renderFormAttachments();
        if (!noteFormContainer.classList.contains("hidden")) {
            setAutoSaveStatus("Saved ✓", "saved");
        }
    }

    if (currentShareNoteId === updatedNote._id && !shareModal.classList.contains("hidden")) {
        renderShareModal(updatedNote);
    }

    displayNotes();
    updateDailyTaskCount();
    updateHomeReminderCount();

    if (!dailyTasksDashboard.classList.contains("hidden")) {
        renderDailyTasksDashboard();
    }

    const remindersDash = document.getElementById("remindersDashboard");
    if (remindersDash && !remindersDash.classList.contains("hidden")) {
        renderRemindersDashboard();
    }
}

async function addTaskToNote(noteId, text, dueDate = "") {
    const response = await fetch(`${API_URL}/${noteId}/checklist`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify({ text, dueDate })
    });

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.message || "Unable to add task");
    }

    syncUpdatedNote(data);
    return data;
}

async function updateTaskInNote(noteId, taskId, updates) {
    const response = await fetch(`${API_URL}/${noteId}/checklist/${taskId}`, {
        method: "PATCH",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify(updates)
    });

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.message || "Unable to update task");
    }

    syncUpdatedNote(data);
    return data;
}

async function deleteTaskFromNote(noteId, taskId) {
    const response = await fetch(`${API_URL}/${noteId}/checklist/${taskId}`, {
        method: "DELETE"
    });

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.message || "Unable to delete task");
    }

    syncUpdatedNote(data);
    return data;
}

function formatFileSize(bytes) {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function getFileTypeLabel(name = "") {
    const parts = name.split(".");
    return parts.length > 1 ? parts.pop().toUpperCase() : "FILE";
}

function isImageAttachment(mimeType = "") {
    return mimeType.startsWith("image/");
}

function openImagePreview(url, title) {
    previewModalTitle.textContent = title || "Image Preview";
    previewModalImg.src = url;
    imagePreviewModal.classList.remove("hidden");
}

closePreviewModal.addEventListener("click", () => {
    imagePreviewModal.classList.add("hidden");
    previewModalImg.src = "";
});

imagePreviewModal.addEventListener("click", (event) => {
    if (event.target === imagePreviewModal) {
        imagePreviewModal.classList.add("hidden");
        previewModalImg.src = "";
    }
});

function validateFiles(fileList) {
    const valid = [];

    for (const file of Array.from(fileList)) {
        const dotIndex = file.name.lastIndexOf(".");
        const ext = dotIndex !== -1 ? file.name.slice(dotIndex).toLowerCase() : "";

        if (!ALLOWED_EXTENSIONS.includes(ext)) {
            showToast("Unsupported File", `"${file.name}" is not an allowed file type.`, "warning");
            continue;
        }

        if (file.size > MAX_FILE_SIZE) {
            showToast("File Too Large", `"${file.name}" exceeds the 10 MB limit.`, "warning");
            continue;
        }

        valid.push(file);
    }

    return valid;
}

async function uploadAttachmentsToNote(noteId, files) {
    const formData = new FormData();
    files.forEach(file => formData.append("attachments", file));

    const response = await fetch(`${API_URL}/${noteId}/attachments`, {
        method: "POST",
        body: formData
    });

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.message || "Unable to upload attachments");
    }

    syncUpdatedNote(data);
    return data;
}

async function deleteAttachmentFromNote(noteId, attachmentId) {
    const response = await fetch(`${API_URL}/${noteId}/attachments/${attachmentId}`, {
        method: "DELETE"
    });

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.message || "Unable to delete attachment");
    }

    syncUpdatedNote(data);
    return data;
}

function createAttachmentItem(att, options) {
    const item = document.createElement("div");
    item.className = "attachment-item";

    const name = options.isPending ? att.name : att.originalName;
    const mimeType = options.isPending ? att.type : att.mimeType;
    const size = att.size;
    const typeLabel = getFileTypeLabel(name);
    const fileUrl = options.isPending
        ? URL.createObjectURL(att)
        : `${API_URL}/${options.noteId}/attachments/${att._id}`;

    if (isImageAttachment(mimeType)) {
        const thumb = document.createElement("img");
        thumb.className = "attachment-thumb";
        thumb.src = fileUrl;
        thumb.alt = name;
        thumb.addEventListener("click", () => openImagePreview(fileUrl, name));
        item.appendChild(thumb);
    } else {
        const badge = document.createElement("div");
        badge.className = "attachment-type-badge";
        badge.textContent = typeLabel;
        item.appendChild(badge);
    }

    const info = document.createElement("div");
    info.className = "attachment-info";

    const nameEl = document.createElement("div");
    nameEl.className = "attachment-name";
    nameEl.textContent = name;
    nameEl.title = name;

    const metaEl = document.createElement("div");
    metaEl.className = "attachment-meta";
    metaEl.textContent = `${typeLabel} • ${formatFileSize(size)}`;

    info.append(nameEl, metaEl);
    item.appendChild(info);

    const actions = document.createElement("div");
    actions.className = "attachment-actions";

    if (!options.isPending) {
        const viewBtn = document.createElement("button");
        viewBtn.type = "button";
        viewBtn.className = "attachment-action-btn";
        viewBtn.textContent = "View";
        viewBtn.addEventListener("click", () => {
            if (isImageAttachment(mimeType)) {
                openImagePreview(fileUrl, name);
            } else {
                window.open(fileUrl, "_blank");
            }
        });

        const downloadLink = document.createElement("a");
        downloadLink.className = "attachment-action-btn";
        downloadLink.href = `${fileUrl}?download=1`;
        downloadLink.download = name;
        downloadLink.textContent = "Download";

        actions.append(viewBtn, downloadLink);
    }

    if (!options.readOnly) {
        const removeBtn = document.createElement("button");
        removeBtn.type = "button";
        removeBtn.className = "attachment-remove-btn";
        removeBtn.textContent = "×";
        removeBtn.title = "Remove attachment";

        removeBtn.addEventListener("click", async () => {
            if (options.isPending) {
                options.onRemovePending();
            } else {
                try {
                    await deleteAttachmentFromNote(options.noteId, att._id);
                    showToast("Attachment Removed", `"${name}" was removed.`);
                } catch (error) {
                    showToast("Error", error.message, "error");
                }
            }
        });

        actions.appendChild(removeBtn);
    }

    item.appendChild(actions);
    return item;
}

function renderFormAttachments() {
    const totalCount = savedFormAttachments.length + pendingFiles.length;
    formAttachmentsCount.textContent = `${totalCount} ${totalCount === 1 ? "file" : "files"}`;
    formAttachmentsList.innerHTML = "";

    savedFormAttachments.forEach(att => {
        const el = createAttachmentItem(att, {
            noteId: editingId,
            isPending: false,
            readOnly: false
        });
        formAttachmentsList.appendChild(el);
    });

    pendingFiles.forEach((file, index) => {
        const el = createAttachmentItem(file, {
            isPending: true,
            readOnly: false,
            onRemovePending: () => {
                pendingFiles.splice(index, 1);
                renderFormAttachments();
                showToast("Attachment Removed", `${file.name} removed before saving.`, "delete");
            }
        });
        formAttachmentsList.appendChild(el);
    });
}

async function handleSelectedFiles(fileList) {
    const validFiles = validateFiles(fileList);
    if (validFiles.length === 0) return;

    if (editingId) {
        try {
            await uploadAttachmentsToNote(editingId, validFiles);
            showToast("Files Uploaded", `${validFiles.length} file(s) attached.`);
        } catch (error) {
            showToast("Upload Failed", error.message, "error");
        }
    } else {
        pendingFiles.push(...validFiles);
        renderFormAttachments();
        scheduleAutoSave();
        showToast("Files Ready", `${validFiles.length} file(s) ready to upload.`, "info");
    }
}

attachmentInput.addEventListener("change", () => {
    if (attachmentInput.files.length > 0) {
        handleSelectedFiles(attachmentInput.files);
        attachmentInput.value = "";
    }
});

attachmentDropZone.addEventListener("dragover", (event) => {
    event.preventDefault();
    attachmentDropZone.classList.add("drag-over");
});

attachmentDropZone.addEventListener("dragleave", () => {
    attachmentDropZone.classList.remove("drag-over");
});

attachmentDropZone.addEventListener("drop", (event) => {
    event.preventDefault();
    attachmentDropZone.classList.remove("drag-over");
    if (event.dataTransfer.files.length > 0) {
        handleSelectedFiles(event.dataTransfer.files);
    }
});

function createChecklistItemElement(item, handlers) {
    const li = document.createElement("li");
    li.className = "checklist-item";

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.className = "checklist-checkbox";
    checkbox.checked = Boolean(item.completed);
    checkbox.disabled = Boolean(handlers.readOnly);

    const textSpan = document.createElement("span");
    textSpan.className = "checklist-text" + (item.completed ? " completed" : "");
    textSpan.textContent = item.text;

    li.append(checkbox, textSpan);

    if (item.dueDate) {
        const dueBadge = document.createElement("span");
        dueBadge.className = "checklist-due-badge";
        dueBadge.textContent = item.dueDate === getTodayDateString() ? "Today" : item.dueDate;
        li.appendChild(dueBadge);
    }

    if (!handlers.readOnly) {
        checkbox.addEventListener("change", () => handlers.onToggle(checkbox.checked));

        const actions = document.createElement("div");
        actions.className = "checklist-item-actions";

        const editBtn = document.createElement("button");
        editBtn.type = "button";
        editBtn.className = "checklist-edit-btn";
        editBtn.textContent = "Edit";

        const deleteBtn = document.createElement("button");
        deleteBtn.type = "button";
        deleteBtn.className = "checklist-delete-btn";
        deleteBtn.textContent = "×";
        deleteBtn.title = "Delete task";

        editBtn.addEventListener("click", () => {
            const editInput = document.createElement("input");
            editInput.type = "text";
            editInput.className = "checklist-edit-input";
            editInput.value = item.text;

            const editDateInput = document.createElement("input");
            editDateInput.type = "date";
            editDateInput.className = "checklist-edit-date";
            editDateInput.value = item.dueDate || "";

            const saveBtn = document.createElement("button");
            saveBtn.type = "button";
            saveBtn.className = "checklist-save-btn";
            saveBtn.textContent = "Save";

            const cancelEditBtn = document.createElement("button");
            cancelEditBtn.type = "button";
            cancelEditBtn.className = "checklist-cancel-btn";
            cancelEditBtn.textContent = "Cancel";

            li.innerHTML = "";
            li.append(editInput, editDateInput, saveBtn, cancelEditBtn);
            editInput.focus();

            const saveChanges = async () => {
                const updatedText = editInput.value.trim();

                if (!updatedText) {
                    showToast("Task Required", "Task text cannot be empty.", "warning");
                    editInput.focus();
                    return;
                }

                await handlers.onEdit({
                    text: updatedText,
                    dueDate: editDateInput.value
                });
            };

            saveBtn.addEventListener("click", saveChanges);
            cancelEditBtn.addEventListener("click", () => {
                if (handlers.onCancel) {
                    handlers.onCancel();
                } else {
                    displayNotes();
                }
            });

            editInput.addEventListener("keydown", (event) => {
                if (event.key === "Enter") {
                    event.preventDefault();
                    saveChanges();
                } else if (event.key === "Escape") {
                    if (handlers.onCancel) {
                        handlers.onCancel();
                    } else {
                        displayNotes();
                    }
                }
            });
        });

        deleteBtn.addEventListener("click", () => handlers.onDelete());

        actions.append(editBtn, deleteBtn);
        li.appendChild(actions);
    }

    return li;
}

function getSavedTaskHandlers(noteId, taskId, onCancel, readOnly = false) {
    return {
        readOnly,
        onToggle: async (completed) => {
            try {
                await updateTaskInNote(noteId, taskId, { completed });
                showToast(
                    completed ? "Task Completed" : "Task Reopened",
                    completed ? "Checklist task marked completed." : "Checklist task marked incomplete.",
                    "info"
                );
            } catch (error) {
                showToast("Error", error.message, "error");
            }
        },
        onEdit: async ({ text, dueDate }) => {
            try {
                await updateTaskInNote(noteId, taskId, { text, dueDate });
                showToast("Task Updated", "Checklist task updated.");
            } catch (error) {
                showToast("Error", error.message, "error");
            }
        },
        onDelete: async () => {
            try {
                await deleteTaskFromNote(noteId, taskId);
                showToast("Task Deleted", "Checklist task removed.", "delete");
            } catch (error) {
                showToast("Error", error.message, "error");
            }
        },
        onCancel
    };
}

function renderFormChecklist() {
    const stats = getChecklistStats(formChecklist);
    formChecklistCount.textContent = `${stats.completed} / ${stats.total} completed`;
    formChecklistProgress.style.width = `${stats.percent}%`;

    formChecklistItems.innerHTML = "";

    formChecklist.forEach((item, index) => {
        const handlers = (editingId && item._id)
            ? getSavedTaskHandlers(editingId, item._id, renderFormChecklist)
            : {
                onToggle: (completed) => {
                    formChecklist[index].completed = completed;
                    renderFormChecklist();
                    scheduleAutoSave();
                    showToast(
                        completed ? "Task Completed" : "Task Reopened",
                        completed ? "Checklist task marked completed." : "Checklist task marked incomplete.",
                        "info"
                    );
                },
                onEdit: ({ text, dueDate }) => {
                    formChecklist[index].text = text;
                    formChecklist[index].dueDate = dueDate;
                    renderFormChecklist();
                    scheduleAutoSave();
                    showToast("Task Updated", "Checklist task updated.");
                },
                onDelete: () => {
                    formChecklist.splice(index, 1);
                    renderFormChecklist();
                    scheduleAutoSave();
                    showToast("Task Deleted", "Checklist task removed.", "delete");
                },
                onCancel: renderFormChecklist
            };

        const li = createChecklistItemElement(item, handlers);
        formChecklistItems.appendChild(li);
    });
}

function getCurrentReminderKey() {
    if (!reminderToggle.checked || !reminderDate.value || !reminderTime.value) {
        return "";
    }
    return `${reminderDate.value}T${reminderTime.value}`;
}

function isSelectedReminderPast() {
    const key = getCurrentReminderKey();
    if (!key) {
        return false;
    }
    if (editingId && loadedReminderKey && key === loadedReminderKey) {
        return false;
    }
    const selectedTime = new Date(key).getTime();
    return Number.isNaN(selectedTime) || selectedTime <= Date.now();
}

function setReminderMinimum() {
    const now = new Date();
    const minFuture = new Date(now.getTime() + 60000);
    const minDate = `${minFuture.getFullYear()}-${String(minFuture.getMonth() + 1).padStart(2, "0")}-${String(minFuture.getDate()).padStart(2, "0")}`;

    reminderDate.min = minDate;

    if (reminderDate.value === minDate) {
        const hours = String(minFuture.getHours()).padStart(2, "0");
        const minutes = String(minFuture.getMinutes()).padStart(2, "0");

        reminderTime.min = `${hours}:${minutes}`;
    } else {
        reminderTime.min = "00:00";
    }
}

function validateReminderInputs() {
    setReminderMinimum();

    if (reminderDate.value && reminderDate.min && reminderDate.value < reminderDate.min) {
        if (!(editingId && loadedReminderKey && getCurrentReminderKey() === loadedReminderKey)) {
            reminderDate.value = "";
            reminderTime.value = "";
            showToast("Invalid Reminder", "Past dates are not allowed. Please choose a future date.", "warning");
            return false;
        }
    }

    if (isSelectedReminderPast()) {
        reminderTime.value = "";
        showToast("Invalid Reminder", "Past time is not allowed. Please choose a future time.", "warning");
        return false;
    }

    return true;
}

reminderDate.addEventListener("change", () => {
    if (validateReminderInputs()) {
        scheduleAutoSave();
    }
});

reminderTime.addEventListener("change", () => {
    if (validateReminderInputs()) {
        scheduleAutoSave();
    }
});

reminderTime.addEventListener("focus", setReminderMinimum);
reminderDate.addEventListener("focus", setReminderMinimum);

function showToast(title, message, type = "success") {
    const toastContainer = document.getElementById("toastContainer");
    if (!toastContainer) return;

    const toast = document.createElement("div");
    toast.className = `toast toast-${type}`;

    let icon = "✓";

    if (type === "delete") {
        icon = "🗑";
    } else if (type === "error") {
        icon = "✕";
    } else if (type === "warning") {
        icon = "!";
    } else if (type === "info") {
        icon = "i";
    }

    toast.innerHTML = `
        <div class="toast-icon">${icon}</div>
        <div class="toast-content">
            <div class="toast-title"></div>
            <div class="toast-message"></div>
        </div>
        <button class="toast-close">&times;</button>
        <div class="toast-progress"></div>
    `;

    toast.querySelector(".toast-title").textContent = title;
    toast.querySelector(".toast-message").textContent = message;

    toastContainer.appendChild(toast);

    const closeButton = toast.querySelector(".toast-close");

    closeButton.addEventListener("click", () => {
        toast.classList.add("hide");
        setTimeout(() => toast.remove(), 300);
    });

    setTimeout(() => {
        toast.classList.add("hide");
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

const TRASH_ICON_SVG = `
<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <polyline points="3 6 5 6 21 6"></polyline>
    <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"></path>
    <path d="M10 11v6"></path>
    <path d="M14 11v6"></path>
    <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"></path>
</svg>`;

function resetCustomModal() {
    const modal = document.getElementById("customModal");
    const modalBox = document.getElementById("customModalBox");
    const deleteIcon = document.getElementById("deleteModalIcon");
    const modalInput = document.getElementById("modalInput");
    const modalConfirmBtn = document.getElementById("modalConfirmBtn");

    modal.classList.add("hidden");
    modalBox.classList.remove("is-delete-modal");
    deleteIcon.classList.add("hidden");
    modalInput.style.display = "";
    modalConfirmBtn.style.background = "";
    modalConfirmBtn.textContent = "Create";
}

function openDeleteConfirmModal(title, message, onConfirm, confirmText = "Delete") {
    const modal = document.getElementById("customModal");
    const modalBox = document.getElementById("customModalBox");
    const deleteIcon = document.getElementById("deleteModalIcon");
    const modalTitle = document.getElementById("modalTitle");
    const modalMessage = document.getElementById("modalMessage");
    const modalInput = document.getElementById("modalInput");
    const modalCancelBtn = document.getElementById("modalCancelBtn");
    const modalConfirmBtn = document.getElementById("modalConfirmBtn");

    modalTitle.textContent = title;
    modalMessage.textContent = message;
    modalInput.style.display = "none";
    modalConfirmBtn.textContent = confirmText;
    modalConfirmBtn.style.background = "#dc2626";
    modalBox.classList.add("is-delete-modal");
    deleteIcon.classList.remove("hidden");

    modal.classList.remove("hidden");

    modalCancelBtn.onclick = resetCustomModal;
    modalConfirmBtn.onclick = () => onConfirm(modalMessage);
}

async function loadCategories() {
    try {
        const response = await fetch("/api/categories");

        if (!response.ok) {
            throw new Error("Unable to load categories");
        }

        const categories = await response.json();

        noteCategory.innerHTML = '<option value="">Select Category</option>';
        categoryFilters.innerHTML = "";

        categories.forEach(category => {
            const option = document.createElement("option");
            option.value = category.name;
            option.textContent = category.name;
            noteCategory.appendChild(option);

            const button = document.createElement("button");
            button.className = "nav-btn";
            button.textContent = category.name;
            button.title = category.name;
            button.dataset.filter = category.name;

            button.addEventListener("click", () => {
                showNotesPage();
                currentFilter = category.name;

                document.querySelector(".nav-btn.active")
                    ?.classList.remove("active");

                button.classList.add("active");
                sectionTitle.textContent = category.name;

                displayNotes();
            });

            const deleteButton = document.createElement("button");
            deleteButton.type = "button";
            deleteButton.className = "delete-category-btn";
            deleteButton.innerHTML = TRASH_ICON_SVG;
            deleteButton.title = "Delete category";
            deleteButton.setAttribute("aria-label", `Delete category ${category.name}`);

            deleteButton.addEventListener("click", (event) => {
                event.stopPropagation();

                openDeleteConfirmModal(
                    "Delete Category?",
                    `Are you sure you want to delete "${category.name}"? This action cannot be undone.`,
                    async (modalMessage) => {
                        try {
                            const deleteResponse = await fetch(
                                `/api/categories/${category._id}`,
                                {
                                    method: "DELETE"
                                }
                            );

                            const data = await deleteResponse.json();

                            if (!deleteResponse.ok) {
                                modalMessage.textContent = data.message || "Failed to delete category.";
                                return;
                            }

                            resetCustomModal();

                            await loadCategories();
                            await getNotes();

                            showToast(
                                "Category Deleted",
                                `"${category.name}" has been deleted.`,
                                "delete"
                            );
                        } catch (error) {
                            modalMessage.textContent = "Error deleting category. Please try again.";
                            console.log(error);
                        }
                    }
                );
            });

            const categoryItem = document.createElement("div");
            categoryItem.className = "category-item";

            categoryItem.appendChild(button);
            categoryItem.appendChild(deleteButton);

            categoryFilters.appendChild(categoryItem);
        });

    } catch (error) {
        console.log(error);
    }
}

async function loadFolders() {
    try {
        const response = await fetch("/api/folders");

        if (!response.ok) {
            throw new Error("Unable to load folders");
        }

        folders = await response.json();
        const folderFilters = document.getElementById("folderFilters");
        noteFolder.innerHTML = '<option value="">No Folder</option>';

folders.forEach(folder => {
    const option = document.createElement("option");
    option.value = folder._id;
    option.textContent = folder.name;
    noteFolder.appendChild(option);
});
        folderFilters.innerHTML = "";

        folders.forEach(folder => {
            const button = document.createElement("button");
            button.className = "nav-btn";
            button.textContent = folder.name;
            button.title = folder.name;
            button.dataset.filter = "folder-" + folder._id;

            button.addEventListener("click", () => {
                showNotesPage();
                currentFilter = "folder-" + folder._id;

                document.querySelector(".nav-btn.active")
                    ?.classList.remove("active");

                button.classList.add("active");
                sectionTitle.textContent = folder.name;

                displayNotes();
            });
            const deleteBtn = document.createElement("button");
            deleteBtn.type = "button";
            deleteBtn.innerHTML = TRASH_ICON_SVG;
            deleteBtn.className = "delete-folder-btn";
            deleteBtn.title = "Delete folder";
            deleteBtn.setAttribute("aria-label", `Delete folder ${folder.name}`);

            deleteBtn.addEventListener("click", (e) => {
                e.stopPropagation();

                openDeleteConfirmModal(
                    "Delete Folder?",
                    `Are you sure you want to delete "${folder.name}"? This action cannot be undone.`,
                    async (modalMessage) => {
                        try {
                            const response = await fetch(`/api/folders/${folder._id}`, {
                                method: "DELETE"
                            });

                            const data = await response.json();

                            if (!response.ok) {
                                modalMessage.textContent = data.message || "Failed to delete folder.";
                                return;
                            }

                            resetCustomModal();

                            await loadFolders();
                            await getNotes();

                            showToast(
                                "Folder Deleted",
                                `"${folder.name}" has been deleted.`,
                                "delete"
                            );
                        } catch (error) {
                            modalMessage.textContent = "Error deleting folder. Please try again.";
                            console.log(error);
                        }
                    }
                );
            });

const folderContainer = document.createElement("div");
folderContainer.className = "folder-item";

folderContainer.appendChild(button);
folderContainer.appendChild(deleteBtn);

folderFilters.appendChild(folderContainer);
        });

    } catch (error) {
        console.log(error);
    }
}

async function getNotes() {
    try {
        const response = await fetch(API_URL);

        if (!response.ok) {
            throw new Error("Unable to fetch notes");
        }

        notes = await response.json();

        displayNotes();
        updateHomeReminderCount();
        updateDailyTaskCount();

        if (!dailyTasksDashboard.classList.contains("hidden")) {
            renderDailyTasksDashboard();
        }

    } catch (error) {
        console.log(error);
        notesContainer.innerHTML =
            '<p class="empty-message">Unable to load notes.</p>';
    }
}

function displayNotes() {
    
    const searchText = searchInput.value.toLowerCase();

    let filteredNotes = notes.filter(note => {
    return (
        note.title.toLowerCase().includes(searchText) ||
        (note.description || "").toLowerCase().includes(searchText) ||
        (note.category || "").toLowerCase().includes(searchText) ||
        (note.tags || []).some(tag => tag.toLowerCase().includes(searchText)) ||
        (note.checklist || []).some(item => item.text.toLowerCase().includes(searchText))
    );
});

    if (currentFilter === "trash") {
        filteredNotes = filteredNotes.filter(note => note.isTrashed);
    } else if (currentFilter.startsWith("single-")) {
        const targetId = currentFilter.replace("single-", "");
        filteredNotes = filteredNotes.filter(note => !note.isTrashed && note._id === targetId);
    } else {
        filteredNotes = filteredNotes.filter(note => !note.isTrashed);

        if (currentFilter === "archived") {
            filteredNotes = filteredNotes.filter(note => note.isArchived);
        } else {
            filteredNotes = filteredNotes.filter(note => !note.isArchived);

            if (currentFilter === "favorite") {
                filteredNotes = filteredNotes.filter(note => note.isFavorite);
            } else if (currentFilter === "pinned") {
                filteredNotes = filteredNotes.filter(note => note.isPinned);
            } else if (currentFilter.startsWith("folder-")) {
                const folderId = currentFilter.replace("folder-", "");

                filteredNotes = filteredNotes.filter(note => {
                    return note.folder && note.folder.toString() === folderId;
                });
            } else if (currentFilter !== "all") {
                filteredNotes = filteredNotes.filter(note => note.category === currentFilter);
            }
        }
    }

    if (showAllNotesBtn) {
        showAllNotesBtn.classList.toggle("hidden", !currentFilter.startsWith("single-"));
    }

    if (emptyTrashBtn) {
        emptyTrashBtn.classList.toggle(
            "hidden",
            currentFilter !== "trash" || filteredNotes.length === 0
        );
    }

    filteredNotes.sort((a, b) => {
        return Number(b.isPinned) - Number(a.isPinned);
    });

    notesContainer.innerHTML = "";

    noteCount.textContent =
        filteredNotes.length + " Notes";

    if (filteredNotes.length === 0) {
        notesContainer.innerHTML =
            '<p class="empty-message">No notes found. Create your first note!</p>';
        return;
    }

    filteredNotes.forEach(note => {
        const role = getNoteRole(note);
        const isOwner = role === "owner";
        const canEdit = role === "owner" || role === "editor";

        const card = document.createElement("div");
        card.className = "note-card";

        const content = document.createElement("div");

        const title = document.createElement("h3");
        title.textContent = note.title;

        const category = document.createElement("span");
        category.className = "note-category";
        category.textContent = note.category;
       const folderName = folders.find(folder => folder._id === note.folder)?.name;

if (folderName) {
    const folderLabel = document.createElement("span");
    folderLabel.className = "note-folder";
    folderLabel.textContent = "📁 " + folderName;
    content.appendChild(folderLabel);
}

if (role !== "owner") {
    const shareBadge = document.createElement("span");
    shareBadge.className = `note-share-badge ${role}`;
    shareBadge.textContent = role === "editor" ? "Shared • Editor" : "Shared • Viewer";
    content.appendChild(shareBadge);
} else if ((note.sharedWith && note.sharedWith.length > 0) || note.shareLink?.enabled) {
    const shareBadge = document.createElement("span");
    shareBadge.className = "note-share-badge owner";
    const count = (note.sharedWith || []).length;
    shareBadge.textContent = count > 0 ? `Shared (${count})` : "Link Active";
    content.appendChild(shareBadge);
}

content.appendChild(title);

if (note.description) {
    const description = document.createElement("p");
    description.textContent = note.description;
    content.appendChild(description);
}

// Display checklist inside note card
if (note.checklist && note.checklist.length > 0) {
    const checklistBox = document.createElement("div");
    checklistBox.className = "note-checklist";

    const stats = getChecklistStats(note.checklist);

    const checklistHeader = document.createElement("div");
    checklistHeader.className = "note-checklist-header";

    const countText = document.createElement("span");
    countText.textContent = `${stats.completed}/${stats.total} tasks`;

    const percentText = document.createElement("span");
    percentText.textContent = `${stats.percent}%`;

    checklistHeader.append(countText, percentText);

    const progressBar = document.createElement("div");
    progressBar.className = "checklist-progress-bar";

    const progressFill = document.createElement("div");
    progressFill.className = "checklist-progress-fill";
    progressFill.style.width = `${stats.percent}%`;
    progressBar.appendChild(progressFill);

    const listEl = document.createElement("ul");
    listEl.className = "checklist-items";

    note.checklist.forEach(item => {
        const li = createChecklistItemElement(
            item,
            getSavedTaskHandlers(note._id, item._id, displayNotes, note.isArchived || note.isTrashed || !canEdit)
        );

        listEl.appendChild(li);
    });

    checklistBox.append(checklistHeader, progressBar, listEl);

    if (!note.isArchived && !note.isTrashed && canEdit) {
        const quickAddRow = document.createElement("div");
        quickAddRow.className = "card-task-add";

        const quickInput = document.createElement("input");
        quickInput.type = "text";
        quickInput.placeholder = "Add task...";

        const quickDateInput = document.createElement("input");
        quickDateInput.type = "date";
        quickDateInput.className = "card-task-date";
        quickDateInput.value = getTodayDateString();
        quickDateInput.title = "Assign task to a day (optional)";

        const quickAddBtn = document.createElement("button");
        quickAddBtn.type = "button";
        quickAddBtn.textContent = "+";
        quickAddBtn.title = "Add task";

        const handleCardAdd = async () => {
            const text = quickInput.value.trim();
            if (!text) {
                showToast("Task Required", "Please enter a task description.", "warning");
                return;
            }

            try {
                await addTaskToNote(note._id, text, quickDateInput.value);
                showToast("Task Added", "Task added to checklist.");
            } catch (error) {
                showToast("Error", error.message, "error");
            }
        };

        quickAddBtn.addEventListener("click", handleCardAdd);
        quickInput.addEventListener("keydown", (event) => {
            if (event.key === "Enter") {
                event.preventDefault();
                handleCardAdd();
            }
        });

        quickAddRow.append(quickInput, quickDateInput, quickAddBtn);
        checklistBox.appendChild(quickAddRow);
    }

    content.appendChild(checklistBox);
}

// Display attachments on note card
if (note.attachments && note.attachments.length > 0) {
    const attachmentsBox = document.createElement("div");
    attachmentsBox.className = "note-attachments";

    const attHeader = document.createElement("div");
    attHeader.className = "note-attachments-header";
    attHeader.textContent = `Attachments (${note.attachments.length})`;
    attachmentsBox.appendChild(attHeader);

    const attList = document.createElement("div");
    attList.className = "attachments-list";

    note.attachments.forEach(att => {
        const el = createAttachmentItem(att, {
            noteId: note._id,
            isPending: false,
            readOnly: note.isArchived || note.isTrashed || !canEdit
        });
        attList.appendChild(el);
    });

    attachmentsBox.appendChild(attList);
    content.appendChild(attachmentsBox);
}

content.appendChild(category);

// Display tags
if (note.tags && note.tags.length > 0) {
    const tagsContainer = document.createElement("div");
    tagsContainer.className = "note-tags";

    note.tags.forEach(tag => {
        const tagElement = document.createElement("span");
        tagElement.className = "note-tag";
        tagElement.textContent = `#${tag.replace(/^#/, "")}`;

        tagsContainer.appendChild(tagElement);
    });

    content.appendChild(tagsContainer);
}

        const actions = document.createElement("div");
        actions.className = "note-actions";

        if (note.isTrashed) {
            if (isOwner) {
                const restoreTrashBtn = document.createElement("button");
                restoreTrashBtn.textContent = "Restore";
                restoreTrashBtn.addEventListener("click", () => restoreFromTrash(note._id));

                const permanentDeleteBtn = document.createElement("button");
                permanentDeleteBtn.textContent = "Delete Forever";
                permanentDeleteBtn.className = "danger-action-btn";
                permanentDeleteBtn.addEventListener("click", () => permanentlyDeleteNote(note._id));

                actions.append(restoreTrashBtn, permanentDeleteBtn);
            }
        } else {
            const historyBtn = document.createElement("button");
            historyBtn.textContent = "History";
            historyBtn.addEventListener("click", () => openVersionHistory(note));

            if (canEdit) {
                const editBtn = document.createElement("button");
                editBtn.textContent = "Edit";
                editBtn.addEventListener("click", () => editNote(note));

                const pinBtn = document.createElement("button");
                pinBtn.textContent = note.isPinned ? "Unpin" : "Pin";
                pinBtn.addEventListener("click", () => togglePin(note._id));

                const favoriteBtn = document.createElement("button");
                favoriteBtn.textContent = note.isFavorite ? "Unfavorite" : "Favorite";
                favoriteBtn.addEventListener("click", () => toggleFavorite(note._id));

                const archiveBtn = document.createElement("button");
                archiveBtn.textContent = note.isArchived ? "Restore" : "Archive";
                archiveBtn.addEventListener("click", () => toggleArchive(note._id));

                if (note.isArchived) {
                    if (isOwner) {
                        const deleteBtn = document.createElement("button");
                        deleteBtn.textContent = "Delete";
                        deleteBtn.addEventListener("click", () => deleteNote(note._id));
                        actions.append(historyBtn, deleteBtn, archiveBtn);
                    } else {
                        actions.append(historyBtn, archiveBtn);
                    }
                } else {
                    actions.append(editBtn);

                    if (!note.checklist || note.checklist.length === 0) {
                        const checklistBtn = document.createElement("button");
                        checklistBtn.textContent = "+ Checklist";
                        checklistBtn.addEventListener("click", () => {
                            editNote(note);
                            newTaskInput.focus();
                        });
                        actions.append(checklistBtn);
                    }

                    actions.append(historyBtn);

                    if (isOwner) {
                        const shareBtn = document.createElement("button");
                        shareBtn.textContent = "Share";
                        shareBtn.addEventListener("click", () => openShareModal(note));

                        const deleteBtn = document.createElement("button");
                        deleteBtn.textContent = "Delete";
                        deleteBtn.addEventListener("click", () => deleteNote(note._id));

                        actions.append(shareBtn, deleteBtn);
                    }

                    actions.append(pinBtn, favoriteBtn, archiveBtn);
                }
            } else {
                actions.append(historyBtn);
            }
        }

        card.append(content, actions);
        notesContainer.appendChild(card);
    });
}

addNoteBtn.addEventListener("click", () => {
    clearTimeout(autoSaveTimer);
    formSessionId++;
    showNotesPage();
    editingId = null;
    loadedReminderKey = "";
    noteForm.reset();
    formChecklist = [];
    pendingFiles = [];
    savedFormAttachments = [];
    renderFormChecklist();
    renderFormAttachments();
    setAutoSaveStatus("");
    newTaskDate.value = getTodayDateString();
    reminderFields.classList.add("hidden");
    setReminderMinimum();
    formTitle.textContent = "Create Note";
    noteFormContainer.classList.remove("hidden");
});

cancelBtn.addEventListener("click", () => {
    clearTimeout(autoSaveTimer);
    formSessionId++;
    noteFormContainer.classList.add("hidden");
    noteForm.reset();
    formChecklist = [];
    pendingFiles = [];
    savedFormAttachments = [];
    renderFormChecklist();
    renderFormAttachments();
    setAutoSaveStatus("");
    newTaskDate.value = getTodayDateString();
    reminderFields.classList.add("hidden");
    editingId = null;
    loadedReminderKey = "";
});

async function handleAddFormTask() {
    const text = newTaskInput.value.trim();
    const dueDate = newTaskDate.value || "";

    if (!text) {
        showToast("Task Required", "Please enter a task description.", "warning");
        newTaskInput.focus();
        return;
    }

    if (editingId) {
        try {
            await addTaskToNote(editingId, text, dueDate);
            newTaskInput.value = "";
            newTaskInput.focus();
            showToast("Task Added", "Task added to checklist.");
        } catch (error) {
            showToast("Error", error.message, "error");
        }
    } else {
        formChecklist.push({ text, completed: false, dueDate });
        newTaskInput.value = "";
        newTaskInput.focus();
        renderFormChecklist();
        scheduleAutoSave();
        showToast("Task Added", "Task added to checklist.");
    }
}

addTaskBtn.addEventListener("click", handleAddFormTask);

newTaskInput.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
        event.preventDefault();
        handleAddFormTask();
    }
});

function setAutoSaveStatus(text, type = "") {
    if (!autoSaveStatus) return;
    autoSaveStatus.textContent = text;
    autoSaveStatus.className = "autosave-status" + (type ? ` is-${type}` : "");
}

function buildNotePayload(includeReminder) {
    const data = {
        title: noteTitle.value.trim(),
        description: noteDescription.value.trim(),
        category: noteCategory.value,
        folder: noteFolder.value || null,
        tags: [...new Set(
            noteTags.value
                .split(",")
                .map(tag => tag.trim())
                .filter(tag => tag !== "")
        )],
        checklist: formChecklist.map(item => ({
            ...(item._id ? { _id: item._id } : {}),
            text: item.text,
            completed: Boolean(item.completed),
            dueDate: item.dueDate || ""
        })),
        hasPendingAttachments: pendingFiles.length > 0
    };

    if (includeReminder) {
        if (reminderToggle.checked && reminderDate.value && reminderTime.value) {
            data.reminderAt = new Date(`${reminderDate.value}T${reminderTime.value}`).toISOString();
            data.isReminderActive = true;
            data.reminderTimeZone = Intl.DateTimeFormat().resolvedOptions().timeZone || "";
        } else if (!reminderToggle.checked) {
            data.reminderAt = null;
            data.isReminderActive = false;
            data.reminderTimeZone = "";
        }
    }

    return data;
}

async function performNoteSave(isAutoSave = false) {
    if (activeSavePromise) {
        try {
            await activeSavePromise;
        } catch (_) {}
    }

    if (isSelectedReminderPast()) {
        reminderTime.value = "";
        showToast("Invalid Reminder", "Past time is not allowed. Please choose a future date and time.", "warning");
        if (isAutoSave) {
            setAutoSaveStatus("");
        }
        return null;
    }

    const currentSession = formSessionId;
    const includeReminder = !isAutoSave || !reminderToggle.checked || (reminderDate.value && reminderTime.value);
    const noteData = buildNotePayload(includeReminder);

    const hasContent = Boolean(
        noteData.description ||
        noteData.checklist.length > 0 ||
        pendingFiles.length > 0 ||
        savedFormAttachments.length > 0
    );

    if (!noteData.title || !hasContent) {
        if (!isAutoSave) {
            showToast("Missing Details", "Please enter a title and a description, task, or attachment.", "warning");
        }
        return null;
    }

    if (isAutoSave) {
        setAutoSaveStatus("Saving...", "saving");
    }

    const saveTask = (async () => {
        const isUpdate = Boolean(editingId);
        const url = isUpdate ? `${API_URL}/${editingId}` : API_URL;
        const method = isUpdate ? "PUT" : "POST";

        const response = await fetch(url, {
            method,
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(noteData)
        });

        let savedNote = await response.json();

        if (!response.ok) {
            throw new Error(savedNote.message || "Unable to save note");
        }

        if (currentSession !== formSessionId) {
            return savedNote;
        }

        if (!isUpdate) {
            editingId = savedNote._id;
            formTitle.textContent = "Edit Note";
            if (isAutoSave) {
                showToast("Note Created", "New note saved automatically.");
            }
        }

        if (pendingFiles.length > 0) {
            const filesToUpload = [...pendingFiles];
            pendingFiles = [];
            savedNote = await uploadAttachmentsToNote(savedNote._id, filesToUpload);
        }

        if (includeReminder) {
            loadedReminderKey = getCurrentReminderKey();
        }

        syncUpdatedNote(savedNote);
        return savedNote;
    })();

    activeSavePromise = saveTask;

    try {
        const result = await saveTask;
        if (currentSession === formSessionId && isAutoSave) {
            setAutoSaveStatus("Saved ✓", "saved");
        }
        return result;
    } catch (error) {
        if (currentSession === formSessionId && isAutoSave) {
            setAutoSaveStatus("Save failed", "error");
            showToast("Auto-Save Failed", error.message || "Could not auto-save note.", "error");
        }
        throw error;
    } finally {
        if (activeSavePromise === saveTask) {
            activeSavePromise = null;
        }
    }
}

function scheduleAutoSave() {
    if (noteFormContainer.classList.contains("hidden")) {
        return;
    }

    const titleReady = noteTitle.value.trim().length > 0;
    const bodyReady = Boolean(
        noteDescription.value.trim() ||
        formChecklist.length > 0 ||
        pendingFiles.length > 0 ||
        savedFormAttachments.length > 0
    );

    clearTimeout(autoSaveTimer);

    if (!titleReady || !bodyReady) {
        setAutoSaveStatus("");
        return;
    }

    setAutoSaveStatus("Saving...", "saving");
    const scheduledSession = formSessionId;

    autoSaveTimer = setTimeout(() => {
        if (scheduledSession !== formSessionId || noteFormContainer.classList.contains("hidden")) {
            return;
        }
        performNoteSave(true).catch(() => {});
    }, 1500);
}

[noteTitle, noteDescription, noteTags].forEach(el => {
    el.addEventListener("input", scheduleAutoSave);
});

[noteCategory, noteFolder, reminderToggle].forEach(el => {
    el.addEventListener("change", scheduleAutoSave);
});

noteForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    clearTimeout(autoSaveTimer);

    if (reminderToggle.checked) {
        if (!reminderDate.value || !reminderTime.value) {
            showToast(
                "Reminder Required",
                "Please select both reminder date and time.",
                "warning"
            );
            return;
        }

        if (isSelectedReminderPast()) {
            showToast(
                "Invalid Reminder",
                "Please select a future date and time.",
                "warning"
            );
            return;
        }
    }

    const wasEditing = Boolean(editingId);

    try {
        const saved = await performNoteSave(false);
        if (!saved) return;

        if (wasEditing) {
            showToast("Note Updated", "Your changes have been saved.");
        } else {
            showToast("Note Created", "Your note has been saved successfully.");
        }

        formSessionId++;
        noteForm.reset();
        formChecklist = [];
        pendingFiles = [];
        savedFormAttachments = [];
        renderFormChecklist();
        renderFormAttachments();
        setAutoSaveStatus("");
        newTaskDate.value = getTodayDateString();
        reminderFields.classList.add("hidden");
        noteFormContainer.classList.add("hidden");
        editingId = null;
        loadedReminderKey = "";

        getNotes();
    } catch (error) {
        setAutoSaveStatus("Save failed", "error");
        showToast("Error", error.message, "error");
    }
});

function editNote(note) {
    clearTimeout(autoSaveTimer);
    formSessionId++;
    editingId = note._id;

    noteTitle.value = note.title;
    noteDescription.value = note.description;

    formTitle.textContent = "Edit Note";
    setAutoSaveStatus("");
    noteFormContainer.classList.remove("hidden");
    noteCategory.value = note.category;
    noteFolder.value = note.folder || "";
    noteTags.value = (note.tags || []).join(", ");
    formChecklist = (note.checklist || []).map(item => ({ ...item }));
    savedFormAttachments = [...(note.attachments || [])];
    pendingFiles = [];
    renderFormChecklist();
    renderFormAttachments();
    newTaskDate.value = getTodayDateString();
    // Load existing reminder
if (note.isReminderActive && note.reminderAt) {
    const reminder = new Date(note.reminderAt);

    reminderToggle.checked = true;
    reminderFields.classList.remove("hidden");

    reminderDate.value = reminder.getFullYear() + "-" +
        String(reminder.getMonth() + 1).padStart(2, "0") + "-" +
        String(reminder.getDate()).padStart(2, "0");

    reminderTime.value = String(reminder.getHours()).padStart(2, "0") + ":" +
        String(reminder.getMinutes()).padStart(2, "0");
    loadedReminderKey = `${reminderDate.value}T${reminderTime.value}`;
} else {
    reminderToggle.checked = false;
    reminderFields.classList.add("hidden");
    reminderDate.value = "";
    reminderTime.value = "";
    loadedReminderKey = "";
}
setReminderMinimum();
}


async function deleteNote(id) {
    const note = notes.find(n => n._id === id);
    const noteTitle = note ? note.title : "this note";

    openDeleteConfirmModal(
        "Move to Trash?",
        `Move "${noteTitle}" to Trash? You can restore it or delete it permanently from Trash.`,
        async (modalMessage) => {
            try {
                const response = await fetch(`${API_URL}/${id}/trash`, {
                    method: "PATCH"
                });

                const data = await response.json();

                if (!response.ok) {
                    throw new Error(data.message || "Unable to move note to Trash");
                }

                resetCustomModal();

                if (editingId === id) {
                    noteFormContainer.classList.add("hidden");
                    editingId = null;
                }

                if (currentFilter === "single-" + id) {
                    currentFilter = "all";
                    sectionTitle.textContent = "All Notes";
                    const allBtn = document.querySelector('.nav-btn[data-filter="all"]');
                    if (allBtn) allBtn.classList.add("active");
                }

                await getNotes();

                showToast(
                    "Moved to Trash",
                    `"${noteTitle}" was moved to Trash.`,
                    "info"
                );
            } catch (error) {
                modalMessage.textContent = error.message;
            }
        },
        "Move to Trash"
    );
}

async function restoreFromTrash(id) {
    try {
        const response = await fetch(`${API_URL}/${id}/restore`, {
            method: "PATCH"
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Unable to restore note");
        }

        await getNotes();

        showToast(
            "Note Restored",
            `"${data.title}" has been restored from Trash.`,
            "success"
        );
    } catch (error) {
        showToast("Error", error.message, "error");
    }
}

async function permanentlyDeleteNote(id) {
    const note = notes.find(n => n._id === id);
    const noteTitle = note ? note.title : "this note";

    openDeleteConfirmModal(
        "Delete Forever?",
        `Permanently delete "${noteTitle}"? This action cannot be undone.`,
        async (modalMessage) => {
            try {
                const response = await fetch(`${API_URL}/${id}`, {
                    method: "DELETE"
                });

                const data = await response.json();

                if (!response.ok) {
                    throw new Error(data.message || "Unable to delete note");
                }

                resetCustomModal();
                await getNotes();

                showToast(
                    "Deleted Permanently",
                    `"${noteTitle}" has been permanently removed.`,
                    "delete"
                );
            } catch (error) {
                modalMessage.textContent = error.message;
            }
        },
        "Delete Forever"
    );
}

if (emptyTrashBtn) {
    emptyTrashBtn.addEventListener("click", () => {
        openDeleteConfirmModal(
            "Empty Trash?",
            "All notes in Trash will be permanently deleted. This action cannot be undone.",
            async (modalMessage) => {
                try {
                    const response = await fetch(`${API_URL}/trash/empty`, {
                        method: "DELETE"
                    });

                    const data = await response.json();

                    if (!response.ok) {
                        throw new Error(data.message || "Unable to empty Trash");
                    }

                    resetCustomModal();
                    await getNotes();

                    showToast(
                        "Trash Emptied",
                        "All trashed notes have been permanently deleted.",
                        "delete"
                    );
                } catch (error) {
                    modalMessage.textContent = error.message;
                }
            },
            "Empty Trash"
        );
    });
}

async function openVersionHistory(note) {
    currentVersionNoteId = note._id;
    versionModalNoteName.textContent = note.title;
    versionsList.innerHTML = '<p class="share-empty-text">Loading version history...</p>';
    versionHistoryModal.classList.remove("hidden");

    const canEdit = getNoteRole(note) !== "viewer";

    try {
        const res = await fetch(`${API_URL}/${note._id}/versions`);
        const versions = await res.json();

        if (!res.ok) {
            throw new Error(versions.message || "Unable to load version history");
        }

        renderVersionsList(note._id, versions, canEdit);
    } catch (err) {
        versionsList.innerHTML = `<p class="share-empty-text">${err.message}</p>`;
    }
}

function renderVersionsList(noteId, versions, canEdit) {
    versionsList.innerHTML = "";

    if (!versions || versions.length === 0) {
        versionsList.innerHTML = '<p class="share-empty-text">No previous versions saved yet. Versions are recorded automatically when you edit a note.</p>';
        return;
    }

    versions.forEach((ver, index) => {
        const card = document.createElement("div");
        card.className = "version-item";

        const top = document.createElement("div");
        top.className = "version-item-top";

        const meta = document.createElement("span");
        meta.className = "version-date";
        const savedDate = new Date(ver.savedAt).toLocaleString();
        const author = ver.savedByName ? ` • by ${ver.savedByName}` : "";
        meta.textContent = `Version ${versions.length - index} • ${savedDate}${author}`;

        top.appendChild(meta);

        if (canEdit) {
            const actionsWrap = document.createElement("div");
            actionsWrap.className = "version-item-actions";

            const restoreBtn = document.createElement("button");
            restoreBtn.type = "button";
            restoreBtn.className = "version-restore-btn";
            restoreBtn.textContent = "Restore";
            restoreBtn.addEventListener("click", () => restoreNoteVersion(noteId, ver._id));

            const deleteVerBtn = document.createElement("button");
            deleteVerBtn.type = "button";
            deleteVerBtn.className = "version-delete-btn";
            deleteVerBtn.textContent = "Delete";
            deleteVerBtn.addEventListener("click", () => deleteNoteVersion(noteId, ver._id));

            actionsWrap.append(restoreBtn, deleteVerBtn);
            top.appendChild(actionsWrap);
        }

        const titleEl = document.createElement("div");
        titleEl.className = "version-title";
        titleEl.textContent = ver.title || "Untitled Note";

        const descEl = document.createElement("div");
        descEl.className = "version-desc";
        descEl.textContent = ver.description || "(No description)";

        const infoEl = document.createElement("div");
        infoEl.className = "version-extra";
        const taskCount = (ver.checklist || []).length;
        const tagCount = (ver.tags || []).length;
        infoEl.textContent = `${ver.category || "Personal"} • ${taskCount} tasks • ${tagCount} tags`;

        card.append(top, titleEl, descEl, infoEl);
        versionsList.appendChild(card);
    });
}

async function restoreNoteVersion(noteId, versionId) {
    try {
        const res = await fetch(`${API_URL}/${noteId}/versions/${versionId}/restore`, {
            method: "POST"
        });
        const updatedNote = await res.json();

        if (!res.ok) {
            throw new Error(updatedNote.message || "Unable to restore version");
        }

        if (editingId === updatedNote._id) {
            noteTitle.value = updatedNote.title;
            noteDescription.value = updatedNote.description || "";
            noteCategory.value = updatedNote.category || "";
            noteTags.value = (updatedNote.tags || []).join(", ");
        }

        syncUpdatedNote(updatedNote);
        versionHistoryModal.classList.add("hidden");
        currentVersionNoteId = null;

        showToast("Version Restored", `"${updatedNote.title}" has been restored.`);
    } catch (err) {
        showToast("Error", err.message, "error");
    }
}

function deleteNoteVersion(noteId, versionId) {
    openDeleteConfirmModal(
        "Delete Version?",
        "Are you sure you want to delete this saved version? This action cannot be undone.",
        async (modalMessage) => {
            try {
                const res = await fetch(`${API_URL}/${noteId}/versions/${versionId}`, {
                    method: "DELETE"
                });
                const updatedNote = await res.json();

                if (!res.ok) {
                    throw new Error(updatedNote.message || "Unable to delete version");
                }

                resetCustomModal();
                syncUpdatedNote(updatedNote);
                const latestVersions = [...(updatedNote.versions || [])].reverse();
                renderVersionsList(noteId, latestVersions, getNoteRole(updatedNote) !== "viewer");
                showToast("Version Deleted", "Saved version removed from history.");
            } catch (err) {
                modalMessage.textContent = err.message;
            }
        }
    );
}

closeVersionModal.addEventListener("click", () => {
    versionHistoryModal.classList.add("hidden");
    currentVersionNoteId = null;
});

versionHistoryModal.addEventListener("click", (event) => {
    if (event.target === versionHistoryModal) {
        versionHistoryModal.classList.add("hidden");
        currentVersionNoteId = null;
    }
});
async function togglePin(id) {
    try {
        const note = notes.find(n => n._id === id);
        const wasPinned = note ? note.isPinned : false;
        const response = await fetch(`${API_URL}/${id}/pin`, {
            method: "PATCH"
        });
        if (!response.ok) {
            throw new Error("Unable to update pin");
        }

        await getNotes();

        if (wasPinned) {
            showToast(
                "Note Unpinned",
                `"${note.title}" has been removed from pinned notes.`,
                "info"
            );
        } else {
            showToast(
                "Note Pinned",
                `"${note.title}" is now pinned for quick access.`,
                "success"
            );
        }

    } catch (error) {
        showToast("Error", error.message, "delete");
    }
}


async function toggleFavorite(id) {
    try {
        const note = notes.find(n => n._id === id);
        const wasFavorite = note ? note.isFavorite : false;

        const response = await fetch(`${API_URL}/${id}/favorite`, {
            method: "PATCH"
        });

        if (!response.ok) {
            throw new Error("Unable to update favorite");
        }

        await getNotes();

        if (wasFavorite) {
            showToast(
                "Removed from Favorites",
                `"${note.title}" has been removed from favorites.`,
                "info"
            );
        } else {
            showToast(
                "Added to Favorites",
                `"${note.title}" has been added to your favorites.`,
                "success"
            );
        }

    } catch (error) {
        showToast("Error", error.message, "delete");
    }
}


async function toggleArchive(id) {
    try {
        const note = notes.find(n => n._id === id);
        const wasArchived = note ? note.isArchived : false;

        const response = await fetch(`${API_URL}/${id}/archive`, {
            method: "PATCH"
        });

        if (!response.ok) {
            throw new Error("Unable to archive or restore note");
        }

        await getNotes();

        if (wasArchived) {
            showToast(
                "Note Restored",
                `"${note.title}" has been restored to your notes.`,
                "info"
            );
        } else {
            showToast(
                "Note Archived",
                `"${note.title}" has been moved to archive.`,
                "warning"
            );
        }

    } catch (error) {
        showToast("Error", error.message, "delete");
    }
}


searchInput.addEventListener("input", displayNotes);

//Navigation buttons
// NOTES NAVIGATION
// NOTES NAVIGATION
document.querySelectorAll(".nav-btn[data-filter]").forEach(button => {
    button.addEventListener("click", () => {

        showNotesPage();

        document.getElementById("noteFormContainer").classList.add("hidden");

        document.querySelectorAll(".nav-btn").forEach(btn => {
            btn.classList.remove("active");
        });

        button.classList.add("active");

        currentFilter = button.dataset.filter;
        sectionTitle.textContent = button.textContent.trim();

        displayNotes();
    });
});


// REMINDERS NAVIGATION
document.getElementById("remindersNav").addEventListener("click", () => {

    document.querySelectorAll(".nav-btn").forEach(btn => {
        btn.classList.remove("active");
    });

    dailyTasksNav.classList.remove("active");
    if (adminNav) {
        adminNav.classList.remove("active");
    }
    document.getElementById("remindersNav").classList.add("active");

    document.getElementById("notesPage").classList.add("hidden");
    document.getElementById("noteFormContainer").classList.add("hidden");
    dailyTasksDashboard.classList.add("hidden");
    if (adminDashboard) {
        adminDashboard.classList.add("hidden");
    }

    document.getElementById("remindersDashboard").classList.remove("hidden");

    renderRemindersDashboard();
});

// DAILY TASKS NAVIGATION
dailyTasksNav.addEventListener("click", () => {
    document.querySelectorAll(".nav-btn").forEach(btn => {
        btn.classList.remove("active");
    });

    document.getElementById("remindersNav").classList.remove("active");
    if (adminNav) {
        adminNav.classList.remove("active");
    }
    dailyTasksNav.classList.add("active");

    document.getElementById("notesPage").classList.add("hidden");
    document.getElementById("noteFormContainer").classList.add("hidden");
    document.getElementById("remindersDashboard").classList.add("hidden");
    if (adminDashboard) {
        adminDashboard.classList.add("hidden");
    }

    dailyTasksDashboard.classList.remove("hidden");

    if (!dailyDatePicker.value) {
        dailyDatePicker.value = getTodayDateString();
    }

    renderDailyTasksDashboard();
});

getNotes();
loadCategories();
loadFolders();
addFolderBtn.addEventListener("click", () => {
    const modal = document.getElementById("customModal");
    const modalBox = document.getElementById("customModalBox");
    const deleteIcon = document.getElementById("deleteModalIcon");
    const modalTitle = document.getElementById("modalTitle");
    const modalMessage = document.getElementById("modalMessage");
    const modalInput = document.getElementById("modalInput");
    const modalCancelBtn = document.getElementById("modalCancelBtn");
    const modalConfirmBtn = document.getElementById("modalConfirmBtn");

    modalBox.classList.remove("is-delete-modal");
    deleteIcon.classList.add("hidden");
    modalTitle.textContent = "Create Folder";
    modalMessage.textContent = "Give your folder a name.";
    modalInput.value = "";
    modalInput.placeholder = "e.g. College, Projects, Personal";
    modalConfirmBtn.textContent = "Create Folder";
    modalConfirmBtn.style.background = "";
    modalInput.style.display = "";
    modal.classList.remove("hidden");
    modalInput.focus();

    modalCancelBtn.onclick = resetCustomModal;

    modalConfirmBtn.onclick = async () => {
        const name = modalInput.value.trim();

        if (!name) {
            modalMessage.textContent = "Please enter a folder name.";
            modalInput.focus();
            return;
        }

        try {
            const response = await fetch("/api/folders", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({ name })
            });

            const data = await response.json();

            if (!response.ok) {
                modalMessage.textContent = data.message || "Unable to create folder.";
                return;
            }

            resetCustomModal();

            await loadFolders();

            showToast(
                "Folder Created",
                `${name} folder has been created successfully.`
            );

        } catch (error) {
            modalMessage.textContent = error.message || "Something went wrong.";
        }
    };

    modalInput.onkeydown = (event) => {
        if (event.key === "Enter") {
            event.preventDefault();
            modalConfirmBtn.click();
        }
    };
});
addCategoryBtn.addEventListener("click", () => {
    const modal = document.getElementById("customModal");
    const modalBox = document.getElementById("customModalBox");
    const deleteIcon = document.getElementById("deleteModalIcon");
    const modalTitle = document.getElementById("modalTitle");
    const modalMessage = document.getElementById("modalMessage");
    const modalInput = document.getElementById("modalInput");
    const modalCancelBtn = document.getElementById("modalCancelBtn");
    const modalConfirmBtn = document.getElementById("modalConfirmBtn");

    modalBox.classList.remove("is-delete-modal");
    deleteIcon.classList.add("hidden");
    modalTitle.textContent = "Create Category";
    modalMessage.textContent = "Give your category a name.";
    modalInput.value = "";
    modalInput.placeholder = "e.g. Study, Work, Personal";
    modalConfirmBtn.textContent = "Create Category";
    modalConfirmBtn.style.background = "";
    modalInput.style.display = "";
  
    modal.classList.remove("hidden");
    modalInput.focus();

    modalCancelBtn.onclick = resetCustomModal;

    modalConfirmBtn.onclick = async () => {
        const categoryName = modalInput.value.trim();

        if (!categoryName) {
            modalMessage.textContent = "Please enter a category name.";
            modalInput.focus();
            return;
        }

        try {
            const response = await fetch("/api/categories", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({ name: categoryName })
            });

            const data = await response.json();

            if (response.ok) {
                resetCustomModal();
                await loadCategories();

                showToast(
                    "Category Created",
                    `${categoryName} category has been created successfully.`
                );
            } else {
                modalMessage.textContent = data.message || "Failed to create category.";
            }
        } catch (error) {
            modalMessage.textContent = "Something went wrong. Please try again.";
            console.log(error);
        }
    };

    modalInput.onkeydown = (event) => {
        if (event.key === "Enter") {
            event.preventDefault();
            modalConfirmBtn.click();
        }
    };
});
categoriesToggle.addEventListener("click", () => {
    categorySection.classList.toggle("hidden");

    const arrow = categoriesToggle.querySelector("span");
    arrow.textContent = categorySection.classList.contains("hidden") ? "▸" : "▾";
});

foldersToggle.addEventListener("click", () => {
    folderSection.classList.toggle("hidden");

    const arrow = foldersToggle.querySelector("span");
    arrow.textContent = folderSection.classList.contains("hidden") ? "▸" : "▾";
});
//theme toggle
const themeBtn = document.getElementById("themeBtn");

themeBtn.addEventListener("click", () => {
    document.body.classList.toggle("dark-mode");

    if (document.body.classList.contains("dark-mode")) {
        themeBtn.textContent = "Light Mode";
        localStorage.setItem("theme", "dark");
        showToast("Theme Updated", "Switched to Dark Mode.", "info");
    } else {
        themeBtn.textContent = "Dark Mode";
        localStorage.setItem("theme", "light");
        showToast("Theme Updated", "Switched to Light Mode.", "info");
    }
});

if (localStorage.getItem("theme") === "dark") {
    document.body.classList.add("dark-mode");
    themeBtn.textContent = "Light Mode";
}


const logoutBtn = document.getElementById("logoutBtn");

if (logoutBtn) {
    logoutBtn.addEventListener("click", async () => {
        try {
            const response = await fetch("/api/auth/logout", {
                method: "POST"
            });

            const data = await response.json();

            if (response.ok) {
                sessionStorage.setItem("logoutSuccess", "true");
                window.location.href = "login.html";
            } else {
                showToast("Logout Failed", data.message || "Unable to log out.", "error");
            }
        } catch (error) {
            showToast("Logout Failed", "Logout failed. Please try again.", "error");
        }
    });
}

async function acceptPendingShareToken() {
    const token = sessionStorage.getItem("pendingShareToken");
    if (!token) return;

    sessionStorage.removeItem("pendingShareToken");

    if (window.location.search.includes("share=")) {
        const cleanUrl = window.location.pathname;
        window.history.replaceState({}, document.title, cleanUrl);
    }

    try {
        const response = await fetch(`${API_URL}/share/accept`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ token })
        });

        const data = await response.json();

        if (!response.ok) {
            showToast("Share Link Error", data.message || "Unable to access shared note.", "error");
            return;
        }

        await getNotes();
        showToast("Shared Note Added", `"${data.note.title}" shared with you as ${data.role}.`);
    } catch (error) {
        showToast("Share Link Error", "Unable to open shared link.", "error");
    }
}

async function checkLogin() {
    try {
        const response = await fetch("/api/auth/check");

        if (!response.ok) {
            window.location.href = "login.html";
            return;
        }

        const data = await response.json();
        currentUserId = data.userId;
        currentUserRole = data.role || "user";
        if (adminNav) {
            adminNav.classList.toggle("hidden", currentUserRole !== "admin");
        }
        displayNotes();
        await acceptPendingShareToken();
    } catch (error) {
        window.location.href = "login.html";
    }
}

checkLogin();

// Share Modal logic
function openShareModal(note) {
    currentShareNoteId = note._id;
    shareEmailInput.value = "";
    renderShareModal(note);
    shareModal.classList.remove("hidden");
}

function renderShareModal(note) {
    shareModalNoteName.textContent = note.title;

    if (note.shareLink && note.shareLink.enabled && note.shareLink.token) {
        shareLinkRole.value = note.shareLink.role || "viewer";
        shareLinkInput.value = `${window.location.origin}/index.html?share=${note.shareLink.token}`;
        shareLinkBox.classList.remove("hidden");
        revokeShareLinkBtn.classList.remove("hidden");
        generateShareLinkBtn.textContent = "Update Link";
    } else {
        shareLinkBox.classList.add("hidden");
        revokeShareLinkBtn.classList.add("hidden");
        shareLinkInput.value = "";
        generateShareLinkBtn.textContent = "Create Link";
    }

    sharedUsersList.innerHTML = "";
    const sharedUsers = note.sharedWith || [];

    if (sharedUsers.length === 0) {
        sharedUsersList.innerHTML = '<p class="share-empty-text">Not shared with anyone yet.</p>';
        return;
    }

    sharedUsers.forEach(entry => {
        const row = document.createElement("div");
        row.className = "shared-user-row";

        const info = document.createElement("div");
        info.className = "shared-user-info";

        const nameEl = document.createElement("div");
        nameEl.className = "shared-user-name";
        nameEl.textContent = entry.name || entry.email;

        const emailEl = document.createElement("div");
        emailEl.className = "shared-user-email";
        emailEl.textContent = entry.email + (entry.viaLink ? " (via link)" : "");

        info.append(nameEl, emailEl);

        const controls = document.createElement("div");
        controls.className = "shared-user-controls";

        const roleSelect = document.createElement("select");
        roleSelect.innerHTML = '<option value="viewer">Viewer</option><option value="editor">Editor</option>';
        roleSelect.value = entry.role;
        roleSelect.addEventListener("change", async () => {
            try {
                const res = await fetch(`${API_URL}/${note._id}/share/user/${entry.user}`, {
                    method: "PATCH",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ role: roleSelect.value })
                });
                const updated = await res.json();
                if (!res.ok) throw new Error(updated.message || "Failed to update role");
                syncUpdatedNote(updated);
                showToast("Permission Updated", `${entry.email} is now ${roleSelect.value}.`);
            } catch (err) {
                showToast("Error", err.message, "error");
            }
        });

        const revokeBtn = document.createElement("button");
        revokeBtn.type = "button";
        revokeBtn.className = "share-revoke-btn";
        revokeBtn.textContent = "Revoke";
        revokeBtn.addEventListener("click", async () => {
            try {
                const res = await fetch(`${API_URL}/${note._id}/share/user/${entry.user}`, {
                    method: "DELETE"
                });
                const updated = await res.json();
                if (!res.ok) throw new Error(updated.message || "Failed to revoke access");
                syncUpdatedNote(updated);
                showToast("Access Revoked", `Removed ${entry.email}.`, "delete");
            } catch (err) {
                showToast("Error", err.message, "error");
            }
        });

        controls.append(roleSelect, revokeBtn);
        row.append(info, controls);
        sharedUsersList.appendChild(row);
    });
}

closeShareModal.addEventListener("click", () => {
    shareModal.classList.add("hidden");
    currentShareNoteId = null;
});

shareModal.addEventListener("click", (event) => {
    if (event.target === shareModal) {
        shareModal.classList.add("hidden");
        currentShareNoteId = null;
    }
});

shareEmailBtn.addEventListener("click", async () => {
    if (!currentShareNoteId) return;
    const email = shareEmailInput.value.trim();
    if (!email) {
        showToast("Email Required", "Enter a collaborator's email.", "warning");
        return;
    }

    try {
        const res = await fetch(`${API_URL}/${currentShareNoteId}/share/email`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email, role: shareEmailRole.value })
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.message || "Unable to share note");
        shareEmailInput.value = "";
        syncUpdatedNote(data);
        showToast("Note Shared", `Shared with ${email} as ${shareEmailRole.value}.`);
    } catch (err) {
        showToast("Share Failed", err.message, "error");
    }
});

generateShareLinkBtn.addEventListener("click", async () => {
    if (!currentShareNoteId) return;
    try {
        const res = await fetch(`${API_URL}/${currentShareNoteId}/share/link`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ role: shareLinkRole.value })
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.message || "Unable to create share link");
        syncUpdatedNote(data);
        showToast("Share Link Ready", `Link active with ${shareLinkRole.value} permission.`);
    } catch (err) {
        showToast("Error", err.message, "error");
    }
});

revokeShareLinkBtn.addEventListener("click", async () => {
    if (!currentShareNoteId) return;
    try {
        const res = await fetch(`${API_URL}/${currentShareNoteId}/share/link`, {
            method: "DELETE"
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.message || "Unable to revoke share link");
        syncUpdatedNote(data);
        showToast("Link Revoked", "The share link has been disabled.", "delete");
    } catch (err) {
        showToast("Error", err.message, "error");
    }
});

copyShareLinkBtn.addEventListener("click", async () => {
    if (!shareLinkInput.value) return;
    try {
        await navigator.clipboard.writeText(shareLinkInput.value);
        showToast("Link Copied", "Share link copied to clipboard.");
    } catch (_) {
        shareLinkInput.select();
        document.execCommand("copy");
        showToast("Link Copied", "Share link copied to clipboard.");
    }
});


setInterval(() => {
    if (currentUserId && noteFormContainer.classList.contains("hidden")) {
        getNotes();
    }
}, 10000);
const customModal = document.getElementById("customModal");

customModal.addEventListener("click", (event) => {
    if (event.target === customModal) {
        resetCustomModal();
    }
});

document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !customModal.classList.contains("hidden")) {
        resetCustomModal();
    }
});

if (sessionStorage.getItem("loginSuccess")) {
    showToast(
        "Login Successful",
        "Welcome back! You have logged in successfully."
    );

    sessionStorage.removeItem("loginSuccess");
}

reminderToggle.addEventListener("change", function () {
    if (reminderToggle.checked) {
        reminderFields.classList.remove("hidden");
        setReminderMinimum();
        showToast("Reminder Enabled", "Choose a date and time for your reminder.", "info");
    } else {
        reminderFields.classList.add("hidden");
        reminderDate.value = "";
        reminderTime.value = "";
        loadedReminderKey = "";
        showToast("Reminder Cleared", "Reminder turned off for this note.", "info");
    }
});

//notification permission
async function requestNotificationPermission() {
    if (!("Notification" in window)) {
        showToast(
            "Not Supported",
            "This browser does not support notifications.",
            "warning"
        );
        return;
    }

    if (Notification.permission === "granted") {
        notificationPermissionGranted = true;
        return;
    }

    if (Notification.permission === "denied") {
        showToast(
            "Notifications Blocked",
            "Please enable notifications from your browser settings.",
            "warning"
        );
        return;
    }

    const permission = await Notification.requestPermission();

    if (permission === "granted") {
        notificationPermissionGranted = true;

        showToast(
            "Notifications Enabled",
            "You can now receive note reminders.",
            "success"
        );
    } else {
        showToast(
            "Notifications Disabled",
            "You won't receive reminder notifications.",
            "warning"
        );
    }
}
requestNotificationPermission();

function checkReminders() {
    const now = new Date();

    notes.forEach(note => {
        if (
            !note.isTrashed &&
            note.isReminderActive &&
            note.reminderAt &&
            new Date(note.reminderAt) <= now
        ) {
            const reminderKey = `reminder_${note._id}_${new Date(note.reminderAt).getTime()}`;

            if (localStorage.getItem(reminderKey)) {
                return;
            }

            showReminderNotification(note);
            localStorage.setItem(reminderKey, "notified");
        }
    });
}
function showReminderNotification(note) {
    currentReminderNoteId = note._id;

    reminderNotificationMessage.textContent =
        `It's time to revisit "${note.title}"`;

    reminderNotification.classList.remove("hidden");
}
setInterval(checkReminders, 10000);
document.getElementById("dismissReminderNotification")
    .addEventListener("click", function () {
        reminderNotification.classList.add("hidden");
        currentReminderNoteId = null;
    });


function viewSingleNote(note) {
    if (!note) return;
    showNotesPage();
    noteFormContainer.classList.add("hidden");
    document.querySelectorAll(".nav-btn").forEach(btn => btn.classList.remove("active"));
    if (searchInput) {
        searchInput.value = "";
    }
    currentFilter = "single-" + note._id;
    sectionTitle.textContent = note.title || "Note";
    displayNotes();
}

if (showAllNotesBtn) {
    showAllNotesBtn.addEventListener("click", () => {
        showNotesPage();
        noteFormContainer.classList.add("hidden");
        document.querySelectorAll(".nav-btn").forEach(btn => btn.classList.remove("active"));
        const allBtn = document.querySelector('.nav-btn[data-filter="all"]');
        if (allBtn) allBtn.classList.add("active");
        currentFilter = "all";
        sectionTitle.textContent = "All Notes";
        displayNotes();
    });
}

document.getElementById("viewReminderNote")
    .addEventListener("click", function () {
        const note = notes.find(
            note => note._id === currentReminderNoteId
        );

        if (note) {
            viewSingleNote(note);
        }

        reminderNotification.classList.add("hidden");
        currentReminderNoteId = null;
    });

let currentReminderFilter = "all";
function renderRemindersDashboard() {
    const remindersList = document.getElementById("remindersList");
    const now = new Date();

    const activeReminders = notes.filter(note =>
        !note.isTrashed &&
        note.isReminderActive &&
        note.reminderAt &&
        !isNaN(new Date(note.reminderAt).getTime())
    );

    const completedReminders = notes.filter(note =>
        !note.isTrashed &&
        !note.isReminderActive &&
        note.isReminderCompleted &&
        note.reminderAt &&
        !isNaN(new Date(note.reminderAt).getTime())
    );

    const upcomingReminders = activeReminders.filter(note =>
        new Date(note.reminderAt) >= now
    );

    const overdueReminders = activeReminders.filter(note =>
        new Date(note.reminderAt) < now
    );

    document.getElementById("upcomingReminderCount").textContent =
        upcomingReminders.length;

    document.getElementById("overdueReminderCount").textContent =
        overdueReminders.length;

    const completedCountEl = document.getElementById("completedReminderCount");
    if (completedCountEl) {
        completedCountEl.textContent = completedReminders.length;
    }

    let filteredReminders = [...activeReminders, ...completedReminders];

    if (currentReminderFilter === "upcoming") {
        filteredReminders = upcomingReminders;
    } else if (currentReminderFilter === "overdue") {
        filteredReminders = overdueReminders;
    } else if (currentReminderFilter === "completed") {
        filteredReminders = completedReminders;
    }
    filteredReminders.sort((a, b) => {
        const aCompleted = !a.isReminderActive && a.isReminderCompleted;
        const bCompleted = !b.isReminderActive && b.isReminderCompleted;

        if (aCompleted !== bCompleted) {
            return Number(aCompleted) - Number(bCompleted);
        }

        return new Date(a.reminderAt) - new Date(b.reminderAt);
    });

    remindersList.innerHTML = "";

    if (filteredReminders.length === 0) {
        remindersList.innerHTML = `
            <div class="reminders-empty">
                <h3>No reminders found</h3>
                <p>Your reminders will appear here.</p>
            </div>
        `;

        return;
    }

    filteredReminders.forEach(note => {

        const reminderDate = new Date(note.reminderAt);
        const isCompleted = !note.isReminderActive && note.isReminderCompleted;
        const isOverdue = !isCompleted && reminderDate < now;
        const statusClass = isCompleted ? "completed" : (isOverdue ? "overdue" : "upcoming");
        const statusLabel = isCompleted ? "Completed" : (isOverdue ? "Overdue" : "Upcoming");

        const reminderCard = document.createElement("div");
        reminderCard.className = "reminder-dashboard-card" + (isCompleted ? " completed-reminder-card" : "");

        const cardContent = document.createElement("div");
        cardContent.className = "reminder-card-content";

        const cardTop = document.createElement("div");
        cardTop.className = "reminder-card-top";

        const statusBadge = document.createElement("span");
        statusBadge.className = `reminder-status ${statusClass}`;
        statusBadge.textContent = statusLabel;

        const dateEl = document.createElement("span");
        dateEl.className = "reminder-date";
        dateEl.textContent = reminderDate.toLocaleDateString();

        cardTop.append(statusBadge, dateEl);

        const titleEl = document.createElement("h3");
        titleEl.textContent = note.title || "Untitled Note";

        const descEl = document.createElement("p");
        descEl.className = "reminder-description";
        descEl.textContent = note.description || "No description";

        const cardBottom = document.createElement("div");
        cardBottom.className = "reminder-card-bottom";

        const timeEl = document.createElement("span");
        timeEl.className = "reminder-time";
        timeEl.textContent = reminderDate.toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit"
        });

        const actionsEl = document.createElement("div");
        actionsEl.className = "reminder-actions";

        if (!isCompleted) {
            const completeBtn = document.createElement("button");
            completeBtn.className = "reminder-complete-btn";
            completeBtn.textContent = "Complete";
            completeBtn.addEventListener("click", () => {
                showReminderConfirm(
                    "Complete Reminder?",
                    "This reminder will be moved to Completed.",
                    "Complete",
                    async () => {
                        try {
                            const response = await fetch(`/api/notes/${note._id}`, {
                                method: "PUT",
                                headers: {
                                    "Content-Type": "application/json"
                                },
                                body: JSON.stringify({
                                    isReminderActive: false,
                                    isReminderCompleted: true
                                })
                            });

                            const result = await response.json();

                            if (!response.ok) {
                                throw new Error(result.message || "Unable to complete reminder");
                            }

                            await getNotes();
                            renderRemindersDashboard();
                            showToast("Reminder Completed", `"${note.title || "Note"}" reminder marked completed.`);
                        } catch (error) {
                            console.error(error);
                            showToast("Error", error.message, "error");
                        }
                    }
                );
            });
            actionsEl.appendChild(completeBtn);
        }

        const deleteBtn = document.createElement("button");
        deleteBtn.className = "reminder-delete-btn";
        deleteBtn.textContent = "Delete";
        deleteBtn.addEventListener("click", () => {
            showReminderConfirm(
                "Delete Reminder?",
                "Are you sure you want to permanently remove this reminder? Your note will not be deleted.",
                "Delete",
                async () => {
                    try {
                        const response = await fetch(`/api/notes/${note._id}`, {
                            method: "PUT",
                            headers: {
                                "Content-Type": "application/json"
                            },
                            body: JSON.stringify({
                                isReminderActive: false,
                                isReminderCompleted: false,
                                reminderAt: null
                            })
                        });

                        const result = await response.json();

                        if (!response.ok) {
                            throw new Error(result.message || "Unable to delete reminder");
                        }

                        await getNotes();
                        renderRemindersDashboard();
                        showToast("Reminder Deleted", `Reminder removed from "${note.title || "Note"}".`, "delete");
                    } catch (error) {
                        console.error(error);
                        showToast("Error", error.message, "error");
                    }
                }
            );
        });
        actionsEl.appendChild(deleteBtn);

        if (!isCompleted) {
            const viewBtn = document.createElement("button");
            viewBtn.className = "reminder-view-btn";
            viewBtn.textContent = "View Note";
            viewBtn.addEventListener("click", () => {
                viewSingleNote(note);
            });
            actionsEl.appendChild(viewBtn);
        }

        cardBottom.append(timeEl, actionsEl);
        cardContent.append(cardTop, titleEl, descEl, cardBottom);
        reminderCard.appendChild(cardContent);
        remindersList.appendChild(reminderCard);

    });
}
let reminderConfirmCallback = null;

function showReminderConfirm(title, message, buttonText, callback) {

    document.getElementById("reminderConfirmTitle").textContent = title;
    document.getElementById("reminderConfirmMessage").textContent = message;
    document.getElementById("confirmReminderAction").textContent = buttonText;

    reminderConfirmCallback = callback;

    document.getElementById("reminderConfirmModal")
        .classList.remove("hidden");
}

function closeReminderConfirm() {

    document.getElementById("reminderConfirmModal")
        .classList.add("hidden");

    reminderConfirmCallback = null;
}

document.getElementById("cancelReminderAction")
    .addEventListener("click", closeReminderConfirm);

document.getElementById("confirmReminderAction")
    .addEventListener("click", async () => {

        if (reminderConfirmCallback) {
            const callback = reminderConfirmCallback;
            closeReminderConfirm();
            await callback();
        }
    });

function updateHomeReminderCount() {

    const reminderCount = document.getElementById("reminderCount");

    if (!reminderCount) return;

    const activeReminders = notes.filter(note =>
        !note.isTrashed &&
        note.isReminderActive &&
        note.reminderAt &&
        !isNaN(new Date(note.reminderAt).getTime())
    );

    reminderCount.textContent = activeReminders.length;
}


document.querySelectorAll("[data-reminder-filter]").forEach(button => {

    button.addEventListener("click", () => {

        document.querySelectorAll("[data-reminder-filter]").forEach(btn => {
            btn.classList.remove("active");
        });

        button.classList.add("active");

        currentReminderFilter = button.dataset.reminderFilter;

        renderRemindersDashboard();
    });

});

// Daily tasks dashboard
function updateDailyTaskCount() {
    if (!dailyTaskCount) return;

    const today = getTodayDateString();
    const todayTasks = [];

    notes.forEach(note => {
        if (note.isArchived || note.isTrashed || !note.checklist) return;
        note.checklist.forEach(item => {
            if (item.dueDate === today) {
                todayTasks.push(item);
            }
        });
    });

    const stats = getChecklistStats(todayTasks);
    dailyTaskCount.textContent = `${stats.completed}/${stats.total}`;
}

function formatDailyDateLabel(dateStr) {
    const today = getTodayDateString();
    if (dateStr === today) return "Today";

    const [year, month, day] = dateStr.split("-").map(Number);
    const selected = new Date(year, month - 1, day);
    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const diffDays = Math.round((selected - todayStart) / (1000 * 60 * 60 * 24));

    if (diffDays === 1) return "Tomorrow";
    if (diffDays === -1) return "Yesterday";

    return selected.toLocaleDateString(undefined, {
        weekday: "short",
        month: "short",
        day: "numeric"
    });
}

function renderDailyTasksDashboard() {
    const today = getTodayDateString();
    const selectedDate = dailyDatePicker.value || today;
    dailyDatePicker.value = selectedDate;

    const dateLabel = formatDailyDateLabel(selectedDate);
    if (dailyDateLabel) {
        dailyDateLabel.textContent = dateLabel;
    }
    if (dailyTodayBtn) {
        dailyTodayBtn.classList.toggle("hidden", selectedDate === today);
    }
    if (dailyTasksSubtitle) {
        dailyTasksSubtitle.textContent = selectedDate === today
            ? "Tasks assigned to Today appear here automatically."
            : `Tasks assigned to ${dateLabel} (${selectedDate}) appear here automatically.`;
    }

    const dailyGroups = [];
    const allTasks = [];

    notes.forEach(note => {
        if (note.isArchived || note.isTrashed || !note.checklist) return;

        const tasksForDay = note.checklist.filter(item => item.dueDate === selectedDate);
        if (tasksForDay.length > 0) {
            dailyGroups.push({ note, tasks: tasksForDay });
            allTasks.push(...tasksForDay);
        }
    });

    const stats = getChecklistStats(allTasks);

    dailyProgressText.textContent = `${stats.completed} / ${stats.total} tasks completed`;
    dailyProgressPercent.textContent = `${stats.percent}%`;
    dailyProgressBar.style.width = `${stats.percent}%`;

    dailyTasksList.innerHTML = "";

    if (dailyGroups.length === 0) {
        dailyTasksList.innerHTML = `
            <div class="reminders-empty">
                <h3>No tasks scheduled for ${selectedDate}</h3>
                <p>Add tasks inside any note and assign them to ${selectedDate} to see them here.</p>
            </div>
        `;
        return;
    }
    dailyGroups.forEach(({ note, tasks }) => {
        const noteStats = getChecklistStats(tasks);
        const card = document.createElement("div");
        card.className = "daily-note-card";

        const header = document.createElement("div");
        header.className = "daily-note-card-header";

        const titleWrap = document.createElement("div");
        const titleEl = document.createElement("h3");
        titleEl.textContent = note.title;
        const countEl = document.createElement("span");
        countEl.className = "daily-note-count";
        countEl.textContent = `${noteStats.completed}/${noteStats.total} completed (${noteStats.percent}%)`;
        titleWrap.append(titleEl, countEl);

        const canEditDaily = getNoteRole(note) !== "viewer";
        if (canEditDaily) {
            const openBtn = document.createElement("button");
            openBtn.type = "button";
            openBtn.className = "reminder-view-btn";
            openBtn.textContent = "Edit Note";
            openBtn.addEventListener("click", () => {
                showNotesPage();
                editNote(note);
            });
            header.append(titleWrap, openBtn);
        } else {
            header.append(titleWrap);
        }
        const progressBar = document.createElement("div");
        progressBar.className = "checklist-progress-bar";
        const progressFill = document.createElement("div");
        progressFill.className = "checklist-progress-fill";
        progressFill.style.width = `${noteStats.percent}%`;
        progressBar.appendChild(progressFill);

        const listEl = document.createElement("ul");
        listEl.className = "checklist-items";

        tasks.forEach(item => {
            const li = createChecklistItemElement(
                item,
                getSavedTaskHandlers(note._id, item._id, renderDailyTasksDashboard, !canEditDaily)
            );
            listEl.appendChild(li);
        });
        card.append(header, progressBar, listEl);
        dailyTasksList.appendChild(card);
    });
}
dailyDatePicker.addEventListener("change", renderDailyTasksDashboard);
dailyTodayBtn.addEventListener("click", () => {
    dailyDatePicker.value = getTodayDateString();
    renderDailyTasksDashboard();
});

// Admin Dashboard
function openAdminDashboard() {
    document.querySelectorAll(".nav-btn").forEach(btn => btn.classList.remove("active"));
    document.getElementById("remindersNav").classList.remove("active");
    dailyTasksNav.classList.remove("active");
    adminNav.classList.add("active");

    document.getElementById("notesPage").classList.add("hidden");
    document.getElementById("noteFormContainer").classList.add("hidden");
    document.getElementById("remindersDashboard").classList.add("hidden");
    dailyTasksDashboard.classList.add("hidden");
    adminDashboard.classList.remove("hidden");

    loadAdminDashboard();
}

async function loadAdminDashboard(showNotification = false) {
    try {
        const res = await fetch("/api/admin/overview");
        const data = await res.json();

        if (!res.ok) {
            throw new Error(data.message || "Unable to load Admin Dashboard");
        }

        adminDataCache = {
            users: data.users || [],
            recentNotes: data.recentNotes || [],
            activities: data.activities || []
        };

        renderAdminStats(data.stats || {});
        renderAdminUsers();
        renderAdminActivities();
        renderAdminNotes();
        if (showNotification) {
            showToast("Admin Updated", "Dashboard data refreshed.");
        }
    } catch (err) {
        showToast("Admin Error", err.message, "error");
    }
}

function renderAdminStats(stats) {
    adminStatUsers.textContent = stats.totalUsers || 0;
    adminStatUsersSub.textContent = `${stats.activeUsers || 0} active • ${stats.inactiveUsers || 0} suspended • ${stats.adminUsers || 0} admin`;
    adminStatNotes.textContent = stats.totalNotes || 0;
    adminStatNotesSub.textContent = `${stats.activeNotes || 0} active • ${stats.trashedNotes || 0} in Trash • ${stats.totalCategories || 0} categories`;
    adminStatShared.textContent = stats.sharedNotes || 0;
    adminStatRemindersSub.textContent = `${stats.activeReminders || 0} active reminders • ${stats.sentReminders || 0} emails sent`;
    adminStatAttachments.textContent = stats.totalAttachments || 0;
    adminStatStorageSub.textContent = `${formatFileSize(stats.totalStorageBytes || 0)} used • ${stats.totalVersions || 0} versions`;
}

function renderAdminUsers() {
    const search = (adminUserSearch.value || "").trim().toLowerCase();
    const roleFilter = adminUserRoleFilter.value;
    const statusFilter = adminUserStatusFilter.value;

    const filtered = (adminDataCache.users || []).filter(user => {
        const matchesSearch = !search ||
            (user.name || "").toLowerCase().includes(search) ||
            (user.email || "").toLowerCase().includes(search);
        const matchesRole = roleFilter === "all" || user.role === roleFilter;
        const matchesStatus = statusFilter === "all" ||
            (statusFilter === "active" && user.isActive) ||
            (statusFilter === "inactive" && !user.isActive);
        return matchesSearch && matchesRole && matchesStatus;
    });

    adminUsersTableBody.innerHTML = "";

    if (filtered.length === 0) {
        const tr = document.createElement("tr");
        const td = document.createElement("td");
        td.colSpan = 7;
        td.className = "admin-empty-cell";
        td.textContent = "No matching users found.";
        tr.appendChild(td);
        adminUsersTableBody.appendChild(tr);
        return;
    }

    filtered.forEach(user => {
        const isSelf = currentUserId && user._id === currentUserId;
        const tr = document.createElement("tr");

        const userTd = document.createElement("td");
        const nameDiv = document.createElement("div");
        nameDiv.className = "admin-user-name";
        nameDiv.textContent = user.name + (isSelf ? " (You)" : "");
        const emailDiv = document.createElement("div");
        emailDiv.className = "admin-user-email";
        emailDiv.textContent = user.email;
        userTd.append(nameDiv, emailDiv);

        const roleTd = document.createElement("td");
        const roleSelect = document.createElement("select");
        roleSelect.className = "admin-role-select";
        roleSelect.innerHTML = '<option value="user">User</option><option value="admin">Admin</option>';
        roleSelect.value = user.role || "user";
        roleSelect.disabled = isSelf;
        roleSelect.addEventListener("change", () => {
            updateAdminUser(user._id, { role: roleSelect.value });
        });
        roleTd.appendChild(roleSelect);

        const statusTd = document.createElement("td");
        const statusBadge = document.createElement("span");
        statusBadge.className = `admin-status-badge ${user.isActive ? "is-active" : "is-inactive"}`;
        statusBadge.textContent = user.isActive ? "Active" : "Suspended";
        statusTd.appendChild(statusBadge);

        const notesTd = document.createElement("td");
        notesTd.textContent = `${user.activeNotes || 0} active / ${user.trashedNotes || 0} trash`;

        const filesTd = document.createElement("td");
        filesTd.textContent = `${user.attachmentsCount || 0} (${formatFileSize(user.storageBytes || 0)})`;

        const joinedTd = document.createElement("td");
        joinedTd.textContent = user.createdAt ? new Date(user.createdAt).toLocaleDateString() : "-";

        const actionsTd = document.createElement("td");
        actionsTd.className = "admin-actions-cell";

        if (!isSelf) {
            const toggleBtn = document.createElement("button");
            toggleBtn.type = "button";
            toggleBtn.className = `admin-action-btn ${user.isActive ? "admin-warn-btn" : "admin-ok-btn"}`;
            toggleBtn.textContent = user.isActive ? "Suspend" : "Activate";
            toggleBtn.addEventListener("click", () => {
                updateAdminUser(user._id, { isActive: !user.isActive });
            });

            const deleteBtn = document.createElement("button");
            deleteBtn.type = "button";
            deleteBtn.className = "admin-action-btn admin-danger-btn";
            deleteBtn.textContent = "Delete";
            deleteBtn.addEventListener("click", () => deleteAdminUser(user));

            actionsTd.append(toggleBtn, deleteBtn);
        } else {
            const selfNote = document.createElement("span");
            selfNote.className = "admin-self-note";
            selfNote.textContent = "Current session";
            actionsTd.appendChild(selfNote);
        }

        tr.append(userTd, roleTd, statusTd, notesTd, filesTd, joinedTd, actionsTd);
        adminUsersTableBody.appendChild(tr);
    });
}

async function updateAdminUser(userId, payload) {
    try {
        const res = await fetch(`/api/admin/users/${userId}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload)
        });
        const data = await res.json();

        if (!res.ok) {
            throw new Error(data.message || "Unable to update user");
        }

        showToast("User Updated", `${data.user.email} has been updated.`);
        await loadAdminDashboard();
    } catch (err) {
        showToast("Error", err.message, "error");
        renderAdminUsers();
    }
}

function deleteAdminUser(user) {
    openDeleteConfirmModal(
        "Delete User?",
        `Permanently delete "${user.email}" and all their ${user.totalNotes || 0} note(s)? This cannot be undone.`,
        async (modalMessage) => {
            try {
                const res = await fetch(`/api/admin/users/${user._id}`, {
                    method: "DELETE"
                });
                const data = await res.json();

                if (!res.ok) {
                    throw new Error(data.message || "Unable to delete user");
                }

                resetCustomModal();
                showToast("User Deleted", `${user.email} removed (${data.deletedNotesCount} notes cleaned up).`, "delete");
                await loadAdminDashboard();
            } catch (err) {
                modalMessage.textContent = err.message;
            }
        }
    );
}

function renderAdminActivities() {
    const search = (adminActivitySearch.value || "").trim().toLowerCase();
    const cat = adminActivityCategoryFilter.value;

    const filtered = (adminDataCache.activities || []).filter(item => {
        const matchesCat = cat === "all" || item.category === cat;
        const matchesSearch = !search ||
            (item.actorName || "").toLowerCase().includes(search) ||
            (item.actorEmail || "").toLowerCase().includes(search) ||
            (item.action || "").toLowerCase().includes(search) ||
            (item.targetTitle || "").toLowerCase().includes(search) ||
            (item.details || "").toLowerCase().includes(search);
        return matchesCat && matchesSearch;
    });

    adminActivityList.innerHTML = "";

    if (filtered.length === 0) {
        adminActivityList.innerHTML = '<p class="share-empty-text">No matching application activities recorded yet.</p>';
        return;
    }

    filtered.forEach(item => {
        const row = document.createElement("div");
        row.className = "admin-activity-item";

        const left = document.createElement("div");
        left.className = "admin-activity-main";

        const top = document.createElement("div");
        top.className = "admin-activity-top";

        const badge = document.createElement("span");
        badge.className = `admin-cat-badge cat-${item.category || "notes"}`;
        badge.textContent = item.action;

        const actor = document.createElement("span");
        actor.className = "admin-activity-actor";
        actor.textContent = item.actorEmail
            ? `${item.actorName || "User"} (${item.actorEmail})`
            : (item.actorName || "System");

        top.append(badge, actor);

        const details = document.createElement("div");
        details.className = "admin-activity-details";
        details.textContent = item.details || item.targetTitle || "-";

        left.append(top, details);

        const timeEl = document.createElement("span");
        timeEl.className = "admin-activity-time";
        timeEl.textContent = item.createdAt ? new Date(item.createdAt).toLocaleString() : "";

        row.append(left, timeEl);
        adminActivityList.appendChild(row);
    });
}

function renderAdminNotes() {
    const search = (adminNotesSearch.value || "").trim().toLowerCase();

    const filtered = (adminDataCache.recentNotes || []).filter(note => {
        if (!search) return true;
        return (note.title || "").toLowerCase().includes(search) ||
            (note.ownerName || "").toLowerCase().includes(search) ||
            (note.ownerEmail || "").toLowerCase().includes(search) ||
            (note.category || "").toLowerCase().includes(search);
    });

    adminNotesTableBody.innerHTML = "";

    if (filtered.length === 0) {
        const tr = document.createElement("tr");
        const td = document.createElement("td");
        td.colSpan = 7;
        td.className = "admin-empty-cell";
        td.textContent = "No notes found.";
        tr.appendChild(td);
        adminNotesTableBody.appendChild(tr);
        return;
    }

    filtered.forEach(note => {
        const tr = document.createElement("tr");

        const titleTd = document.createElement("td");
        titleTd.className = "admin-user-name";
        titleTd.textContent = note.title;

        const ownerTd = document.createElement("td");
        const ownerName = document.createElement("div");
        ownerName.className = "admin-user-name";
        ownerName.textContent = note.ownerName;
        const ownerEmail = document.createElement("div");
        ownerEmail.className = "admin-user-email";
        ownerEmail.textContent = note.ownerEmail || "-";
        ownerTd.append(ownerName, ownerEmail);

        const catTd = document.createElement("td");
        catTd.textContent = note.category;

        const sharedTd = document.createElement("td");
        sharedTd.textContent = note.sharedCount > 0 ? `${note.sharedCount} user(s)` : "Private";

        const metaTd = document.createElement("td");
        metaTd.textContent = `${note.attachmentsCount || 0} files • ${note.versionsCount || 0} versions`;

        const statusTd = document.createElement("td");
        const badge = document.createElement("span");
        if (note.isTrashed) {
            badge.className = "admin-status-badge is-inactive";
            badge.textContent = "Trashed";
        } else if (note.isReminderActive) {
            badge.className = "admin-status-badge is-reminder";
            badge.textContent = "Reminder On";
        } else {
            badge.className = "admin-status-badge is-active";
            badge.textContent = "Active";
        }
        statusTd.appendChild(badge);

        const updatedTd = document.createElement("td");
        updatedTd.textContent = note.updatedAt ? new Date(note.updatedAt).toLocaleString() : "-";

        tr.append(titleTd, ownerTd, catTd, sharedTd, metaTd, statusTd, updatedTd);
        adminNotesTableBody.appendChild(tr);
    });
}

if (adminNav) {
    adminNav.addEventListener("click", openAdminDashboard);
}

if (adminRefreshBtn) {
    adminRefreshBtn.addEventListener("click", () => loadAdminDashboard(true));
}

document.querySelectorAll(".admin-tab-btn").forEach(tabBtn => {
    tabBtn.addEventListener("click", () => {
        document.querySelectorAll(".admin-tab-btn").forEach(b => b.classList.remove("active"));
        tabBtn.classList.add("active");

        const targetTab = tabBtn.dataset.adminTab;
        adminUsersPanel.classList.toggle("hidden", targetTab !== "users");
        adminActivitiesPanel.classList.toggle("hidden", targetTab !== "activities");
        adminNotesPanel.classList.toggle("hidden", targetTab !== "notes");
    });
});

if (adminUserSearch) adminUserSearch.addEventListener("input", renderAdminUsers);
if (adminUserRoleFilter) adminUserRoleFilter.addEventListener("change", renderAdminUsers);
if (adminUserStatusFilter) adminUserStatusFilter.addEventListener("change", renderAdminUsers);
if (adminActivitySearch) adminActivitySearch.addEventListener("input", renderAdminActivities);
if (adminActivityCategoryFilter) adminActivityCategoryFilter.addEventListener("change", renderAdminActivities);
if (adminNotesSearch) adminNotesSearch.addEventListener("input", renderAdminNotes);

// Responsive Sidebar Toggle
const MOBILE_BREAKPOINT = 768;

function isMobileViewport() {
    return window.innerWidth <= MOBILE_BREAKPOINT;
}

function isSidebarOpen() {
    if (!appContainer) return true;
    if (isMobileViewport()) {
        return appContainer.classList.contains("sidebar-mobile-open");
    }
    return !appContainer.classList.contains("sidebar-collapsed");
}

function updateSidebarToggleUI() {
    if (!sidebarToggleBtn) return;
    const open = isSidebarOpen();
    sidebarToggleBtn.setAttribute("aria-expanded", String(open));
    sidebarToggleBtn.setAttribute("aria-label", open ? "Hide sidebar" : "Show sidebar");
    sidebarToggleBtn.setAttribute("title", open ? "Hide sidebar" : "Show sidebar");

    if (open && isMobileViewport()) {
        sidebarToggleBtn.innerHTML = `
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <line x1="18" y1="6" x2="6" y2="18"></line>
                <line x1="6" y1="6" x2="18" y2="18"></line>
            </svg>
        `;
    } else if (open) {
        sidebarToggleBtn.innerHTML = `
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <rect width="18" height="18" x="3" y="3" rx="2"></rect>
                <path d="M9 3v18"></path>
                <path d="m16 15-3-3 3-3"></path>
            </svg>
        `;
    } else {
        sidebarToggleBtn.innerHTML = `
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <line x1="3" y1="6" x2="21" y2="6"></line>
                <line x1="3" y1="12" x2="21" y2="12"></line>
                <line x1="3" y1="18" x2="21" y2="18"></line>
            </svg>
        `;
    }
}

function closeMobileSidebar() {
    if (!appContainer) return;
    appContainer.classList.remove("sidebar-mobile-open");
    document.body.style.overflow = "";
    updateSidebarToggleUI();
}

function openMobileSidebar() {
    if (!appContainer) return;
    appContainer.classList.add("sidebar-mobile-open");
    document.body.style.overflow = "hidden";
    updateSidebarToggleUI();
}

function toggleSidebar() {
    if (!appContainer) return;

    if (isMobileViewport()) {
        if (appContainer.classList.contains("sidebar-mobile-open")) {
            closeMobileSidebar();
        } else {
            openMobileSidebar();
        }
    } else {
        const collapsed = appContainer.classList.toggle("sidebar-collapsed");
        localStorage.setItem("sidebarCollapsed", String(collapsed));
        updateSidebarToggleUI();
    }
}

if (appContainer && localStorage.getItem("sidebarCollapsed") === "true" && !isMobileViewport()) {
    appContainer.classList.add("sidebar-collapsed");
}
updateSidebarToggleUI();

if (sidebarToggleBtn) {
    sidebarToggleBtn.addEventListener("click", toggleSidebar);
}

if (sidebarCloseBtn) {
    sidebarCloseBtn.addEventListener("click", closeMobileSidebar);
}

if (sidebarBackdrop) {
    sidebarBackdrop.addEventListener("click", closeMobileSidebar);
}

if (sidebar) {
    sidebar.addEventListener("click", (event) => {
        if (!isMobileViewport()) return;
        const clickedMenuItem = event.target.closest(
            ".nav-btn[data-filter], #remindersNav, #dailyTasksNav, #adminNav, #categoryFilters .nav-btn, #folderFilters .nav-btn"
        );
        if (clickedMenuItem && !event.target.closest(".delete-category-btn, .delete-folder-btn")) {
            closeMobileSidebar();
        }
    });
}
window.addEventListener("resize", () => {
    if (!isMobileViewport() && appContainer && appContainer.classList.contains("sidebar-mobile-open")) {
        closeMobileSidebar();
    } else {
        updateSidebarToggleUI();
    }
});
document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && isMobileViewport() && isSidebarOpen()) {
        closeMobileSidebar();
    }
});
