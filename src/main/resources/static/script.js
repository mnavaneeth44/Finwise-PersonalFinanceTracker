
// =====================================
// FINWISE PERSONAL FINANCE TRACKER
// COMPLETE UPDATED JAVASCRIPT
// =====================================

// API URLs
// Relative URLs work both locally and on Render.
const apiUrl = "/transactions";
const phonePeUploadUrl = "/phonepe/import";
const aiChatUrl = "/ai/chat";
const monthlyAnalysisUrl = "/analysis/monthly";

let transactions = [];
let editingId = null;

// Chart instances
let incomeExpenseChart = null;
let categoryExpenseChart = null;
let savingsTrendChart = null;

// Status colours
const statusColors = {
    error: "#A4533F",
    info: "#344E41",
    success: "#588157"
};

const addButtonLabel = "+ Add Transaction";
const updateButtonLabel = "💾 Update Transaction";
const importButtonLabel = "Upload & Import";

// =====================================
// HELPER FUNCTIONS
// =====================================

function getElement(id) {
    return document.getElementById(id);
}

function formatRupees(amount) {
    return "₹" + Number(amount || 0).toLocaleString("en-IN", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });
}

async function readResponse(response) {
    const text = await response.text();

    if (!text) return null;

    try {
        return JSON.parse(text);
    } catch {
        return text;
    }
}

function getErrorMessage(result, fallback) {
    if (typeof result === "string" && result.trim()) {
        return result;
    }

    return result?.message || result?.response || fallback;
}

// =====================================
// SINGLE PAGE NAVIGATION
// =====================================

const navLinks = document.querySelectorAll(".nav-link");
const viewPanels = document.querySelectorAll(".view-panel");

const sidebar = getElement("sidebar");
const menuToggle = getElement("menuToggle");
const scrim = getElement("scrim");
const mainContent = document.querySelector(".main");

function closeMobileMenu() {
    sidebar?.classList.remove("open");
    scrim?.classList.remove("show");

    menuToggle?.setAttribute("aria-expanded", "false");
    menuToggle?.setAttribute("aria-label", "Open navigation");
}

function openMobileMenu() {
    sidebar?.classList.add("open");
    scrim?.classList.add("show");

    menuToggle?.setAttribute("aria-expanded", "true");
    menuToggle?.setAttribute("aria-label", "Close navigation");
}

function showView(viewName, updateHash = true) {
    const selectedView = document.querySelector(
        `.view-panel[data-view="${viewName}"]`
    );

    if (!selectedView) return;

    viewPanels.forEach(panel => {
        panel.classList.toggle("active", panel === selectedView);
    });

    navLinks.forEach(link => {
        const active = link.dataset.viewTarget === viewName;

        link.classList.toggle("active", active);

        if (active) {
            link.setAttribute("aria-current", "page");
        } else {
            link.removeAttribute("aria-current");
        }
    });

    closeMobileMenu();

    if (mainContent) {
        mainContent.scrollTop = 0;
    }

    if (updateHash) {
        history.replaceState(null, "", `#${viewName}`);
    }

    if (viewName === "analysis") {
        requestAnimationFrame(() => {
            incomeExpenseChart?.resize();
            categoryExpenseChart?.resize();
            savingsTrendChart?.resize();
        });
    }
}

navLinks.forEach(link => {
    link.addEventListener("click", event => {
        event.preventDefault();
        showView(link.dataset.viewTarget);
    });
});

document.querySelectorAll("[data-open-view]").forEach(button => {
    button.addEventListener("click", () => {
        showView(button.dataset.openView);
    });
});

menuToggle?.addEventListener("click", () => {
    if (sidebar?.classList.contains("open")) {
        closeMobileMenu();
    } else {
        openMobileMenu();
    }
});

scrim?.addEventListener("click", closeMobileMenu);

function initializeNavigation() {
    const hash = window.location.hash.replace("#", "");

    const validView = document.querySelector(
        `.view-panel[data-view="${hash}"]`
    );

    showView(validView ? hash : "overview", false);
}

