import { escapeHtml } from "../utils/escape-html.js";
import { statusClass } from "../utils/formatting.js";

export function showTableLoading(tableBody) {
    tableBody.innerHTML = emptyRow("Loading leads...");
}

export function showTableError(tableBody) {
    tableBody.innerHTML = emptyRow(
        "Could not connect to the backend. Make sure FastAPI is running."
    );
}

export function renderLeadTable(tableBody, leads, searchTerm, status) {
    const term = searchTerm.trim().toLowerCase();
    const filtered = leads.filter((lead) => {
        const text = [
            lead.business_name,
            lead.category,
            lead.phone,
            lead.email,
            lead.location,
        ].filter(Boolean).join(" ").toLowerCase();
        return text.includes(term) &&
            (status === "All" || lead.status === status);
    });

    tableBody.innerHTML = filtered.length
        ? filtered.map(createLeadRow).join("")
        : emptyRow("No matching leads found.");
}

function emptyRow(message) {
    return `<tr><td colspan="6" class="empty-state">${message}</td></tr>`;
}

function createLeadRow(lead) {
    const contact = [lead.phone, lead.email]
        .filter(Boolean)
        .map((value) => `<div>${escapeHtml(value)}</div>`)
        .join("") || "—";

    const action = (className, label) => `
        <button class="action-button ${className}" type="button"
            data-lead-id="${lead.id}">${label}</button>`;

    return `
        <tr>
            <td><strong>${escapeHtml(lead.business_name)}</strong></td>
            <td>${escapeHtml(lead.category || "—")}</td>
            <td>${contact}</td>
            <td>${escapeHtml(lead.location || "—")}</td>
            <td><span class="status-badge ${statusClass(lead.status)}">
                ${escapeHtml(lead.status)}
            </span></td>
            <td>
                ${action("details-button", "View Details")}
                ${action("ai-button", "Generate Message")}
                ${action("history-button", "View History")}
                ${action("whatsapp-button", "WhatsApp")}
                ${action("email-button", "Email")}
                ${action("edit-button", "Edit")}
                ${action("delete delete-button", "Delete")}
            </td>
        </tr>`;
}
