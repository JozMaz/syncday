-- Capped writes, each a single statement: Neon's HTTP driver has no interactive
-- transactions, and a count followed by an insert lets concurrent requests all
-- pass the count. Each function takes a lock first; under read committed every
-- query inside a volatile function then sees a fresh snapshot, so the count
-- includes whatever the previous lock holder committed.

CREATE OR REPLACE FUNCTION syncday_create_group(
  p_group_id text,
  p_name text,
  p_owner_id text,
  p_member_id text,
  p_max_owned integer
) RETURNS text LANGUAGE plpgsql VOLATILE AS $$
BEGIN
  PERFORM 1 FROM users WHERE id = p_owner_id AND deleted_at IS NULL FOR NO KEY UPDATE;
  IF NOT FOUND THEN
    RETURN 'gone';
  END IF;

  IF p_max_owned IS NOT NULL AND (
    SELECT count(*) FROM groups WHERE owner_id = p_owner_id AND deleted_at IS NULL
  ) >= p_max_owned THEN
    RETURN 'limit';
  END IF;

  INSERT INTO groups (id, name, owner_id) VALUES (p_group_id, p_name, p_owner_id);
  INSERT INTO group_members (id, group_id, user_id, role)
  VALUES (p_member_id, p_group_id, p_owner_id, 'owner');
  RETURN 'created';
END;
$$;
--> statement-breakpoint
CREATE OR REPLACE FUNCTION syncday_join_group(
  p_member_id text,
  p_group_id text,
  p_user_id text,
  p_role text,
  p_max_members integer
) RETURNS text LANGUAGE plpgsql VOLATILE AS $$
BEGIN
  PERFORM 1 FROM groups WHERE id = p_group_id AND deleted_at IS NULL FOR NO KEY UPDATE;
  IF NOT FOUND THEN
    RETURN 'gone';
  END IF;

  UPDATE group_members
  SET role = CASE WHEN role = 'owner' THEN role ELSE p_role END, updated_at = now()
  WHERE group_id = p_group_id AND user_id = p_user_id AND deleted_at IS NULL;
  IF FOUND THEN
    RETURN 'present';
  END IF;

  IF (
    SELECT count(*) FROM group_members WHERE group_id = p_group_id AND deleted_at IS NULL
  ) >= p_max_members THEN
    RETURN 'full';
  END IF;

  INSERT INTO group_members (id, group_id, user_id, role)
  VALUES (p_member_id, p_group_id, p_user_id, p_role)
  ON CONFLICT (group_id, user_id) DO UPDATE SET
    deleted_at = NULL,
    role = CASE WHEN group_members.role = 'owner' THEN 'owner' ELSE excluded.role END,
    updated_at = now();
  RETURN 'joined';
END;
$$;
--> statement-breakpoint
CREATE OR REPLACE FUNCTION syncday_issue_invite(
  p_invite_id text,
  p_group_id text,
  p_email text,
  p_role text,
  p_token_hash text,
  p_sender_id text,
  p_expires_at timestamptz,
  p_max_members integer,
  p_sender_daily integer,
  p_recipient_daily integer
) RETURNS text LANGUAGE plpgsql VOLATILE AS $$
BEGIN
  -- Only a group's owner invites, so the sender's lock also covers its seats.
  PERFORM pg_advisory_xact_lock(hashtextextended('syncday.invite.sender:' || p_sender_id, 0));
  PERFORM pg_advisory_xact_lock(hashtextextended('syncday.invite.recipient:' || p_email, 0));

  IF (
    SELECT count(*) FROM group_invites
    WHERE invited_by = p_sender_id AND created_at > now() - interval '1 day'
  ) >= p_sender_daily THEN
    RETURN 'sender_limit';
  END IF;

  IF (
    SELECT count(*) FROM group_invites
    WHERE email = p_email AND created_at > now() - interval '1 day'
  ) >= p_recipient_daily THEN
    RETURN 'recipient_limit';
  END IF;

  IF (
    SELECT count(*) FROM group_members WHERE group_id = p_group_id AND deleted_at IS NULL
  ) + (
    SELECT count(*) FROM group_invites
    WHERE group_id = p_group_id AND status = 'pending' AND expires_at > now() AND email <> p_email
  ) >= p_max_members THEN
    RETURN 'full';
  END IF;

  UPDATE group_invites SET status = 'revoked', updated_at = now()
  WHERE group_id = p_group_id AND email = p_email AND status = 'pending';

  INSERT INTO group_invites (id, group_id, email, role, token_hash, invited_by, expires_at)
  VALUES (p_invite_id, p_group_id, p_email, p_role, p_token_hash, p_sender_id, p_expires_at);
  RETURN 'issued';
END;
$$;