initializeNavigation();

// =====================================
// LOAD ALL TRANSACTIONS
// =====================================

async function loadTransactions() {
    try {
        const response = await fetch(apiUrl, {
            method: "GET",
            headers: {
                "Accept": "application/json"
            },
            cache: "no-store"
        });

        const result = await readResponse(response);

        if (!response.ok) {
            throw new Error(
                getErrorMessage(result, "Unable to load transactions")
            );
        }

        if (!Array.isArray(result)) {
            throw new Error("Unexpected transaction response from server");
        }

        transactions = result;

        displayTransactions(transactions);
        updateDashboard();

    } catch (error) {
        console.error("Transaction loading error:", error);
    }
}

// =====================================
// DISPLAY TRANSACTION TABLE
// =====================================

function displayTransactions(data) {
    const table = getElement("transactionTable");

    if (!table) return;

    table.innerHTML = "";

    if (!data || data.length === 0) {
        const row = document.createElement("tr");
        const cell = document.createElement("td");

        cell.colSpan = 7;
        cell.textContent = "No transactions found.";
        cell.style.textAlign = "center";

        row.appendChild(cell);
        table.appendChild(row);

        return;
    }

    data.forEach(transaction => {
        const row = document.createElement("tr");

        const values = [
            transaction.transactionId,
            transaction.title,
            formatRupees(transaction.amount),
            transaction.type,
            transaction.category,
            transaction.transactionDate
        ];

        values.forEach((value, index) => {
            const cell = document.createElement("td");

            cell.textContent = value ?? "";

            if (index === 3) {
                cell.className =
                    String(transaction.type).toLowerCase() === "income"
                        ? "income-text"
                        : "expense-text";
            }

            row.appendChild(cell);
        });

        const actionCell = document.createElement("td");

        const editButton = document.createElement("button");
        editButton.className = "edit-btn";
        editButton.textContent = "✏️";
        editButton.type = "button";
        editButton.setAttribute("aria-label", "Edit transaction");

        editButton.addEventListener("click", () => {
            editTransaction(transaction.transactionId);
        });

        const deleteButton = document.createElement("button");
        deleteButton.className = "delete-btn";
        deleteButton.textContent = "🗑️";
        deleteButton.type = "button";
        deleteButton.setAttribute("aria-label", "Delete transaction");

        deleteButton.addEventListener("click", () => {
            deleteTransaction(transaction.transactionId);
        });

        actionCell.appendChild(editButton);
        actionCell.appendChild(deleteButton);

        row.appendChild(actionCell);
        table.appendChild(row);
    });
}

// =====================================
// DASHBOARD
// =====================================

function updateDashboard() {
    let income = 0;
    let expense = 0;

    transactions.forEach(transaction => {
        const type = (transaction.type || "").trim().toLowerCase();
        const amount = Number(transaction.amount || 0);

        if (type === "income") {
            income += amount;
        } else if (type === "expense") {
            expense += amount;
        }
    });

    if (getElement("income")) {
        getElement("income").textContent = formatRupees(income);
    }

    if (getElement("expense")) {
        getElement("expense").textContent = formatRupees(expense);
    }

    if (getElement("balance")) {
        getElement("balance").textContent =
            formatRupees(income - expense);
    }
}

// =====================================
// ADD / UPDATE TRANSACTION
// =====================================

const transactionForm = getElement("transactionForm");

