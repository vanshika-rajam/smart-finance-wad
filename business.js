
// ==========================================
// SMART FINANCE - BUSINESS FINANCE JAVASCRIPT
// ==========================================

const API_URL = "http://localhost:3000/api/business-transactions";
const userId = localStorage.getItem("user_id");

let businessTransactions = [];
let expenseChart = null;
let monthlyChart = null;

// HTML ELEMENTS
const businessTransactionForm = document.getElementById("businessTransactionForm");
const businessTransactionType = document.getElementById("businessTransactionType");
const businessAmount = document.getElementById("businessAmount");
const businessCategory = document.getElementById("businessCategory");
const businessDate = document.getElementById("businessDate");
const businessDescription = document.getElementById("businessDescription");

const editBusinessTransactionId = document.getElementById("editBusinessTransactionId");
const saveBusinessTransactionBtn = document.getElementById("saveBusinessTransactionBtn");
const cancelBusinessEditBtn = document.getElementById("cancelBusinessEditBtn");

const businessTransactionTableBody = document.getElementById("businessTransactionTableBody");
const businessTransactionCount = document.getElementById("businessTransactionCount");

const searchBusinessTransaction = document.getElementById("searchBusinessTransaction");
const filterBusinessType = document.getElementById("filterBusinessType");
const filterBusinessCategory = document.getElementById("filterBusinessCategory");
const filterBusinessMonth = document.getElementById("filterBusinessMonth");

const exportBusinessTransactionsBtn = document.getElementById("exportBusinessTransactionsBtn");

// LOAD TRANSACTIONS
async function loadBusinessTransactions() {
    if (!userId) {
        alert("Please login first!");
        window.location.href = "login.html";
        return;
    }

    try {
        const response = await fetch(
            `${API_URL}?user_id=${encodeURIComponent(userId)}`
        );

        if (!response.ok) {
            throw new Error("Unable to load business transactions.");
        }

        businessTransactions = await response.json();
        updateBusinessDashboard();

    } catch (error) {
        console.error(error);
        alert(error.message);
    }
}

// SUMMARY CALCULATIONS
function updateBusinessSummary() {
    let sales = 0;
    let purchases = 0;
    let expenses = 0;

    businessTransactions.forEach(transaction => {
        const amount = Number(transaction.amount);

        if (transaction.type === "Sale") sales += amount;
        else if (transaction.type === "Purchase") purchases += amount;
        else expenses += amount;
    });

    const profit = sales - purchases - expenses;

    document.getElementById("totalSales").textContent = `₹${sales.toFixed(2)}`;
    document.getElementById("totalPurchases").textContent = `₹${purchases.toFixed(2)}`;
    document.getElementById("totalBusinessExpenses").textContent = `₹${expenses.toFixed(2)}`;
    document.getElementById("netProfit").textContent = `₹${profit.toFixed(2)}`;

    document.getElementById("netProfit").className =
        profit >= 0 ? "bf-amount bf-positive" : "bf-amount bf-negative";
}

