-- Study mode: a researcher compares how well reviewers spot changes in meaning with and without
-- the tool's flags. The researcher keeps the answers ("ground truth") private; each participant
-- sees every pair once, with the flags shown for half of the pairs and hidden for the rest.

begin;

create type public.study_status as enum ('draft', 'open', 'closed');
create type public.study_condition as enum ('flags', 'no_flags');
create type public.study_answer as enum ('changed', 'unchanged', 'unsure');

create table public.study_sessions (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 200),
  status public.study_status not null default 'draft',
  created_by uuid not null default auth.uid() references auth.users (id),
  created_at timestamptz not null default now(),
  -- The seed behind the random order and the split into conditions, kept so that the plan can
  -- be explained afterwards.
  plan_seed text,
  started_at timestamptz,
  closed_at timestamptz
);

create index study_sessions_workspace_idx on public.study_sessions (workspace_id, created_at desc);

-- The pairs in a study, with the researcher's own answer for each. Only the owner can read it.
create table public.study_ground_truth (
  session_id uuid not null references public.study_sessions (id) on delete cascade,
  pair_id uuid not null references public.claim_pairs (id) on delete restrict,
  meaning_changed boolean not null,
  primary key (session_id, pair_id)
);

-- What each participant is shown, under which condition, and in which order.
create table public.study_assignments (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null,
  pair_id uuid not null,
  participant_id uuid not null references auth.users (id),
  condition public.study_condition not null,
  position integer not null check (position >= 1),
  foreign key (session_id, pair_id)
    references public.study_ground_truth (session_id, pair_id) on delete cascade,
  unique (session_id, participant_id, pair_id),
  unique (session_id, participant_id, position)
);

create index study_assignments_participant_pair_idx
  on public.study_assignments (participant_id, pair_id);

-- One answer per assignment, with how long the participant looked at the pair.
create table public.study_responses (
  assignment_id uuid primary key references public.study_assignments (id) on delete cascade,
  answer public.study_answer not null,
  shown_at timestamptz not null,
  answered_at timestamptz not null default now(),
  duration_ms integer not null check (duration_ms between 0 and 3600000)
);

-- Helpers. They run with the rights of their owner so that the policies below can ask about
-- other tables without running into those tables' own policies.

create function public.is_study_owner(target_session uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.study_sessions s
    join public.workspace_members m on m.workspace_id = s.workspace_id
    where s.id = target_session
      and m.user_id = (select auth.uid())
      and m.role = 'owner'
  );
$$;

-- True while an open study has this pair assigned to the signed-in person without flags.
create function public.flags_hidden_for_me(target_pair uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.study_assignments a
    join public.study_sessions s on s.id = a.session_id
    where a.pair_id = target_pair
      and a.participant_id = (select auth.uid())
      and a.condition = 'no_flags'
      and s.status = 'open'
  );
$$;

create function public.can_answer_assignment(target_assignment uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.study_assignments a
    join public.study_sessions s on s.id = a.session_id
    where a.id = target_assignment
      and a.participant_id = (select auth.uid())
      and s.status = 'open'
  );
$$;

alter table public.study_sessions enable row level security;
alter table public.study_ground_truth enable row level security;
alter table public.study_assignments enable row level security;
alter table public.study_responses enable row level security;

create policy study_sessions_select on public.study_sessions
  for select to authenticated
  using (public.is_workspace_member(workspace_id));

create policy study_ground_truth_select on public.study_ground_truth
  for select to authenticated
  using (public.is_study_owner(session_id));

create policy study_assignments_select on public.study_assignments
  for select to authenticated
  using (participant_id = (select auth.uid()) or public.is_study_owner(session_id));

-- The subquery is filtered by the assignments policy, so a person sees only their own answers
-- and the owner sees all of them.
create policy study_responses_select on public.study_responses
  for select to authenticated
  using (exists (select 1 from public.study_assignments a where a.id = assignment_id));

create policy study_responses_insert on public.study_responses
  for insert to authenticated
  with check (public.can_answer_assignment(assignment_id));

-- A person taking part in an open study must not see the flags of pairs that are assigned to
-- them without flags. This also empties the categories shown in the pair list for those pairs.
drop policy differences_select on public.differences;

create policy differences_select on public.differences
  for select to authenticated
  using (public.is_pair_member(pair_id) and not public.flags_hidden_for_me(pair_id));