transactionForm?.addEventListener("submit", async function (event) {
    event.preventDefault();

    const transaction = {
        title: getElement("title").value.trim(),
        amount: Number(getElement("amount").value),
        type: getElement("type").value,
        category: getElement("category").value,
        transactionDate: getElement("transactionDate").value
    };

    if (!transaction.title || !transaction.transactionDate ||
        !Number.isFinite(transaction.amount) || transaction.amount <= 0) {
        alert("Please enter valid transaction details.");
        return;
    }

    const isEditing = editingId !== null;

    const url = isEditing
        ? `${apiUrl}/${encodeURIComponent(editingId)}`
        : apiUrl;

    const submitButton = transactionForm.querySelector(
        "button[type='submit']"
    );

    if (submitButton) submitButton.disabled = true;

    try {
        const response = await fetch(url, {
            method: isEditing ? "PUT" : "POST",
            headers: {
                "Content-Type": "application/json",
                "Accept": "application/json"
            },
            body: JSON.stringify(transaction)
        });

        const result = await readResponse(response);

        if (!response.ok) {
            throw new Error(
                getErrorMessage(result, "Unable to save transaction")
            );
        }

        editingId = null;
        transactionForm.reset();

        if (submitButton) {
            submitButton.textContent = addButtonLabel;
        }

        await loadTransactions();
        await loadMonthlyAnalysis();

        showView("transactions");

        alert(
            isEditing
                ? "Transaction updated successfully."
                : "Transaction added successfully."
        );

    } catch (error) {
        console.error("Save transaction error:", error);
        alert(error.message);

    } finally {
        if (submitButton) submitButton.disabled = false;
    }
});

// =====================================
// EDIT TRANSACTION
// =====================================

function editTransaction(id) {
    const transaction = transactions.find(
        item => String(item.transactionId) === String(id)
    );

    if (!transaction) {
        alert("Transaction not found.");
        return;
    }

    getElement("title").value = transaction.title ?? "";
    getElement("amount").value = transaction.amount ?? "";
    getElement("type").value = transaction.type ?? "";
    getElement("category").value = transaction.category ?? "";

    getElement("transactionDate").value =
        transaction.transactionDate ?? "";

    editingId = id;

    const submitButton = transactionForm.querySelector(
        "button[type='submit']"
    );

    if (submitButton) {
        submitButton.textContent = updateButtonLabel;
    }

    showView("add");

    transactionForm.scrollIntoView({
        behavior: "smooth",
        block: "start"
    });
}

// =====================================
// DELETE TRANSACTION
// =====================================

async function deleteTransaction(id) {
    if (!confirm("Are you sure you want to delete this transaction?")) {
        return;
    }

    try {
        const response = await fetch(
            `${apiUrl}/${encodeURIComponent(id)}`,
            {
                method: "DELETE"
            }
        );

        const result = await readResponse(response);

        if (!response.ok) {
            throw new Error(
                getErrorMessage(result, "Unable to delete transaction")
            );
        }

        await loadTransactions();
        await loadMonthlyAnalysis();

        alert("Transaction deleted successfully.");

    } catch (error) {
        console.error("Delete transaction error:", error);
        alert(error.message);
    }
}

// =====================================
// SEARCH TRANSACTIONS
// =====================================

getElement("search")?.addEventListener("input", function () {
    const keyword = this.value.trim().toLowerCase();

    if (!keyword) {
        displayTransactions(transactions);
        return;
    }

    const filtered = transactions.filter(transaction => {
        return (
            String(transaction.transactionId).includes(keyword) ||
            String(transaction.title || "").toLowerCase().includes(keyword) ||
            String(transaction.amount).includes(keyword) ||
            String(transaction.type || "").toLowerCase().includes(keyword) ||
            String(transaction.category || "").toLowerCase().includes(keyword) ||
            String(transaction.transactionDate || "").toLowerCase().includes(keyword)
        );
    });

    displayTransactions(filtered);
});

// =====================================
// PHONEPE CSV IMPORT
// =====================================

const phonePeFile = getElement("phonePeFile");
const uploadPhonePeBtn = getElement("uploadPhonePeBtn");
const uploadStatus = getElement("uploadStatus");
const importSummary = getElement("importSummary");

const totalImported = getElement("totalImported");
const successfulImports = getElement("successfulImports");
const duplicatesSkipped = getElement("duplicatesSkipped");
const manualReviewCount = getElement("manualReviewCount");

