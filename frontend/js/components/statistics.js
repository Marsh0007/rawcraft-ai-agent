const counters = {
    total: document.getElementById("total-leads"),
    New: document.getElementById("new-leads"),
    Contacted: document.getElementById("contacted-leads"),
    Replied: document.getElementById("replied-leads"),
    Interested: document.getElementById("interested-leads"),
};

export function updateStatistics(leads) {
    counters.total.textContent = leads.length;

    for (const status of [
        "New",
        "Contacted",
        "Replied",
        "Interested",
    ]) {
        counters[status].textContent =
            leads.filter((lead) => lead.status === status).length;
    }
}