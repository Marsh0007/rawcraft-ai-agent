import { getErrorMessage } from "../utils/formatting.js";

const API_URL = "http://127.0.0.1:8000/api/leads";

async function request(url = "", options = {}) {
    const response = await fetch(`${API_URL}${url}`, options);
    if (!response.ok) throw new Error(await getErrorMessage(response));
    return response.status === 204 ? null : response.json();
}

export const getLeads = () => request();

export const createLead = (lead) => request("", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(lead),
});

export const updateLead = (id, lead) => request(`/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(lead),
});

export const deleteLead = (id) => request(`/${id}`, {
    method: "DELETE",
});

export const previewLeadImport = (file) => {
    const formData = new FormData();
    formData.append("file", file);

    return request("/import/preview", {
        method: "POST",
        body: formData,
    });
};

export const confirmLeadImport = (leads) => request("/import/confirm", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ leads }),
});