uploadPhonePeBtn?.addEventListener("click", async function () {
    const file = phonePeFile?.files?.[0];

    if (!file) {
        if (uploadStatus) {
            uploadStatus.textContent = "Please select a PhonePe CSV file.";
            uploadStatus.style.color = statusColors.error;
        }
        return;
    }

    if (!file.name.toLowerCase().endsWith(".csv")) {
        uploadStatus.textContent = "Please select a valid CSV file.";
        uploadStatus.style.color = statusColors.error;
        return;
    }

    const formData = new FormData();
    formData.append("file", file);

    uploadPhonePeBtn.disabled = true;
    uploadPhonePeBtn.textContent = "Importing...";

    uploadStatus.textContent = "Importing transactions...";
    uploadStatus.style.color = statusColors.info;

    if (importSummary) {
        importSummary.style.display = "none";
    }

    try {
        const response = await fetch(phonePeUploadUrl, {
            method: "POST",
            body: formData
        });

        const result = await readResponse(response);

        if (!response.ok) {
            throw new Error(
                getErrorMessage(result, "PhonePe import failed")
            );
        }

        if (totalImported) {
            totalImported.textContent = result?.totalTransactions ?? 0;
        }

        if (successfulImports) {
            successfulImports.textContent =
                result?.importedTransactions ?? 0;
        }

        if (duplicatesSkipped) {
            duplicatesSkipped.textContent =
                result?.duplicateTransactions ?? 0;
        }

        if (manualReviewCount) {
            manualReviewCount.textContent =
                result?.manualReviewTransactions ?? 0;
        }

        if (importSummary) {
            importSummary.style.display = "block";
        }

        uploadStatus.textContent =
            "PhonePe statement imported successfully!";

        uploadStatus.style.color = statusColors.success;

        await loadTransactions();
        await loadMonthlyAnalysis();

        phonePeFile.value = "";

    } catch (error) {
        uploadStatus.textContent = "Import failed: " + error.message;
        uploadStatus.style.color = statusColors.error;

        console.error("PhonePe import error:", error);

    } finally {
        uploadPhonePeBtn.disabled = false;
        uploadPhonePeBtn.textContent = importButtonLabel;
    }
});

// =====================================
// FINWISE AI CHATBOT
// =====================================

const chatMessages = getElement("chatMessages");
const chatInput = getElement("chatInput");
const sendChatBtn = getElement("sendChatBtn");
const chatStatus = getElement("chatStatus");

function addChatMessage(message, sender) {
    if (!chatMessages) return;

    const messageDiv = document.createElement("div");

    messageDiv.className =
        sender === "user" ? "user-message" : "bot-message";

    const heading = document.createElement("strong");

    heading.textContent =
        sender === "user" ? "You" : "FinWise AI";

    const paragraph = document.createElement("p");
    paragraph.textContent = message;

    messageDiv.appendChild(heading);
    messageDiv.appendChild(paragraph);

    chatMessages.appendChild(messageDiv);
    chatMessages.scrollTop = chatMessages.scrollHeight;
}

async function sendChatMessage(message) {
    const question = String(message || "").trim();

    if (!question) {
        chatInput?.focus();
        return;
    }

    addChatMessage(question, "user");

    if (chatInput) chatInput.value = "";

    if (sendChatBtn) {
        sendChatBtn.disabled = true;
        sendChatBtn.textContent = "Thinking...";
    }

    if (chatStatus) {
        chatStatus.textContent = "FinWise AI is thinking...";
    }

    try {
        const response = await fetch(aiChatUrl, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Accept": "application/json"
            },
            body: JSON.stringify({
                message: question
            })
        });

        const result = await readResponse(response);

        if (!response.ok) {
            throw new Error(
                getErrorMessage(result, "AI request failed")
            );
        }

        if (!result?.response) {
            throw new Error("FinWise AI returned an empty response.");
        }

        addChatMessage(result.response, "bot");

        if (chatStatus) chatStatus.textContent = "";

    } catch (error) {
        console.error("FinWise AI error:", error);

        addChatMessage(
            "Sorry, FinWise AI is currently unavailable. " +
            error.message,
            "bot"
        );

        if (chatStatus) {
            chatStatus.textContent = "Connection failed.";
        }

    } finally {
        if (sendChatBtn) {
            sendChatBtn.disabled = false;
            sendChatBtn.textContent = "Send ➤";
        }

        chatInput?.focus();
    }
}

