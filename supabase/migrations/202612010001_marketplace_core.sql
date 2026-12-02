-- NADIE marketplace core. Adds new tables and policies only; does not alter
-- policies or data on any pre-existing table.

create schema if not exists marketplace_private;
revoke all on schema marketplace_private from public, anon, authenticated;
grant usage on schema marketplace_private to service_role;

create table if not exists marketplace_private.founders (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table marketplace_private.founders enable row level security;
revoke all on marketplace_private.founders from public, anon, authenticated;
grant all on marketplace_private.founders to service_role;

create table if not exists public.marketplace_seller_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  shop_name text not null check (char_length(trim(shop_name)) between 2 and 60),
  status text not null default 'active' check (status in ('active', 'suspended')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.marketplace_products (
  id uuid primary key default gen_random_uuid(),
  seller_id uuid not null references public.marketplace_seller_profiles(user_id) on delete cascade,
  shop_name text not null check (char_length(trim(shop_name)) between 2 and 60),
  name text not null check (char_length(trim(name)) between 2 and 90),
  category text not null check (category in ('Electronics', 'Home & living', 'Fashion', 'Beauty', 'Books & hobbies')),
  price_tzs bigint not null check (price_tzs between 1000 and 100000000),
  stock_quantity integer not null default 10 check (stock_quantity between 0 and 100000),
  image_key text not null,
  status text not null default 'active' check (status in ('active', 'hidden', 'removed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists marketplace_products_active_created_idx
  on public.marketplace_products (status, created_at desc);
create index if not exists marketplace_products_seller_idx
  on public.marketplace_products (seller_id, created_at desc);

create or replace function public.marketplace_set_product_shop_name()
returns trigger
language plpgsql security definer
set search_path = ''
as $$
declare
  v_shop_name text;
begin
  select s.shop_name into v_shop_name from public.marketplace_seller_profiles s
    where s.user_id = new.seller_id and s.status = 'active';
  if not found then raise exception 'An active seller profile is required'; end if;
  new.shop_name := v_shop_name;
  new.updated_at := now();
  return new;
end;
$$;
drop trigger if exists marketplace_products_sync_shop_name on public.marketplace_products;
create trigger marketplace_products_sync_shop_name
  before insert or update of seller_id, shop_name on public.marketplace_products
  for each row execute function public.marketplace_set_product_shop_name();

create table if not exists public.marketplace_orders (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique,
  buyer_id uuid not null references auth.users(id),
  customer_name text not null check (char_length(trim(customer_name)) between 1 and 80),
  customer_phone text not null check (char_length(trim(customer_phone)) between 7 and 20),
  delivery_area text not null check (delivery_area in ('Ilala', 'Kinondoni', 'Ubungo', 'Temeke', 'Kawe', 'Mikocheni', 'Masaki', 'Other area')),
  delivery_address text not null check (char_length(trim(delivery_address)) between 3 and 180),
  delivery_method text not null check (delivery_method in ('seller', 'courier')),
  subtotal_tzs bigint not null check (subtotal_tzs > 0),
  delivery_fee_tzs bigint not null check (delivery_fee_tzs >= 0),
  total_tzs bigint not null check (total_tzs = subtotal_tzs + delivery_fee_tzs),
  status text not null default 'awaiting_payment' check (status in ('awaiting_payment', 'processing', 'fulfilled', 'cancelled')),
  payment_status text not null default 'unpaid' check (payment_status in ('unpaid', 'paid', 'refunded')),
  created_at timestamptz not null default now()
);
create index if not exists marketplace_orders_buyer_created_idx
  on public.marketplace_orders (buyer_id, created_at desc);

create table if not exists public.marketplace_order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.marketplace_orders(id) on delete cascade,
  product_id uuid not null references public.marketplace_products(id),
  seller_id uuid not null references public.marketplace_seller_profiles(user_id),
  product_name text not null,
  quantity integer not null check (quantity between 1 and 100),
  unit_price_tzs bigint not null check (unit_price_tzs >= 1000),
  line_total_tzs bigint not null check (line_total_tzs = quantity * unit_price_tzs)
);
create index if not exists marketplace_order_items_order_idx
  on public.marketplace_order_items (order_id);
create index if not exists marketplace_order_items_seller_idx
  on public.marketplace_order_items (seller_id, order_id);

alter table public.marketplace_seller_profiles enable row level security;
alter table public.marketplace_products enable row level security;
alter table public.marketplace_orders enable row level security;
alter table public.marketplace_order_items enable row level security;

create or replace function public.marketplace_is_founder()
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select auth.uid() is not null and exists (
    select 1 from marketplace_private.founders f where f.user_id = auth.uid()
  );
$$;

create or replace function public.marketplace_seller_is_active(p_user_id uuid)
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.marketplace_seller_profiles s
    where s.user_id = p_user_id and s.status = 'active'
  );
$$;

create or replace function public.save_marketplace_seller_profile(p_shop_name text)
returns jsonb
language plpgsql security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_shop_name text := trim(coalesce(p_shop_name, ''));
  v_profile public.marketplace_seller_profiles%rowtype;
begin
  if v_user_id is null then raise exception 'Sign in before creating a seller profile'; end if;
  if char_length(v_shop_name) not between 2 and 60 then raise exception 'Enter a shop name between 2 and 60 characters'; end if;
  insert into public.marketplace_seller_profiles (user_id, shop_name)
    values (v_user_id, v_shop_name)
    on conflict (user_id) do update
      set shop_name = excluded.shop_name, updated_at = now()
      where public.marketplace_seller_profiles.status = 'active'
    returning * into v_profile;
  if not found then raise exception 'This seller account is suspended'; end if;
  update public.marketplace_products set shop_name = v_profile.shop_name, updated_at = now()
    where seller_id = v_user_id;
  return jsonb_build_object('user_id', v_profile.user_id, 'shop_name', v_profile.shop_name, 'status', v_profile.status);
end;
$$;

create or replace function public.marketplace_set_seller_status(p_user_id uuid, p_status text)
returns void
language plpgsql security definer
set search_path = ''
as $$
begin
  if not public.marketplace_is_founder() then raise exception 'Founder access required'; end if;
  if p_status not in ('active', 'suspended') then raise exception 'Invalid seller status'; end if;
  update public.marketplace_seller_profiles
    set status = p_status, updated_at = now()
    where user_id = p_user_id;
  if not found then raise exception 'Seller profile not found'; end if;
end;
$$;

create or replace function public.marketplace_can_read_order(p_order_id uuid)
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select auth.uid() is not null and (
    public.marketplace_is_founder()
    or exists (
      select 1 from public.marketplace_orders o
      where o.id = p_order_id and o.buyer_id = auth.uid()
    )
    or exists (
      select 1 from public.marketplace_order_items i
      where i.order_id = p_order_id and i.seller_id = auth.uid()
    )
  );
$$;

revoke all on function public.marketplace_is_founder() from public;
revoke all on function public.marketplace_seller_is_active(uuid) from public;
revoke all on function public.marketplace_can_read_order(uuid) from public;
revoke all on function public.save_marketplace_seller_profile(text) from public;
revoke all on function public.marketplace_set_seller_status(uuid, text) from public;
grant execute on function public.marketplace_is_founder() to anon, authenticated;
grant execute on function public.marketplace_seller_is_active(uuid) to anon, authenticated;
grant execute on function public.marketplace_can_read_order(uuid) to authenticated;
grant execute on function public.save_marketplace_seller_profile(text) to authenticated;
grant execute on function public.marketplace_set_seller_status(uuid, text) to authenticated;

drop policy if exists nadie_seller_profiles_read on public.marketplace_seller_profiles;
drop policy if exists nadie_seller_profiles_create_self on public.marketplace_seller_profiles;
drop policy if exists nadie_seller_profiles_update_self_or_founder on public.marketplace_seller_profiles;
drop policy if exists nadie_seller_profiles_delete_self_or_founder on public.marketplace_seller_profiles;
drop policy if exists nadie_products_read_active on public.marketplace_products;
drop policy if exists nadie_products_create_as_seller on public.marketplace_products;
drop policy if exists nadie_products_update_owner_or_founder on public.marketplace_products;
drop policy if exists nadie_products_delete_owner_or_founder on public.marketplace_products;
drop policy if exists nadie_orders_read_participant_or_founder on public.marketplace_orders;
drop policy if exists nadie_order_items_read_participant_or_founder on public.marketplace_order_items;

create policy nadie_seller_profiles_read on public.marketplace_seller_profiles
  for select to anon, authenticated
  using (status = 'active' or user_id = auth.uid() or public.marketplace_is_founder());
create policy nadie_seller_profiles_create_self on public.marketplace_seller_profiles
  for insert to authenticated
  with check (user_id = auth.uid());
create policy nadie_seller_profiles_update_self_or_founder on public.marketplace_seller_profiles
  for update to authenticated
  using (user_id = auth.uid() or public.marketplace_is_founder())
  with check (user_id = auth.uid() or public.marketplace_is_founder());
create policy nadie_seller_profiles_delete_self_or_founder on public.marketplace_seller_profiles
  for delete to authenticated
  using (user_id = auth.uid() or public.marketplace_is_founder());

create policy nadie_products_read_active on public.marketplace_products
  for select to anon, authenticated
  using (
    (status = 'active' and public.marketplace_seller_is_active(seller_id))
    or seller_id = auth.uid()
    or public.marketplace_is_founder()
  );
create policy nadie_products_create_as_seller on public.marketplace_products
  for insert to authenticated
  with check (
    seller_id = auth.uid()
    and exists (
      select 1 from public.marketplace_seller_profiles s
      where s.user_id = auth.uid() and s.status = 'active'
    )
  );
create policy nadie_products_update_owner_or_founder on public.marketplace_products
  for update to authenticated
  using (seller_id = auth.uid() or public.marketplace_is_founder())
  with check (seller_id = auth.uid() or public.marketplace_is_founder());
create policy nadie_products_delete_owner_or_founder on public.marketplace_products
  for delete to authenticated
  using (seller_id = auth.uid() or public.marketplace_is_founder());

create policy nadie_orders_read_participant_or_founder on public.marketplace_orders
  for select to authenticated
  using (public.marketplace_can_read_order(id));
create policy nadie_order_items_read_participant_or_founder on public.marketplace_order_items
  for select to authenticated
  using (public.marketplace_can_read_order(order_id));

grant select on public.marketplace_seller_profiles, public.marketplace_products to anon, authenticated;
grant delete on public.marketplace_seller_profiles to authenticated;
grant insert, update, delete on public.marketplace_products to authenticated;
grant select on public.marketplace_orders, public.marketplace_order_items to authenticated;
grant all on public.marketplace_seller_profiles, public.marketplace_products,
  public.marketplace_orders, public.marketplace_order_items to service_role;

create or replace function public.place_marketplace_order(
  p_customer_name text,
  p_customer_phone text,
  p_delivery_area text,
  p_delivery_address text,
  p_delivery_method text,
  p_items jsonb
)
returns jsonb
language plpgsql security definer
set search_path = ''
as $$
declare
  v_buyer_id uuid := auth.uid();
  v_request record;
  v_product public.marketplace_products%rowtype;
  v_lines jsonb := '[]'::jsonb;
  v_subtotal bigint := 0;
  v_delivery_fee bigint := 0;
  v_order_id uuid;
  v_reference text := 'ND-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8));
begin
  if v_buyer_id is null then raise exception 'Sign in before placing an order'; end if;
  if char_length(trim(coalesce(p_customer_name, ''))) not between 1 and 80 then raise exception 'Enter a valid name'; end if;
  if char_length(trim(coalesce(p_customer_phone, ''))) not between 7 and 20 then raise exception 'Enter a valid phone number'; end if;
  if char_length(trim(coalesce(p_delivery_address, ''))) not between 3 and 180 then raise exception 'Enter delivery details'; end if;
  if coalesce(p_delivery_area, '') not in ('Ilala', 'Kinondoni', 'Ubungo', 'Temeke', 'Kawe', 'Mikocheni', 'Masaki', 'Other area') then raise exception 'Choose a valid delivery area'; end if;
  if coalesce(p_delivery_method, '') not in ('seller', 'courier') then raise exception 'Choose a valid delivery method'; end if;
  if jsonb_typeof(p_items) is distinct from 'array' then raise exception 'Your cart is empty or invalid'; end if;
  if jsonb_array_length(p_items) not between 1 and 50 then raise exception 'Your cart is too large'; end if;
  if exists (
    select 1 from jsonb_array_elements(p_items) as requested(item)
    where coalesce(item->>'product_id', '') !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
      or coalesce(item->>'quantity', '') !~ '^[1-9][0-9]*$'
      or (item->>'quantity')::integer > 100
  ) then raise exception 'Invalid product or quantity'; end if;

  for v_request in
    select (item->>'product_id')::uuid as product_id,
           sum((item->>'quantity')::integer)::integer as quantity
    from jsonb_array_elements(p_items) as requested(item)
    group by (item->>'product_id')::uuid
    order by (item->>'product_id')::uuid
  loop
    if v_request.quantity < 1 or v_request.quantity > 100 then raise exception 'Invalid quantity'; end if;
    select * into v_product from public.marketplace_products
      where id = v_request.product_id and status = 'active' for update;
    if not found then
      raise exception 'A product in your cart is no longer available';
    end if;
    if not public.marketplace_seller_is_active(v_product.seller_id) then
      raise exception 'A product in your cart is no longer available';
    end if;
    if v_product.stock_quantity < v_request.quantity then raise exception 'A product has insufficient stock'; end if;
    v_subtotal := v_subtotal + (v_product.price_tzs * v_request.quantity);
    v_lines := v_lines || jsonb_build_array(jsonb_build_object(
      'product_id', v_product.id,
      'seller_id', v_product.seller_id,
      'product_name', v_product.name,
      'quantity', v_request.quantity,
      'unit_price_tzs', v_product.price_tzs
    ));
  end loop;
  if jsonb_array_length(v_lines) = 0 then raise exception 'No valid products were found'; end if;

  if p_delivery_method = 'courier' then
    v_delivery_fee := case p_delivery_area
      when 'Ilala' then 3000 when 'Kinondoni' then 4000 when 'Ubungo' then 5000
      when 'Temeke' then 5000 when 'Kawe' then 5000 when 'Mikocheni' then 4000
      when 'Masaki' then 6000 else 6000 end;
  end if;

  insert into public.marketplace_orders (
    reference, buyer_id, customer_name, customer_phone, delivery_area,
    delivery_address, delivery_method, subtotal_tzs, delivery_fee_tzs, total_tzs
  ) values (
    v_reference, v_buyer_id, trim(p_customer_name), trim(p_customer_phone), p_delivery_area,
    trim(p_delivery_address), p_delivery_method, v_subtotal, v_delivery_fee, v_subtotal + v_delivery_fee
  ) returning id into v_order_id;

  insert into public.marketplace_order_items (
    order_id, product_id, seller_id, product_name, quantity, unit_price_tzs, line_total_tzs
  )
  select v_order_id,
    (line->>'product_id')::uuid,
    (line->>'seller_id')::uuid,
    line->>'product_name',
    (line->>'quantity')::integer,
    (line->>'unit_price_tzs')::bigint,
    (line->>'quantity')::integer * (line->>'unit_price_tzs')::bigint
  from jsonb_array_elements(v_lines) as order_line(line);

  update public.marketplace_products p
  set stock_quantity = p.stock_quantity - (line->>'quantity')::integer,
      updated_at = now()
  from jsonb_array_elements(v_lines) as order_line(line)
  where p.id = (line->>'product_id')::uuid;

  return jsonb_build_object(
    'id', v_order_id, 'reference', v_reference, 'created_at', now(),
    'subtotal_tzs', v_subtotal, 'delivery_fee_tzs', v_delivery_fee,
    'total_tzs', v_subtotal + v_delivery_fee,
    'status', 'awaiting_payment', 'payment_status', 'unpaid'
  );
end;
$$;
revoke all on function public.place_marketplace_order(text, text, text, text, text, jsonb) from public;
grant execute on function public.place_marketplace_order(text, text, text, text, text, jsonb) to authenticated;
