CREATE TABLE IF NOT EXISTS charges (
    id SERIAL PRIMARY KEY,
    charge_id VARCHAR(50),
    patient_id VARCHAR(50),
    procedure_code VARCHAR(20),
    procedure_desc VARCHAR(200),
    amount DECIMAL(10,2),
    provider_id VARCHAR(50),
    service_date VARCHAR(20),
    raw_dft TEXT,
    created_at TIMESTAMP DEFAULT NOW()
);
