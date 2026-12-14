
package com.ty.personalfinancetracker.controller;

import java.time.YearMonth;
import java.time.DateTimeException;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import com.ty.personalfinancetracker.service.MonthlyAnalysisService;
import com.ty.personalfinancetracker.service.MonthlyAnalysisService.MonthlyAnalysisResponse;

@RestController
@RequestMapping("/analysis")
@CrossOrigin(origins = "*")
public class MonthlyAnalysisController {

    private final MonthlyAnalysisService analysisService;

    public MonthlyAnalysisController(
            MonthlyAnalysisService analysisService) {

        this.analysisService = analysisService;
    }

    @GetMapping("/monthly")
    public ResponseEntity<?> getMonthlyAnalysis(
            @RequestParam int year,
            @RequestParam int month) {

        try {

            YearMonth.of(year, month);

            MonthlyAnalysisResponse result =
                analysisService.getMonthlyAnalysis(year, month);

            return ResponseEntity.ok(result);

        } catch (DateTimeException | IllegalArgumentException e) {

            return ResponseEntity.badRequest()
                .body("Please provide a valid year and month.");
        }
    }
}
