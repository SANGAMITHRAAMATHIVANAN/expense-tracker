const STORAGE_KEY = "expense_tracker_transactions";

let transactions = JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
let editingId = null;

// Form elements
const transactionForm = document.getElementById("transactionForm");
const descriptionInput = document.getElementById("description");
const amountInput = document.getElementById("amount");
const typeInput = document.getElementById("type");
const categoryInput = document.getElementById("category");
const dateInput = document.getElementById("date");

// Buttons and containers
const submitBtn = document.getElementById("submitBtn");
const cancelBtn = document.getElementById("cancelBtn");
const themeBtn = document.getElementById("themeBtn");
const clearAllBtn = document.getElementById("clearAllBtn");
const exportBtn = document.getElementById("exportBtn");

const transactionList = document.getElementById("transactionList");
const emptyState = document.getElementById("emptyState");
const categoryOverview = document.getElementById("categoryOverview");

const balanceElement = document.getElementById("balance");
const incomeElement = document.getElementById("income");
const expenseElement = document.getElementById("expense");

const searchInput = document.getElementById("searchInput");
const filterType = document.getElementById("filterType");
const filterCategory = document.getElementById("filterCategory");

const formTitle = document.getElementById("formTitle");

// Set today's date by default
dateInput.value = new Date().toISOString().split("T")[0];

function formatCurrency(value) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2
  }).format(value);
}

function formatDate(dateString) {
  const date = new Date(`${dateString}T00:00:00`);

  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric"
  });
}

function saveTransactions() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(transactions));
}