sendChatBtn?.addEventListener("click", () => {
    sendChatMessage(chatInput.value);
});

chatInput?.addEventListener("keydown", event => {
    if (event.key === "Enter") {
        event.preventDefault();
        sendChatMessage(chatInput.value);
    }
});

document.querySelectorAll(".suggestion-btn").forEach(button => {
    button.addEventListener("click", () => {
        sendChatMessage(button.dataset.question);
    });
});

// =====================================
// MONTHLY FINANCIAL ANALYSIS
// =====================================

const analysisYear = getElement("analysisYear");
const analysisMonth = getElement("analysisMonth");
const loadAnalysisBtn = getElement("loadAnalysisBtn");
const analysisStatus = getElement("analysisStatus");

const monthNames = [
    "January", "February", "March", "April",
    "May", "June", "July", "August",
    "September", "October", "November", "December"
];

// =====================================
// CHART COLOURS
// =====================================

const chartColors = {
    income: "#588157",
    incomeLight: "rgba(88, 129, 87, 0.16)",
    expense: "#C87960",
    expenseLight: "rgba(200, 121, 96, 0.16)",
    darkGreen: "#344E41",
    sage: "#A3B18A",
    olive: "#89976B",
    cream: "#DDE8D5",

    palette: [
        "#588157",
        "#A3B18A",
        "#C87960",
        "#344E41",
        "#89976B",
        "#D9B77E",
        "#78958B",
        "#B58B78",
        "#A6B8A0",
        "#6C8061"
    ]
};

// =====================================
// INITIALIZE YEAR AND MONTH DROPDOWNS
// =====================================

function initializeAnalysisFilters() {
    if (!analysisYear || !analysisMonth) return;

    const today = new Date();
    const currentYear = today.getFullYear();

    analysisYear.innerHTML = "";

    for (
        let year = currentYear - 3;
        year <= currentYear + 1;
        year++
    ) {
        const option = document.createElement("option");

        option.value = year;
        option.textContent = year;

        analysisYear.appendChild(option);
    }

    analysisYear.value = currentYear;

    analysisMonth.innerHTML = "";

    monthNames.forEach((month, index) => {
        const option = document.createElement("option");

        option.value = index + 1;
        option.textContent = month;

        analysisMonth.appendChild(option);
    });

    analysisMonth.value = today.getMonth() + 1;
}

// =====================================
// LOAD MONTHLY ANALYSIS
// =====================================

async function loadMonthlyAnalysis() {
    if (!analysisYear || !analysisMonth || !loadAnalysisBtn) {
        return;
    }

    const year = analysisYear.value;
    const month = analysisMonth.value;

    loadAnalysisBtn.disabled = true;
    loadAnalysisBtn.textContent = "Loading...";

    if (analysisStatus) {
        analysisStatus.textContent =
            "Loading monthly financial analysis...";
    }

    try {
        const response = await fetch(
            `${monthlyAnalysisUrl}?year=${year}&month=${month}`,
            {
                headers: {
                    "Accept": "application/json"
                },
                cache: "no-store"
            }
        );

        const data = await readResponse(response);

        if (!response.ok) {
            throw new Error(
                getErrorMessage(data, "Unable to load monthly analysis")
            );
        }

        if (!data || typeof data !== "object") {
            throw new Error("Invalid monthly analysis response.");
        }

        displayMonthlySummary(data);
        displayIncomeExpenseChart(data);
        displayCategoryExpenseChart(data);
        displaySavingsTrendChart(data);

        if (analysisStatus) {
            analysisStatus.textContent =
                `Analysis loaded for ${monthNames[Number(month) - 1]} ${year}.`;
        }

        requestAnimationFrame(() => {
            incomeExpenseChart?.resize();
            categoryExpenseChart?.resize();
            savingsTrendChart?.resize();
        });

    } catch (error) {
        console.error("Monthly analysis error:", error);

        if (analysisStatus) {
            analysisStatus.textContent = error.message;
        }

    } finally {
        loadAnalysisBtn.disabled = false;
        loadAnalysisBtn.textContent = "View Analysis";
    }
}

