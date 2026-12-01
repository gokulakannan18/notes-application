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
let notes = [];
let folders = [];
let editingId = null;
let currentReminderNoteId = null;
let currentFilter = "all";

function setReminderMinimum() {
    const now = new Date();

    const today = now.toISOString().split("T")[0];

    reminderDate.min = today;

    if (reminderDate.value === today) {
        const hours = String(now.getHours()).padStart(2, "0");
        const minutes = String(now.getMinutes()).padStart(2, "0");

        reminderTime.min = `${hours}:${minutes}`;
    } else {
        reminderTime.min = "00:00";
    }
}

reminderDate.addEventListener("change", setReminderMinimum);

reminderTime.addEventListener("focus", setReminderMinimum);

function showToast(title, message, type = "success") {
    const toastContainer = document.getElementById("toastContainer");

    const toast = document.createElement("div");
    toast.className = `toast toast-${type}`;

    let icon = "✓";

    if (type === "delete") {
        icon = "🗑";
    } else if (type === "error") {
        icon = "✕";
    }

    toast.innerHTML = `
        <div class="toast-icon">${icon}</div>
        <div class="toast-content">
            <div class="toast-title">${title}</div>
            <div class="toast-message">${message}</div>
        </div>
        <button class="toast-close">&times;</button>
        <div class="toast-progress"></div>
    `;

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
            button.dataset.filter = category.name;

            button.addEventListener("click", () => {
                currentFilter = category.name;

                document.querySelector(".nav-btn.active")
                    ?.classList.remove("active");

                button.classList.add("active");
                sectionTitle.textContent = category.name;

                displayNotes();
            });

            const deleteButton = document.createElement("button");
            deleteButton.className = "delete-category-btn";
            deleteButton.textContent = "×";
            deleteButton.title = "Delete category";

            deleteButton.addEventListener("click", (event) => {
                event.stopPropagation();

                const modal = document.getElementById("customModal");
                const modalTitle = document.getElementById("modalTitle");
                const modalMessage = document.getElementById("modalMessage");
                const modalInput = document.getElementById("modalInput");
                const modalCancelBtn = document.getElementById("modalCancelBtn");
                const modalConfirmBtn = document.getElementById("modalConfirmBtn");

                modalTitle.textContent = "Delete Category?";
                modalMessage.textContent = `Are you sure you want to delete "${category.name}"? This action cannot be undone.`;

                modalInput.style.display = "none";
                modalConfirmBtn.textContent = "Delete";
                modalConfirmBtn.style.background = "#dc2626";

                modal.classList.remove("hidden");

                modalCancelBtn.onclick = () => {
                    modal.classList.add("hidden");
                     modalInput.style.display = "";
    modalConfirmBtn.style.background = "";
                };

                modalConfirmBtn.onclick = async () => {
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

                        modal.classList.add("hidden");

                        modalInput.style.display = "";
                        modalConfirmBtn.style.background = "";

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
                };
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
            button.dataset.filter = "folder-" + folder._id;

            button.addEventListener("click", () => {
                currentFilter = "folder-" + folder._id;

                document.querySelector(".nav-btn.active")
                    ?.classList.remove("active");

                button.classList.add("active");
                sectionTitle.textContent = folder.name;

                displayNotes();
            });
             const deleteBtn = document.createElement("button");
deleteBtn.textContent = "×";
deleteBtn.className = "delete-folder-btn";
deleteBtn.title = "Delete folder";

deleteBtn.addEventListener("click", (e) => {
    e.stopPropagation();

    const modal = document.getElementById("customModal");
    const modalTitle = document.getElementById("modalTitle");
    const modalMessage = document.getElementById("modalMessage");
    const modalInput = document.getElementById("modalInput");
    const modalCancelBtn = document.getElementById("modalCancelBtn");
    const modalConfirmBtn = document.getElementById("modalConfirmBtn");

    modalTitle.textContent = "Delete Folder?";
    modalMessage.textContent = `Are you sure you want to delete "${folder.name}"? This action cannot be undone.`;

    modalInput.style.display = "none";
    modalConfirmBtn.textContent = "Delete";
    modalConfirmBtn.style.background = "#dc2626";

    modal.classList.remove("hidden");

    modalCancelBtn.onclick = () => {
        modal.classList.add("hidden");
    };

    modalConfirmBtn.onclick = async () => {
        try {
            const response = await fetch(`/api/folders/${folder._id}`, {
                method: "DELETE"
            });

            const data = await response.json();

            if (!response.ok) {
                modalMessage.textContent = data.message || "Failed to delete folder.";
                return;
            }

            modal.classList.add("hidden");
            modalInput.style.display = "";
            modalConfirmBtn.style.background = "";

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
    };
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
        note.description.toLowerCase().includes(searchText) ||
        (note.category || "").toLowerCase().includes(searchText) ||
        (note.tags || []).some(tag => tag.toLowerCase().includes(searchText))
    );
});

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
        const card = document.createElement("div");
        card.className = "note-card";

        const content = document.createElement("div");

        const title = document.createElement("h3");
        title.textContent = note.title;

        const description = document.createElement("p");
        description.textContent = note.description;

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
content.append(title, description, category);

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

        const editBtn = document.createElement("button");
        editBtn.textContent = "Edit";
        editBtn.addEventListener("click", () => editNote(note));

        const deleteBtn = document.createElement("button");
        deleteBtn.textContent = "Delete";
        deleteBtn.addEventListener("click", () => deleteNote(note._id));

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
    actions.append(deleteBtn, archiveBtn);
} else {
    actions.append(editBtn, deleteBtn, pinBtn, favoriteBtn, archiveBtn);
}

        card.append(content, actions);
        notesContainer.appendChild(card);
    });
}

