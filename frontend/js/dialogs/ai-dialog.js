import { generateOutreachMessage } from "../api/outreach-api.js";
import { copyText } from "../utils/formatting.js";

export function createAiDialog({ getLeads, showMessage }) {
    const dialog = document.getElementById("ai-dialog");
    const leadId = document.getElementById("ai-lead-id");
    const business = document.getElementById("ai-business-name");
    const language = document.getElementById("ai-language");
    const message = document.getElementById("ai-message");
    const result = document.getElementById("ai-result-section");
    const errorBox = document.getElementById("ai-error");
    const generate = document.getElementById("generate-ai-message");
    const regenerate = document.getElementById("regenerate-ai-message");
    const copy = document.getElementById("copy-ai-message");
    const sendWhatsApp = document.getElementById("send-whatsapp-message");
    const sendEmail = document.getElementById("send-email-message");
    const messageType = document.getElementById("ai-message-type");

    function open(id) {
        const lead = getLeads().find((item) => item.id === id);
        if (!lead) return showMessage("Lead not found.", "error");
        leadId.value = lead.id;
        business.textContent = lead.business_name;
        language.value = "English";
        messageType.value = "Initial";
        message.value = "";
        result.hidden = true;
        errorBox.hidden = true;
        generate.textContent = "Generate Message";
        dialog.showModal();
    }

    function close() {
        dialog.close();
        leadId.value = "";
        business.textContent = "";
        message.value = "";
        result.hidden = true;
        errorBox.hidden = true;
    }

    async function handleGenerate() {
        const id = Number(leadId.value);
        if (!id) return showError("No lead was selected.");
        [generate, regenerate, copy].forEach((button) => button.disabled = true);
        generate.textContent = regenerate.textContent = "Generating...";
        errorBox.hidden = true;
        try {
            const data = await generateOutreachMessage(id, language.value, messageType.value);
            message.value = data.message;
            result.hidden = false;
            generate.textContent = "Generate Again";
        } catch (error) {
            showError(error.message);
            generate.textContent = "Generate Message";
        } finally {
            regenerate.textContent = "Regenerate";
            [generate, regenerate, copy].forEach((button) => button.disabled = false);
        }
    }

    function showError(text) {
        errorBox.textContent = text;
        errorBox.hidden = false;
    }

    async function handleCopy() {
        const text = message.value.trim();
        if (!text) return showError("There is no message to copy.");
        await copyText(text);
        copy.textContent = "Copied!";
        window.setTimeout(() => copy.textContent = "Copy Message", 2000);
    }

    function getSelectedLead() {
        const id = Number(leadId.value);

        return getLeads().find((item) => item.id === id);
    }

    function getCurrentMessage() {
        const text = message.value.trim();

        if (!text) {
            showError("Generate or write a message first.");
            return null;
        }

        return text;
    }

    function handleWhatsAppSend() {
        const lead = getSelectedLead();
        const text = getCurrentMessage();

        if (!text) return;

        if (!lead?.phone) {
            showError("This lead does not have a phone number.");
            return;
        }

        const phone = lead.phone.replace(/\D/g, "");

        if (!phone) {
            showError("This lead has an invalid phone number.");
            return;
        }

        const whatsappUrl =
            `https://wa.me/${phone}?text=${encodeURIComponent(text)}`;

        window.open(whatsappUrl, "_blank", "noopener,noreferrer");
    }

    function handleEmailSend() {
        const lead = getSelectedLead();
        const text = getCurrentMessage();

        if (!text) return;

        if (!lead?.email) {
            showError("This lead does not have an email address.");
            return;
        }

        const subject = `Website enquiry for ${lead.business_name}`;

        const emailUrl =
            `mailto:${lead.email}` +
            `?subject=${encodeURIComponent(subject)}` +
            `&body=${encodeURIComponent(text)}`;

        window.location.href = emailUrl;
    }

    document.getElementById("close-ai-dialog").addEventListener("click", close);
    generate.addEventListener("click", handleGenerate);
    regenerate.addEventListener("click", handleGenerate);
    copy.addEventListener("click", handleCopy);
    sendWhatsApp.addEventListener("click", handleWhatsAppSend);
    sendEmail.addEventListener("click", handleEmailSend);

    messageType.addEventListener("change", () => {
        message.value = "";
        result.hidden = true;
        errorBox.hidden = true;
        generate.textContent = "Generate Message";
    });

    language.addEventListener("change", () => {
        message.value = "";
        result.hidden = true;
        errorBox.hidden = true;
        generate.textContent = "Generate Message";
    });
    
    dialog.addEventListener("click", (event) => {
        if (event.target === dialog) close();
    });

    return { open };
}