// =====================================
// DISPLAY MONTHLY SUMMARY
// =====================================

function displayMonthlySummary(data) {
    if (getElement("monthlyIncome")) {
        getElement("monthlyIncome").textContent =
            formatRupees(data.totalIncome);
    }

    if (getElement("monthlyExpense")) {
        getElement("monthlyExpense").textContent =
            formatRupees(data.totalExpense);
    }

    if (getElement("monthlySavings")) {
        getElement("monthlySavings").textContent =
            formatRupees(data.savings);
    }

    if (getElement("savingsRate")) {
        getElement("savingsRate").textContent =
            Number(data.savingsRate || 0).toFixed(2) + "%";
    }
}

// =====================================
// INCOME VS EXPENSE BAR CHART
// =====================================

function displayIncomeExpenseChart(data) {
    const canvas = getElement("incomeExpenseChart");

    if (!canvas || typeof Chart === "undefined") return;

    if (incomeExpenseChart) {
        incomeExpenseChart.destroy();
    }

    incomeExpenseChart = new Chart(canvas.getContext("2d"), {
        type: "bar",

        data: {
            labels: ["Income", "Expenses"],

            datasets: [{
                label: "Amount (₹)",

                data: [
                    Number(data.totalIncome || 0),
                    Number(data.totalExpense || 0)
                ],

                backgroundColor: [
                    chartColors.income,
                    chartColors.expense
                ],

                borderColor: [
                    chartColors.darkGreen,
                    "#A4533F"
                ],

                borderWidth: 1.5,
                borderRadius: 9,
                borderSkipped: false,
                barPercentage: 0.48,
                categoryPercentage: 0.55,
                maxBarThickness: 75
            }]
        },

        options: {
            responsive: true,
            maintainAspectRatio: false,

            layout: {
                padding: {
                    top: 10,
                    right: 15,
                    bottom: 5,
                    left: 5
                }
            },

            plugins: {
                legend: {
                    display: false
                },

                tooltip: {
                    backgroundColor: "#344E41",
                    titleColor: "#FFFFFF",
                    bodyColor: "#FFFFFF",
                    padding: 12,
                    cornerRadius: 8,

                    callbacks: {
                        label: context => " " + formatRupees(context.raw)
                    }
                }
            },

            scales: {
                x: {
                    grid: {
                        display: false
                    },

                    border: {
                        display: false
                    },

                    ticks: {
                        color: "#344E41",

                        font: {
                            size: 13,
                            weight: "600"
                        }
                    }
                },

                y: {
                    beginAtZero: true,

                    grid: {
                        color: "rgba(52, 78, 65, 0.08)"
                    },

                    border: {
                        display: false
                    },

                    ticks: {
                        color: "#6B7F6F",

                        font: {
                            size: 11
                        },

                        callback: value =>
                            "₹" + Number(value).toLocaleString("en-IN")
                    }
                }
            }
        }
    });
}

// =====================================
// CATEGORY-WISE DOUGHNUT CHART
// =====================================