addNoteBtn.addEventListener("click", () => {
    editingId = null;
    noteForm.reset();
    formTitle.textContent = "Create Note";
    noteFormContainer.classList.remove("hidden");
});

cancelBtn.addEventListener("click", () => {
    noteFormContainer.classList.add("hidden");
    noteForm.reset();
    editingId = null;
});

noteForm.addEventListener("submit", async (e) => {
    e.preventDefault();
   if (reminderToggle.checked) {
    if (!reminderDate.value || !reminderTime.value) {
        showToast(
            "Reminder Required",
            "Please select both reminder date and time.",
            "warning"
        );
        return;
    }

    const selectedReminder = new Date(
        `${reminderDate.value}T${reminderTime.value}`
    );

    if (selectedReminder <= new Date()) {
        showToast(
            "Invalid Reminder",
            "Please select a future date and time.",
            "warning"
        );
        return;
    }
}
   const noteData = {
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
reminderAt: reminderToggle.checked
    ? new Date(`${reminderDate.value}T${reminderTime.value}`).toISOString()
    : null,

isReminderActive: reminderToggle.checked

};

    if (!noteData.title || !noteData.description) {
        alert("Please enter both title and description");
        return;
    }

    try {
        let response;

        if (editingId) {
            response = await fetch(`${API_URL}/${editingId}`, {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(noteData)
            });
        } else {
            response = await fetch(API_URL, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(noteData)
            });
        }

        if (!response.ok) {
         const errorData = await response.json();
    throw new Error(errorData.message || "Unable to save note");
}
  if (editingId) {
    showToast("Note Updated", "Your changes have been saved.");
} else {
    showToast("Note Created", "Your note has been saved successfully.");
}

noteForm.reset();
noteFormContainer.classList.add("hidden");
editingId = null;

getNotes();   
    
    } catch (error) {
        alert(error.message);
    }
});

function editNote(note) {

    editingId = note._id;

    noteTitle.value = note.title;
    noteDescription.value = note.description;
    noteCategory.value = note.category;

    formTitle.textContent = "Edit Note";
    noteFormContainer.classList.remove("hidden");
    noteCategory.value = note.category;
    noteFolder.value = note.folder || "";
    noteTags.value = (note.tags || []).join(", ");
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
} else {
    reminderToggle.checked = false;
    reminderFields.classList.add("hidden");
    reminderDate.value = "";
    reminderTime.value = "";
}
}


