import {getOutreachHistory, updateOutreachStatus} from "../api/outreach-api.js";
import { escapeHtml } from "../utils/escape-html.js";
import { copyText, formatDate } from "../utils/formatting.js";

export function createHistoryDialog({ getLeads, showMessage, onStatusChanged}) {
    const dialog = document.getElementById("history-dialog");
    const business = document.getElementById("history-business-name");
    const loading = document.getElementById("history-loading");
    const empty = document.getElementById("history-empty");
    const errorBox = document.getElementById("history-error");
    const list = document.getElementById("history-list");

    async function open(leadId) {
        const lead = getLeads().find((item) => item.id === leadId);
        if (!lead) return showMessage("Lead not found.", "error");
        business.textContent = lead.business_name;
        list.innerHTML = "";
        loading.hidden = false;
        empty.hidden = errorBox.hidden = true;
        dialog.showModal();
        try {
            const history = await getOutreachHistory(leadId);
            loading.hidden = true;
            if (!history.length) {
                empty.hidden = false;
                return;
            }
            list.innerHTML = history.map(createCard).join("");
        } catch (error) {
            loading.hidden = true;
            errorBox.textContent = error.message;
            errorBox.hidden = false;
        }
    }

    function close() {
        dialog.close();
        business.textContent = "";
        list.innerHTML = "";
        loading.hidden = empty.hidden = errorBox.hidden = true;
    }

    list.addEventListener("click", async (event) => {
        const button = event.target.closest(".copy-history-button");

        if (!button) return;

        const text = button
            .closest(".history-card")
            ?.querySelector(".history-message")
            ?.textContent
            .trim();

        if (!text) {
            errorBox.textContent = "There is no message to copy.";
            errorBox.hidden = false;
            return;
        }

        try {
            await copyText(text);
            button.textContent = "Copied!";

            window.setTimeout(() => {
                button.textContent = "Copy Message";
            }, 2000);
        } catch {
            errorBox.textContent = "The message could not be copied.";
            errorBox.hidden = false;
        }
    });


    list.addEventListener("change", async (event) => {
        const select = event.target.closest(".history-status-select");

        if (!select) return;

        const outreachId = Number(select.dataset.outreachId);
        const previousStatus = select.dataset.currentStatus;
        const newStatus = select.value;

        select.disabled = true;
        errorBox.hidden = true;

        try {
            const updated = await updateOutreachStatus(
                outreachId,
                newStatus
            );

            select.dataset.currentStatus = updated.status;
            await onStatusChanged();

            const card = select.closest(".history-card");
            const badge = card?.querySelector(".history-status-badge");

            if (badge) {
                badge.textContent = updated.status;
            }

            showMessage(
                `Message marked as ${updated.status}.`,
                "success"
            );
        } catch (error) {
            select.value = previousStatus;
            errorBox.textContent = error.message;
            errorBox.hidden = false;
        } finally {
            select.disabled = false;
        }
    });

    document.getElementById("close-history-dialog")
        .addEventListener("click", close);
    dialog.addEventListener("click", (event) => {
        if (event.target === dialog) close();
    });

    return { open };
}

function createCard(item) {
    // "Sent" is available only when a sending channel was actually recorded.
    const statuses = item.channel
        ? ["Generated", "Sent", "Replied"]
        : ["Generated", "Replied"];

    const statusOptions = statuses
        .map((status) => `
            <option
                value="${status}"
                ${item.status === status ? "selected" : ""}
            >
                ${status}
            </option>
        `)
        .join("");

    const channelBadge = item.channel
        ? `
            <span class="history-meta-badge history-channel-badge">
                ${escapeHtml(item.channel)}
            </span>
        `
        : "";

    const sentInformation = item.sent_at
        ? `
            <p class="history-sent-info">
                Sent via
                <strong>${escapeHtml(item.channel || "Unknown")}</strong>
                on ${formatDate(item.sent_at)}
            </p>
        `
        : `
            <p class="history-sent-info history-not-sent">
                Not sent yet
            </p>
        `;

    return `
        <article class="history-card">
            <div class="history-card-header">
                <div class="history-card-meta">
                    <span class="history-meta-badge">
                        ${escapeHtml(item.language)}
                    </span>

                    <span class="history-meta-badge">
                        ${escapeHtml(item.message_type)}
                    </span>

                    <span class="history-meta-badge history-status-badge">
                        ${escapeHtml(item.status)}
                    </span>

                    ${channelBadge}
                </div>

                <time class="history-date">
                    Created: ${formatDate(item.created_at)}
                </time>
            </div>

            <p class="history-message">
                ${escapeHtml(item.message)}
            </p>

            ${sentInformation}

            <div class="history-card-actions">
                <label>
                    Status
                    <select
                        class="history-status-select"
                        data-outreach-id="${item.id}"
                        data-current-status="${escapeHtml(item.status)}"
                    >
                        ${statusOptions}
                    </select>
                </label>

                <button
                    class="action-button copy-history-button"
                    type="button"
                >
                    Copy Message
                </button>
            </div>
        </article>
    `;
}
