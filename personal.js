// ==========================================
// SMART FINANCE - PERSONAL FINANCE JAVASCRIPT
// ==========================================


// 1. GET HTML ELEMENTS
const transactionForm = document.getElementById("transactionForm");

const transactionType = document.getElementById("transactionType");
const transactionAmount = document.getElementById("transactionAmount");
const transactionCategory = document.getElementById("transactionCategory");
const transactionDate = document.getElementById("transactionDate");
const transactionDescription = document.getElementById("transactionDescription");

const editTransactionId = document.getElementById("editTransactionId");
const saveTransactionBtn = document.getElementById("saveTransactionBtn");
const cancelEditBtn = document.getElementById("cancelEditBtn");

const totalIncomeElement = document.getElementById("totalIncome");
const totalExpensesElement = document.getElementById("totalExpenses");
const availableBalanceElement = document.getElementById("availableBalance");

const transactionTableBody = document.getElementById("transactionTableBody");
const transactionCount = document.getElementById("transactionCount");

const searchTransaction = document.getElementById("searchTransaction");
const filterType = document.getElementById("filterType");
const filterCategory = document.getElementById("filterCategory");
const filterMonth = document.getElementById("filterMonth");

const exportTransactionsBtn = document.getElementById("exportTransactionsBtn");


// 2. STORAGE AND TRANSACTION DATA

// Personal transactions are stored separately from Business transactions.
const PERSONAL_STORAGE_KEY = "smartFinancePersonalTransactions";

let transactions = [];

try {
    const savedTransactions = JSON.parse(
        localStorage.getItem(PERSONAL_STORAGE_KEY)
    );

    transactions = Array.isArray(savedTransactions)
        ? savedTransactions
        : [];
} catch (error) {
    console.error("Unable to load personal transactions:", error);
    transactions = [];
}


// 3. SAVE TRANSACTIONS

function saveTransactions() {
    try {
        localStorage.setItem(
            PERSONAL_STORAGE_KEY,
            JSON.stringify(transactions)
        );
    } catch (error) {
        alert("Unable to save records. Browser storage may be full.");
        console.error(error);
    }
}


// 4. CURRENCY FORMAT

function formatCurrency(amount) {
    return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 2
    }).format(amount);
}


// 5. SET TODAY'S DATE

function getTodayDate() {
    const today = new Date();

    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, "0");
    const day = String(today.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}

transactionDate.value = getTodayDate();


// 6. UPDATE FINANCIAL SUMMARY

function updateSummary() {

    let totalIncome = 0;
    let totalExpenses = 0;

    transactions.forEach(function (transaction) {

        const amount = Number(transaction.amount);

        if (transaction.type === "Income") {
            totalIncome += amount;
        }

        if (transaction.type === "Expense") {
            totalExpenses += amount;
        }

    });

    const balance = totalIncome - totalExpenses;

    totalIncomeElement.textContent = formatCurrency(totalIncome);
    totalExpensesElement.textContent = formatCurrency(totalExpenses);
    availableBalanceElement.textContent = formatCurrency(balance);

    availableBalanceElement.classList.remove(
        "pf-positive",
        "pf-negative"
    );

    availableBalanceElement.classList.add(
        balance >= 0 ? "pf-positive" : "pf-negative"
    );
}


// 7. DISPLAY TRANSACTION HISTORY