// DISPLAY TRANSACTIONS
function displayBusinessTransactions() {
    const search = searchBusinessTransaction.value.toLowerCase();
    const typeFilter = filterBusinessType.value;
    const categoryFilter = filterBusinessCategory.value;
    const monthFilter = filterBusinessMonth.value;

    const filtered = businessTransactions.filter(transaction => {
        const matchesSearch =
            (transaction.description || "").toLowerCase().includes(search) ||
            (transaction.category || "").toLowerCase().includes(search);

        const matchesType =
            typeFilter === "All" || transaction.type === typeFilter;

        const matchesCategory =
            categoryFilter === "All" || transaction.category === categoryFilter;

        const matchesMonth =
            !monthFilter || transaction.date.startsWith(monthFilter);

        return matchesSearch && matchesType && matchesCategory && matchesMonth;
    });

    businessTransactionTableBody.innerHTML = "";

    if (filtered.length === 0) {
        businessTransactionTableBody.innerHTML = `
            <tr>
                <td colspan="6" class="text-center text-secondary py-4">
                    No business transactions found.
                </td>
            </tr>`;
    }

    filtered.forEach(transaction => {
        const row = document.createElement("tr");

        const safe = value => String(value ?? "").replace(/[&<>"']/g, char => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        })[char]);

        row.innerHTML = `
            <td>${safe(transaction.date)}</td>
            <td>${safe(transaction.description || "-")}</td>
            <td>${safe(transaction.category || "-")}</td>
            <td>${safe(transaction.type)}</td>
            <td>₹${Number(transaction.amount).toFixed(2)}</td>
            <td>
                <button class="btn btn-sm btn-outline-primary me-1"
                    data-action="edit" data-id="${safe(transaction.id)}">
                    Edit
                </button>
                <button class="btn btn-sm btn-outline-danger"
                    data-action="delete" data-id="${safe(transaction.id)}">
                    Delete
                </button>
            </td>`;

        businessTransactionTableBody.appendChild(row);
    });

    businessTransactionCount.textContent =
        `${filtered.length} transactions`;
}

// CHARTS
function updateBusinessCharts() {
    const expenseData = {};

    businessTransactions.forEach(transaction => {
        if (transaction.type === "Operating Expense" ||
            transaction.type === "Worker Payment" ||
            transaction.type === "Purchase") {

            expenseData[transaction.category] =
                (expenseData[transaction.category] || 0) +
                Number(transaction.amount);
        }
    });

    if (expenseChart) expenseChart.destroy();

    expenseChart = new Chart(
        document.getElementById("businessExpenseChart"),
        {
            type: "doughnut",
            data: {
                labels: Object.keys(expenseData),
                datasets: [{
                    data: Object.values(expenseData)
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false
            }
        }
    );

    const monthlyData = {};

    businessTransactions.forEach(transaction => {
        const month = transaction.date.substring(0, 7);

        if (!monthlyData[month]) {
            monthlyData[month] = { sales: 0, costs: 0 };
        }

        if (transaction.type === "Sale") {
            monthlyData[month].sales += Number(transaction.amount);
        } else {
            monthlyData[month].costs += Number(transaction.amount);
        }
    });

    const months = Object.keys(monthlyData).sort();

    if (monthlyChart) monthlyChart.destroy();

    monthlyChart = new Chart(
        document.getElementById("businessMonthlyChart"),
        {
            type: "bar",
            data: {
                labels: months,
                datasets: [
                    {
                        label: "Sales",
                        data: months.map(m => monthlyData[m].sales)
                    },
                    {
                        label: "Net Profit",
                        data: months.map(m =>
                            monthlyData[m].sales - monthlyData[m].costs
                        )
                    }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false
            }
        }
    );
}

// UPDATE DASHBOARD
function updateBusinessDashboard() {
    updateBusinessSummary();
    displayBusinessTransactions();
    updateBusinessCharts();
}

// ADD / EDIT TRANSACTION
businessTransactionForm.addEventListener("submit", async function(event) {
    event.preventDefault();

    const type = businessTransactionType.value;
    const amount = Number(businessAmount.value);
    const category = businessCategory.value;
    const date = businessDate.value;
    const description = businessDescription.value.trim();

    if (!type || !category || !date || !Number.isFinite(amount) || amount <= 0) {
        alert("Please enter valid transaction details.");
        return;
    }

    const today = new Date();
    const todayString = [
        today.getFullYear(),
        String(today.getMonth() + 1).padStart(2, "0"),
        String(today.getDate()).padStart(2, "0")
    ].join("-");

    if (date > todayString) {
        alert("Transaction date cannot be in the future.");
        return;
    }

    const data = {
        user_id: userId,
        type,
        amount,
        category,
        date,
        description
    };

    try {
        const isEditing = editBusinessTransactionId.value !== "";

        const response = await fetch(
            isEditing
                ? `${API_URL}/${editBusinessTransactionId.value}`
                : API_URL,
            {
                method: isEditing ? "PUT" : "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(data)
            }
        );

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.message || "Unable to save transaction.");
        }

        alert(result.message);
        resetBusinessForm();
        await loadBusinessTransactions();

    } catch (error) {
        console.error(error);
        alert(error.message);
    }
});

// EDIT / DELETE
businessTransactionTableBody.addEventListener("click", async function(event) {
    const button = event.target.closest("button[data-action]");
    if (!button) return;

    const id = button.dataset.id;

    const transaction = businessTransactions.find(
        item => String(item.id) === String(id)
    );

    if (!transaction) return;

    if (button.dataset.action === "edit") {
        businessTransactionType.value = transaction.type;
        businessAmount.value = transaction.amount;
        businessCategory.value = transaction.category;
        businessDate.value = transaction.date;
        businessDescription.value = transaction.description || "";

        editBusinessTransactionId.value = transaction.id;
        saveBusinessTransactionBtn.innerHTML =
            '<i class="bi bi-check-lg me-1"></i> Update Transaction';

        cancelBusinessEditBtn.hidden = false;

        businessTransactionForm.scrollIntoView({
            behavior: "smooth",
            block: "center"
        });
    }

    if (button.dataset.action === "delete") {
        if (!confirm("Are you sure you want to delete this transaction?")) return;

        try {
            const response = await fetch(`${API_URL}/${id}`, {
                method: "DELETE",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ user_id: userId })
            });

            const result = await response.json();

            if (!response.ok) {
                throw new Error(result.message || "Delete failed.");
            }

            alert(result.message);
            resetBusinessForm();
            await loadBusinessTransactions();

        } catch (error) {
            console.error(error);
            alert(error.message);
        }
    }
});

// RESET FORM
function resetBusinessForm() {
    businessTransactionForm.reset();
    editBusinessTransactionId.value = "";
    saveBusinessTransactionBtn.innerHTML =
        '<i class="bi bi-plus-lg me-1"></i> Add Transaction';
    cancelBusinessEditBtn.hidden = true;
}

cancelBusinessEditBtn.addEventListener("click", resetBusinessForm);

// FILTER EVENTS
searchBusinessTransaction.addEventListener("input", displayBusinessTransactions);
filterBusinessType.addEventListener("change", displayBusinessTransactions);
filterBusinessCategory.addEventListener("change", displayBusinessTransactions);
filterBusinessMonth.addEventListener("change", displayBusinessTransactions);

// CSV EXPORT
exportBusinessTransactionsBtn.addEventListener("click", function() {
    if (businessTransactions.length === 0) {
        alert("No transactions available to export.");
        return;
    }

    const rows = [
        ["Date", "Description", "Category", "Type", "Amount"],
        ...businessTransactions.map(t => [
            t.date, t.description || "", t.category, t.type, t.amount
        ])
    ];

    const csv = rows.map(row =>
        row.map(value =>
            `"${String(value ?? "").replace(/"/g, '""')}"`
        ).join(",")
    ).join("\n");

    const blob = new Blob(["\uFEFF" + csv], {
        type: "text/csv;charset=utf-8;"
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "business-transactions.csv";
    link.click();

    URL.revokeObjectURL(url);
});

// START
loadBusinessTransactions();
