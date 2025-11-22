-- =====================================================
-- SGMN-Édu - Schéma de base de données PostgreSQL
-- Système de Gestion Médicale Numérique Éducatif
-- =====================================================

-- Extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- =====================================================
-- TABLE: users
-- Utilisateurs du système (patients, médecins, etc.)
-- =====================================================
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    email VARCHAR(255) UNIQUE NOT NULL,
    password TEXT NOT NULL,
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100) NOT NULL,
    phone VARCHAR(20),
    role VARCHAR(50) NOT NULL CHECK (role IN ('patient', 'doctor', 'nurse', 'pharmacist', 'admin', 'super_admin', 'quality_manager')),
    specialty VARCHAR(100), -- Pour les médecins
    rpps VARCHAR(50), -- Numéro professionnel
    is_active BOOLEAN DEFAULT FALSE,
    last_login TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_role ON users(role);
CREATE INDEX idx_users_is_active ON users(is_active);

-- =====================================================
-- TABLE: patients
-- Informations spécifiques aux patients
-- =====================================================
CREATE TABLE patients (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    pid VARCHAR(10) UNIQUE NOT NULL, -- Patient Internal ID
    date_of_birth DATE,
    gender VARCHAR(20) CHECK (gender IN ('male', 'female', 'other')),
    blood_group VARCHAR(10),
    address TEXT,
    emergency_contact TEXT,
    medical_history TEXT,
    photo_url TEXT,
    anip VARCHAR(50), -- Pour future intégration
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_patients_pid ON patients(pid);
CREATE INDEX idx_patients_user_id ON patients(user_id);

-- =====================================================
-- TABLE: facilities
-- Établissements de santé
-- =====================================================
CREATE TABLE facilities (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    type VARCHAR(50) CHECK (type IN ('hospital', 'clinic', 'health_center')),
    address TEXT,
    city VARCHAR(100),
    phone VARCHAR(20),
    email VARCHAR(255),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- =====================================================
-- TABLE: consultations
-- Consultations médicales
-- =====================================================
CREATE TABLE consultations (
    id SERIAL PRIMARY KEY,
    patient_id UUID REFERENCES patients(id) ON DELETE CASCADE,
    doctor_id UUID REFERENCES users(id),
    facility_id INTEGER REFERENCES facilities(id),
    consultation_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    reason TEXT NOT NULL,
    diagnosis TEXT NOT NULL,
    diagnosis_code VARCHAR(20), -- ICD-11
    notes TEXT,
    treatment_plan TEXT,
    follow_up_date DATE,
    status VARCHAR(20) DEFAULT 'completed' CHECK (status IN ('scheduled', 'completed', 'cancelled')),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_consultations_patient_id ON consultations(patient_id);
CREATE INDEX idx_consultations_doctor_id ON consultations(doctor_id);
CREATE INDEX idx_consultations_date ON consultations(consultation_date);

-- =====================================================
-- TABLE: vitals
-- Constantes vitales
-- =====================================================
CREATE TABLE vitals (
    id SERIAL PRIMARY KEY,
    consultation_id INTEGER REFERENCES consultations(id) ON DELETE CASCADE,
    patient_id UUID REFERENCES patients(id) ON DELETE CASCADE,
    weight DECIMAL(5,2), -- kg
    height INTEGER, -- cm
    bmi DECIMAL(4,2), -- Calculé automatiquement
    blood_pressure_systolic INTEGER,
    blood_pressure_diastolic INTEGER,
    heart_rate INTEGER,
    temperature DECIMAL(4,2), -- °C
    spo2 INTEGER, -- %
    recorded_by UUID REFERENCES users(id),
    recorded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_vitals_patient_id ON vitals(patient_id);
CREATE INDEX idx_vitals_consultation_id ON vitals(consultation_id);

-- =====================================================
-- TABLE: allergies
-- Allergies des patients
-- =====================================================
CREATE TABLE allergies (
    id SERIAL PRIMARY KEY,
    patient_id UUID REFERENCES patients(id) ON DELETE CASCADE,
    allergen VARCHAR(255) NOT NULL,
    reaction TEXT,
    severity VARCHAR(20) CHECK (severity IN ('mild', 'moderate', 'severe')),
    recorded_by UUID REFERENCES users(id),
    recorded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_allergies_patient_id ON allergies(patient_id);

-- =====================================================
-- TABLE: vaccinations
-- Vaccinations des patients
-- =====================================================
CREATE TABLE vaccinations (
    id SERIAL PRIMARY KEY,
    patient_id UUID REFERENCES patients(id) ON DELETE CASCADE,
    vaccine_name VARCHAR(255) NOT NULL,
    vaccine_code VARCHAR(50),
    dose_number INTEGER,
    administered_date DATE NOT NULL,
    next_dose_date DATE,
    administered_by UUID REFERENCES users(id),
    facility_id INTEGER REFERENCES facilities(id),
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_vaccinations_patient_id ON vaccinations(patient_id);

-- =====================================================
-- TABLE: prescriptions
-- Ordonnances
-- =====================================================
CREATE TABLE prescriptions (
    id SERIAL PRIMARY KEY,
    consultation_id INTEGER REFERENCES consultations(id) ON DELETE SET NULL,
    patient_id UUID REFERENCES patients(id) ON DELETE CASCADE,
    doctor_id UUID REFERENCES users(id),
    prescription_code VARCHAR(50) UNIQUE NOT NULL,
    valid_until TIMESTAMP NOT NULL,
    instructions TEXT,
    status VARCHAR(20) DEFAULT 'active' CHECK (status IN ('active', 'delivered', 'expired', 'cancelled')),
    qr_code TEXT, -- Base64 du QR code
    delivered_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_prescriptions_patient_id ON prescriptions(patient_id);
CREATE INDEX idx_prescriptions_code ON prescriptions(prescription_code);
CREATE INDEX idx_prescriptions_status ON prescriptions(status);

-- =====================================================
-- TABLE: prescription_medications
-- Médicaments dans une ordonnance
-- =====================================================
CREATE TABLE prescription_medications (
    id SERIAL PRIMARY KEY,
    prescription_id INTEGER REFERENCES prescriptions(id) ON DELETE CASCADE,
    medication_name VARCHAR(255) NOT NULL,
    medication_code VARCHAR(50), -- Code DCI
    dosage VARCHAR(100) NOT NULL,
    frequency VARCHAR(100) NOT NULL,
    duration INTEGER NOT NULL,
    duration_unit VARCHAR(20) DEFAULT 'days' CHECK (duration_unit IN ('days', 'weeks', 'months')),
    quantity INTEGER,
    instructions TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_prescription_medications_prescription_id ON prescription_medications(prescription_id);

-- =====================================================
-- TABLE: pharmacies
-- Pharmacies
-- =====================================================
CREATE TABLE pharmacies (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    address TEXT NOT NULL,
    city VARCHAR(100) DEFAULT 'Cotonou',
    latitude DECIMAL(10, 8),
    longitude DECIMAL(11, 8),
    phone VARCHAR(20) NOT NULL,
    email VARCHAR(255),
    opening_hours JSONB,
    is_24h BOOLEAN DEFAULT FALSE,
    manager_id UUID REFERENCES users(id),
    status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'active', 'inactive')),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_pharmacies_status ON pharmacies(status);
CREATE INDEX idx_pharmacies_location ON pharmacies(latitude, longitude);

-- =====================================================
-- TABLE: pharmacy_stock
-- Stock des pharmacies
-- =====================================================
CREATE TABLE pharmacy_stock (
    id SERIAL PRIMARY KEY,
    pharmacy_id INTEGER REFERENCES pharmacies(id) ON DELETE CASCADE,
    medication_name VARCHAR(255) NOT NULL,
    medication_code VARCHAR(50),
    quantity INTEGER NOT NULL DEFAULT 0,
    price DECIMAL(10, 2),
    expiry_date DATE,
    updated_by UUID REFERENCES users(id),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(pharmacy_id, medication_name)
);

CREATE INDEX idx_pharmacy_stock_pharmacy_id ON pharmacy_stock(pharmacy_id);
CREATE INDEX idx_pharmacy_stock_medication_name ON pharmacy_stock(medication_name);
CREATE INDEX idx_pharmacy_stock_quantity ON pharmacy_stock(quantity);

-- =====================================================
-- TABLE: deliveries
-- Délivrances d'ordonnances
-- =====================================================
CREATE TABLE deliveries (
    id SERIAL PRIMARY KEY,
    prescription_id INTEGER REFERENCES prescriptions(id) ON DELETE CASCADE,
    pharmacy_id INTEGER REFERENCES pharmacies(id),
    pharmacist_id UUID REFERENCES users(id),
    delivered_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    items JSONB NOT NULL, -- Liste des médicaments délivrés
    total_amount DECIMAL(10, 2),
    notes TEXT
);

CREATE INDEX idx_deliveries_prescription_id ON deliveries(prescription_id);
CREATE INDEX idx_deliveries_pharmacy_id ON deliveries(pharmacy_id);

-- =====================================================
-- TABLE: feedback
-- Feedbacks et plaintes des patients
-- =====================================================
CREATE TABLE feedback (
    id SERIAL PRIMARY KEY,
    patient_id UUID REFERENCES patients(id) ON DELETE SET NULL,
    facility_id INTEGER REFERENCES facilities(id),
    visit_date DATE NOT NULL,
    incident_type VARCHAR(50) NOT NULL CHECK (incident_type IN (
        'wait_time', 'staff_behavior', 'treatment_quality', 
        'cleanliness', 'equipment', 'medication_error', 
        'communication', 'other'
    )),
    rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
    description TEXT NOT NULL,
    is_anonymous BOOLEAN DEFAULT FALSE,
    status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'in_progress', 'resolved')),
    resolved_at TIMESTAMP,
    submitted_by UUID REFERENCES users(id),
    submitted_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_feedback_status ON feedback(status);
CREATE INDEX idx_feedback_facility_id ON feedback(facility_id);
CREATE INDEX idx_feedback_submitted_at ON feedback(submitted_at);

-- =====================================================
-- TABLE: feedback_responses
-- Réponses aux feedbacks
-- =====================================================
CREATE TABLE feedback_responses (
    id SERIAL PRIMARY KEY,
    feedback_id INTEGER REFERENCES feedback(id) ON DELETE CASCADE,
    responder_id UUID REFERENCES users(id),
    response_text TEXT NOT NULL,
    action_taken TEXT,
    responded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_feedback_responses_feedback_id ON feedback_responses(feedback_id);

-- =====================================================
-- TABLE: reminders
-- Rappels (RDV, vaccinations, médicaments)
-- =====================================================
CREATE TABLE reminders (
    id SERIAL PRIMARY KEY,
    patient_id UUID REFERENCES patients(id) ON DELETE CASCADE,
    consultation_id INTEGER REFERENCES consultations(id) ON DELETE SET NULL,
    prescription_id INTEGER REFERENCES prescriptions(id) ON DELETE SET NULL,
    reminder_type VARCHAR(50) NOT NULL CHECK (reminder_type IN ('appointment', 'vaccination', 'medication', 'follow_up')),
    scheduled_date TIMESTAMP NOT NULL,
    medication_name VARCHAR(255),
    frequency VARCHAR(100),
    status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'sent', 'cancelled')),
    sent_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_reminders_patient_id ON reminders(patient_id);
CREATE INDEX idx_reminders_scheduled_date ON reminders(scheduled_date);
CREATE INDEX idx_reminders_status ON reminders(status);

-- =====================================================
-- TABLE: audit_logs
-- Journal d'audit pour traçabilité
-- =====================================================
CREATE TABLE audit_logs (
    id SERIAL PRIMARY KEY,
    user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    action VARCHAR(100) NOT NULL,
    resource_type VARCHAR(50),
    resource_id INTEGER,
    details JSONB,
    ip_address VARCHAR(45),
    user_agent TEXT,
    timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_audit_logs_user_id ON audit_logs(user_id);
CREATE INDEX idx_audit_logs_action ON audit_logs(action);
CREATE INDEX idx_audit_logs_timestamp ON audit_logs(timestamp);

-- =====================================================
-- FONCTIONS ET TRIGGERS
-- =====================================================

-- Fonction pour mettre à jour updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Triggers pour updated_at
CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_patients_updated_at BEFORE UPDATE ON patients
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_consultations_updated_at BEFORE UPDATE ON consultations
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_prescriptions_updated_at BEFORE UPDATE ON prescriptions
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_pharmacies_updated_at BEFORE UPDATE ON pharmacies
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_pharmacy_stock_updated_at BEFORE UPDATE ON pharmacy_stock
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- =====================================================
-- DONNÉES DE TEST
-- =====================================================

-- Insérer des établissements fictifs
INSERT INTO facilities (name, type, address, city, phone, email) VALUES
('CHU-Édu', 'hospital', 'Avenue de la Santé', 'Cotonou', '+229 21 30 00 00', 'contact@chu-edu.bj'),
('CMS-Édu', 'health_center', 'Quartier Akpakpa', 'Cotonou', '+229 21 31 00 00', 'contact@cms-edu.bj'),
('Clinique-Édu', 'clinic', 'Boulevard Saint-Michel', 'Cotonou', '+229 21 32 00 00', 'contact@clinique-edu.bj');

-- =====================================================
-- VUES UTILES
-- =====================================================

-- Vue pour les statistiques de feedback
CREATE OR REPLACE VIEW feedback_stats AS
SELECT 
    facility_id,
    COUNT(*) as total_feedback,
    AVG(rating) as average_rating,
    COUNT(CASE WHEN status = 'pending' THEN 1 END) as pending_count,
    COUNT(CASE WHEN status = 'resolved' THEN 1 END) as resolved_count
FROM feedback
GROUP BY facility_id;

-- Vue pour le stock faible
CREATE OR REPLACE VIEW low_stock_alert AS
SELECT 
    ps.*,
    p.name as pharmacy_name,
    p.phone as pharmacy_phone
FROM pharmacy_stock ps
JOIN pharmacies p ON ps.pharmacy_id = p.id
WHERE ps.quantity < 10 AND ps.quantity > 0;

-- =====================================================
-- PERMISSIONS RLS (Row Level Security)
-- =====================================================

-- Activer RLS sur les tables sensibles
ALTER TABLE patients ENABLE ROW LEVEL SECURITY;
ALTER TABLE consultations ENABLE ROW LEVEL SECURITY;
ALTER TABLE prescriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE feedback ENABLE ROW LEVEL SECURITY;

-- Politique: Les patients peuvent voir leurs propres données
CREATE POLICY patients_select_own ON patients
    FOR SELECT
    USING (user_id = auth.uid());

-- Politique: Les médecins/infirmiers peuvent voir tous les patients
CREATE POLICY medical_staff_select_patients ON patients
    FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM users 
            WHERE id = auth.uid() 
            AND role IN ('doctor', 'nurse', 'admin', 'super_admin')
        )
    );

-- =====================================================
-- COMMENTAIRES SUR LES TABLES
-- =====================================================

COMMENT ON TABLE users IS 'Utilisateurs du système (tous les rôles)';
COMMENT ON TABLE patients IS 'Informations spécifiques aux patients avec PID unique';
COMMENT ON TABLE consultations IS 'Consultations médicales avec diagnostics ICD-11';
COMMENT ON TABLE prescriptions IS 'Ordonnances numériques avec QR code';
COMMENT ON TABLE pharmacies IS 'Pharmacies avec géolocalisation';
COMMENT ON TABLE pharmacy_stock IS 'Stock des médicaments par pharmacie';
COMMENT ON TABLE feedback IS 'Feedbacks et plaintes des patients (anonymes ou non)';
COMMENT ON TABLE audit_logs IS 'Journal d''audit pour traçabilité complète';

-- =====================================================
-- FIN DU SCHÉMA
-- =====================================================