async function deleteNote(id) {
    const note = notes.find(n => n._id === id);
    const noteTitle = note ? note.title : "this note";

    const modal = document.getElementById("customModal");
    const modalTitle = document.getElementById("modalTitle");
    const modalMessage = document.getElementById("modalMessage");
    const modalInput = document.getElementById("modalInput");
    const modalCancelBtn = document.getElementById("modalCancelBtn");
    const modalConfirmBtn = document.getElementById("modalConfirmBtn");

    modalTitle.textContent = "Delete Note?";
    modalMessage.textContent = `Are you sure you want to delete "${noteTitle}"? This action cannot be undone.`;

    modalInput.style.display = "none";
    modalConfirmBtn.textContent = "Delete";
    modalConfirmBtn.style.background = "#dc2626";

    modal.classList.remove("hidden");

    modalCancelBtn.onclick = () => {
        modal.classList.add("hidden");
        modalInput.style.display = "";
        modalConfirmBtn.style.background = "";
        modalConfirmBtn.textContent = "Create";
    };

    modalConfirmBtn.onclick = async () => {
        try {
            const response = await fetch(`${API_URL}/${id}`, {
                method: "DELETE"
            });

            if (!response.ok) {
                throw new Error("Unable to delete note");
            }

            modal.classList.add("hidden");

            modalInput.style.display = "";
            modalConfirmBtn.style.background = "";
            modalConfirmBtn.textContent = "Create";

            await getNotes();

            showToast(
                "Note Deleted",
                `"${noteTitle}" has been removed.`,
                "delete"
            );

        } catch (error) {
            modalMessage.textContent = error.message;
        }
    };
}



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

        document.getElementById("notesPage").classList.remove("hidden");
        document.getElementById("remindersDashboard").classList.add("hidden");

        document.getElementById("noteFormContainer").classList.add("hidden");

        document.querySelectorAll(".nav-btn").forEach(btn => {
            btn.classList.remove("active");
        });

        document.getElementById("remindersNav").classList.remove("active");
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

    document.getElementById("remindersNav").classList.add("active");

    document.getElementById("notesPage").classList.add("hidden");
    document.getElementById("noteFormContainer").classList.add("hidden");

    document.getElementById("remindersDashboard").classList.remove("hidden");

    renderRemindersDashboard();
});

getNotes();
loadCategories();
loadFolders();
addFolderBtn.addEventListener("click", () => {
    const modal = document.getElementById("customModal");
    const modalTitle = document.getElementById("modalTitle");
    const modalMessage = document.getElementById("modalMessage");
    const modalInput = document.getElementById("modalInput");
    const modalCancelBtn = document.getElementById("modalCancelBtn");
    const modalConfirmBtn = document.getElementById("modalConfirmBtn");

    modalTitle.textContent = "Create Folder";
    modalMessage.textContent = "Give your folder a name.";
    modalInput.value = "";
    modalInput.placeholder = "e.g. College, Projects, Personal";
    modalConfirmBtn.textContent = "Create Folder";
    modalConfirmBtn.style.background = "";
    modalInput.style.display = "";
    modal.classList.remove("hidden");
    modalInput.focus();

    modalCancelBtn.onclick = () => {
        modal.classList.add("hidden");
    };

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

            modal.classList.add("hidden");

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
    const modalTitle = document.getElementById("modalTitle");
    const modalMessage = document.getElementById("modalMessage");
    const modalInput = document.getElementById("modalInput");
    const modalCancelBtn = document.getElementById("modalCancelBtn");
    const modalConfirmBtn = document.getElementById("modalConfirmBtn");

    modalTitle.textContent = "Create Category";
    modalMessage.textContent = "Give your category a name.";
    modalInput.value = "";
    modalInput.placeholder = "e.g. Study, Work, Personal";
    modalConfirmBtn.textContent = "Create Category";
    modalConfirmBtn.style.background = "";
  modalInput.style.display = "";
  
    modal.classList.remove("hidden");
    modalInput.focus();

    modalCancelBtn.onclick = () => {
        modal.classList.add("hidden");
    };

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
                modal.classList.add("hidden");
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
    } else {
        themeBtn.textContent = "Dark Mode";
        localStorage.setItem("theme", "light");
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
                window.location.href = "login.html";
            } else {
                alert(data.message);
            }
        } catch (error) {
            alert("Logout failed. Please try again.");
        }
    });
}

async function checkLogin() {
    try {
        const response = await fetch("/api/auth/check");

        if (!response.ok) {
            window.location.href = "login.html";
            return;
        }

    } catch (error) {
        window.location.href = "login.html";
    }
}

checkLogin();
const customModal = document.getElementById("customModal");

