-- One department per person. Apply after member-role-with-department.schema.sql and
-- department-scope.schema.sql.
--
-- Problem: Users & access edits app_users.department_id, but the member portal (member_department:
-- header, nav, dashboard) and department scoping read the CURRENT-semester roster entry's
-- department_id. Changing a member to Marcom in Users & access left their roster entry on Tech (or
-- empty), so they still saw the Technology workspace.
--
-- Fix:
--   1. When an account's department changes, its current-semester roster entries follow.
--   2. member_department falls back to the account's department when the roster entry has none.
--   3. One-time repair: copy each non-admin account's department onto its current-semester entries.
BEGIN;

-- 1. Account department -> current-semester roster entries.
CREATE OR REPLACE FUNCTION public.app_users_sync_roster_department()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  IF NEW.role <> 'ADMIN' AND NEW.department_id IS NOT NULL THEN
    UPDATE public.roster_members rm
       SET department_id = NEW.department_id,
           department    = public.department_label(NEW.department_id)
      FROM public.semesters s
     WHERE rm.user_id = NEW.id
       AND rm.semester_id = s.id AND s.is_current
       AND rm.department_id IS DISTINCT FROM NEW.department_id;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS app_users_sync_roster_department ON public.app_users;
CREATE TRIGGER app_users_sync_roster_department
AFTER UPDATE OF department_id, role ON public.app_users
FOR EACH ROW EXECUTE FUNCTION public.app_users_sync_roster_department();

REVOKE ALL ON FUNCTION public.app_users_sync_roster_department() FROM PUBLIC, anon, authenticated;

-- 2. Portal department: roster entry first, account as fallback.
CREATE OR REPLACE FUNCTION public.member_department(p_actor_id uuid)
RETURNS text
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT d.code::text
    FROM public.member_eligibility(p_actor_id) e
    JOIN public.roster_members rm ON rm.id = e.roster_member_id
    JOIN public.app_users u ON u.id = p_actor_id
    JOIN public.departments d ON d.id = coalesce(rm.department_id, u.department_id);
$$;

REVOKE ALL ON FUNCTION public.member_department(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.member_department(uuid) TO service_role;

-- 3. Repair existing mismatches (the account is what admins see and edit in Users & access).
UPDATE public.roster_members rm
   SET department_id = u.department_id,
       department    = public.department_label(u.department_id)
  FROM public.app_users u, public.semesters s
 WHERE rm.user_id = u.id
   AND u.role <> 'ADMIN' AND u.department_id IS NOT NULL
   AND rm.semester_id = s.id AND s.is_current
   AND rm.department_id IS DISTINCT FROM u.department_id;

COMMIT;
