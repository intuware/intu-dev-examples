CREATE TABLE IF NOT EXISTS appointments (
    id SERIAL PRIMARY KEY,
    patient_id VARCHAR(50),
    patient_name VARCHAR(200),
    patient_email VARCHAR(200),
    appointment_date TIMESTAMP,
    provider_name VARCHAR(200),
    department VARCHAR(100),
    status VARCHAR(20) DEFAULT 'scheduled',
    reminder_sent BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT NOW()
);
INSERT INTO appointments (patient_id, patient_name, patient_email, appointment_date, provider_name, department) VALUES
('PAT001', 'John Smith', 'john.smith@example.com', NOW() + INTERVAL '1 day', 'Dr. Robert Johnson', 'Cardiology'),
('PAT002', 'Jane Doe', 'jane.doe@example.com', NOW() + INTERVAL '2 days', 'Dr. Sarah Williams', 'Orthopedics'),
('PAT003', 'Bob Wilson', 'bob.wilson@example.com', NOW() + INTERVAL '3 days', 'Dr. Emily Chen', 'Primary Care');
