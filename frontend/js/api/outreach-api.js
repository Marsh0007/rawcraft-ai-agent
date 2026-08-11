import { getErrorMessage } from "../utils/formatting.js";

const API_URL = "http://127.0.0.1:8000/api/ai";

async function request(path, options = {}) {
    const response = await fetch(`${API_URL}${path}`, options);
    if (!response.ok) throw new Error(await getErrorMessage(response));
    return response.json();
}

export const generateOutreachMessage = (
    leadId,
    language,
    messageType
) => request(
    `/leads/${leadId}/outreach`,
    {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
        },
        body: JSON.stringify({
            language,
            message_type: messageType,
        }),
    }
);

export const getOutreachHistory = (leadId) =>
    request(`/leads/${leadId}/history`);

export const updateOutreachStatus = (
    outreachId,
    status,
    channel = null
) =>
    request(
        `/outreach/${outreachId}/status`,
        {
            method: "PATCH",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify({
                status,
                channel,
            }),
        }
    );