function displayTransactions() {

    transactionTableBody.replaceChildren();

    // Apply search and filter conditions.
    const searchText = searchTransaction.value.trim().toLowerCase();
    const selectedType = filterType.value;
    const selectedCategory = filterCategory.value;
    const selectedMonth = filterMonth.value;

    const filteredTransactions = transactions
        .filter(function (transaction) {

            const matchesSearch =
                (transaction.description || "").toLowerCase().includes(searchText) ||
                transaction.category.toLowerCase().includes(searchText);

            const matchesType =
                selectedType === "All" ||
                transaction.type === selectedType;

            const matchesCategory =
                selectedCategory === "All" ||
                transaction.category === selectedCategory;

            const matchesMonth =
                selectedMonth === "" ||
                transaction.date.startsWith(selectedMonth);

            return (
                matchesSearch &&
                matchesType &&
                matchesCategory &&
                matchesMonth
            );

        })
        .sort(function (a, b) {
            return b.date.localeCompare(a.date);
        });


    if (filteredTransactions.length === 0) {

        const emptyRow = document.createElement("tr");
        const emptyCell = document.createElement("td");

        emptyCell.colSpan = 6;
        emptyCell.className = "text-center text-secondary py-4";

        emptyCell.textContent = transactions.length === 0
            ? "No transactions added yet."
            : "No transactions match your search or filters.";

        emptyRow.appendChild(emptyCell);
        transactionTableBody.appendChild(emptyRow);

    } else {

        filteredTransactions.forEach(function (transaction) {

            const row = document.createElement("tr");

            // Date
            const dateCell = document.createElement("td");
            dateCell.textContent = new Date(
                transaction.date + "T00:00:00"
            ).toLocaleDateString("en-IN");

            // Description
            const descriptionCell = document.createElement("td");
            descriptionCell.textContent =
                transaction.description || "-";

            // Category
            const categoryCell = document.createElement("td");
            categoryCell.textContent = transaction.category;

            // Type
            const typeCell = document.createElement("td");
            const typeBadge = document.createElement("span");

            typeBadge.className = transaction.type === "Income"
                ? "badge bg-success-subtle text-success"
                : "badge bg-danger-subtle text-danger";

            typeBadge.textContent = transaction.type;
            typeCell.appendChild(typeBadge);

            // Amount
            const amountCell = document.createElement("td");

            amountCell.textContent =
                (transaction.type === "Income" ? "+" : "-") +
                formatCurrency(Number(transaction.amount));

            amountCell.className = transaction.type === "Income"
                ? "pf-positive"
                : "pf-negative";

            // Actions
            const actionCell = document.createElement("td");

            const editButton = document.createElement("button");
            editButton.type = "button";
            editButton.className = "btn btn-sm btn-outline-primary me-1";
            editButton.textContent = "Edit";
            editButton.dataset.action = "edit";
            editButton.dataset.id = transaction.id;
            editButton.setAttribute("aria-label", "Edit transaction");

            const deleteButton = document.createElement("button");
            deleteButton.type = "button";
            deleteButton.className = "btn btn-sm btn-outline-danger";
            deleteButton.textContent = "Delete";
            deleteButton.dataset.action = "delete";
            deleteButton.dataset.id = transaction.id;
            deleteButton.setAttribute("aria-label", "Delete transaction");

            actionCell.append(editButton, deleteButton);

            row.append(
                dateCell,
                descriptionCell,
                categoryCell,
                typeCell,
                amountCell,
                actionCell
            );

            transactionTableBody.appendChild(row);

        });

    }

    transactionCount.textContent =
        filteredTransactions.length +
        (filteredTransactions.length === 1
            ? " transaction"
            : " transactions");

}


// 8. ADD OR UPDATE TRANSACTION

transactionForm.addEventListener("submit", function (event) {

    event.preventDefault();

    const type = transactionType.value;
    const amount = Number(transactionAmount.value);
    const category = transactionCategory.value;
    const date = transactionDate.value;
    const description = transactionDescription.value.trim();

    // Validate the form.
    if (!type || !category || !date || !Number.isFinite(amount) || amount <= 0) {
        alert("Please enter valid transaction details.");
        return;
    }

    if (date > getTodayDate()) {
        alert("Transaction date cannot be in the future.");
        return;
    }

    // Editing an existing transaction.
    if (editTransactionId.value !== "") {

        const transaction = transactions.find(function (item) {
            return item.id === editTransactionId.value;
        });

        if (!transaction) {
            alert("Transaction could not be found.");
            resetForm();
            return;
        }

        transaction.type = type;
        transaction.amount = amount;
        transaction.category = category;
        transaction.date = date;
        transaction.description = description;

        alert("Transaction updated successfully!");

    } else {

        // Creating a new transaction.
        const newTransaction = {
            id: Date.now().toString() + Math.random().toString(36).slice(2, 7),
            type: type,
            amount: amount,
            category: category,
            date: date,
            description: description
        };

        transactions.push(newTransaction);

        alert("Transaction added successfully!");

    }

    saveTransactions();
    resetForm();
    updateDashboard();

});


