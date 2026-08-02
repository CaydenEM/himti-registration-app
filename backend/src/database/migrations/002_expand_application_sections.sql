SET search_path TO public;

ALTER TABLE divisions
    ADD COLUMN IF NOT EXISTS commission_number INTEGER,
    ADD COLUMN IF NOT EXISTS commission_name VARCHAR(100);

ALTER TABLE himti_applications
    ADD COLUMN IF NOT EXISTS gpa NUMERIC(3, 2),
    ADD COLUMN IF NOT EXISTS line_id VARCHAR(100),
    ADD COLUMN IF NOT EXISTS division_id_2 UUID REFERENCES divisions(id),
    ADD COLUMN IF NOT EXISTS reason_for_joining_2 TEXT,
    ADD COLUMN IF NOT EXISTS division_id_3 UUID REFERENCES divisions(id),
    ADD COLUMN IF NOT EXISTS reason_for_joining_3 TEXT,
    ADD COLUMN IF NOT EXISTS cv_url TEXT,
    ADD COLUMN IF NOT EXISTS commitment_letter_url TEXT;

DO $$ BEGIN
    ALTER TABLE himti_applications
        ADD CONSTRAINT chk_application_gpa
        CHECK (gpa IS NULL OR (gpa >= 0 AND gpa <= 4));
EXCEPTION
    WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
    ALTER TABLE himti_applications
        ADD CONSTRAINT chk_application_distinct_divisions
        CHECK (
            (division_id_2 IS NULL OR division_id_2 <> division_id)
            AND (division_id_3 IS NULL OR division_id_3 <> division_id)
            AND (division_id_2 IS NULL OR division_id_3 IS NULL OR division_id_2 <> division_id_3)
        );
EXCEPTION
    WHEN duplicate_object THEN NULL;
END $$;

CREATE INDEX IF NOT EXISTS idx_applications_division_2 ON himti_applications(division_id_2);
CREATE INDEX IF NOT EXISTS idx_applications_division_3 ON himti_applications(division_id_3);
