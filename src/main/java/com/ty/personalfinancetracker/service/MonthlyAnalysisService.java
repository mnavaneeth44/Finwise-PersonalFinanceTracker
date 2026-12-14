
package com.ty.personalfinancetracker.service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.YearMonth;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;

import org.springframework.stereotype.Service;

import com.ty.personalfinancetracker.entity.Transaction;
import com.ty.personalfinancetracker.repository.TransactionRepository;

@Service
public class MonthlyAnalysisService {

    private final TransactionRepository repository;

    public MonthlyAnalysisService(TransactionRepository repository) {
        this.repository = repository;
    }

    public MonthlyAnalysisResponse getMonthlyAnalysis(int year, int month) {

        YearMonth selectedMonth = YearMonth.of(year, month);

        BigDecimal totalIncome = BigDecimal.ZERO;
        BigDecimal totalExpense = BigDecimal.ZERO;

        Map<String, BigDecimal> categoryExpenses = new TreeMap<>();

        Map<YearMonth, MonthlyTotals> yearlyData = new TreeMap<>();

        // Prepare all 12 months, including months with no transactions.
        for (int i = 1; i <= 12; i++) {
            yearlyData.put(
                YearMonth.of(year, i),
                new MonthlyTotals()
            );
        }

        List<Transaction> transactions = repository.findAll();

        for (Transaction transaction : transactions) {

            if (transaction.getTransactionDate() == null
                    || transaction.getAmount() == null) {
                continue;
            }

            YearMonth transactionMonth =
                YearMonth.from(transaction.getTransactionDate());

            if (transactionMonth.getYear() != year) {
                continue;
            }

            BigDecimal amount =
                BigDecimal.valueOf(transaction.getAmount());

            String type = transaction.getType() == null
                ? ""
                : transaction.getType().trim();

            MonthlyTotals totals = yearlyData.get(transactionMonth);

            if (type.equalsIgnoreCase("Income")) {

                totals.income = totals.income.add(amount);

            } else if (type.equalsIgnoreCase("Expense")) {

                totals.expense = totals.expense.add(amount);

                String category = transaction.getCategory();

                if (category == null || category.isBlank()) {
                    category = "Other";
                }

                totals.categoryExpenses.merge(
                    category,
                    amount,
                    BigDecimal::add
                );

                if (transactionMonth.equals(selectedMonth)) {

                    categoryExpenses.merge(
                        category,
                        amount,
                        BigDecimal::add
                    );
                }
            }
        }

        MonthlyTotals selectedTotals = yearlyData.get(selectedMonth);

        totalIncome = selectedTotals.income;
        totalExpense = selectedTotals.expense;

        BigDecimal savings = totalIncome.subtract(totalExpense);

        BigDecimal savingsRate = BigDecimal.ZERO;

        if (totalIncome.compareTo(BigDecimal.ZERO) > 0) {

            savingsRate = savings
                .multiply(BigDecimal.valueOf(100))
                .divide(totalIncome, 2, RoundingMode.HALF_UP);
        }

        // Category-wise expense list.
        List<CategoryExpense> categoryList = new ArrayList<>();

        categoryExpenses.forEach((category, amount) ->
            categoryList.add(new CategoryExpense(category, amount))
        );

        categoryList.sort(
            Comparator.comparing(CategoryExpense::amount).reversed()
        );

        // Monthly trend for the selected year.
        List<MonthlyTrend> monthlyTrend = new ArrayList<>();

        yearlyData.forEach((monthKey, totals) -> {

            BigDecimal monthlySavings =
                totals.income.subtract(totals.expense);

            monthlyTrend.add(
                new MonthlyTrend(
                    monthKey.getMonth().name().substring(0, 1)
                        + monthKey.getMonth().name().substring(1, 3)
                            .toLowerCase(),
                    totals.income,
                    totals.expense,
                    monthlySavings
                )
            );
        });

        return new MonthlyAnalysisResponse(
            year,
            month,
            totalIncome,
            totalExpense,
            savings,
            savingsRate,
            categoryList,
            monthlyTrend
        );
    }

    private static class MonthlyTotals {

        private BigDecimal income = BigDecimal.ZERO;

        private BigDecimal expense = BigDecimal.ZERO;

        private Map<String, BigDecimal> categoryExpenses =
            new TreeMap<>();
    }

    public record CategoryExpense(
        String category,
        BigDecimal amount
    ) {}

    public record MonthlyTrend(
        String month,
        BigDecimal income,
        BigDecimal expense,
        BigDecimal savings
    ) {}

    public record MonthlyAnalysisResponse(
        int year,
        int month,
        BigDecimal totalIncome,
        BigDecimal totalExpense,
        BigDecimal savings,
        BigDecimal savingsRate,
        List<CategoryExpense> categoryExpenses,
        List<MonthlyTrend> monthlyTrend
    ) {}
}
