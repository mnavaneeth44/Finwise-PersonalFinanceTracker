// =====================================
// FINWISE PERSONAL FINANCE TRACKER
// COMPLETE UPDATED JAVASCRIPT
// =====================================


// =====================================
// API URLS
// =====================================

const apiUrl = "http://localhost:8082/transactions";
const phonePeUploadUrl = "http://localhost:8082/phonepe/import";
const aiChatUrl = "http://localhost:8082/ai/chat";
const monthlyAnalysisUrl = "http://localhost:8082/analysis/monthly";

let transactions = [];
let editingId = null;

// Chart instances (declared early so navigation can safely use them)
let incomeExpenseChart = null;
let categoryExpenseChart = null;
let savingsTrendChart = null;

// Theme status colours
const statusColors = {
    error: "#A4533F",
    info: "#344E41",
    success: "#588157"
};

// Button labels (kept in sync with index.html)
const addButtonLabel = "+ Add Transaction";
const updateButtonLabel = "💾 Update Transaction";
const importButtonLabel = "Upload & Import";


// =====================================
// SINGLE PAGE NAVIGATION
// =====================================

const navLinks = document.querySelectorAll(".nav-link");
const viewPanels = document.querySelectorAll(".view-panel");

const sidebar = document.getElementById("sidebar");
const menuToggle = document.getElementById("menuToggle");
const scrim = document.getElementById("scrim");
const mainContent = document.querySelector(".main");

function closeMobileMenu() {
    sidebar.classList.remove("open");
    scrim.classList.remove("show");
    menuToggle.setAttribute("aria-expanded", "false");
    menuToggle.setAttribute("aria-label", "Open navigation");
}

function openMobileMenu() {
    sidebar.classList.add("open");
    scrim.classList.add("show");
    menuToggle.setAttribute("aria-expanded", "true");
    menuToggle.setAttribute("aria-label", "Close navigation");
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

        const isActive = link.dataset.viewTarget === viewName;

        link.classList.toggle("active", isActive);

        if (isActive) {
            link.setAttribute("aria-current", "page");
        } else {
            link.removeAttribute("aria-current");
        }

    });

    closeMobileMenu();

    mainContent.scrollTop = 0;

    if (updateHash) {
        history.replaceState(null, "", `#${viewName}`);
    }

    if (viewName === "analysis") {

        requestAnimationFrame(() => {

            if (incomeExpenseChart) incomeExpenseChart.resize();
            if (categoryExpenseChart) categoryExpenseChart.resize();
            if (savingsTrendChart) savingsTrendChart.resize();

        });

    }

}

navLinks.forEach(link => {

    link.addEventListener("click", function (event) {

        event.preventDefault();
        showView(this.dataset.viewTarget);

    });

});

document.querySelectorAll("[data-open-view]").forEach(button => {

    button.addEventListener("click", function () {
        showView(this.dataset.openView);
    });

});

menuToggle.addEventListener("click", function () {

    if (sidebar.classList.contains("open")) {
        closeMobileMenu();
    } else {
        openMobileMenu();
    }

});

scrim.addEventListener("click", closeMobileMenu);

function initializeNavigation() {

    const hash = window.location.hash.replace("#", "");

    const validView = document.querySelector(
        `.view-panel[data-view="${hash}"]`
    );

    if (validView) {
        showView(hash, false);
    } else {
        showView("overview", false);
    }

}

initializeNavigation();


// =====================================
// LOAD ALL TRANSACTIONS
// =====================================

