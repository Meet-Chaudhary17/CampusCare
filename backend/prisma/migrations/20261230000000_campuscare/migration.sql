-- Reconcile installations originally provisioned via db push and clean installs.
-- Keep the old columns readable until the previous Render release is retired.
ALTER TABLE student ADD COLUMN IF NOT EXISTS floor integer NOT NULL DEFAULT 0;
ALTER TABLE staff ADD COLUMN IF NOT EXISTS phone_number varchar(20),
  ADD COLUMN IF NOT EXISTS floor integer,
  ADD COLUMN IF NOT EXISTS primary_role "ServiceRole" NOT NULL DEFAULT 'CLEANING',
  ADD COLUMN IF NOT EXISTS secondary_role "ServiceRole",
  ADD COLUMN IF NOT EXISTS current_workload double precision NOT NULL DEFAULT 0;
ALTER TABLE service_request ADD COLUMN IF NOT EXISTS paused_duration integer;
ALTER TABLE account_credentials ADD COLUMN IF NOT EXISTS session_version integer NOT NULL DEFAULT 0;
ALTER TABLE otp_verification ALTER COLUMN user_id DROP NOT NULL,
  ALTER COLUMN otp_code TYPE varchar(64),
  ADD COLUMN IF NOT EXISTS payload text,
  ADD COLUMN IF NOT EXISTS scope varchar(200);
CREATE UNIQUE INDEX IF NOT EXISTS otp_verification_scope_key ON otp_verification(scope);
CREATE INDEX IF NOT EXISTS staff_block_id_service_role_is_active_idx ON staff(block_id,service_role,is_active);
CREATE INDEX IF NOT EXISTS service_request_assigned_staff_id_request_status_idx ON service_request(assigned_staff_id,request_status);
CREATE INDEX IF NOT EXISTS service_request_category_id_room_number_request_status_idx ON service_request(category_id,room_number,request_status);
CREATE INDEX IF NOT EXISTS service_request_student_id_created_at_idx ON service_request(student_id,created_at);
CREATE INDEX IF NOT EXISTS student_block_id_room_number_idx ON student(block_id,room_number);
