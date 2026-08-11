import {
    confirmLeadImport,
    deleteLead,
    getLeads,
    previewLeadImport,
} from "./api/leads-api.js";

import { getOutreachHistory, updateOutreachStatus, } from "./api/outreach-api.js";
import {
    renderLeadTable,
    showTableError,
    showTableLoading,
} from "./components/lead-table.js";
import { updateStatistics } from "./components/statistics.js";
import { createAiDialog } from "./dialogs/ai-dialog.js";
import { createDetailsDialog } from "./dialogs/details-dialog.js";
import { createHistoryDialog } from "./dialogs/history-dialog.js";
import { createLeadDialog } from "./dialogs/lead-dialog.js";

let leads = [];
let currentImportPreview = null;
const tableBody = document.getElementById("leads-table-body");
const searchInput = document.getElementById("search-input");
const statusFilter = document.getElementById("status-filter");
const messageBox = document.getElementById("message");
const importButton = document.getElementById("import-leads-button");
const importInput = document.getElementById("lead-import-input");
const importDialog = document.getElementById("lead-import-dialog");
const importFilename = document.getElementById("import-filename");
const importTotalCount = document.getElementById("import-total-count");
const importValidCount = document.getElementById("import-valid-count");
const importInvalidCount = document.getElementById("import-invalid-count");
const importDuplicateCount = document.getElementById("import-duplicate-count");
const importValidRows = document.getElementById("import-valid-rows");
const noValidLeads = document.getElementById("no-valid-leads");
const invalidImportSection = document.getElementById(
    "invalid-import-section"
);
const importInvalidRows = document.getElementById("import-invalid-rows");
const duplicateImportSection = document.getElementById(
    "duplicate-import-section"
);
const importDuplicateRows = document.getElementById(
    "import-duplicate-rows"
);
const confirmImportButton = document.getElementById(
    "confirm-import-button"
);

const currentLeads = () => leads;

function showMessage(text, type) {
    messageBox.textContent = text;
    messageBox.className = `message ${type}`;
    messageBox.hidden = false;
    window.clearTimeout(showMessage.timeout);
    showMessage.timeout = window.setTimeout(() => {
        messageBox.hidden = true;
    }, 4000);
}

function renderDashboard() {
    updateStatistics(leads);
    renderLeadTable(
        tableBody,
        leads,
        searchInput.value,
        statusFilter.value
    );
}

function closeImportDialog() {
    importDialog.close();
}

function renderValidImportRows(rows) {
    importValidRows.replaceChildren();

    for (const lead of rows) {
        const row = document.createElement("tr");
        const values = [
            lead.row_number,
            lead.business_name,
            lead.category,
            lead.phone,
            lead.email,
            lead.location,
        ];

        for (const value of values) {
            const cell = document.createElement("td");
            cell.textContent = value ?? "—";
            row.append(cell);
        }

        importValidRows.append(row);
    }

    noValidLeads.hidden = rows.length > 0;
}

function renderImportIssues(container, section, issues, type = "") {
    container.replaceChildren();
    section.hidden = issues.length === 0;

    for (const issue of issues) {
        const item = document.createElement("div");
        item.className = `import-issue${type ? ` ${type}` : ""}`;

        const title = document.createElement("strong");
        title.textContent = `Row ${issue.row_number}: ${
            issue.business_name || "Unnamed business"
        }`;

        const reason = document.createElement("span");
        reason.textContent = ` — ${issue.reason}`;

        item.append(title, reason);
        container.append(item);
    }
}

function showImportPreview(file, preview) {
    currentImportPreview = preview;

    importFilename.textContent = file.name;
    importTotalCount.textContent = preview.total_rows;
    importValidCount.textContent = preview.valid_rows.length;
    importInvalidCount.textContent = preview.invalid_rows.length;
    importDuplicateCount.textContent = preview.duplicate_rows.length;

    renderValidImportRows(preview.valid_rows);
    renderImportIssues(
        importInvalidRows,
        invalidImportSection,
        preview.invalid_rows
    );
    renderImportIssues(
        importDuplicateRows,
        duplicateImportSection,
        preview.duplicate_rows,
        "duplicate"
    );

    confirmImportButton.disabled = preview.valid_rows.length === 0;
    importDialog.showModal();
}

async function loadLeads() {
    showTableLoading(tableBody);
    try {
        leads = await getLeads();
        renderDashboard();
    } catch (error) {
        showTableError(tableBody);
        showMessage(error.message, "error");
    }
}

const leadDialog = createLeadDialog({
    getLeads: currentLeads,
    onSaved: loadLeads,
    showMessage,
});
const aiDialog = createAiDialog({ getLeads: currentLeads, showMessage });

const historyDialog = createHistoryDialog({
    getLeads: currentLeads,
    showMessage,
    onStatusChanged: loadLeads,
});

const detailsDialog = createDetailsDialog({
    getLeads: currentLeads,
    showMessage,
    openAi: aiDialog.open,
    openHistory: historyDialog.open,
    openEdit: leadDialog.openEdit,
});

