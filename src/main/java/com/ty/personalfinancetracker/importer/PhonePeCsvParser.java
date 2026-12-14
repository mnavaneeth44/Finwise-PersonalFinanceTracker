
package com.ty.personalfinancetracker.importer;

import java.io.IOException;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.format.DateTimeFormatter;
import java.time.format.DateTimeFormatterBuilder;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

import org.apache.commons.csv.CSVFormat;
import org.apache.commons.csv.CSVParser;
import org.apache.commons.csv.CSVRecord;
import org.springframework.stereotype.Component;

@Component
public class PhonePeCsvParser {

    private static final DateTimeFormatter DATE_FORMAT =
            DateTimeFormatter.ofPattern("MMM dd, yyyy", Locale.ENGLISH);

    // Accepts times like 3:17 PM, 07:53 pm, and 07:53 PM
    private static final DateTimeFormatter TIME_FORMAT =
            new DateTimeFormatterBuilder()
                    .parseCaseInsensitive()
                    .appendPattern("h:mm a")
                    .toFormatter(Locale.ENGLISH);

    public record ParsedTransaction(
            LocalDate date,
            LocalTime time,
            String description,
            String transactionId,
            String utr,
            String transactionType,
            String instrument,
            BigDecimal amount
    ) {}

    public List<ParsedTransaction> parse(InputStream inputStream)
            throws IOException {

        List<ParsedTransaction> transactions = new ArrayList<>();

        CSVFormat format = CSVFormat.DEFAULT.builder()
                .setIgnoreEmptyLines(true)
                .setTrim(true)
                .build();

        boolean headerFound = false;

        try (CSVParser parser = CSVParser.parse(
                new InputStreamReader(inputStream, StandardCharsets.UTF_8),
                format)) {

            for (CSVRecord row : parser) {

                // Find the transaction header, skipping statement information.
                if (!headerFound) {
                    if (row.size() >= 8
                            && row.get(0).equalsIgnoreCase("Date")
                            && row.get(1).equalsIgnoreCase("Time")
                            && row.get(2).equalsIgnoreCase("Transaction Details")
                            && row.get(3).equalsIgnoreCase("Transaction ID")
                            && row.get(4).equalsIgnoreCase("UTR")
                            && row.get(5).equalsIgnoreCase("Transaction Type")
                            && row.get(6).equalsIgnoreCase("Credit/debit instrument")
                            && row.get(7).equalsIgnoreCase("Amount")) {

                        headerFound = true;
                    }

                    continue;
                }

                if (row.size() == 0) {
                    continue;
                }

                String dateText = row.get(0).trim();

                if (dateText.isEmpty()) {
                    continue;
                }

                // Stop when the transaction table ends and footer begins.
                if (!dateText.matches("[A-Za-z]{3} \\d{1,2}, \\d{4}")) {
                    break;
                }

                if (row.size() < 8) {
                    throw new IOException(
                            "Incomplete transaction at CSV row "
                                    + row.getRecordNumber());
                }

                try {
                    LocalDate date = LocalDate.parse(
                            dateText, DATE_FORMAT);

                    LocalTime time = LocalTime.parse(
                            row.get(1).trim(), TIME_FORMAT);

                    String description = row.get(2).trim();
                    String transactionId = row.get(3).trim();
                    String utr = row.get(4).trim();

                    String transactionType =
                            row.get(5).trim().toUpperCase(Locale.ROOT);

                    if (!transactionType.equals("DEBIT")
                            && !transactionType.equals("CREDIT")) {
                        throw new IllegalArgumentException(
                                "Invalid transaction type: "
                                        + transactionType);
                    }

                    String instrument = row.get(6).trim();

                    BigDecimal amount = new BigDecimal(
                            row.get(7).trim().replace(",", ""));

                    ParsedTransaction transaction =
                            new ParsedTransaction(
                                    date,
                                    time,
                                    description,
                                    transactionId,
                                    utr,
                                    transactionType,
                                    instrument,
                                    amount
                            );

                    transactions.add(transaction);

                } catch (RuntimeException e) {
                    throw new IOException(
                            "Invalid transaction at CSV row "
                                    + row.getRecordNumber()
                                    + ": " + e.getMessage(),
                            e);
                }
            }
        }

        if (!headerFound) {
            throw new IOException(
                    "PhonePe transaction column headers were not found.");
        }

        if (transactions.isEmpty()) {
            throw new IOException(
                    "No valid transactions were found in the CSV file.");
        }

        return transactions;
    }
}