function displayCategoryExpenseChart(data) {
    const canvas = getElement("categoryExpenseChart");

    if (!canvas || typeof Chart === "undefined") return;

    if (categoryExpenseChart) {
        categoryExpenseChart.destroy();
    }

    const categories = Array.isArray(data.categoryExpenses)
        ? data.categoryExpenses
        : [];

    const labels = categories.map(item => item.category);
    const amounts = categories.map(item => Number(item.amount || 0));

    const hasExpenses = amounts.length > 0;

    categoryExpenseChart = new Chart(canvas.getContext("2d"), {
        type: "doughnut",

        data: {
            labels: hasExpenses ? labels : ["No expenses"],

            datasets: [{
                data: hasExpenses ? amounts : [1],

                backgroundColor: hasExpenses
                    ? chartColors.palette.slice(0, amounts.length)
                    : ["#E6EADF"],

                borderColor: "#FFFFFF",
                borderWidth: 3,
                hoverOffset: hasExpenses ? 9 : 0,
                borderRadius: 4,
                spacing: 2
            }]
        },

        options: {
            responsive: true,
            maintainAspectRatio: false,
            cutout: "66%",

            layout: {
                padding: 8
            },

            plugins: {
                legend: {
                    position: "bottom",

                    labels: {
                        color: "#344E41",
                        padding: 17,
                        usePointStyle: true,
                        pointStyle: "circle",
                        boxWidth: 9,
                        boxHeight: 9,

                        font: {
                            size: 11,
                            weight: "500"
                        }
                    }
                },

                tooltip: {
                    backgroundColor: "#344E41",
                    titleColor: "#FFFFFF",
                    bodyColor: "#FFFFFF",
                    padding: 12,
                    cornerRadius: 8,

                    callbacks: {
                        label: context => {
                            if (!hasExpenses) {
                                return " No expenses";
                            }

                            return " " + context.label + ": " +
                                formatRupees(context.raw);
                        }
                    }
                }
            }
        }
    });
}

// =====================================
// MONTHLY SAVINGS TREND CHART
// =====================================

function displaySavingsTrendChart(data) {
    const canvas = getElement("savingsTrendChart");

    if (!canvas || typeof Chart === "undefined") return;

    if (savingsTrendChart) {
        savingsTrendChart.destroy();
    }

    const trend = Array.isArray(data.monthlyTrend)
        ? data.monthlyTrend
        : [];

    savingsTrendChart = new Chart(canvas.getContext("2d"), {
        type: "line",

        data: {
            labels: trend.map(item => item.month),

            datasets: [{
                label: "Monthly Savings (₹)",

                data: trend.map(item => Number(item.savings || 0)),

                borderColor: chartColors.darkGreen,
                backgroundColor: chartColors.incomeLight,
                fill: true,
                tension: 0.4,
                borderWidth: 3,
                pointRadius: 4,
                pointHoverRadius: 7,
                pointBackgroundColor: chartColors.income,
                pointBorderColor: "#FFFFFF",
                pointBorderWidth: 2
            }]
        },

        options: {
            responsive: true,
            maintainAspectRatio: false,

            plugins: {
                legend: {
                    position: "bottom",

                    labels: {
                        color: "#344E41",
                        usePointStyle: true,
                        padding: 18
                    }
                },

                tooltip: {
                    backgroundColor: "#344E41",
                    titleColor: "#FFFFFF",
                    bodyColor: "#FFFFFF",
                    padding: 12,
                    cornerRadius: 8,

                    callbacks: {
                        label: context =>
                            " " + formatRupees(context.raw)
                    }
                }
            },

            scales: {
                x: {
                    grid: {
                        display: false
                    },

                    border: {
                        display: false
                    },

                    ticks: {
                        color: "#6B7F6F"
                    }
                },

                y: {
                    beginAtZero: false,

                    grid: {
                        color: "rgba(52, 78, 65, 0.08)"
                    },

                    border: {
                        display: false
                    },

                    ticks: {
                        color: "#6B7F6F",

                        callback: value =>
                            "₹" + Number(value).toLocaleString("en-IN")
                    }
                }
            }
        }
    });
}

// =====================================
// VIEW ANALYSIS BUTTON
// =====================================

loadAnalysisBtn?.addEventListener("click", loadMonthlyAnalysis);

// =====================================
// INITIALIZE ANALYSIS FILTERS
// =====================================

initializeAnalysisFilters();

// =====================================
// INITIAL LOAD
// =====================================

document.addEventListener("DOMContentLoaded", async () => {
    await loadTransactions();
    await loadMonthlyAnalysis();
});
