-- The App Review demo account signs in with an address nobody reads, so it can
-- never open a confirmation link; feedback needs a confirmed address.
UPDATE "users" SET "email_verified" = true WHERE lower("email") = 'demo@getsyncday.com';