customModal.addEventListener("click", (event) => {
    if (event.target === customModal) {
        customModal.classList.add("hidden");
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
    } else {
        reminderFields.classList.add("hidden");
        reminderDate.value = "";
        reminderTime.value = "";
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
    if (!("Notification" in window) || Notification.permission !== "granted") {
        return;
    }

    const now = new Date();

    notes.forEach(note => {
        if (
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


document.getElementById("viewReminderNote")
    .addEventListener("click", function () {
        const note = notes.find(
            note => note._id === currentReminderNoteId
        );

        if (note) {
            editNote(note);
        }

        reminderNotification.classList.add("hidden");
        currentReminderNoteId = null;
    });

    // REMINDERS DASHBOARD

let currentReminderFilter = "all";



function renderRemindersDashboard() {


    const remindersList = document.getElementById("remindersList");
    const now = new Date();

    const reminderNotes = notes.filter(note =>
        note.isReminderActive &&
        note.reminderAt &&
        !isNaN(new Date(note.reminderAt).getTime())
    );

    const upcomingReminders = reminderNotes.filter(note =>
        new Date(note.reminderAt) >= now
    );

    const overdueReminders = reminderNotes.filter(note =>
        new Date(note.reminderAt) < now
    );

    document.getElementById("upcomingReminderCount").textContent =
        upcomingReminders.length;

    document.getElementById("overdueReminderCount").textContent =
        overdueReminders.length;

    let filteredReminders = reminderNotes;

    if (currentReminderFilter === "upcoming") {
        filteredReminders = upcomingReminders;
    }

    if (currentReminderFilter === "overdue") {
        filteredReminders = overdueReminders;
    }

    // SORT REMINDERS
    filteredReminders.sort((a, b) =>
        new Date(a.reminderAt) - new Date(b.reminderAt)
    );

    // EMPTY STATE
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

    // DISPLAY REMINDER CARDS
    filteredReminders.forEach(note => {

        const reminderDate = new Date(note.reminderAt);
        const isOverdue = reminderDate < now;

        const reminderCard = document.createElement("div");
        reminderCard.className = "reminder-dashboard-card";

        reminderCard.innerHTML = `
            <div class="reminder-card-content">

                <div class="reminder-card-top">

                    <span class="reminder-status ${isOverdue ? "overdue" : "upcoming"}">
                        ${isOverdue ? "Overdue" : "Upcoming"}
                    </span>

                    <span class="reminder-date">
                        ${reminderDate.toLocaleDateString()}
                    </span>

                </div>

                <h3>${note.title || "Untitled Note"}</h3>

                <p class="reminder-description">
                    ${note.description || "No description"}
                </p>

                <div class="reminder-card-bottom">

                    <span class="reminder-time">
                        ${reminderDate.toLocaleTimeString([], {
                            hour: "2-digit",
                            minute: "2-digit"
                        })}
                    </span>

                    <div class="reminder-actions">

                        <button class="reminder-complete-btn">
                            Complete
                        </button>

                        <button class="reminder-delete-btn">
                            Delete
                        </button>

                        <button class="reminder-view-btn">
                            View Note
                        </button>

                    </div>

                </div>

            </div>
        `;

        // VIEW NOTE
        reminderCard.querySelector(".reminder-view-btn")
            .addEventListener("click", () => {

                document.getElementById("remindersDashboard")
                    .classList.add("hidden");

                document.getElementById("notesPage")
                    .classList.remove("hidden");

                document.getElementById("remindersNav")
                    .classList.remove("active");

                editNote(note);
            });

        // COMPLETE REMINDER
       
reminderCard.querySelector(".reminder-complete-btn")
    .addEventListener("click", () => {

        showReminderConfirm(
            "Complete Reminder?",
            "This reminder will be marked as completed.",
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
                            reminderAt: null
                        })
                    });

                    const result = await response.json();

                    if (!response.ok) {
                        throw new Error(result.message || "Unable to complete reminder");
                    }

                    await getNotes();
                    renderRemindersDashboard();

                } catch (error) {
                    console.error(error);
                    alert(error.message);
                }
            }
        );
    });


        // DELETE REMINDER ONLY
        
reminderCard.querySelector(".reminder-delete-btn")
    .addEventListener("click", () => {

        showReminderConfirm(
            "Delete Reminder?",
            "Are you sure you want to remove this reminder? Your note will not be deleted.",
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
                            reminderAt: null
                        })
                    });

                    const result = await response.json();

                    if (!response.ok) {
                        throw new Error(result.message || "Unable to delete reminder");
                    }

                    await getNotes();
                    renderRemindersDashboard();

                } catch (error) {
                    console.error(error);
                    alert(error.message);
                }
            }
        );
    });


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
        note.isReminderActive &&
        note.reminderAt &&
        !isNaN(new Date(note.reminderAt).getTime())
    );

    reminderCount.textContent = activeReminders.length;
}


// REMINDER FILTERS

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