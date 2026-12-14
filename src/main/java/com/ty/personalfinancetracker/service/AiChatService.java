
package com.ty.personalfinancetracker.service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Month;
import java.time.YearMonth;
import java.time.format.TextStyle;
import java.util.Comparator;
import java.util.Locale;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.stream.Collectors;

import org.springframework.ai.chat.client.ChatClient;
import org.springframework.stereotype.Service;

import com.ty.personalfinancetracker.service.MonthlyAnalysisService.MonthlyAnalysisResponse;

@Service
public class AiChatService {

    private final ChatClient chatClient;
    private final FinancialAnalysisService financialService;
    private final MonthlyAnalysisService monthlyAnalysisService;

    // Default recommended savings target: 20%
    private static final BigDecimal SAVINGS_TARGET =
            new BigDecimal("0.20");

    public AiChatService(
            ChatClient.Builder builder,
            FinancialAnalysisService financialService,
            MonthlyAnalysisService monthlyAnalysisService) {

        this.chatClient = builder.build();
        this.financialService = financialService;
        this.monthlyAnalysisService = monthlyAnalysisService;
    }

    public String askQuestion(String question) {

        String lowerQuestion = question.toLowerCase(Locale.ROOT);

        YearMonth selectedMonth = getRequestedMonth(question);

        MonthlyAnalysisResponse monthlyData =
                monthlyAnalysisService.getMonthlyAnalysis(
                        selectedMonth.getYear(),
                        selectedMonth.getMonthValue()
                );

        boolean yearlyQuestion =
                lowerQuestion.matches(
                        "(?s).*\\b(yearly|annual|annually|year|overall|entire year|whole year)\\b.*"
                )
                || lowerQuestion.contains("compare my savings across months")
                || lowerQuestion.contains("monthly trend");

        boolean budgetQuestion =
                lowerQuestion.contains("budget")
                || lowerQuestion.contains("save more")
                || lowerQuestion.contains("saving more")
                || lowerQuestion.contains("savings goal")
                || lowerQuestion.contains("reduce expenses")
                || lowerQuestion.contains("spend less");

        boolean categoryQuestion =
                lowerQuestion.contains("category")
                || lowerQuestion.contains("where do i spend")
                || lowerQuestion.contains("spend the most")
                || lowerQuestion.contains("highest spending")
                || lowerQuestion.contains("category wise")
                || lowerQuestion.contains("category-wise");

        boolean comparisonQuestion =
                lowerQuestion.contains("compare")
                || lowerQuestion.contains("comparison");

        // BUDGET RECOMMENDATION
        if (budgetQuestion) {
            return generateBudgetRecommendation(
                    monthlyData, selectedMonth
            );
        }

        // CATEGORY ANALYSIS
        if (categoryQuestion) {
            return generateCategoryAnalysis(
                    monthlyData, selectedMonth
            );
        }

        String financialContext;

        if (yearlyQuestion) {

            String yearlyData =
                    financialService.getFinancialSummary();

            financialContext = """
                    YEARLY FINANCIAL INFORMATION:
                    %s

                    MONTHLY SAVINGS TREND FOR %d:
                    %s
                    """.formatted(
                    yearlyData,
                    selectedMonth.getYear(),
                    formatMonthlyTrend(monthlyData)
            );

        } else if (comparisonQuestion) {

            financialContext = """
                    MONTHLY FINANCIAL COMPARISON:
                    %s
                    """.formatted(formatMonthlyTrend(monthlyData));

        } else {

            financialContext = """
                    MONTHLY FINANCIAL SUMMARY:

                    Selected Month: %s
                    Monthly Income: Rs. %s
                    Monthly Expenses: Rs. %s
                    Monthly Savings: Rs. %s
                    Savings Rate: %s%%
                    """.formatted(
                    selectedMonth,
                    formatAmount(monthlyData.totalIncome()),
                    formatAmount(monthlyData.totalExpense()),
                    formatAmount(monthlyData.savings()),
                    monthlyData.savingsRate()
            );
        }

        return chatClient.prompt()
                .system("""
                        You are FinWise AI, a friendly personal finance assistant.

                        Answer in simple, professional English.

                        IMPORTANT RULES:

                        1. Answer only the question asked.
                        2. Use only the financial information provided.
                        3. Never invent financial figures.
                        4. Never mix monthly and yearly amounts.
                        5. Monthly savings =
                           Monthly Income - Monthly Expenses.
                        6. Never calculate monthly savings using annual income.
                        7. Do not display yearly information for monthly questions.
                        8. Do not display monthly trends unless requested.
                        9. Do not invent missing transactions.
                        10. Format currency with Rs. and two decimal places.
                        11. Use short headings and bullet points.
                        12. Avoid repeating information.
                        13. Give practical suggestions when appropriate.
                        """)
                .user("""
                        RELEVANT FINANCIAL INFORMATION:

                        %s

                        USER QUESTION:

                        %s

                        Answer only the user's question using the
                        financial information above.
                        """.formatted(financialContext, question))
                .call()
                .content();
    }

