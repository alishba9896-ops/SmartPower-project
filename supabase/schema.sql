create table if not exists public.appliances (
    user_id uuid not null references auth.users(id) on delete cascade,
    position integer not null check (position >= 0),
    name text not null,
    wattage double precision not null check (wattage > 0),
    quantity integer not null check (quantity > 0),
    hours double precision not null check (hours > 0 and hours <= 24),
    importance text not null check (importance in ('Essential', 'Important', 'Optional')),
    primary key (user_id, position)
);

create unique index if not exists appliances_user_name_unique
    on public.appliances (user_id, lower(name));

create table if not exists public.daily_readings (
    user_id uuid not null references auth.users(id) on delete cascade,
    date date not null,
    kwh double precision not null check (kwh >= 0 and kwh <= 1000),
    source text not null check (source in ('real', 'imported', 'synthetic')),
    primary key (user_id, date)
);

create table if not exists public.user_settings (
    user_id uuid primary key references auth.users(id) on delete cascade,
    tariff double precision check (tariff is null or tariff > 0),
    currency text not null default '',
    budget_kwh double precision check (budget_kwh is null or budget_kwh > 0)
);

create table if not exists public.predictions (
    id bigint generated always as identity primary key,
    user_id uuid not null references auth.users(id) on delete cascade,
    generated_on timestamptz not null,
    target_date date not null,
    predicted_kwh double precision not null,
    data_note text not null
);

alter table public.appliances enable row level security;
alter table public.daily_readings enable row level security;
alter table public.user_settings enable row level security;
alter table public.predictions enable row level security;

drop policy if exists "Users manage their appliances" on public.appliances;
create policy "Users manage their appliances" on public.appliances
    for all to authenticated using ((select auth.uid()) = user_id)
    with check ((select auth.uid()) = user_id);

drop policy if exists "Users manage their readings" on public.daily_readings;
create policy "Users manage their readings" on public.daily_readings
    for all to authenticated using ((select auth.uid()) = user_id)
    with check ((select auth.uid()) = user_id);

drop policy if exists "Users manage their settings" on public.user_settings;
create policy "Users manage their settings" on public.user_settings
    for all to authenticated using ((select auth.uid()) = user_id)
    with check ((select auth.uid()) = user_id);

drop policy if exists "Users manage their predictions" on public.predictions;
create policy "Users manage their predictions" on public.predictions
    for all to authenticated using ((select auth.uid()) = user_id)
    with check ((select auth.uid()) = user_id);

grant select, insert, update, delete on public.appliances to authenticated;
grant select, insert, update, delete on public.daily_readings to authenticated;
grant select, insert, update, delete on public.user_settings to authenticated;
grant select, insert, update, delete on public.predictions to authenticated;
grant usage on schema public to authenticated;
grant usage, select on sequence public.predictions_id_seq to authenticated;

create or replace function public.replace_user_appliances(p_rows jsonb)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
begin
    if auth.uid() is null then
        raise exception 'Authentication required';
    end if;

    delete from public.appliances where user_id = auth.uid();
    insert into public.appliances (user_id, position, name, wattage, quantity, hours, importance)
    select auth.uid(),
           (item.ordinality - 1)::integer,
           item.value ->> 'name',
           (item.value ->> 'wattage')::double precision,
           (item.value ->> 'quantity')::integer,
           (item.value ->> 'hours')::double precision,
           item.value ->> 'importance'
    from jsonb_array_elements(coalesce(p_rows, '[]'::jsonb)) with ordinality as item(value, ordinality);
end;
$$;

create or replace function public.replace_user_readings(p_rows jsonb)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
begin
    if auth.uid() is null then
        raise exception 'Authentication required';
    end if;

    delete from public.daily_readings where user_id = auth.uid();
    insert into public.daily_readings (user_id, date, kwh, source)
    select auth.uid(),
           (item.value ->> 'date')::date,
           (item.value ->> 'kwh')::double precision,
           item.value ->> 'source'
    from jsonb_array_elements(coalesce(p_rows, '[]'::jsonb)) as item(value);
end;
$$;

create or replace function public.erase_user_data(p_user_id uuid)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
begin
    if auth.uid() is null or auth.uid() <> p_user_id then
        raise exception 'Not authorized';
    end if;

    delete from public.appliances where user_id = p_user_id;
    delete from public.daily_readings where user_id = p_user_id;
    delete from public.user_settings where user_id = p_user_id;
    delete from public.predictions where user_id = p_user_id;
end;
$$;

revoke all on function public.replace_user_appliances(jsonb) from public;
revoke all on function public.replace_user_readings(jsonb) from public;
revoke all on function public.erase_user_data(uuid) from public;
grant execute on function public.replace_user_appliances(jsonb) to authenticated;
grant execute on function public.replace_user_readings(jsonb) to authenticated;
grant execute on function public.erase_user_data(uuid) to authenticated;
