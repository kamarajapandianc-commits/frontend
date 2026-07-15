-- 1. Create Officers Table
CREATE TABLE IF NOT EXISTS officers (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(100) UNIQUE NOT NULL,
  password VARCHAR(100) NOT NULL,
  role VARCHAR(50) DEFAULT 'collector', -- 'admin' or 'collector'
  ward VARCHAR(10) NOT NULL,
  panchayat VARCHAR(100) DEFAULT 'Peraiyur Town Panchayat'
);

-- 2. Create Properties (Houses) Table
CREATE TABLE IF NOT EXISTS properties (
  id VARCHAR(50) PRIMARY KEY,
  property_number VARCHAR(50) UNIQUE NOT NULL,
  door_number VARCHAR(50) NOT NULL,
  owner_name VARCHAR(100) NOT NULL,
  owner_phone VARCHAR(10) NOT NULL,
  street VARCHAR(100) NOT NULL,
  ward_number VARCHAR(10) NOT NULL,
  latitude DOUBLE PRECISION NOT NULL,
  longitude DOUBLE PRECISION NOT NULL,
  property_type VARCHAR(50) DEFAULT 'Residential',
  image_url VARCHAR(255),
  verification_status VARCHAR(50) DEFAULT 'Verified',
  last_visit_date DATE
);

-- 3. Create Solid Waste Collections Table
CREATE TABLE IF NOT EXISTS collections (
  id VARCHAR(50) PRIMARY KEY,
  property_id VARCHAR(50) REFERENCES properties(id) ON DELETE CASCADE,
  collected_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  waste_given BOOLEAN DEFAULT TRUE, -- TRUE = gave waste, FALSE = did not give
  is_segregated BOOLEAN NOT NULL,
  photo_url VARCHAR(255),
  sms_sent BOOLEAN DEFAULT FALSE,
  officer_id INT REFERENCES officers(id),
  collected_date DATE DEFAULT CURRENT_DATE
);

-- 4. Create Daily Summaries Table
CREATE TABLE IF NOT EXISTS daily_summaries (
  id VARCHAR(50) PRIMARY KEY,
  summary_date DATE UNIQUE NOT NULL,
  total_houses INTEGER DEFAULT 0,
  total_given INTEGER DEFAULT 0,
  total_not_given INTEGER DEFAULT 0,
  total_segregated INTEGER DEFAULT 0,
  last_updated TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 5. Create SMS History logs Table
CREATE TABLE IF NOT EXISTS sms_history (
  id SERIAL PRIMARY KEY,
  owner_name VARCHAR(100) NOT NULL,
  phone_number VARCHAR(10) NOT NULL,
  message TEXT NOT NULL,
  sent_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  status VARCHAR(50) DEFAULT 'Delivered'
);

-- 5. Seed Mock Officers
INSERT INTO officers (name, email, password, role, ward)
VALUES 
('செல்வம்', 'officer@panchayat.in', '123456', 'collector', '03'),
('மீனாட்சி', 'admin@panchayat.in', 'admin123', 'admin', 'All')
ON CONFLICT (email) DO NOTHING;

-- 6. Seed Mock Properties (Houses in Peraiyur)
INSERT INTO properties (id, property_number, door_number, owner_name, owner_phone, street, ward_number, latitude, longitude, property_type, image_url, verification_status, last_visit_date)
VALUES
('prop-1', 'TP-W03-00001', '12/4', 'காமராஜ் பாண்டியன்', '9876543210', 'மெயின் ரோடு', '03', 9.735821, 77.789240, 'Residential', 'https://images.unsplash.com/photo-1570129477492-45c003edd2be?q=80&w=400', 'Verified', '2026-07-14'),
('prop-2', 'TP-W03-00002', '12/5', 'முத்து கிருஷ்ணன்', '9845612307', 'மெயின் ரோடு', '03', 9.736120, 77.790110, 'Residential', 'https://images.unsplash.com/photo-1564013799919-ab600027ffc6?q=80&w=400', 'Verified', '2026-07-14'),
('prop-3', 'TP-W03-00003', '5/18', 'சின்னச்சாமி', '9043215789', 'சன்னாசி தெரு', '03', 9.735110, 77.788910, 'Residential', 'https://images.unsplash.com/photo-1570129477492-45c003edd2be?q=80&w=400', 'Verified', '2026-07-14'),
('prop-4', 'TP-W04-00001', '4/110', 'மீனாம்பாள்', '9443210987', 'நேதாஜி ரோடு', '04', 9.738012, 77.792110, 'Residential', 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?q=80&w=400', 'Verified', '2026-07-14'),
('prop-5', 'TP-W05-00001', '8/3B', 'கணேசன் மூர்த்தி', '9150021436', 'பஜார் வீதி', '05', 9.734210, 77.787120, 'Commercial', 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?q=80&w=400', 'Verified', '2026-07-14')
ON CONFLICT (property_number) DO NOTHING;
