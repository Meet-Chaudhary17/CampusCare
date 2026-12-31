-- Old clients can still register while the new backend rolls out.
ALTER TABLE staff ADD COLUMN IF NOT EXISTS employee_id VARCHAR(50);
CREATE UNIQUE INDEX IF NOT EXISTS staff_employee_id_key ON staff(employee_id);