    // MONTHLY BUDGET RECOMMENDATION
    private String generateBudgetRecommendation(
            MonthlyAnalysisResponse data,
            YearMonth selectedMonth) {

        String monthName = selectedMonth.getMonth()
                .getDisplayName(
                        TextStyle.FULL,
                        Locale.ENGLISH
                );

        BigDecimal income = data.totalIncome();
        BigDecimal expenses = data.totalExpense();

        if (income == null || income.compareTo(BigDecimal.ZERO) <= 0) {

            return """
                    FinWise AI - Monthly Budget Recommendation

                    Month: %s %d

                    No positive income has been recorded for this month.

                    A reliable savings target and spending limit
                    cannot be calculated without recorded income.

                    Please add your income transactions first.
                    """.formatted(monthName, selectedMonth.getYear());
        }

        if (expenses == null) {
            expenses = BigDecimal.ZERO;
        }

        BigDecimal savingsTarget = income
                .multiply(SAVINGS_TARGET)
                .setScale(2, RoundingMode.HALF_UP);

        BigDecimal spendingLimit = income
                .subtract(savingsTarget)
                .setScale(2, RoundingMode.HALF_UP);

        BigDecimal remainingAmount = spendingLimit
                .subtract(expenses)
                .setScale(2, RoundingMode.HALF_UP);

        String spendingStatus;

        if (remainingAmount.compareTo(BigDecimal.ZERO) >= 0) {

            spendingStatus = """
                    Remaining Spending Allowance:
                    Rs. %s

                    You are currently within your suggested
                    monthly spending limit.
                    """.formatted(formatAmount(remainingAmount));

        } else {

            spendingStatus = """
                    Amount Above Suggested Spending Limit:
                    Rs. %s

                    Your recorded expenses have exceeded
                    the recommended spending limit.
                    """.formatted(formatAmount(remainingAmount.abs()));
        }

        String highestCategoryText = "";

        if (data.categoryExpenses() != null
                && !data.categoryExpenses().isEmpty()) {

            var highestCategory = data.categoryExpenses()
                    .stream()
                    .max(Comparator.comparing(
                            MonthlyAnalysisService.CategoryExpense::amount
                    ))
                    .orElseThrow();

            highestCategoryText = """
                    Highest Spending Category:
                    %s - Rs. %s
                    """.formatted(
                    highestCategory.category(),
                    formatAmount(highestCategory.amount())
            );
        }

        return """
                FinWise AI - Monthly Budget Recommendation

                Month: %s %d

                YOUR ACTUAL FINANCIAL SUMMARY

                Monthly Income: Rs. %s
                Actual Expenses: Rs. %s

                SUGGESTED MONTHLY BUDGET

                Savings Target (20%%): Rs. %s
                Recommended Spending Limit: Rs. %s

                %s
                %s
                RECOMMENDATIONS

                1. Try to save at least 20%% of your monthly income.
                2. Track your expenses regularly.
                3. Review your highest-spending category.
                4. Avoid unnecessary purchases.
                5. Try to stay within your recommended spending limit.

                Note: This is a suggested budget based on your
                recorded transactions, not an existing saved budget.
                You can adjust the 20%% savings target according
                to your financial goals.
                """.formatted(
                monthName,
                selectedMonth.getYear(),
                formatAmount(income),
                formatAmount(expenses),
                formatAmount(savingsTarget),
                formatAmount(spendingLimit),
                spendingStatus,
                highestCategoryText
        );
    }

    // CATEGORY ANALYSIS
    private String generateCategoryAnalysis(
            MonthlyAnalysisResponse data,
            YearMonth selectedMonth) {

        String monthName = selectedMonth.getMonth()
                .getDisplayName(
                        TextStyle.FULL,
                        Locale.ENGLISH
                );

        if (data.categoryExpenses().isEmpty()) {

            return """
                    FinWise AI - %s %d

                    No expenses were recorded for this month.

                    Total Monthly Expenses: Rs. 0.00

                    No category-wise spending data is available.
                    """.formatted(monthName, selectedMonth.getYear());
        }

        String categoryDetails = data.categoryExpenses()
                .stream()
                .map(item -> "- " + item.category()
                        + ": Rs. " + formatAmount(item.amount()))
                .collect(Collectors.joining("\n"));

        var highestCategory = data.categoryExpenses()
                .stream()
                .max(Comparator.comparing(
                        MonthlyAnalysisService.CategoryExpense::amount
                ))
                .orElseThrow();

        return """
                FinWise AI - %s %d

                Your Category-wise Expense Breakdown:

                %s

                Total Monthly Expenses: Rs. %s

                Highest Spending Category:
                %s - Rs. %s

                All figures are based on your recorded transactions.
                No estimated or assumed expenses are included.
                """.formatted(
                monthName,
                selectedMonth.getYear(),
                categoryDetails,
                formatAmount(data.totalExpense()),
                highestCategory.category(),
                formatAmount(highestCategory.amount())
        );
    }

    private String formatMonthlyTrend(
            MonthlyAnalysisResponse data) {

        return data.monthlyTrend()
                .stream()
                .map(item -> item.month()
                        + ": Income Rs. " + formatAmount(item.income())
                        + ", Expenses Rs. " + formatAmount(item.expense())
                        + ", Savings Rs. " + formatAmount(item.savings()))
                .collect(Collectors.joining("\n"));
    }

    private String formatAmount(BigDecimal amount) {

        return String.format(
                Locale.ROOT,
                "%.2f",
                amount
        );
    }

    private YearMonth getRequestedMonth(String question) {

        String text = question.toLowerCase(Locale.ROOT);

        Pattern pattern = Pattern.compile(
                "(january|february|march|april|may|june|july|august|september|october|november|december)\\s+(20\\d{2})"
        );

        Matcher matcher = pattern.matcher(text);

        if (matcher.find()) {

            Month month = Month.valueOf(
                    matcher.group(1).toUpperCase(Locale.ROOT)
            );

            int year = Integer.parseInt(matcher.group(2));

            return YearMonth.of(year, month);
        }

        return YearMonth.now();
    }
}
