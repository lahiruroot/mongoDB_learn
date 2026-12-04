(() => {
  "use strict";

  const API_BASE =
    window.location.protocol === "file:"
      ? "http://localhost:3000/api/students"
      : "/api/students";

  const state = {
    page: 1,
    limit: 10,
    total: 0,
    course: "",
    students: [],
    editingId: null,
    viewingStudent: null,
    deletingStudent: null,
  };

  // DOM Elements
  const els = {
    apiStatus: document.getElementById("api-status"),
    btnAddStudent: document.getElementById("btn-add-student"),

    statTotal: document.getElementById("stat-total"),
    statShowing: document.getElementById("stat-showing"),
    statPage: document.getElementById("stat-page"),
    statFilter: document.getElementById("stat-filter"),

    filterForm: document.getElementById("filter-form"),
    filterCourse: document.getElementById("filter-course"),
    btnClearFilter: document.getElementById("btn-clear-filter"),
    lookupForm: document.getElementById("lookup-form"),
    lookupId: document.getElementById("lookup-id"),
    limitSelect: document.getElementById("limit-select"),
    btnRefresh: document.getElementById("btn-refresh"),

    errorBanner: document.getElementById("error-banner"),
    errorMessage: document.getElementById("error-message"),
    btnRetry: document.getElementById("btn-retry"),
    loadingState: document.getElementById("loading-state"),
    emptyState: document.getElementById("empty-state"),
    emptyMessage: document.getElementById("empty-message"),
    btnEmptyAction: document.getElementById("btn-empty-action"),
    tableWrapper: document.getElementById("table-wrapper"),
    studentsTbody: document.getElementById("students-tbody"),

    paginationBar: document.getElementById("pagination-bar"),
    paginationInfo: document.getElementById("pagination-info"),
    btnPrev: document.getElementById("btn-prev"),
    paginationPages: document.getElementById("pagination-pages"),
    btnNext: document.getElementById("btn-next"),

    studentModal: document.getElementById("student-modal"),
    studentModalTitle: document.getElementById("student-modal-title"),
    btnCloseStudentModal: document.getElementById("btn-close-student-modal"),
    studentForm: document.getElementById("student-form"),
    formError: document.getElementById("form-error"),
    fieldName: document.getElementById("field-name"),
    fieldEmail: document.getElementById("field-email"),
    fieldAge: document.getElementById("field-age"),
    fieldCourse: document.getElementById("field-course"),
    btnCancelStudent: document.getElementById("btn-cancel-student"),
    btnSaveStudent: document.getElementById("btn-save-student"),

    viewModal: document.getElementById("view-modal"),
    btnCloseViewModal: document.getElementById("btn-close-view-modal"),
    viewModalBody: document.getElementById("view-modal-body"),
    btnViewEdit: document.getElementById("btn-view-edit"),
    btnViewDelete: document.getElementById("btn-view-delete"),
    btnViewClose: document.getElementById("btn-view-close"),

    deleteModal: document.getElementById("delete-modal"),
    btnCloseDeleteModal: document.getElementById("btn-close-delete-modal"),
    deleteModalText: document.getElementById("delete-modal-text"),
    btnCancelDelete: document.getElementById("btn-cancel-delete"),
    btnConfirmDelete: document.getElementById("btn-confirm-delete"),

    toastContainer: document.getElementById("toast-container"),
  };

  // Helpers
  function escapeHtml(value) {
    return String(value ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function getInitials(name) {
    const parts = String(name || "")
      .trim()
      .split(/\s+/)
      .filter(Boolean);
    if (parts.length === 0) return "?";
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }

  function getAvatarClass(name) {
    let hash = 0;
    const str = String(name || "");
    for (let i = 0; i < str.length; i += 1) {
      hash = (hash * 31 + str.charCodeAt(i)) >>> 0;
    }
    return `avatar-${hash % 6}`;
  }

  function formatDate(iso) {
    if (!iso) return "—";
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return "—";
    return new Intl.DateTimeFormat(undefined, {
      year: "numeric",
      month: "short",
      day: "numeric",
    }).format(date);
  }

  function formatDateTime(iso) {
    if (!iso) return "—";
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return "—";
    return new Intl.DateTimeFormat(undefined, {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(date);
  }

  function setApiStatus(online) {
    els.apiStatus.classList.remove("status-checking", "status-online", "status-offline");
    const textEl = els.apiStatus.querySelector(".status-text");
    if (online) {
      els.apiStatus.classList.add("status-online");
      textEl.textContent = "Connected";
    } else {
      els.apiStatus.classList.add("status-offline");
      textEl.textContent = "Offline";
    }
  }

  function showToast(message, type = "success") {
    const toast = document.createElement("div");
    toast.className = `toast toast-${type}`;
    toast.setAttribute("role", "status");

    const textSpan = document.createElement("span");
    textSpan.textContent = message;

    const closeBtn = document.createElement("button");
    closeBtn.type = "button";
    closeBtn.className = "toast-close";
    closeBtn.setAttribute("aria-label", "Dismiss notification");
    closeBtn.innerHTML = "&times;";

    const removeToast = () => {
      toast.remove();
    };

    closeBtn.addEventListener("click", removeToast);
    toast.append(textSpan, closeBtn);
    els.toastContainer.appendChild(toast);

    window.setTimeout(removeToast, 3500);
  }

  async function apiRequest(url, options = {}) {
    const config = {
      ...options,
      headers: {
        "Content-Type": "application/json",
        ...(options.headers || {}),
      },
    };

    let response;
    try {
      response = await fetch(url, config);
    } catch (_networkErr) {
      setApiStatus(false);
      throw new Error("Could not reach the backend server. Is it running?");
    }

    setApiStatus(true);

    let data = null;
    try {
      data = await response.json();
    } catch (_parseErr) {
      data = null;
    }

    if (!response.ok) {
      const msg =
        (data && data.message) || `Request failed with status ${response.status}`;
      const err = new Error(msg);
      err.status = response.status;
      throw err;
    }

    return data;
  }

  // Rendering
  function updateStats() {
    const totalPages = Math.max(1, Math.ceil(state.total / state.limit));
    els.statTotal.textContent = String(state.total);
    els.statShowing.textContent = String(state.students.length);
    els.statPage.textContent = `${state.page} / ${totalPages}`;
    els.statFilter.textContent = state.course ? state.course : "All courses";
  }

  function renderTable() {
    if (state.students.length === 0) {
      els.tableWrapper.hidden = true;
      els.paginationBar.hidden = true;
      els.emptyState.hidden = false;

      if (state.course) {
        els.emptyMessage.textContent = `No students match the course "${state.course}".`;
        els.btnEmptyAction.textContent = "Clear Filter";
      } else {
        els.emptyMessage.textContent =
          "Get started by adding your first student record.";
        els.btnEmptyAction.textContent = "+ Add Student";
      }
      return;
    }

    els.emptyState.hidden = true;
    els.tableWrapper.hidden = false;
    els.paginationBar.hidden = false;

    const rowsHtml = state.students
      .map((student) => {
        const id = escapeHtml(student._id);
        const name = escapeHtml(student.name);
        const email = escapeHtml(student.email);
        const initials = escapeHtml(getInitials(student.name));
        const avatarClass = getAvatarClass(student.name);
        const courseCell = student.course
          ? `<span class="course-badge">${escapeHtml(student.course)}</span>`
          : `<span class="muted-dash">—</span>`;
        const ageCell =
          student.age !== undefined && student.age !== null && student.age !== ""
            ? escapeHtml(student.age)
            : `<span class="muted-dash">—</span>`;
        const createdCell = escapeHtml(formatDate(student.createdAt));

        return `
          <tr data-id="${id}">
            <td>
              <div class="student-cell">
                <span class="avatar ${avatarClass}" aria-hidden="true">${initials}</span>
                <div>
                  <div class="student-name">${name}</div>
                  <div class="student-id-sub">${id}</div>
                </div>
              </div>
            </td>
            <td>${email}</td>
            <td>${courseCell}</td>
            <td>${ageCell}</td>
            <td>${createdCell}</td>
            <td>
              <div class="row-actions">
                <button type="button" class="btn btn-sm btn-ghost" data-action="view" data-id="${id}">
                  View
                </button>
                <button type="button" class="btn btn-sm btn-secondary" data-action="edit" data-id="${id}">
                  Edit
                </button>
                <button type="button" class="btn btn-sm btn-danger" data-action="delete" data-id="${id}">
                  Delete
                </button>
              </div>
            </td>
          </tr>
        `;
      })
      .join("");

    els.studentsTbody.innerHTML = rowsHtml;
    renderPagination();
  }

  function renderPagination() {
    const totalPages = Math.max(1, Math.ceil(state.total / state.limit));
    const start = (state.page - 1) * state.limit + 1;
    const end = Math.min(state.total, start + state.students.length - 1);

    els.paginationInfo.textContent = `Showing ${start}–${end} of ${state.total}`;
    els.btnPrev.disabled = state.page <= 1;
    els.btnNext.disabled = state.page >= totalPages;

    const maxButtons = 5;
    let firstPage = Math.max(1, state.page - Math.floor(maxButtons / 2));
    let lastPage = Math.min(totalPages, firstPage + maxButtons - 1);
    if (lastPage - firstPage + 1 < maxButtons) {
      firstPage = Math.max(1, lastPage - maxButtons + 1);
    }

    const pagesHtml = [];
    for (let p = firstPage; p <= lastPage; p += 1) {
      const activeClass = p === state.page ? " active" : "";
      pagesHtml.push(
        `<button type="button" class="page-btn${activeClass}" data-page="${p}">${p}</button>`
      );
    }
    els.paginationPages.innerHTML = pagesHtml.join("");
  }

  // Data Loading
  async function loadStudents() {
    els.errorBanner.hidden = true;
    els.loadingState.hidden = false;
    els.tableWrapper.hidden = true;
    els.emptyState.hidden = true;
    els.paginationBar.hidden = true;

    try {
      const params = new URLSearchParams({
        page: String(state.page),
        limit: String(state.limit),
      });
      if (state.course) {
        params.set("course", state.course);
      }

      const result = await apiRequest(`${API_BASE}?${params.toString()}`);
      state.total = Number(result.total) || 0;
      state.page = Number(result.page) || 1;
      state.limit = Number(result.limit) || state.limit;
      state.students = Array.isArray(result.data) ? result.data : [];

      updateStats();
      renderTable();
    } catch (err) {
      els.errorMessage.textContent = err.message;
      els.errorBanner.hidden = false;
      updateStats();
    } finally {
      els.loadingState.hidden = true;
    }
  }

  // Modal helpers
  function closeAllModals() {
    els.studentModal.hidden = true;
    els.viewModal.hidden = true;
    els.deleteModal.hidden = true;
  }

  function showFormError(message) {
    els.formError.textContent = message;
    els.formError.hidden = false;
  }

  function clearFormError() {
    els.formError.textContent = "";
    els.formError.hidden = true;
  }

  function openCreateModal() {
    closeAllModals();
    state.editingId = null;
    els.studentModalTitle.textContent = "Add Student";
    els.btnSaveStudent.textContent = "Create Student";
    els.studentForm.reset();
    clearFormError();
    els.studentModal.hidden = false;
    els.fieldName.focus();
  }

  function openEditModal(student) {
    closeAllModals();
    state.editingId = student._id;
    els.studentModalTitle.textContent = "Edit Student";
    els.btnSaveStudent.textContent = "Save Changes";
    clearFormError();

    els.fieldName.value = student.name || "";
    els.fieldEmail.value = student.email || "";
    els.fieldAge.value =
      student.age !== undefined && student.age !== null ? String(student.age) : "";
    els.fieldCourse.value = student.course || "";

    els.studentModal.hidden = false;
    els.fieldName.focus();
  }

  async function handleFormSubmit(event) {
    event.preventDefault();
    clearFormError();

    const name = els.fieldName.value.trim();
    const email = els.fieldEmail.value.trim();
    const ageRaw = els.fieldAge.value.trim();
    const course = els.fieldCourse.value.trim();

    if (!name) {
      showFormError("Name is required.");
      els.fieldName.focus();
      return;
    }

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      showFormError("Please enter a valid email address.");
      els.fieldEmail.focus();
      return;
    }

    let parsedAge;
    if (ageRaw !== "") {
      parsedAge = Number(ageRaw);
      if (!Number.isFinite(parsedAge) || parsedAge < 1 || parsedAge > 120) {
        showFormError("Age must be a number between 1 and 120.");
        els.fieldAge.focus();
        return;
      }
    }

    const isEditing = Boolean(state.editingId);
    const payload = { name, email };

    if (isEditing) {
      payload.age = ageRaw === "" ? null : parsedAge;
      payload.course = course;
    } else {
      if (ageRaw !== "") payload.age = parsedAge;
      if (course !== "") payload.course = course;
    }

    els.btnSaveStudent.disabled = true;
    els.btnCancelStudent.disabled = true;

    try {
      if (isEditing) {
        await apiRequest(`${API_BASE}/${encodeURIComponent(state.editingId)}`, {
          method: "PUT",
          body: JSON.stringify(payload),
        });
        showToast("Student updated successfully.");
      } else {
        await apiRequest(API_BASE, {
          method: "POST",
          body: JSON.stringify(payload),
        });
        state.page = 1;
        showToast("Student created successfully.");
      }

      closeAllModals();
      await loadStudents();
    } catch (err) {
      showFormError(err.message);
    } finally {
      els.btnSaveStudent.disabled = false;
      els.btnCancelStudent.disabled = false;
    }
  }

  async function openViewModal(id) {
    const cleanId = String(id || "").trim();
    if (!cleanId) {
      showToast("Please enter a Student ID.", "error");
      return;
    }

    try {
      const student = await apiRequest(
        `${API_BASE}/${encodeURIComponent(cleanId)}`
      );
      closeAllModals();
      state.viewingStudent = student;

      const courseText = student.course
        ? `<span class="course-badge">${escapeHtml(student.course)}</span>`
        : `<span class="muted-dash">Not specified</span>`;
      const ageText =
        student.age !== undefined && student.age !== null
          ? escapeHtml(student.age)
          : `<span class="muted-dash">Not specified</span>`;

      els.viewModalBody.innerHTML = `
        <div class="details-grid">
          <div class="detail-item">
            <span class="detail-label">Student ID</span>
            <div class="detail-id-row">
              <code class="detail-id-code">${escapeHtml(student._id)}</code>
              <button id="btn-copy-id" type="button" class="btn btn-sm btn-secondary">Copy</button>
            </div>
          </div>
          <div class="detail-item">
            <span class="detail-label">Full Name</span>
            <span class="detail-value">${escapeHtml(student.name)}</span>
          </div>
          <div class="detail-item">
            <span class="detail-label">Email</span>
            <span class="detail-value">${escapeHtml(student.email)}</span>
          </div>
          <div class="detail-item">
            <span class="detail-label">Age</span>
            <span class="detail-value">${ageText}</span>
          </div>
          <div class="detail-item">
            <span class="detail-label">Course</span>
            <span class="detail-value">${courseText}</span>
          </div>
          <div class="detail-item">
            <span class="detail-label">Created At</span>
            <span class="detail-value">${escapeHtml(formatDateTime(student.createdAt))}</span>
          </div>
          <div class="detail-item">
            <span class="detail-label">Updated At</span>
            <span class="detail-value">${escapeHtml(formatDateTime(student.updatedAt))}</span>
          </div>
        </div>
      `;

      const copyBtn = document.getElementById("btn-copy-id");
      if (copyBtn) {
        copyBtn.addEventListener("click", async () => {
          try {
            await navigator.clipboard.writeText(student._id);
            showToast("Student ID copied to clipboard.");
          } catch (_err) {
            showToast("Unable to copy ID.", "error");
          }
        });
      }

      els.viewModal.hidden = false;
    } catch (err) {
      showToast(err.message, "error");
    }
  }

  function openDeleteModal(student) {
    closeAllModals();
    state.deletingStudent = student;
    els.deleteModalText.innerHTML = `Are you sure you want to delete <strong>${escapeHtml(
      student.name
    )}</strong> (${escapeHtml(student.email)})? This action cannot be undone.`;
    els.deleteModal.hidden = false;
    els.btnConfirmDelete.focus();
  }

  async function confirmDelete() {
    if (!state.deletingStudent) return;

    const targetId = state.deletingStudent._id;
    els.btnConfirmDelete.disabled = true;
    els.btnCancelDelete.disabled = true;

    try {
      await apiRequest(`${API_BASE}/${encodeURIComponent(targetId)}`, {
        method: "DELETE",
      });

      if (state.students.length === 1 && state.page > 1) {
        state.page -= 1;
      }

      state.deletingStudent = null;
      closeAllModals();
      showToast("Student deleted.");
      await loadStudents();
    } catch (err) {
      showToast(err.message, "error");
    } finally {
      els.btnConfirmDelete.disabled = false;
      els.btnCancelDelete.disabled = false;
    }
  }

  // Event Listeners
  els.btnAddStudent.addEventListener("click", openCreateModal);
  els.btnRetry.addEventListener("click", loadStudents);
  els.btnRefresh.addEventListener("click", loadStudents);

  els.btnEmptyAction.addEventListener("click", () => {
    if (state.course) {
      state.course = "";
      state.page = 1;
      els.filterCourse.value = "";
      loadStudents();
    } else {
      openCreateModal();
    }
  });

  els.filterForm.addEventListener("submit", (event) => {
    event.preventDefault();
    state.course = els.filterCourse.value.trim();
    state.page = 1;
    loadStudents();
  });

  els.btnClearFilter.addEventListener("click", () => {
    els.filterCourse.value = "";
    if (state.course !== "") {
      state.course = "";
      state.page = 1;
      loadStudents();
    }
  });

  els.lookupForm.addEventListener("submit", (event) => {
    event.preventDefault();
    openViewModal(els.lookupId.value);
  });

  els.limitSelect.addEventListener("change", () => {
    state.limit = Number(els.limitSelect.value) || 10;
    state.page = 1;
    loadStudents();
  });

  els.btnPrev.addEventListener("click", () => {
    if (state.page > 1) {
      state.page -= 1;
      loadStudents();
    }
  });

  els.btnNext.addEventListener("click", () => {
    const totalPages = Math.max(1, Math.ceil(state.total / state.limit));
    if (state.page < totalPages) {
      state.page += 1;
      loadStudents();
    }
  });

  els.paginationPages.addEventListener("click", (event) => {
    const btn = event.target.closest("button[data-page]");
    if (!btn) return;
    const targetPage = Number(btn.dataset.page);
    if (targetPage && targetPage !== state.page) {
      state.page = targetPage;
      loadStudents();
    }
  });

  els.studentsTbody.addEventListener("click", (event) => {
    const btn = event.target.closest("button[data-action]");
    if (!btn) return;

    const { action, id } = btn.dataset;
    const student = state.students.find((item) => item._id === id);

    if (action === "view") {
      openViewModal(id);
    } else if (action === "edit" && student) {
      openEditModal(student);
    } else if (action === "delete" && student) {
      openDeleteModal(student);
    }
  });

  // Student modal listeners
  els.studentForm.addEventListener("submit", handleFormSubmit);
  els.btnCloseStudentModal.addEventListener("click", closeAllModals);
  els.btnCancelStudent.addEventListener("click", closeAllModals);

  // View modal listeners
  els.btnCloseViewModal.addEventListener("click", closeAllModals);
  els.btnViewClose.addEventListener("click", closeAllModals);
  els.btnViewEdit.addEventListener("click", () => {
    if (state.viewingStudent) {
      openEditModal(state.viewingStudent);
    }
  });
  els.btnViewDelete.addEventListener("click", () => {
    if (state.viewingStudent) {
      openDeleteModal(state.viewingStudent);
    }
  });

  // Delete modal listeners
  els.btnCloseDeleteModal.addEventListener("click", closeAllModals);
  els.btnCancelDelete.addEventListener("click", closeAllModals);
  els.btnConfirmDelete.addEventListener("click", confirmDelete);

  // Backdrop click and Escape key close modals
  [els.studentModal, els.viewModal, els.deleteModal].forEach((modal) => {
    modal.addEventListener("click", (event) => {
      if (event.target === modal) {
        closeAllModals();
      }
    });
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      closeAllModals();
    }
  });

  // Initial load
  loadStudents();
})();
