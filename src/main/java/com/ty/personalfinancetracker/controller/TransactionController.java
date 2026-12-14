package com.ty.personalfinancetracker.controller;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;

import com.ty.personalfinancetracker.entity.Transaction;
import com.ty.personalfinancetracker.service.TransactionService;

@RestController
@RequestMapping("/transactions")
@CrossOrigin(origins = "*")
public class TransactionController {

    @Autowired
    private TransactionService service;

    // Create Transaction
    @PostMapping
    public Transaction saveTransaction(@RequestBody Transaction transaction) {
        return service.saveTransaction(transaction);
    }

    // Get All Transactions
    @GetMapping
    public List<Transaction> getAllTransactions() {
        return service.getAllTransactions();
    }

    // Get Transaction By Id
    @GetMapping("/{id}")
    public Transaction getTransactionById(@PathVariable Integer id) {
        return service.getTransactionById(id);
    }

    // Update Transaction
    @PutMapping("/{id}")
    public Transaction updateTransaction(@PathVariable Integer id,
                                         @RequestBody Transaction transaction) {

        transaction.setTransactionId(id);
        return service.updateTransaction(transaction);
    }

    // Delete Transaction
    @DeleteMapping("/{id}")
    public String deleteTransaction(@PathVariable Integer id) {
        return service.deleteTransaction(id);
    }
}