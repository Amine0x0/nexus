DO $$
DECLARE p text; s text; r text;
BEGIN
  FOREACH p IN ARRAY ARRAY[
    'chat:chat_user','fake:fake_service_user','study:study_user',
    'auth:auth_user','schedule:schedule_user','settings:settings_user'
  ] LOOP
    s := split_part(p, ':', 1);
    r := split_part(p, ':', 2);
    EXECUTE format('GRANT USAGE ON SCHEMA %I TO %I', s, r);
    EXECUTE format('GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA %I TO %I', s, r);
    EXECUTE format('GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA %I TO %I', s, r);
    EXECUTE format('ALTER DEFAULT PRIVILEGES FOR ROLE migrator IN SCHEMA %I GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO %I', s, r);
    EXECUTE format('ALTER DEFAULT PRIVILEGES FOR ROLE migrator IN SCHEMA %I GRANT USAGE, SELECT ON SEQUENCES TO %I', s, r);
  END LOOP;
END $$;
