
package com.ty.personalfinancetracker.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.ty.personalfinancetracker.entity.Transaction;

public interface TransactionRepository extends JpaRepository<Transaction, Integer> {

	// Find transactions using PhonePe Transaction ID
	List<Transaction> findByPhonePeTransactionId(String phonePeTransactionId);

	// Find transactions using UTR
	List<Transaction> findByUtr(String utr);

}
