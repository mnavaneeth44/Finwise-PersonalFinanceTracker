
CREATE DATABASE IF NOT EXISTS personal_finance_db;

USE personal_finance_db;

CREATE TABLE IF NOT EXISTS transaction (
    transaction_id INT NOT NULL AUTO_INCREMENT,
    title VARCHAR(255),
    amount DOUBLE,
    type VARCHAR(255),
    category VARCHAR(255),
    transaction_date DATE,
    transaction_time TIME,
    utr VARCHAR(255),
    phone_pe_transaction_id VARCHAR(255),
    instrument VARCHAR(255),
    source VARCHAR(255),

    PRIMARY KEY (transaction_id)
);
