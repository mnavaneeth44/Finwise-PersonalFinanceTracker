
package com.ty.personalfinancetracker.service;

import java.io.IOException;
import java.io.InputStream;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.ty.personalfinancetracker.entity.Transaction;
import com.ty.personalfinancetracker.importer.PhonePeCsvParser;
import com.ty.personalfinancetracker.importer.PhonePeCsvParser.ParsedTransaction;
import com.ty.personalfinancetracker.repository.TransactionRepository;
import com.ty.personalfinancetracker.service.TransactionDuplicateService.DuplicateResult;
import com.ty.personalfinancetracker.service.TransactionDuplicateService.DuplicateStatus;

@Service
public class PhonePeImportService {

    @Autowired
    private PhonePeCsvParser csvParser;

    @Autowired
    private TransactionDuplicateService duplicateService;

    @Autowired
    private TransactionRepository transactionRepository;

    public record ReviewTransaction(
            ParsedTransaction transaction,
            DuplicateStatus status,
            String message
    ) {}

    public record ImportReviewResult(
            List<ReviewTransaction> transactions,
            int totalTransactions,
            int newTransactions,
            int duplicateTransactions,
            int manualReviewTransactions
    ) {}

    public record ImportResult(
            int totalTransactions,
            int importedTransactions,
            int duplicateTransactions,
            int manualReviewTransactions,
            String message
    ) {}

    private boolean isValidIdentifier(String value) {

        if (value == null || value.isBlank()) {
            return false;
        }

        String normalized = value.trim().toLowerCase(Locale.ROOT);

        return !normalized.matches("[x*]+");
    }

    public ImportReviewResult review(InputStream inputStream)
            throws IOException {

        List<ParsedTransaction> parsedTransactions =
                csvParser.parse(inputStream);

        List<ReviewTransaction> reviewedTransactions =
                new ArrayList<>();

        Map<String, Integer> seenTransactionIds = new HashMap<>();
        Map<String, Integer> seenUtrs = new HashMap<>();

        int newCount = 0;
        int duplicateCount = 0;
        int manualReviewCount = 0;

        for (int i = 0; i < parsedTransactions.size(); i++) {

            ParsedTransaction transaction = parsedTransactions.get(i);

            String transactionId = transaction.transactionId();
            String utr = transaction.utr();

            boolean validId = isValidIdentifier(transactionId);
            boolean validUtr = isValidIdentifier(utr);

            String normalizedId =
                    validId ? transactionId.trim() : null;

            String normalizedUtr =
                    validUtr ? utr.trim() : null;

            Integer idOwner = validId
                    ? seenTransactionIds.get(normalizedId)
                    : null;

            Integer utrOwner = validUtr
                    ? seenUtrs.get(normalizedUtr)
                    : null;

            DuplicateResult databaseResult =
                    duplicateService.checkDuplicate(
                            transactionId,
                            utr
                    );

            DuplicateStatus status = databaseResult.status();
            String message = databaseResult.message();

            if (idOwner != null && utrOwner != null
                    && !idOwner.equals(utrOwner)) {

                status = DuplicateStatus.POSSIBLE_DUPLICATE;
                message = "Transaction ID and UTR match different rows in this CSV. Manual review required.";

            } else if (idOwner != null || utrOwner != null) {

                status = DuplicateStatus.DUPLICATE;
                message = "Transaction ID or UTR already appears in this CSV.";
            }

            reviewedTransactions.add(
                    new ReviewTransaction(
                            transaction,
                            status,
                            message
                    )
            );

            if (status == DuplicateStatus.NEW) {
                newCount++;
            } else if (status == DuplicateStatus.DUPLICATE) {
                duplicateCount++;
            } else {
                manualReviewCount++;
            }

            if (validId) {
                seenTransactionIds.putIfAbsent(normalizedId, i);
            }

            if (validUtr) {
                seenUtrs.putIfAbsent(normalizedUtr, i);
            }
        }

        return new ImportReviewResult(
                List.copyOf(reviewedTransactions),
                reviewedTransactions.size(),
                newCount,
                duplicateCount,
                manualReviewCount
        );
    }

    @Transactional
    public ImportResult importTransactions(InputStream inputStream)
            throws IOException {

        ImportReviewResult reviewResult = review(inputStream);

        List<Transaction> transactionsToSave = new ArrayList<>();

        int manualReviewCount = 0;

        for (ReviewTransaction reviewed : reviewResult.transactions()) {

            ParsedTransaction parsed = reviewed.transaction();

            boolean validId = isValidIdentifier(parsed.transactionId());
            boolean validUtr = isValidIdentifier(parsed.utr());

            boolean bothIdentifiersMissing = !validId && !validUtr;

            // Option B:
            // Import NEW transactions and transactions
            // where both identifiers are masked or missing.
            boolean shouldImport =
                    reviewed.status() == DuplicateStatus.NEW
                    || bothIdentifiersMissing;

            if (!shouldImport) {

                if (reviewed.status() == DuplicateStatus.POSSIBLE_DUPLICATE) {
                    manualReviewCount++;
                }

                continue;
            }

            Transaction transaction = new Transaction();

            transaction.setTitle(parsed.description());
            transaction.setAmount(parsed.amount().doubleValue());

            if ("DEBIT".equalsIgnoreCase(parsed.transactionType())) {
                transaction.setType("Expense");
            } else {
                transaction.setType("Income");
            }

            transaction.setCategory("Other");
            transaction.setTransactionDate(parsed.date());
            transaction.setTransactionTime(parsed.time());

            transaction.setPhonePeTransactionId(
                    validId ? parsed.transactionId().trim() : null
            );

            transaction.setUtr(
                    validUtr ? parsed.utr().trim() : null
            );

            transaction.setInstrument(parsed.instrument());
            transaction.setSource("PhonePe");

            transactionsToSave.add(transaction);
        }

        transactionRepository.saveAll(transactionsToSave);

        return new ImportResult(
                reviewResult.totalTransactions(),
                transactionsToSave.size(),
                reviewResult.duplicateTransactions(),
                manualReviewCount,
                "PhonePe statement processed successfully."
        );
    }
}