async function loadTransactions() {

    try {

        const response = await fetch(apiUrl);

        if (!response.ok) {
            throw new Error("Unable to load transactions");
        }

        transactions = await response.json();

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

    const table = document.getElementById("transactionTable");

    table.innerHTML = "";

    data.forEach(transaction => {

        const row = document.createElement("tr");

        const values = [
            transaction.transactionId,
            transaction.title,
            "₹" + Number(transaction.amount).toLocaleString("en-IN"),
            transaction.type,
            transaction.category,
            transaction.transactionDate
        ];

        values.forEach((value, index) => {

            const cell = document.createElement("td");

            cell.textContent = value ?? "";

            if (index === 3) {

                cell.className =
                    transaction.type === "Income"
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

        if ((transaction.type || "").trim().toLowerCase() === "income") {
            income += Number(transaction.amount);
        } else if (
            (transaction.type || "").trim().toLowerCase() === "expense"
        ) {
            expense += Number(transaction.amount);
        }

    });

    document.getElementById("income").textContent =
        "₹" + income.toLocaleString("en-IN");

    document.getElementById("expense").textContent =
        "₹" + expense.toLocaleString("en-IN");

    document.getElementById("balance").textContent =
        "₹" + (income - expense).toLocaleString("en-IN");

}


// =====================================
// ADD / UPDATE TRANSACTION
// =====================================

document.getElementById("transactionForm")
    .addEventListener("submit", async function (e) {

        e.preventDefault();

        const transaction = {

            title: document.getElementById("title").value.trim(),

            amount: parseFloat(
                document.getElementById("amount").value
            ),

            type: document.getElementById("type").value,

            category: document.getElementById("category").value,

            transactionDate:
                document.getElementById("transactionDate").value

        };

        const isEditing = editingId !== null;

        const url = isEditing
            ? apiUrl + "/" + editingId
            : apiUrl;

        try {

            const response = await fetch(url, {

                method: isEditing ? "PUT" : "POST",

                headers: {
                    "Content-Type": "application/json"
                },

                body: JSON.stringify(transaction)

            });

            if (!response.ok) {
                throw new Error("Unable to save transaction");
            }

            editingId = null;

            document.getElementById("transactionForm").reset();

            document.querySelector(
                "#transactionForm button[type='submit']"
            ).textContent = addButtonLabel;

            await loadTransactions();
            await loadMonthlyAnalysis();

            showView("transactions");

        } catch (error) {

            alert(error.message);

        }

    });


// =====================================
// EDIT TRANSACTION
// =====================================

function editTransaction(id) {

    const transaction = transactions.find(
        t => t.transactionId === id
    );

    if (!transaction) {
        alert("Transaction not found");
        return;
    }

    document.getElementById("title").value = transaction.title;
    document.getElementById("amount").value = transaction.amount;
    document.getElementById("type").value = transaction.type;
    document.getElementById("category").value = transaction.category;
    document.getElementById("transactionDate").value =
        transaction.transactionDate;

    editingId = id;

    document.querySelector(
        "#transactionForm button[type='submit']"
    ).textContent = updateButtonLabel;

    showView("add");

    document.getElementById("transactionForm").scrollIntoView({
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

        const response = await fetch(apiUrl + "/" + id, {
            method: "DELETE"
        });

        if (!response.ok) {
            throw new Error("Unable to delete transaction");
        }

        await loadTransactions();
        await loadMonthlyAnalysis();

    } catch (error) {

        alert(error.message);

    }

}


// =====================================
// SEARCH TRANSACTIONS
// =====================================

document.getElementById("search").addEventListener("input", function () {

    const keyword = this.value.trim().toLowerCase();

    if (keyword === "") {
        displayTransactions(transactions);
        return;
    }

    const filtered = transactions.filter(transaction => {

        return (

            String(transaction.transactionId).includes(keyword) ||

            (transaction.title || "").toLowerCase().includes(keyword) ||

            String(transaction.amount).includes(keyword) ||

            (transaction.type || "").toLowerCase().includes(keyword) ||

            (transaction.category || "").toLowerCase().includes(keyword) ||

            (transaction.transactionDate || "").toLowerCase().includes(keyword)

        );

    });

    displayTransactions(filtered);

});


// =====================================
// PHONEPE CSV IMPORT
// =====================================

const phonePeFile = document.getElementById("phonePeFile");
const uploadPhonePeBtn = document.getElementById("uploadPhonePeBtn");
const uploadStatus = document.getElementById("uploadStatus");
const importSummary = document.getElementById("importSummary");

const totalImported = document.getElementById("totalImported");
const successfulImports = document.getElementById("successfulImports");
const duplicatesSkipped = document.getElementById("duplicatesSkipped");
const manualReviewCount = document.getElementById("manualReviewCount");

uploadPhonePeBtn.addEventListener("click", async function () {

    const file = phonePeFile.files[0];

    if (!file) {

        uploadStatus.textContent = "Please select a PhonePe CSV file.";
        uploadStatus.style.color = statusColors.error;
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

    uploadStatus.textContent = "Importing transactions into MySQL...";
    uploadStatus.style.color = statusColors.info;

    importSummary.style.display = "none";

    try {

        const response = await fetch(phonePeUploadUrl, {
            method: "POST",
            body: formData
        });

        const responseText = await response.text();

        let result;

        try {
            result = JSON.parse(responseText);
        } catch {
            throw new Error(responseText || "Invalid server response");
        }

        if (!response.ok) {
            throw new Error(
                typeof result === "string"
                    ? result
                    : "PhonePe import failed"
            );
        }

        totalImported.textContent = result.totalTransactions;
        successfulImports.textContent = result.importedTransactions;
        duplicatesSkipped.textContent = result.duplicateTransactions;
        manualReviewCount.textContent = result.manualReviewTransactions;

        importSummary.style.display = "block";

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

const chatMessages = document.getElementById("chatMessages");
const chatInput = document.getElementById("chatInput");
const sendChatBtn = document.getElementById("sendChatBtn");
const chatStatus = document.getElementById("chatStatus");

function addChatMessage(message, sender) {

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

    const question = message.trim();

    if (!question) {
        chatInput.focus();
        return;
    }

    addChatMessage(question, "user");

    chatInput.value = "";

    sendChatBtn.disabled = true;
    sendChatBtn.textContent = "Thinking...";

    chatStatus.textContent = "FinWise AI is thinking...";

    try {

        const response = await fetch(aiChatUrl, {

            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify({
                message: question
            })

        });

        const responseText = await response.text();

        let result;

        try {
            result = JSON.parse(responseText);
        } catch {
            throw new Error(responseText || "Invalid server response");
        }

        if (!response.ok) {

            throw new Error(
                result.message ||
                result.response ||
                "AI request failed"
            );

        }

        if (!result.response) {
            throw new Error("FinWise AI returned an empty response.");
        }

        addChatMessage(result.response, "bot");

        chatStatus.textContent = "";

    } catch (error) {

        addChatMessage(
            "Sorry, I couldn't connect to FinWise AI. " +
            error.message +
            " Please check that Spring Boot and Ollama are running.",
            "bot"
        );

        chatStatus.textContent = "Connection failed.";

        console.error("FinWise AI error:", error);

    } finally {

        sendChatBtn.disabled = false;
        sendChatBtn.textContent = "Send ➤";

        chatInput.focus();

    }

}

sendChatBtn.addEventListener("click", function () {
    sendChatMessage(chatInput.value);
});

chatInput.addEventListener("keydown", function (event) {

    if (event.key === "Enter") {
        event.preventDefault();
        sendChatMessage(chatInput.value);
    }

});

document.querySelectorAll(".suggestion-btn").forEach(button => {

    button.addEventListener("click", function () {
        sendChatMessage(this.dataset.question);
    });

});


// =====================================
// MONTHLY FINANCIAL ANALYSIS
// =====================================

const analysisYear = document.getElementById("analysisYear");
const analysisMonth = document.getElementById("analysisMonth");
const loadAnalysisBtn = document.getElementById("loadAnalysisBtn");
const analysisStatus = document.getElementById("analysisStatus");

const monthNames = [

    "January", "February", "March", "April",
    "May", "June", "July", "August",
    "September", "October", "November", "December"

];


// =====================================
// FINWISE CHART COLOUR PALETTE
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
// FORMAT INDIAN CURRENCY
// =====================================

function formatRupees(amount) {

    return "₹" + Number(amount || 0).toLocaleString("en-IN", {

        minimumFractionDigits: 2,
        maximumFractionDigits: 2

    });

}


// =====================================
// INITIALIZE YEAR AND MONTH DROPDOWNS
// =====================================

function initializeAnalysisFilters() {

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

    const year = analysisYear.value;
    const month = analysisMonth.value;

    loadAnalysisBtn.disabled = true;
    loadAnalysisBtn.textContent = "Loading...";

    analysisStatus.textContent =
        "Loading monthly financial analysis...";

    try {

        const response = await fetch(
            `${monthlyAnalysisUrl}?year=${year}&month=${month}`
        );

        if (!response.ok) {
            throw new Error("Unable to load monthly analysis.");
        }

        const data = await response.json();

        displayMonthlySummary(data);
        displayIncomeExpenseChart(data);
        displayCategoryExpenseChart(data);
        displaySavingsTrendChart(data);

        analysisStatus.textContent =
            `Analysis loaded for ${monthNames[Number(month) - 1]} ${year}.`;

        requestAnimationFrame(() => {

            if (incomeExpenseChart) incomeExpenseChart.resize();
            if (categoryExpenseChart) categoryExpenseChart.resize();
            if (savingsTrendChart) savingsTrendChart.resize();

        });

    } catch (error) {

        analysisStatus.textContent = error.message;

        console.error("Monthly analysis error:", error);

    } finally {

        loadAnalysisBtn.disabled = false;
        loadAnalysisBtn.textContent = "View Analysis";

    }

}


// =====================================
// DISPLAY MONTHLY SUMMARY
// =====================================

function displayMonthlySummary(data) {

    document.getElementById("monthlyIncome").textContent =
        formatRupees(data.totalIncome);

    document.getElementById("monthlyExpense").textContent =
        formatRupees(data.totalExpense);

    document.getElementById("monthlySavings").textContent =
        formatRupees(data.savings);

    document.getElementById("savingsRate").textContent =
        Number(data.savingsRate || 0).toFixed(2) + "%";

}


// =====================================
// INCOME VS EXPENSE BAR CHART
// =====================================

function displayIncomeExpenseChart(data) {

    const canvas = document.getElementById("incomeExpenseChart");
    const context = canvas.getContext("2d");

    if (incomeExpenseChart) {
        incomeExpenseChart.destroy();
    }

    incomeExpenseChart = new Chart(context, {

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

                        label: function (context) {
                            return " " + formatRupees(context.raw);
                        }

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
                        color: "rgba(52, 78, 65, 0.08)",
                        drawBorder: false
                    },

                    border: {
                        display: false
                    },

                    ticks: {

                        color: "#6B7F6F",

                        font: {
                            size: 11
                        },

                        callback: function (value) {
                            return "₹" + Number(value).toLocaleString("en-IN");
                        }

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

    const canvas = document.getElementById("categoryExpenseChart");
    const context = canvas.getContext("2d");

    if (categoryExpenseChart) {
        categoryExpenseChart.destroy();
    }

    const categories = data.categoryExpenses || [];

    const labels = categories.map(item => item.category);
    const amounts = categories.map(item => Number(item.amount));

    const hasExpenses = amounts.length > 0;

    categoryExpenseChart = new Chart(context, {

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

                        label: function (context) {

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

    const canvas = document.getElementById("savingsTrendChart");
    const context = canvas.getContext("2d");

    if (savingsTrendChart) {
        savingsTrendChart.destroy();
    }

    const trend = data.monthlyTrend || [];

    savingsTrendChart = new Chart(context, {

        type: "line",

        data: {

            labels: trend.map(item => item.month),

            datasets: [{

                label: "Monthly Savings (₹)",

                data: trend.map(item => Number(item.savings)),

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

                        label: function (context) {
                            return " " + formatRupees(context.raw);
                        }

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

                        callback: function (value) {
                            return "₹" + Number(value).toLocaleString("en-IN");
                        }

                    }

                }

            }

        }

    });

}


// =====================================
// VIEW ANALYSIS BUTTON
// =====================================

loadAnalysisBtn.addEventListener("click", loadMonthlyAnalysis);


// =====================================
// INITIALIZE ANALYSIS FILTERS
// =====================================

initializeAnalysisFilters();


// =====================================
// INITIAL LOAD
// =====================================

loadTransactions();
loadMonthlyAnalysis();