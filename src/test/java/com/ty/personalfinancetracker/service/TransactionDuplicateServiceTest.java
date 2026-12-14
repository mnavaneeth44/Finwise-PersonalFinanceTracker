
package com.ty.personalfinancetracker.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.Mockito.when;

import java.util.List;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import com.ty.personalfinancetracker.entity.Transaction;
import com.ty.personalfinancetracker.repository.TransactionRepository;

@ExtendWith(MockitoExtension.class)
class TransactionDuplicateServiceTest {

    @Mock
    private TransactionRepository repository;

    @InjectMocks
    private TransactionDuplicateService duplicateService;

    // Helper method to create temporary transaction objects
    private Transaction createTransaction(Integer id) {

        Transaction transaction = new Transaction();
        transaction.setTransactionId(id);

        return transaction;
    }

    // Test 1: Both identifiers match the same existing record
    @Test
    void testBothIdentifiersMatchSameRecord() {

        Transaction existing = createTransaction(10);

        when(repository.findByPhonePeTransactionId("TXN123"))
                .thenReturn(List.of(existing));

        when(repository.findByUtr("UTR123"))
                .thenReturn(List.of(existing));

        var result = duplicateService.checkDuplicate(
                "TXN123", "UTR123");

        assertEquals(
                TransactionDuplicateService.DuplicateStatus.DUPLICATE,
                result.status()
        );
    }

    // Test 2: Transaction ID is masked but UTR exists
    @Test
    void testMaskedTransactionIdWithExistingUtr() {

        Transaction existing = createTransaction(11);

        when(repository.findByUtr("797684145856"))
                .thenReturn(List.of(existing));

        var result = duplicateService.checkDuplicate(
                "xxxxxxxxxx", "797684145856");

        assertEquals(
                TransactionDuplicateService.DuplicateStatus.DUPLICATE,
                result.status()
        );
    }

    // Test 3: Both identifiers are new
    @Test
    void testNewTransaction() {

        when(repository.findByPhonePeTransactionId("TXN999"))
                .thenReturn(List.of());

        when(repository.findByUtr("UTR999"))
                .thenReturn(List.of());

        var result = duplicateService.checkDuplicate(
                "TXN999", "UTR999");

        assertEquals(
                TransactionDuplicateService.DuplicateStatus.NEW,
                result.status()
        );
    }

    // Test 4: Both identifiers are masked
    @Test
    void testBothIdentifiersMasked() {

        var result = duplicateService.checkDuplicate(
                "xxxxxxxxxx", "********");

        assertEquals(
                TransactionDuplicateService.DuplicateStatus.POSSIBLE_DUPLICATE,
                result.status()
        );
    }

    // Test 5: Transaction ID and UTR match different records
    @Test
    void testConflictingIdentifiers() {

        Transaction first = createTransaction(12);
        Transaction second = createTransaction(13);

        when(repository.findByPhonePeTransactionId("TXN456"))
                .thenReturn(List.of(first));

        when(repository.findByUtr("UTR456"))
                .thenReturn(List.of(second));

        var result = duplicateService.checkDuplicate(
                "TXN456", "UTR456");

        assertEquals(
                TransactionDuplicateService.DuplicateStatus.POSSIBLE_DUPLICATE,
                result.status()
        );
    }
}
