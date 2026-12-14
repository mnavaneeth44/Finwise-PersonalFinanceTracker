
USE personal_finance_db;

INSERT INTO transaction
(title, amount, type, category, transaction_date,
 transaction_time, utr, phone_pe_transaction_id,
 instrument, source)
VALUES
('Monthly Salary', 35000.00, 'Income', 'Salary',
 '2026-12-01', '09:00:00', NULL, NULL, NULL, 'Manual'),

('Grocery Shopping', 2500.00, 'Expense', 'Food',
 '2026-12-02', '18:30:00', NULL, NULL, NULL, 'Manual'),

('Electricity Bill', 1200.00, 'Expense', 'Bills',
 '2026-12-03', '10:15:00', NULL, NULL, NULL, 'Manual'),

('Freelance Work', 5000.00, 'Income', 'Freelance',
 '2026-12-04', '14:00:00', NULL, NULL, NULL, 'Manual');