// 9. EDIT AND DELETE TRANSACTIONS

transactionTableBody.addEventListener("click", function (event) {

    const button = event.target.closest("button[data-action]");

    if (!button) {
        return;
    }

    const transactionId = button.dataset.id;
    const action = button.dataset.action;

    const transaction = transactions.find(function (item) {
        return item.id === transactionId;
    });

    if (!transaction) {
        return;
    }

    // EDIT
    if (action === "edit") {

        transactionType.value = transaction.type;
        transactionAmount.value = transaction.amount;
        transactionCategory.value = transaction.category;
        transactionDate.value = transaction.date;
        transactionDescription.value = transaction.description;

        editTransactionId.value = transaction.id;

        saveTransactionBtn.innerHTML =
            '<i class="bi bi-check-lg me-1"></i> Update Transaction';

        cancelEditBtn.hidden = false;

        transactionForm.scrollIntoView({
            behavior: "smooth",
            block: "center"
        });

    }

    // DELETE
    if (action === "delete") {

        const confirmDelete = confirm(
            "Are you sure you want to delete this transaction?"
        );

        if (confirmDelete) {

            transactions = transactions.filter(function (item) {
                return item.id !== transactionId;
            });

            saveTransactions();

            if (editTransactionId.value === transactionId) {
                resetForm();
            }

            updateDashboard();

        }

    }

});


// 10. RESET FORM

function resetForm() {

    transactionForm.reset();

    editTransactionId.value = "";

    transactionDate.value = getTodayDate();

    saveTransactionBtn.innerHTML =
        '<i class="bi bi-plus-lg me-1"></i> Add Transaction';

    cancelEditBtn.hidden = true;

}

cancelEditBtn.addEventListener("click", resetForm);


// 11. SEARCH AND FILTER

searchTransaction.addEventListener("input", displayTransactions);

filterType.addEventListener("change", displayTransactions);

filterCategory.addEventListener("change", displayTransactions);

filterMonth.addEventListener("change", displayTransactions);


// 12. EXPENSE CATEGORY PIE CHART

let expenseChart = null;

function updateExpenseChart() {

    const categoryTotals = {};

    transactions.forEach(function (transaction) {

        if (transaction.type === "Expense") {

            const category = transaction.category;

            categoryTotals[category] =
                (categoryTotals[category] || 0) +
                Number(transaction.amount);

        }

    });

    const labels = Object.keys(categoryTotals);
    const values = Object.values(categoryTotals);

    const chartCanvas = document.getElementById("expenseCategoryChart");

    if (typeof Chart === "undefined" || !chartCanvas) {
        return;
    }

    if (expenseChart) {
        expenseChart.destroy();
    }

    expenseChart = new Chart(chartCanvas, {

        type: "pie",

        data: {
            labels: labels.length ? labels : ["No expenses yet"],

            datasets: [{
                data: values.length ? values : [1],
                backgroundColor: labels.length
                    ? [
                        "#08734f",
                        "#d5a94e",
                        "#5b8def",
                        "#e47767",
                        "#8c73b8",
                        "#54a6a0",
                        "#b4a16b",
                        "#e49bb1",
                        "#82949a"
                    ]
                    : ["#e5e9e7"],

                borderWidth: 2,
                borderColor: "#ffffff"
            }]
        },

        options: {
            responsive: true,
            maintainAspectRatio: false,

            plugins: {
                legend: {
                    position: "bottom"
                },

                tooltip: {
                    callbacks: {
                        label: function (context) {

                            if (labels.length === 0) {
                                return "No expenses recorded";
                            }

                            return context.label + ": " +
                                formatCurrency(context.raw);

                        }
                    }
                }
            }

        }

    });

}