-- Creating, starting and closing a study go through these functions, so that each is one step
-- that either happens completely or not at all.

create function public.create_study(target_workspace uuid, study_name text, truths jsonb)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  new_id uuid;
  item jsonb;
  target_pair uuid;
begin
  if not public.is_workspace_owner(target_workspace) then
    raise exception 'Only the owner of a workspace can create a study' using errcode = '42501';
  end if;
  if jsonb_typeof(truths) is distinct from 'array' or jsonb_array_length(truths) < 2 then
    raise exception 'A study needs at least two pairs' using errcode = '22023';
  end if;

  insert into public.study_sessions (workspace_id, name, created_by)
  values (target_workspace, btrim(study_name), (select auth.uid()))
  returning id into new_id;

  for item in select * from jsonb_array_elements(truths) loop
    target_pair := (item ->> 'pair_id')::uuid;
    if not exists (
      select 1 from public.claim_pairs p
      where p.id = target_pair and p.workspace_id = target_workspace
    ) then
      raise exception 'A pair does not belong to this workspace' using errcode = '22023';
    end if;
    insert into public.study_ground_truth (session_id, pair_id, meaning_changed)
    values (new_id, target_pair, (item ->> 'meaning_changed')::boolean);
  end loop;

  return new_id;
end;
$$;

create function public.start_study(target_session uuid, seed text, plan jsonb)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  target public.study_sessions;
  item jsonb;
begin
  select * into target from public.study_sessions where id = target_session;
  if not found or not public.is_workspace_owner(target.workspace_id) then
    raise exception 'Only the owner of the workspace can start this study' using errcode = '42501';
  end if;
  if target.status <> 'draft' then
    raise exception 'This study has already started' using errcode = '55000';
  end if;
  if jsonb_typeof(plan) is distinct from 'array' or jsonb_array_length(plan) = 0 then
    raise exception 'The plan is empty' using errcode = '22023';
  end if;

  for item in select * from jsonb_array_elements(plan) loop
    if not exists (
      select 1 from public.workspace_members m
      where m.workspace_id = target.workspace_id
        and m.user_id = (item ->> 'participant_id')::uuid
        and m.role = 'reviewer'
    ) then
      raise exception 'Participants must be reviewers of this workspace' using errcode = '22023';
    end if;

    insert into public.study_assignments (session_id, pair_id, participant_id, condition, position)
    values (
      target_session,
      (item ->> 'pair_id')::uuid,
      (item ->> 'participant_id')::uuid,
      (item ->> 'condition')::public.study_condition,
      (item ->> 'position')::integer
    );
  end loop;

  update public.study_sessions
  set status = 'open', started_at = now(), plan_seed = seed
  where id = target_session;
end;
$$;

create function public.close_study(target_session uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.study_sessions s
  set status = 'closed', closed_at = now()
  where s.id = target_session
    and s.status = 'open'
    and public.is_workspace_owner(s.workspace_id);

  if not found then
    raise exception 'This study cannot be closed' using errcode = '42501';
  end if;
end;
$$;

revoke all on public.study_sessions from anon, authenticated;
revoke all on public.study_ground_truth from anon, authenticated;
revoke all on public.study_assignments from anon, authenticated;
revoke all on public.study_responses from anon, authenticated;

grant select on public.study_sessions to authenticated;
grant select on public.study_ground_truth to authenticated;
grant select on public.study_assignments to authenticated;
grant select on public.study_responses to authenticated;
grant insert (assignment_id, answer, shown_at, duration_ms) on public.study_responses to authenticated;

revoke all on function public.is_study_owner(uuid) from public, anon;
revoke all on function public.flags_hidden_for_me(uuid) from public, anon;
revoke all on function public.can_answer_assignment(uuid) from public, anon;
revoke all on function public.create_study(uuid, text, jsonb) from public, anon;
revoke all on function public.start_study(uuid, text, jsonb) from public, anon;
revoke all on function public.close_study(uuid) from public, anon;

grant execute on function public.is_study_owner(uuid) to authenticated;
grant execute on function public.flags_hidden_for_me(uuid) to authenticated;
grant execute on function public.can_answer_assignment(uuid) to authenticated;
grant execute on function public.create_study(uuid, text, jsonb) to authenticated;
grant execute on function public.start_study(uuid, text, jsonb) to authenticated;
grant execute on function public.close_study(uuid) to authenticated;

commit;
