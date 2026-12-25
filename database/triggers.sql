-- ==========================================
-- SECTION 8: DATABASE TRIGGERS
-- ==========================================

-- 1. Add updated_at to departments
ALTER TABLE departments
ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP;

-- 2. Add updated_at to programs
ALTER TABLE programs
ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP;


-- 3. Create reusable timestamp function
CREATE OR REPLACE FUNCTION update_modified_timestamp()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;


-- 4. Department update trigger
DROP TRIGGER IF EXISTS trg_departments_updated
ON departments;

CREATE TRIGGER trg_departments_updated
BEFORE UPDATE ON departments
FOR EACH ROW
EXECUTE FUNCTION update_modified_timestamp();


-- 5. Program update trigger
DROP TRIGGER IF EXISTS trg_programs_updated
ON programs;

CREATE TRIGGER trg_programs_updated
BEFORE UPDATE ON programs
FOR EACH ROW
EXECUTE FUNCTION update_modified_timestamp();