// 13. MONTHLY INCOME VS EXPENSE CHART

let monthlyChart = null;

function updateMonthlyChart() {

    const monthlyData = {};

    const today = new Date();

    // Prepare the last six months.
    for (let i = 5; i >= 0; i--) {

        const monthDate = new Date(
            today.getFullYear(),
            today.getMonth() - i,
            1
        );

        const key =
            monthDate.getFullYear() + "-" +
            String(monthDate.getMonth() + 1).padStart(2, "0");

        const label = monthDate.toLocaleDateString("en-IN", {
            month: "short",
            year: "2-digit"
        });

        monthlyData[key] = {
            label: label,
            income: 0,
            expenses: 0
        };

    }

    transactions.forEach(function (transaction) {

        const monthKey = transaction.date.slice(0, 7);

        if (monthlyData[monthKey]) {

            if (transaction.type === "Income") {
                monthlyData[monthKey].income += Number(transaction.amount);
            }

            if (transaction.type === "Expense") {
                monthlyData[monthKey].expenses += Number(transaction.amount);
            }

        }

    });

    const months = Object.values(monthlyData);

    const chartCanvas = document.getElementById("monthlyFinanceChart");

    if (typeof Chart === "undefined" || !chartCanvas) {
        return;
    }

    if (monthlyChart) {
        monthlyChart.destroy();
    }

    monthlyChart = new Chart(chartCanvas, {

        type: "bar",

        data: {
            labels: months.map(function (month) {
                return month.label;
            }),

            datasets: [
                {
                    label: "Income",
                    data: months.map(function (month) {
                        return month.income;
                    }),
                    backgroundColor: "#16834e",
                    borderRadius: 5
                },

                {
                    label: "Expenses",
                    data: months.map(function (month) {
                        return month.expenses;
                    }),
                    backgroundColor: "#e47767",
                    borderRadius: 5
                }
            ]
        },

        options: {
            responsive: true,
            maintainAspectRatio: false,

            scales: {
                y: {
                    beginAtZero: true,
                    ticks: {
                        callback: function (value) {
                            return "₹" + value;
                        }
                    }
                }
            },

            plugins: {
                tooltip: {
                    callbacks: {
                        label: function (context) {
                            return context.dataset.label + ": " +
                                formatCurrency(context.raw);
                        }
                    }
                }
            }

        }

    });

}


// 14. EXPORT TRANSACTIONS AS CSV

exportTransactionsBtn.addEventListener("click", function () {

    if (transactions.length === 0) {
        alert("There are no transactions to export.");
        return;
    }

    function escapeCSV(value) {
        let text = String(value ?? "");

        // Prevent spreadsheet formula execution.
        if (/^[\s]*[=+\-@]/.test(text)) {
            text = "'" + text;
        }

        return '"' + text.replace(/"/g, '""') + '"';
    }

    const headers = [
        "Date",
        "Description",
        "Category",
        "Type",
        "Amount"
    ];

    const rows = transactions
        .slice()
        .sort(function (a, b) {
            return a.date.localeCompare(b.date);
        })
        .map(function (transaction) {

            return [
                transaction.date,
                transaction.description || "",
                transaction.category,
                transaction.type,
                transaction.amount
            ].map(escapeCSV).join(",");

        });

    const csvContent = [
        headers.map(escapeCSV).join(","),
        ...rows
    ].join("\r\n");

    const file = new Blob(
        ["\uFEFF" + csvContent],
        { type: "text/csv;charset=utf-8;" }
    );

    const downloadURL = URL.createObjectURL(file);

    const link = document.createElement("a");

    link.href = downloadURL;
    link.download = "personal-finance-transactions.csv";

    document.body.appendChild(link);
    link.click();
    link.remove();

    URL.revokeObjectURL(downloadURL);

});


// 15. UPDATE COMPLETE DASHBOARD

function updateDashboard() {

    updateSummary();

    displayTransactions();

    updateExpenseChart();

    updateMonthlyChart();

}


// 16. INITIALIZE DASHBOARD

updateDashboard();

