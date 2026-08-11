import { normalizeWebsiteUrl } from "../utils/formatting.js";

export function createDetailsDialog({
    getLeads,
    showMessage,
    openAi,
    openHistory,
    openEdit,
}) {
    const dialog = document.getElementById("details-dialog");
    const values = {
        business_name: document.getElementById("details-business-name"),
        category: document.getElementById("details-category"),
        status: document.getElementById("details-status"),
        phone: document.getElementById("details-phone"),
        email: document.getElementById("details-email"),
        website: document.getElementById("details-website"),
        location: document.getElementById("details-location"),
        notes: document.getElementById("details-notes"),
    };
    let selectedId = null;

    function open(leadId) {
        const lead = getLeads().find((item) => item.id === leadId);
        if (!lead) return showMessage("Lead not found.", "error");
        selectedId = lead.id;
        values.business_name.textContent = lead.business_name || "Business Details";
        values.category.textContent = lead.category || "No category provided";
        values.status.textContent = lead.status || "New";
        values.location.textContent = lead.location || "No location provided";
        values.notes.textContent = lead.notes || "No notes provided.";
        setLink(values.phone, lead.phone, lead.phone ? `tel:${lead.phone}` : "");
        setLink(values.email, lead.email, lead.email ? `mailto:${lead.email}` : "");
        setLink(values.website, lead.website, normalizeWebsiteUrl(lead.website));
        dialog.showModal();
    }

    function close() {
        dialog.close();
        selectedId = null;
    }

    function run(action) {
        if (!selectedId) return;
        const id = selectedId;
        close();
        action(id);
    }

    document.getElementById("close-details-dialog").addEventListener("click", close);
    document.getElementById("details-generate-message")
        .addEventListener("click", () => run(openAi));
    document.getElementById("details-view-history")
        .addEventListener("click", () => run(openHistory));
    document.getElementById("details-edit-lead")
        .addEventListener("click", () => run(openEdit));
    dialog.addEventListener("click", (event) => {
        if (event.target === dialog) close();
    });

    return { open };
}

function setLink(element, text, url) {
    if (!text || !url) {
        element.textContent = "Not provided";
        element.removeAttribute("href");
        element.setAttribute("aria-disabled", "true");
        return;
    }
    element.textContent = text;
    element.href = url;
    element.removeAttribute("aria-disabled");
}
