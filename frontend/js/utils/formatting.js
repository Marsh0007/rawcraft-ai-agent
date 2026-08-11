export const emptyToNull = (value) => value.trim() || null;

export const statusClass = (status) =>
    `status-${status.toLowerCase().replaceAll(" ", "-")}`;

export function normalizeWebsiteUrl(website) {
    if (!website) return "";
    return /^https?:\/\//i.test(website) ? website : `https://${website}`;
}

export function formatDate(value) {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "Unknown date";
    return new Intl.DateTimeFormat(undefined, {
        dateStyle: "medium",
        timeStyle: "short",
    }).format(date);
}

export async function getErrorMessage(response) {
    try {
        const data = await response.json();
        if (typeof data.detail === "string") return data.detail;
    } catch {
        // The fallback below handles non-JSON server errors.
    }
    return "Something went wrong. Please try again.";
}

export async function copyText(text) {
    try {
        await navigator.clipboard.writeText(text);
    } catch {
        const area = document.createElement("textarea");
        area.value = text;
        area.style.position = "fixed";
        area.style.opacity = "0";
        document.body.appendChild(area);
        area.select();
        document.execCommand("copy");
        area.remove();
    }
}
