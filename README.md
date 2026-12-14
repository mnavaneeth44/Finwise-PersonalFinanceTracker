# 💰 FinWise – Personal Finance Tracker

A full-stack **Personal Finance Tracker** built using **Java 21, Spring Boot, MySQL, HTML, CSS, and JavaScript**. FinWise helps users manage their income, expenses, savings, and financial activities through a responsive web interface integrated with a RESTful backend.

## 🚀 Features

- ➕ Add a new transaction
- 📋 View all transactions
- ✏️ Update existing transactions
- 🗑️ Delete transactions
- 🔍 Search transactions by Title, Type, Category, Amount, ID, or Date
- 💳 **Financial Dashboard** displaying:
  - Current Balance
  - Total Income
  - Total Expenses
- 📊 **Financial Analysis** with visual summaries and charts to understand spending patterns.
- 📥 **PhonePe Transaction Import** to upload and review transaction data.
- 🤖 **FinWise AI Assistant** to ask questions about income, expenses, savings, and spending habits.
- 📱 Responsive and modern user interface
- 🔗 Frontend integrated with Spring Boot REST APIs using Fetch API

## 🛠️ Tech Stack

| Category | Technologies |
|---|---|
| **Backend** | Java 21, Spring Boot, Spring Data JPA (Hibernate) |
| **Frontend** | HTML5, CSS3, JavaScript (Fetch API) |
| **Database** | MySQL |
| **Tools** | Eclipse IDE, Postman, Git, GitHub |

## 📂 Project Structure

```text
PersonalFinanceTracker
│
├── src
│   ├── main
│   │   ├── java
│   │   │   └── com.ty.personalfinancetracker
│   │   │       ├── controller
│   │   │       ├── entity
│   │   │       ├── repository
│   │   │       ├── service
│   │   │       └── PersonalfinancetrackerApplication.java
│   │   │
│   │   └── resources
│   │       ├── application.properties
│   │       └── static
│   │           ├── index.html
│   │           ├── style.css
│   │           └── script.js
│
├── screenshots
│   ├── dashboard.png
│   ├── add-transaction.png
│   ├── transaction-table.png
│   └── search-feature.png
│
├── pom.xml
├── README.md
└── HELP.md
```

## ⚙️ Database Configuration

Create the MySQL database:

```sql
CREATE DATABASE personal_finance_db;
```

Configure `application.properties`:

```properties
spring.datasource.url=jdbc:mysql://localhost:3306/personal_finance_db

spring.datasource.username=root
spring.datasource.password=YOUR_PASSWORD

spring.jpa.hibernate.ddl-auto=update
spring.jpa.show-sql=true
```

Replace the username and password with your MySQL credentials.

## ▶️ Running the Application

### 1️⃣ Clone the Repository

```bash
git clone https://github.com/Harshi-789/PersonalFinanceTracker.git
```

### 2️⃣ Open the Project in Eclipse IDE

Import the project as an existing Maven project into Eclipse IDE.

### 3️⃣ Configure the Database

Update your MySQL username and password in:

```text
src/main/resources/application.properties
```

### 4️⃣ Run the Application

Run the main Spring Boot application:

```text
PersonalfinancetrackerApplication.java
```

### 5️⃣ Open in Browser

```text
http://localhost:8082/index.html
```

> Replace `8082` with your configured server port if different.

## 🌐 REST API Endpoints

| HTTP Method | Endpoint | Description |
|:---:|---|---|
| **POST** | `/transactions` | Create a new transaction |
| **GET** | `/transactions` | Retrieve all transactions |
| **GET** | `/transactions/{id}` | Retrieve a transaction by ID |
| **PUT** | `/transactions/{id}` | Update an existing transaction |
| **DELETE** | `/transactions/{id}` | Delete a transaction |

## 📸 Screenshots

### 🏠 Dashboard

![Dashboard](screenshots/dashboard.png)

### ➕ Add Transaction

![Add Transaction](screenshots/add-transaction.png)

### 📋 Transaction Table

![Transaction Table](screenshots/transaction-table.png)

### 📊 Financial Analysis

Add your financial analysis screenshot here when available.

### 🤖 FinWise AI Assistant

Add your FinWise AI screenshot here when available.

## 🎯 Learning Outcomes

Through this project, I gained practical experience with:

- Spring Boot REST API development
- CRUD operations using Spring Data JPA
- MySQL database integration
- Frontend and backend integration using Fetch API
- Responsive web design using HTML, CSS, and JavaScript
- Financial data management and analysis
- File upload and transaction data processing
- Integration of an AI-powered finance assistant
- Full-stack web application development

---

**FinWise – Manage Your Money Wisely!**