CREATE TABLE IF NOT EXISTS remittance_payments (
    id SERIAL PRIMARY KEY,
    claim_id VARCHAR(50),
    payment_amount DECIMAL(10,2),
    patient_id VARCHAR(50),
    payer_id VARCHAR(50),
    payment_date VARCHAR(20),
    raw_835 TEXT,
    created_at TIMESTAMP DEFAULT NOW()
);
