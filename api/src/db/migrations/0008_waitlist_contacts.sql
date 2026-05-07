CREATE TABLE IF NOT EXISTS waitlist_contacts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name varchar(120) NOT NULL,
  phone varchar(32) NOT NULL,
  city varchar(80),
  status varchar(32) NOT NULL DEFAULT 'new',
  created_at timestamptz NOT NULL DEFAULT now(),
  first_message_sent boolean NOT NULL DEFAULT false
);

CREATE UNIQUE INDEX IF NOT EXISTS waitlist_contacts_phone_unique
  ON waitlist_contacts(phone);

CREATE INDEX IF NOT EXISTS waitlist_contacts_status_created_at_idx
  ON waitlist_contacts(status, created_at);

CREATE INDEX IF NOT EXISTS waitlist_contacts_created_at_idx
  ON waitlist_contacts(created_at);
