ALTER TABLE waitlist_contacts
  ADD COLUMN IF NOT EXISTS email varchar(320),
  ADD COLUMN IF NOT EXISTS source varchar(32) NOT NULL DEFAULT 'waitlist',
  ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();

UPDATE waitlist_contacts
SET email = lower(regexp_replace(phone, '\D', '', 'g')) || '@legacy.waitlist.local'
WHERE email IS NULL;

ALTER TABLE waitlist_contacts
  ALTER COLUMN email SET NOT NULL,
  ALTER COLUMN phone DROP NOT NULL;

DROP INDEX IF EXISTS waitlist_contacts_phone_unique;

CREATE UNIQUE INDEX IF NOT EXISTS waitlist_contacts_email_unique
  ON waitlist_contacts(email);

CREATE INDEX IF NOT EXISTS waitlist_contacts_phone_idx
  ON waitlist_contacts(phone);
