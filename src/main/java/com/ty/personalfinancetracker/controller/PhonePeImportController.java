
package com.ty.personalfinancetracker.controller;

import java.io.IOException;

import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import com.ty.personalfinancetracker.service.PhonePeImportService;

@RestController
@RequestMapping("/phonepe")
public class PhonePeImportController {

    private final PhonePeImportService importService;

    public PhonePeImportController(PhonePeImportService importService) {
        this.importService = importService;
    }

    @PostMapping(
        value = "/import",
        consumes = MediaType.MULTIPART_FORM_DATA_VALUE
    )
    public ResponseEntity<?> importCsv(
            @RequestParam("file") MultipartFile file) {

        try {
            if (file.isEmpty()) {
                return ResponseEntity.badRequest()
                        .body("Please select a CSV file.");
            }

            String filename = file.getOriginalFilename();

            if (filename == null ||
                    !filename.toLowerCase().endsWith(".csv")) {
                return ResponseEntity.badRequest()
                        .body("Only CSV files are allowed.");
            }

            return ResponseEntity.ok(
                    importService.importTransactions(file.getInputStream())
            );

        } catch (IOException | RuntimeException e) {

            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body("Import failed: " + e.getMessage());
        }
    }
}