function escapeHTML(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function updateSummary() {
  const totalIncome = transactions
    .filter(transaction => transaction.type === "income")
    .reduce((total, transaction) => total + transaction.amount, 0);

  const totalExpense = transactions
    .filter(transaction => transaction.type === "expense")
    .reduce((total, transaction) => total + transaction.amount, 0);

  const totalBalance = totalIncome - totalExpense;

  balanceElement.textContent = formatCurrency(totalBalance);
  incomeElement.textContent = formatCurrency(totalIncome);
  expenseElement.textContent = formatCurrency(totalExpense);

  balanceElement.style.color = totalBalance < 0
    ? "var(--expense)"
    : "var(--primary)";
}

function getFilteredTransactions() {
  const searchTerm = searchInput.value.toLowerCase().trim();
  const selectedType = filterType.value;
  const selectedCategory = filterCategory.value;

  return transactions
    .filter(transaction => {
      const matchesSearch =
        transaction.description.toLowerCase().includes(searchTerm) ||
        transaction.category.toLowerCase().includes(searchTerm);

      const matchesType =
        selectedType === "all" || transaction.type === selectedType;

      const matchesCategory =
        selectedCategory === "all" ||
        transaction.category === selectedCategory;

      return matchesSearch && matchesType && matchesCategory;
    })
    .sort((a, b) => {
      return new Date(b.date) - new Date(a.date);
    });
}

function renderTransactions() {
  const filteredTransactions = getFilteredTransactions();

  transactionList.innerHTML = "";

  if (filteredTransactions.length === 0) {
    emptyState.style.display = "block";
    return;
  }

  emptyState.style.display = "none";

  filteredTransactions.forEach(transaction => {
    const row = document.createElement("tr");

    const amountSign = transaction.type === "income" ? "+" : "-";
    const amountClass =
      transaction.type === "income"
        ? "amount-income"
        : "amount-expense";

    const typeClass =
      transaction.type === "income"
        ? "type-income"
        : "type-expense";

    row.innerHTML = `
      <td>
        <strong>${escapeHTML(transaction.description)}</strong>
      </td>

      <td>
        <span class="category-badge">
          ${escapeHTML(transaction.category)}
        </span>
      </td>

      <td>${formatDate(transaction.date)}</td>

      <td>
        <span class="type-badge ${typeClass}">
          ${transaction.type}
        </span>
      </td>

      <td class="${amountClass}">
        ${amountSign}${formatCurrency(transaction.amount)}
      </td>

      <td>
        <button
          class="action-btn edit-btn"
          data-action="edit"
          data-id="${transaction.id}"
          title="Edit transaction"
        >
          ✏️
        </button>

        <button
          class="action-btn delete-btn"
          data-action="delete"
          data-id="${transaction.id}"
          title="Delete transaction"
        >
          🗑️
        </button>
      </td>
    `;

    transactionList.appendChild(row);
  });
}

function renderCategoryOverview() {
  const expenseTransactions = transactions.filter(
    transaction => transaction.type === "expense"
  );

  if (expenseTransactions.length === 0) {
    categoryOverview.innerHTML = `
      <p class="empty-message">No expense data available.</p>
    `;
    return;
  }

  const categoryTotals = {};

  expenseTransactions.forEach(transaction => {
    if (!categoryTotals[transaction.category]) {
      categoryTotals[transaction.category] = 0;
    }

    categoryTotals[transaction.category] += transaction.amount;
  });

  const sortedCategories = Object.entries(categoryTotals)
    .sort((a, b) => b[1] - a[1]);

  const maximumAmount = sortedCategories[0][1];

  categoryOverview.innerHTML = sortedCategories
    .map(([category, amount]) => {
      const percentage = (amount / maximumAmount) * 100;

      return `
        <div class="category-item">
          <div class="category-heading">
            <span>${escapeHTML(category)}</span>
            <span>${formatCurrency(amount)}</span>
          </div>

          <div class="progress-track">
            <div
              class="progress-bar"
              style="width: ${percentage}%"
            ></div>
          </div>
        </div>
      `;
    })
    .join("");
}

function renderApp() {
  updateSummary();
  renderTransactions();
  renderCategoryOverview();
}

function resetForm() {
  transactionForm.reset();

  dateInput.value = new Date().toISOString().split("T")[0];
  typeInput.value = "expense";

  editingId = null;
  formTitle.textContent = "Add Transaction";
  submitBtn.textContent = "Add Transaction";
  cancelBtn.classList.add("hidden");
}

function editTransaction(id) {
  const transaction = transactions.find(item => item.id === id);

  if (!transaction) {
    return;
  }

  descriptionInput.value = transaction.description;
  amountInput.value = transaction.amount;
  typeInput.value = transaction.type;
  categoryInput.value = transaction.category;
  dateInput.value = transaction.date;

  editingId = id;
  formTitle.textContent = "Edit Transaction";
  submitBtn.textContent = "Update Transaction";
  cancelBtn.classList.remove("hidden");

  window.scrollTo({
    top: 0,
    behavior: "smooth"
  });
}

function deleteTransaction(id) {
  const transaction = transactions.find(item => item.id === id);

  if (!transaction) {
    return;
  }

  const confirmed = confirm(
    `Delete "${transaction.description}"?`
  );

  if (!confirmed) {
    return;
  }

  transactions = transactions.filter(item => item.id !== id);

  saveTransactions();
  renderApp();
}

function addOrUpdateTransaction(event) {
  event.preventDefault();

  const description = descriptionInput.value.trim();
  const amount = Number(amountInput.value);
  const type = typeInput.value;
  const category = categoryInput.value;
  const date = dateInput.value;

  if (!description || amount <= 0 || !date) {
    alert("Please fill in all fields correctly.");
    return;
  }

  if (editingId) {
    transactions = transactions.map(transaction => {
      if (transaction.id === editingId) {
        return {
          ...transaction,
          description,
          amount,
          type,
          category,
          date
        };
      }

      return transaction;
    });
  } else {
    const newTransaction = {
      id: Date.now().toString(),
      description,
      amount,
      type,
      category,
      date
    };

    transactions.push(newTransaction);
  }

  saveTransactions();
  resetForm();
  renderApp();
}

function clearAllTransactions() {
  if (transactions.length === 0) {
    alert("There are no transactions to clear.");
    return;
  }

  const confirmed = confirm(
    "Are you sure you want to delete all transactions?"
  );

  if (!confirmed) {
    return;
  }

  transactions = [];
  saveTransactions();
  renderApp();
}

function exportCSV() {
  if (transactions.length === 0) {
    alert("There are no transactions to export.");
    return;
  }

  const headers = [
    "Description",
    "Amount",
    "Type",
    "Category",
    "Date"
  ];

  const rows = transactions.map(transaction => [
    transaction.description,
    transaction.amount,
    transaction.type,
    transaction.category,
    transaction.date
  ]);

  const csvContent = [
    headers,
    ...rows
  ]
    .map(row =>
      row
        .map(value => `"${String(value).replaceAll('"', '""')}"`)
        .join(",")
    )
    .join("\n");

  const blob = new Blob([csvContent], {
    type: "text/csv;charset=utf-8;"
  });

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = "expense-transactions.csv";
  link.click();

  URL.revokeObjectURL(url);
}

function toggleTheme() {
  document.body.classList.toggle("dark");

  const isDark = document.body.classList.contains("dark");

  themeBtn.textContent = isDark ? "☀️" : "🌙";
  localStorage.setItem("expense_tracker_theme", isDark ? "dark" : "light");
}

function loadTheme() {
  const savedTheme = localStorage.getItem("expense_tracker_theme");

  if (savedTheme === "dark") {
    document.body.classList.add("dark");
    themeBtn.textContent = "☀️";
  }
}

// Event listeners
transactionForm.addEventListener("submit", addOrUpdateTransaction);

cancelBtn.addEventListener("click", resetForm);

clearAllBtn.addEventListener("click", clearAllTransactions);

exportBtn.addEventListener("click", exportCSV);

themeBtn.addEventListener("click", toggleTheme);

searchInput.addEventListener("input", renderTransactions);

filterType.addEventListener("change", renderTransactions);

filterCategory.addEventListener("change", renderTransactions);

transactionList.addEventListener("click", event => {
  const button = event.target.closest("button");

  if (!button) {
    return;
  }

  const id = button.dataset.id;
  const action = button.dataset.action;

  if (action === "edit") {
    editTransaction(id);
  }

  if (action === "delete") {
    deleteTransaction(id);
  }
});

// Initial load
loadTheme();
renderApp();
const ctx = document.getElementById('expenseChart');

new Chart(ctx, {
    type: 'pie',
    data: {
        labels: ['Food', 'Travel', 'Shopping', 'Bills', 'Others'],
        datasets: [{
            label: 'Expenses',
            data: [2500, 1500, 2000, 3000, 1000],
            borderWidth: 1
        }]
    },
    options: {
        responsive: true,
        plugins: {
            legend: {
                position: 'bottom'
            }
        }
    }
});
const chartCanvas = document.getElementById("expenseChart");

if (chartCanvas) {
    new Chart(chartCanvas, {
        type: "pie",
        data: {
            labels: ["Food", "Travel", "Shopping", "Bills", "Others"],
            datasets: [{
                label: "Expenses",
                data: [2500, 1500, 2000, 3000, 1000],
                borderWidth: 1
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: "bottom"
                }
            }
        }
    });
}