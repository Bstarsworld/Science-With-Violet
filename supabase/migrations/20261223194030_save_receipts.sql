-- Each save carries a one-time receipt number. If the reply gets lost on bad internet, the device can see its receipt
-- here and knows the save arrived, so nothing is counted twice. Receipts are random and say nothing about the device.
alter table public.saves add column ops bigint[] not null default '{}';
grant insert (ops), update (ops) on public.saves to authenticated;

drop function public.save_push(uuid, text, jsonb, bigint);
create function public.save_push(p_player uuid, p_key text, p_value jsonb, p_base bigint, p_op bigint) returns bigint
language plpgsql security invoker set search_path = '' as $$
declare r bigint;
begin
  if p_base = 0 then
    insert into public.saves (player, key, value, ops) values (p_player, p_key, coalesce(p_value, 'null'::jsonb), array[p_op]) on conflict (player, key) do nothing returning rev into r;
  else
    update public.saves set value = coalesce(p_value, 'null'::jsonb), ops = (array[p_op] || ops)[1:50] where player = p_player and key = p_key and rev = p_base returning rev into r;
  end if;
  return coalesce(r, -1);
end $$;
revoke all on function public.save_push(uuid, text, jsonb, bigint, bigint) from public, anon;
grant execute on function public.save_push(uuid, text, jsonb, bigint, bigint) to authenticated;
alter table public.saves add constraint saves_ops_size check (cardinality(ops) <= 50);
