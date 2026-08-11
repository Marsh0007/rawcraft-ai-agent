import { createLead, updateLead } from "../api/leads-api.js";
import { emptyToNull } from "../utils/formatting.js";

export function createLeadDialog({ getLeads, onSaved, showMessage }) {
    const dialog = document.getElementById("lead-dialog");
    const form = document.getElementById("lead-form");
    const id = document.getElementById("lead-id");
    const title = document.getElementById("form-title");
    const save = document.getElementById("save-button");
    const fields = {
        business_name: document.getElementById("business-name"),
        category: document.getElementById("category"),
        phone: document.getElementById("phone"),
        email: document.getElementById("email"),
        website: document.getElementById("website"),
        location: document.getElementById("location"),
        status: document.getElementById("lead-status"),
        notes: document.getElementById("notes"),
    };

    function openCreate() {
        form.reset();
        id.value = "";
        fields.status.value = "New";
        title.textContent = "Add New Lead";
        save.textContent = "Save Lead";
        dialog.showModal();
        fields.business_name.focus();
    }

    function openEdit(leadId) {
        const lead = getLeads().find((item) => item.id === leadId);
        if (!lead) return showMessage("Lead not found.", "error");
        id.value = lead.id;
        for (const [name, element] of Object.entries(fields)) {
            element.value = lead[name] || (name === "status" ? "New" : "");
        }
        title.textContent = "Edit Lead";
        save.textContent = "Update Lead";
        dialog.showModal();
        fields.business_name.focus();
    }

    function close() {
        dialog.close();
        form.reset();
        id.value = "";
    }

    form.addEventListener("submit", async (event) => {
        event.preventDefault();
        const leadId = Number(id.value) || null;
        const lead = {
            business_name: fields.business_name.value.trim(),
            category: emptyToNull(fields.category.value),
            phone: emptyToNull(fields.phone.value),
            email: emptyToNull(fields.email.value),
            website: emptyToNull(fields.website.value),
            location: emptyToNull(fields.location.value),
            status: fields.status.value,
            notes: emptyToNull(fields.notes.value),
        };
        save.disabled = true;
        save.textContent = leadId ? "Updating..." : "Saving...";
        try {
            leadId ? await updateLead(leadId, lead) : await createLead(lead);
            showMessage(leadId ? "Lead updated successfully." :
                "Lead added successfully.", "success");
            close();
            await onSaved();
        } catch (error) {
            showMessage(error.message, "error");
            save.textContent = leadId ? "Update Lead" : "Save Lead";
        } finally {
            save.disabled = false;
        }
    });
    document.getElementById("open-lead-form").addEventListener("click", openCreate);
    document.getElementById("close-lead-form").addEventListener("click", close);
    document.getElementById("cancel-button").addEventListener("click", close);
    dialog.addEventListener("click", (event) => {
        if (event.target === dialog) close();
    });

    return { openEdit };
}