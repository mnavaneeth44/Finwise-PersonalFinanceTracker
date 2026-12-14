
package com.ty.personalfinancetracker.service;

import java.math.BigDecimal;
import java.util.Map;
import java.util.TreeMap;

import org.springframework.stereotype.Service;

import com.ty.personalfinancetracker.entity.Transaction;
import com.ty.personalfinancetracker.repository.TransactionRepository;

@Service
public class FinancialAnalysisService {

    private final TransactionRepository repository;

    public FinancialAnalysisService(TransactionRepository repository) {
        this.repository = repository;
    }

    public String getFinancialSummary() {

        BigDecimal totalIncome = BigDecimal.ZERO;
        BigDecimal totalExpense = BigDecimal.ZERO;

        Map<String, BigDecimal> expensesByCategory = new TreeMap<>();

        for (Transaction transaction : repository.findAll()) {

            if (transaction.getAmount() == null) {
                continue;
            }

            BigDecimal amount =
                    BigDecimal.valueOf(transaction.getAmount());

            String type = transaction.getType() == null
                    ? ""
                    : transaction.getType().trim();

            if (type.equalsIgnoreCase("Income")) {
                totalIncome = totalIncome.add(amount);
            }
            else if (type.equalsIgnoreCase("Expense")) {

                totalExpense = totalExpense.add(amount);

                String category = transaction.getCategory();

                if (category == null || category.isBlank()) {
                    category = "Other";
                }

                expensesByCategory.merge(
                        category, amount, BigDecimal::add);
            }
        }

        BigDecimal balance = totalIncome.subtract(totalExpense);

        return "Financial Summary:\n"
                + "Total Income: Rs. " + totalIncome + "\n"
                + "Total Expenses: Rs. " + totalExpense + "\n"
                + "Balance: Rs. " + balance + "\n"
                + "Expenses by Category: " + expensesByCategory;
    }
}
