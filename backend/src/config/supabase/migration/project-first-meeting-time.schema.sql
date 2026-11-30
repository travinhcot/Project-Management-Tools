-- When each project's first (kick-start) meeting happens. Apply after department-scope.schema.sql.
--
-- This is the meeting itself, not the kick-off email's send time (email_campaigns.scheduled_at).
-- The kick-off email reads it when it is sent, so changing it before the send updates the email.
-- ADMIN and DEPT_ADMIN can set it; a department admin only for their own department's projects.
BEGIN;

ALTER TABLE public.projects ADD COLUMN first_meeting_at timestamptz;

CREATE FUNCTION public.admin_set_project_first_meeting(
  p_actor_id uuid, p_project_id uuid, p_first_meeting_at timestamptz, p_request_id text
) RETURNS timestamptz
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE v_project public.projects;
BEGIN
  PERFORM public.assert_staff_actor(p_actor_id);
  SELECT * INTO v_project FROM public.projects WHERE id = p_project_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'PROJECT_NOT_FOUND' USING ERRCODE = 'P0002'; END IF;
  PERFORM public.department_scope_check(v_project.department_id);
  IF v_project.archived_at IS NOT NULL THEN
    RAISE EXCEPTION 'PROJECT_ARCHIVED' USING ERRCODE = 'P0001';
  END IF;

  UPDATE public.projects SET first_meeting_at = p_first_meeting_at WHERE id = p_project_id;

  INSERT INTO public.audit_events (actor_user_id, action, entity_type, entity_id, metadata, request_id)
  VALUES (p_actor_id, 'PROJECT_FIRST_MEETING_SET', 'PROJECT', p_project_id,
          jsonb_build_object('semester_id', v_project.semester_id,
                             'before', v_project.first_meeting_at, 'after', p_first_meeting_at),
          p_request_id);
  RETURN p_first_meeting_at;
END;
$$;

REVOKE ALL ON FUNCTION public.admin_set_project_first_meeting(uuid, uuid, timestamptz, text)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.admin_set_project_first_meeting(uuid, uuid, timestamptz, text)
  TO service_role;

COMMIT;
