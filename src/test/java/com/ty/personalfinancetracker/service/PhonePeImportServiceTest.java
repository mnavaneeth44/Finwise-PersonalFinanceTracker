
package com.ty.personalfinancetracker.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.when;

import java.io.ByteArrayInputStream;
import java.io.InputStream;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import com.ty.personalfinancetracker.importer.PhonePeCsvParser;
import com.ty.personalfinancetracker.importer.PhonePeCsvParser.ParsedTransaction;
import com.ty.personalfinancetracker.service.TransactionDuplicateService.DuplicateResult;
import com.ty.personalfinancetracker.service.TransactionDuplicateService.DuplicateStatus;

@ExtendWith(MockitoExtension.class)
class PhonePeImportServiceTest {

	@Mock
	private PhonePeCsvParser csvParser;

	@Mock
	private TransactionDuplicateService duplicateService;

	@InjectMocks
	private PhonePeImportService importService;

	private ParsedTransaction transaction;

	@BeforeEach
	void setUp() {

		transaction = new ParsedTransaction(LocalDate.of(2026, 12, 7), LocalTime.of(19, 53), "Paid to Store", "TXN100",
				"UTR100", "DEBIT", "Paid by account", new BigDecimal("40"));
	}

	// Test 1: All transactions are NEW
	@Test
	void shouldReviewNewTransactions() throws Exception {

		when(csvParser.parse(any(InputStream.class))).thenReturn(List.of(transaction));

		when(duplicateService.checkDuplicate("TXN100", "UTR100"))
				.thenReturn(new DuplicateResult(DuplicateStatus.NEW, "No matching identifiers found."));

		PhonePeImportService.ImportReviewResult result = importService.review(new ByteArrayInputStream(new byte[0]));

		assertEquals(1, result.totalTransactions());
		assertEquals(1, result.newTransactions());
		assertEquals(0, result.duplicateTransactions());
		assertEquals(0, result.manualReviewTransactions());
	}

	// Test 2: Transaction already exists in database
	@Test
	void shouldIdentifyExistingDuplicate() throws Exception {

		when(csvParser.parse(any(InputStream.class))).thenReturn(List.of(transaction));

		when(duplicateService.checkDuplicate("TXN100", "UTR100"))
				.thenReturn(new DuplicateResult(DuplicateStatus.DUPLICATE, "Transaction already exists."));

		PhonePeImportService.ImportReviewResult result = importService.review(new ByteArrayInputStream(new byte[0]));

		assertEquals(1, result.totalTransactions());
		assertEquals(0, result.newTransactions());
		assertEquals(1, result.duplicateTransactions());
		assertEquals(0, result.manualReviewTransactions());
	}

	// Test 3: Transaction requires manual review
	@Test
	void shouldIdentifyManualReviewTransaction() throws Exception {

		ParsedTransaction maskedTransaction = new ParsedTransaction(LocalDate.of(2026, 12, 7), LocalTime.of(19, 53),
				"Paid to Store", "xxxxxxxxxx", "", "DEBIT", "Paid by account", new BigDecimal("40"));

		when(csvParser.parse(any(InputStream.class))).thenReturn(List.of(maskedTransaction));

		when(duplicateService.checkDuplicate("xxxxxxxxxx", "")).thenReturn(
				new DuplicateResult(DuplicateStatus.POSSIBLE_DUPLICATE, "Identifiers are missing or masked."));

		PhonePeImportService.ImportReviewResult result = importService.review(new ByteArrayInputStream(new byte[0]));

		assertEquals(1, result.totalTransactions());
		assertEquals(0, result.newTransactions());
		assertEquals(0, result.duplicateTransactions());
		assertEquals(1, result.manualReviewTransactions());
	}

	// Test 4: Repeated Transaction ID within the same CSV
	@Test
	void shouldDetectRepeatedTransactionIdWithinSameCsv() throws Exception {

		ParsedTransaction first = new ParsedTransaction(LocalDate.of(2026, 12, 7), LocalTime.of(19, 53),
				"Paid to Store A", "TXN100", "UTR100", "DEBIT", "Paid by account", new BigDecimal("40"));

		ParsedTransaction second = new ParsedTransaction(LocalDate.of(2026, 12, 7), LocalTime.of(20, 10),
				"Paid to Store B", "TXN100", "UTR200", "DEBIT", "Paid by account", new BigDecimal("50"));

		when(csvParser.parse(any(InputStream.class))).thenReturn(List.of(first, second));

		when(duplicateService.checkDuplicate(anyString(), anyString()))
				.thenReturn(new DuplicateResult(DuplicateStatus.NEW, "No matching identifiers found."));

		PhonePeImportService.ImportReviewResult result = importService.review(new ByteArrayInputStream(new byte[0]));

		assertEquals(2, result.totalTransactions());
		assertEquals(1, result.newTransactions());
		assertEquals(1, result.duplicateTransactions());
		assertEquals(0, result.manualReviewTransactions());
	}

	// Test 5: Repeated UTR within the same CSV
	@Test
	void shouldDetectRepeatedUtrWithinSameCsv() throws Exception {

		ParsedTransaction first = new ParsedTransaction(LocalDate.of(2026, 12, 7), LocalTime.of(19, 53),
				"Paid to Store A", "TXN100", "UTR100", "DEBIT", "Paid by account", new BigDecimal("40"));

		ParsedTransaction second = new ParsedTransaction(LocalDate.of(2026, 12, 7), LocalTime.of(20, 10),
				"Paid to Store B", "TXN200", "UTR100", "DEBIT", "Paid by account", new BigDecimal("50"));

		when(csvParser.parse(any(InputStream.class))).thenReturn(List.of(first, second));

		when(duplicateService.checkDuplicate(anyString(), anyString()))
				.thenReturn(new DuplicateResult(DuplicateStatus.NEW, "No matching identifiers found."));

		PhonePeImportService.ImportReviewResult result = importService.review(new ByteArrayInputStream(new byte[0]));

		assertEquals(2, result.totalTransactions());
		assertEquals(1, result.newTransactions());
		assertEquals(1, result.duplicateTransactions());
		assertEquals(0, result.manualReviewTransactions());
	}

	@Test
	void shouldIdentifyConflictingIdentifiersAsManualReview() throws Exception {

		when(csvParser.parse(any(InputStream.class))).thenReturn(List.of(transaction));

		when(duplicateService.checkDuplicate("TXN100", "UTR100")).thenReturn(new DuplicateResult(
				DuplicateStatus.POSSIBLE_DUPLICATE, "Transaction ID and UTR match different existing records."));

		PhonePeImportService.ImportReviewResult result = importService.review(new ByteArrayInputStream(new byte[0]));

		assertEquals(1, result.totalTransactions());
		assertEquals(0, result.newTransactions());
		assertEquals(0, result.duplicateTransactions());
		assertEquals(1, result.manualReviewTransactions());

		assertEquals(DuplicateStatus.POSSIBLE_DUPLICATE, result.transactions().get(0).status());
	}

}