searchInput.addEventListener("input", renderDashboard);
statusFilter.addEventListener("change", renderDashboard);

importButton.addEventListener("click", () => {
    importInput.value = "";
    importInput.click();
});

importInput.addEventListener("change", async () => {
    const file = importInput.files[0];
    if (!file) return;

    importButton.disabled = true;
    importButton.textContent = "Checking...";

    try {
        const preview = await previewLeadImport(file);
        showImportPreview(file, preview);
    } catch (error) {
        showMessage(error.message, "error");
    } finally {
        importButton.disabled = false;
        importButton.textContent = "Import Leads";
    }
});


confirmImportButton.addEventListener("click", async () => {
    if (!currentImportPreview?.valid_rows.length) {
        showMessage("There are no valid leads to import.", "error");
        return;
    }

    const validLeads = currentImportPreview.valid_rows.map(
        ({ row_number, ...lead }) => lead
    );

    confirmImportButton.disabled = true;
    confirmImportButton.textContent = "Importing...";

    try {
        const result = await confirmLeadImport(validLeads);

        closeImportDialog();
        currentImportPreview = null;

        showMessage(
            `${result.imported_count} lead${
                result.imported_count === 1 ? "" : "s"
            } imported successfully.`,
            "success"
        );

        await loadLeads();
    } catch (error) {
        showMessage(error.message, "error");
    } finally {
        confirmImportButton.disabled = false;
        confirmImportButton.textContent = "Import Valid Leads";
    }
});


document.getElementById("close-import-dialog").addEventListener(
    "click",
    closeImportDialog
);
document.getElementById("cancel-import-button").addEventListener(
    "click",
    closeImportDialog
);
importDialog.addEventListener("click", (event) => {
    if (event.target === importDialog) closeImportDialog();
});

tableBody.addEventListener("click", async (event) => {
    const button = event.target.closest("[data-lead-id]");
    if (!button) return;

    const id = Number(button.dataset.leadId);

    if (button.classList.contains("details-button")) {
        detailsDialog.open(id);
    } else if (button.classList.contains("ai-button")) {
        aiDialog.open(id);
    } else if (button.classList.contains("whatsapp-button")) {
        await sendLatestMessage(id, "whatsapp");
    } else if (button.classList.contains("email-button")) {
        await sendLatestMessage(id, "email");
    } else if (button.classList.contains("history-button")) {
        historyDialog.open(id);
    } else if (button.classList.contains("edit-button")) {
        leadDialog.openEdit(id);
    } else if (button.classList.contains("delete-button")) {
        await handleDelete(id);
    }
});



async function sendLatestMessage(leadId, method) {
    const lead = leads.find((item) => item.id === leadId);

    if (!lead) {
        showMessage("Lead not found.", "error");
        return;
    }

    try {
        const history = await getOutreachHistory(leadId);

        if (!history.length) {
            showMessage(
                "Generate a message for this lead first.",
                "error"
            );
            return;
        }

        // The history API returns the newest message first.
        const latestOutreach = history[0];
        const latestMessage = latestOutreach.message;

        if (method === "whatsapp") {
            if (!lead.phone) {
                showMessage(
                    "This business has no phone number.",
                    "error"
                );
                return;
            }

            let phone = lead.phone.replace(/\D/g, "");

            if (phone.startsWith("00")) {
                phone = phone.slice(2);
            }

            if (phone.startsWith("0")) {
                showMessage(
                    "Add the country code to this phone number first.",
                    "error"
                );
                return;
            }

            const url =
                `https://wa.me/${phone}` +
                `?text=${encodeURIComponent(latestMessage)}`;

            window.open(url, "_blank", "noopener,noreferrer");

            await updateOutreachStatus(
                latestOutreach.id,
                "Sent",
                "WhatsApp"
            );

            showMessage(
                "WhatsApp outreach recorded as sent.",
                "success"
            );

            await loadLeads();
            return;
        }

        if (method === "email") {
            if (!lead.email) {
                showMessage(
                    "This business has no email address.",
                    "error"
                );
                return;
            }

            const subject =
                `Website enquiry for ${lead.business_name}`;

            const url =
                `mailto:${lead.email}` +
                `?subject=${encodeURIComponent(subject)}` +
                `&body=${encodeURIComponent(latestMessage)}`;

            await updateOutreachStatus(
                latestOutreach.id,
                "Sent",
                "Email"
            );

            showMessage(
                "Email outreach recorded as sent.",
                "success"
            );

            await loadLeads();
            window.location.href = url;
        }
    } catch (error) {
        showMessage(error.message, "error");
    }
}

async function handleDelete(id) {
    const lead = leads.find((item) => item.id === id);
    if (!lead) return showMessage("Lead not found.", "error");
    if (!window.confirm(
        `Delete "${lead.business_name}"? This action cannot be undone.`
    )) return;
    try {
        await deleteLead(id);
        showMessage("Lead deleted successfully.", "success");
        await loadLeads();
    } catch (error) {
        showMessage(error.message, "error");
    }
}

loadLeads();