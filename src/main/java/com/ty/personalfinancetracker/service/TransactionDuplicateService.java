
package com.ty.personalfinancetracker.service;

import java.util.List;
import java.util.Locale;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import com.ty.personalfinancetracker.entity.Transaction;
import com.ty.personalfinancetracker.repository.TransactionRepository;

@Service
public class TransactionDuplicateService {

    @Autowired
    private TransactionRepository repository;

    public enum DuplicateStatus {
        DUPLICATE,
        POSSIBLE_DUPLICATE,
        NEW
    }

    public record DuplicateResult(
            DuplicateStatus status,
            String message
    ) {}

    // Check whether an identifier is blank or masked
    private boolean isValidIdentifier(String value) {

        if (value == null || value.isBlank()) {
            return false;
        }

        String normalized = value.trim().toLowerCase(Locale.ROOT);

        return !normalized.matches("[x*]+");
    }

    // Check duplicate using Transaction ID and UTR
    public DuplicateResult checkDuplicate(
            String transactionId, String utr) {

        boolean validTransactionId =
                isValidIdentifier(transactionId);

        boolean validUtr =
                isValidIdentifier(utr);

        // Both identifiers are unavailable
        if (!validTransactionId && !validUtr) {
            return new DuplicateResult(
                    DuplicateStatus.POSSIBLE_DUPLICATE,
                    "Transaction ID and UTR are missing or masked. Manual review required."
            );
        }

        List<Transaction> idMatches = validTransactionId
                ? repository.findByPhonePeTransactionId(
                        transactionId.trim())
                : List.of();

        List<Transaction> utrMatches = validUtr
                ? repository.findByUtr(utr.trim())
                : List.of();

        boolean idFound = !idMatches.isEmpty();
        boolean utrFound = !utrMatches.isEmpty();

        // Both identifiers match existing records
        if (idFound && utrFound) {

            boolean sameRecord = idMatches.stream()
                    .anyMatch(idMatch ->
                            utrMatches.stream().anyMatch(utrMatch ->
                                    idMatch.getTransactionId()
                                            .equals(utrMatch.getTransactionId())
                            )
                    );

            if (sameRecord) {
                return new DuplicateResult(
                        DuplicateStatus.DUPLICATE,
                        "Transaction ID and UTR match an existing transaction."
                );
            }

            return new DuplicateResult(
                    DuplicateStatus.POSSIBLE_DUPLICATE,
                    "Transaction ID and UTR match different existing records. Manual review required."
            );
        }

        // Only Transaction ID matches
        if (idFound) {
            return new DuplicateResult(
                    DuplicateStatus.DUPLICATE,
                    "Transaction ID already exists."
            );
        }

        // Only UTR matches
        if (utrFound) {
            return new DuplicateResult(
                    DuplicateStatus.DUPLICATE,
                    "UTR already exists."
            );
        }

        // At least one valid identifier was checked and no match exists
        return new DuplicateResult(
                DuplicateStatus.NEW,
                "No matching Transaction ID or UTR found."
        );
    }
}
