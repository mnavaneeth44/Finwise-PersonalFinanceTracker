package com.ty.personalfinancetracker.service;

import java.util.List;
import java.util.Optional;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import com.ty.personalfinancetracker.entity.Transaction;
import com.ty.personalfinancetracker.repository.TransactionRepository;

@Service
public class TransactionService {

    @Autowired
    private TransactionRepository repository;

    // Save Transaction
    public Transaction saveTransaction(Transaction transaction) {
        return repository.save(transaction);
    }

    // Get All Transactions
    public List<Transaction> getAllTransactions() {
        return repository.findAll();
    }

    // Get Transaction By Id
    public Transaction getTransactionById(Integer id) {
        Optional<Transaction> optional = repository.findById(id);
        return optional.orElse(null);
    }

    // Update Transaction
    public Transaction updateTransaction(Transaction transaction) {
        return repository.save(transaction);
    }

    // Delete Transaction
    public String deleteTransaction(Integer id) {
        repository.deleteById(id);
        return "Transaction Deleted Successfully";
    }
}