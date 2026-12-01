-- =====================================================================
-- Amigos do Livro — schema Supabase
-- Rode este arquivo inteiro no SQL Editor do Supabase (uma vez).
-- =====================================================================

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------
-- Perfis (1:1 com auth.users)
-- ---------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  phone text,
  is_admin boolean not null default false,
  created_at timestamptz not null default now()
);

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name, phone)
  values (new.id, new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'phone')
  on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce((select is_admin from public.profiles where id = auth.uid()), false);
$$;

-- ---------------------------------------------------------------------
-- Catálogo
-- ---------------------------------------------------------------------
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  created_at timestamptz not null default now()
);

create table if not exists public.books (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  author text not null,
  publisher text,
  isbn text unique,
  year int,
  pages int,
  description text,
  price numeric(10,2) not null check (price >= 0),
  promo_price numeric(10,2) check (promo_price is null or promo_price >= 0),
  stock int not null default 0 check (stock >= 0),
  cover_url text,
  category_id uuid references public.categories(id) on delete set null,
  featured boolean not null default false,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create index if not exists books_category_idx on public.books(category_id);
create index if not exists books_search_idx on public.books
  using gin (to_tsvector('portuguese', title || ' ' || author || ' ' || coalesce(publisher, '')));

-- ---------------------------------------------------------------------
-- Pedidos
-- ---------------------------------------------------------------------
do $$ begin
  create type public.order_status as enum (
    'recebido', 'aguardando_pagamento', 'pago', 'em_separacao',
    'enviado', 'pronto_retirada', 'concluido', 'cancelado'
  );
exception when duplicate_object then null; end $$;

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  code serial unique,
  user_id uuid not null references auth.users(id) on delete cascade,
  status public.order_status not null default 'recebido',
  delivery_method text not null check (delivery_method in ('entrega', 'retirada')),
  address jsonb,
  payment_method text not null,
  customer_name text not null,
  customer_phone text not null,
  notes text,
  subtotal numeric(10,2) not null,
  shipping numeric(10,2) not null default 0,
  total numeric(10,2) not null,
  created_at timestamptz not null default now()
);

create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  book_id uuid references public.books(id) on delete set null,
  title text not null,
  author text not null,
  unit_price numeric(10,2) not null,
  quantity int not null check (quantity > 0)
);

create index if not exists orders_user_idx on public.orders(user_id);
create index if not exists order_items_order_idx on public.order_items(order_id);

-- ---------------------------------------------------------------------
-- Frete (calculado no banco). Mantenha igual a shippingFee/freeShippingFrom
-- em src/config.ts — o site usa o config só para MOSTRAR o valor.
-- ---------------------------------------------------------------------
create or replace function public.calc_shipping(p_method text, p_subtotal numeric)
returns numeric language sql immutable as $$
  select case
    when p_method = 'retirada' then 0
    when p_subtotal >= 150 then 0      -- frete grátis a partir de R$ 150 (0 = desativar: remova esta linha)
    else 15                            -- frete fixo de entrega
  end::numeric(10,2);
$$;

-- ---------------------------------------------------------------------
-- Criação de pedido (preço e estoque validados NO BANCO, não no front)
-- items: [{"book_id": "...", "quantity": 2}, ...]
-- ---------------------------------------------------------------------
create or replace function public.create_order(
  items jsonb,
  p_delivery_method text,
  p_address jsonb,
  p_payment_method text,
  p_customer_name text,
  p_customer_phone text,
  p_notes text
) returns public.orders
language plpgsql security definer set search_path = public as $$
declare
  v_order public.orders;
  v_item jsonb;
  v_book public.books;
  v_qty int;
  v_price numeric(10,2);
  v_subtotal numeric(10,2) := 0;
  v_shipping numeric(10,2);
begin
  if auth.uid() is null then
    raise exception 'Faça login para finalizar o pedido';
  end if;
  if items is null or jsonb_typeof(items) <> 'array' or jsonb_array_length(items) = 0 then
    raise exception 'Carrinho vazio';
  end if;
  if jsonb_array_length(items) > 60 then
    raise exception 'Pedido com itens demais. Fale com a gente pelo WhatsApp.';
  end if;
  if p_payment_method not in ('pix', 'cartao_retirada', 'dinheiro') then
    raise exception 'Forma de pagamento inválida';
  end if;
  if length(coalesce(p_customer_name, '')) > 120 or length(coalesce(p_customer_phone, '')) > 30
     or length(coalesce(p_notes, '')) > 1000 or length(coalesce(p_address::text, '')) > 1000 then
    raise exception 'Dados do pedido muito longos';
  end if;
  -- freio contra abuso: no máximo 5 pedidos a cada 10 minutos por conta
  if (select count(*) from public.orders
       where user_id = auth.uid() and created_at > now() - interval '10 minutes') >= 5 then
    raise exception 'Muitos pedidos em pouco tempo. Aguarde alguns minutos ou fale com a gente pelo WhatsApp.';
  end if;
  if p_delivery_method not in ('entrega', 'retirada') then
    raise exception 'Forma de entrega inválida';
  end if;
  if p_delivery_method = 'entrega' and (p_address is null or coalesce(p_address->>'street', '') = '') then
    raise exception 'Informe o endereço de entrega';
  end if;
  if coalesce(trim(p_customer_name), '') = '' or coalesce(trim(p_customer_phone), '') = '' then
    raise exception 'Informe nome e WhatsApp';
  end if;

  insert into public.orders (user_id, delivery_method, address, payment_method,
                             customer_name, customer_phone, notes, subtotal, shipping, total)
  values (auth.uid(), p_delivery_method,
          case when p_delivery_method = 'entrega' then p_address else null end,
          p_payment_method, p_customer_name, p_customer_phone, p_notes, 0, 0, 0)
  returning * into v_order;

  for v_item in select * from jsonb_array_elements(items) loop
    v_qty := (v_item->>'quantity')::int;
    if v_qty is null or v_qty <= 0 or v_qty > 50 then
      raise exception 'Quantidade inválida';
    end if;

    select * into v_book from public.books
      where id = (v_item->>'book_id')::uuid and active
      for update;
    if not found then
      raise exception 'Livro indisponível';
    end if;
    if v_book.stock < v_qty then
      raise exception 'Estoque insuficiente para "%" (disponível: %)', v_book.title, v_book.stock;
    end if;

    v_price := coalesce(v_book.promo_price, v_book.price);
    v_subtotal := v_subtotal + v_price * v_qty;

    insert into public.order_items (order_id, book_id, title, author, unit_price, quantity)
    values (v_order.id, v_book.id, v_book.title, v_book.author, v_price, v_qty);

    update public.books set stock = stock - v_qty where id = v_book.id;
  end loop;

  v_shipping := public.calc_shipping(p_delivery_method, v_subtotal);

  update public.orders
     set subtotal = v_subtotal, shipping = v_shipping, total = v_subtotal + v_shipping
   where id = v_order.id
   returning * into v_order;

  return v_order;
end $$;

-- remove a versão antiga (com parâmetro de frete), caso exista
drop function if exists public.create_order(jsonb, text, jsonb, text, text, text, text, numeric);
grant execute on function public.create_order(jsonb, text, jsonb, text, text, text, text) to authenticated;

-- Cancelamento devolve o estoque
create or replace function public.restock_on_cancel()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.status = 'cancelado' and old.status <> 'cancelado' then
    update public.books b set stock = b.stock + oi.quantity
      from public.order_items oi
     where oi.order_id = new.id and oi.book_id = b.id;
  end if;
  return new;
end $$;

create or replace function public.block_reopen_cancelled()
returns trigger language plpgsql as $$
begin
  if old.status = 'cancelado' and new.status <> 'cancelado' then
    raise exception 'Pedido cancelado não pode ser reaberto';
  end if;
  return new;
end $$;

drop trigger if exists orders_block_reopen on public.orders;
create trigger orders_block_reopen before update of status on public.orders
  for each row execute function public.block_reopen_cancelled();

drop trigger if exists orders_restock on public.orders;
create trigger orders_restock after update of status on public.orders
  for each row execute function public.restock_on_cancel();

-- ---------------------------------------------------------------------
-- Permissões da API (a RLS abaixo é quem de fato restringe as linhas)
-- ---------------------------------------------------------------------
grant usage on schema public to anon, authenticated;
grant select on public.categories, public.books to anon, authenticated;
grant insert, update, delete on public.categories, public.books to authenticated;
grant select, update on public.profiles, public.orders to authenticated;
grant select on public.order_items to authenticated;

-- ---------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------
alter table public.profiles    enable row level security;
alter table public.categories  enable row level security;
alter table public.books       enable row level security;
alter table public.orders      enable row level security;
alter table public.order_items enable row level security;

-- profiles
drop policy if exists "perfil: ler o próprio" on public.profiles;
create policy "perfil: ler o próprio" on public.profiles
  for select using (id = auth.uid() or public.is_admin());
drop policy if exists "perfil: editar o próprio" on public.profiles;
create policy "perfil: editar o próprio" on public.profiles
  for update using (id = auth.uid())
  with check (id = auth.uid());

-- impede que um cliente se promova a admin pela API
create or replace function public.protect_is_admin()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.is_admin is distinct from old.is_admin and auth.uid() is not null and not public.is_admin() then
    new.is_admin := old.is_admin;
  end if;
  return new;
end $$;

-- limita o tamanho dos campos que o próprio cliente pode editar
do $$ begin
  alter table public.profiles add constraint profiles_sizes_chk
    check (length(coalesce(full_name, '')) <= 120 and length(coalesce(phone, '')) <= 30);
exception when duplicate_object then null; end $$;

drop trigger if exists profiles_protect_admin on public.profiles;
create trigger profiles_protect_admin before update on public.profiles
  for each row execute function public.protect_is_admin();

-- categories
drop policy if exists "categorias: leitura pública" on public.categories;
create policy "categorias: leitura pública" on public.categories for select using (true);
drop policy if exists "categorias: admin escreve" on public.categories;
create policy "categorias: admin escreve" on public.categories
  for all using (public.is_admin()) with check (public.is_admin());

-- books
drop policy if exists "livros: leitura pública" on public.books;
create policy "livros: leitura pública" on public.books
  for select using (active or public.is_admin());
drop policy if exists "livros: admin escreve" on public.books;
create policy "livros: admin escreve" on public.books
  for all using (public.is_admin()) with check (public.is_admin());

-- orders (inserção só pela função create_order)
drop policy if exists "pedidos: dono ou admin lê" on public.orders;
create policy "pedidos: dono ou admin lê" on public.orders
  for select using (user_id = auth.uid() or public.is_admin());
drop policy if exists "pedidos: admin atualiza" on public.orders;
create policy "pedidos: admin atualiza" on public.orders
  for update using (public.is_admin()) with check (public.is_admin());

-- order_items
drop policy if exists "itens: dono ou admin lê" on public.order_items;
create policy "itens: dono ou admin lê" on public.order_items
  for select using (exists (
    select 1 from public.orders o
     where o.id = order_id and (o.user_id = auth.uid() or public.is_admin())
  ));

-- ---------------------------------------------------------------------
-- Storage: capas dos livros (leitura pública, upload só admin)
-- ---------------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('covers', 'covers', true)
on conflict (id) do nothing;

-- só imagens comuns (sem SVG, que pode carregar script) e no máximo 3 MB
update storage.buckets
   set allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp', 'image/avif'],
       file_size_limit = 3145728
 where id = 'covers';

drop policy if exists "capas: leitura pública" on storage.objects;
create policy "capas: leitura pública" on storage.objects
  for select using (bucket_id = 'covers');
drop policy if exists "capas: admin envia" on storage.objects;
create policy "capas: admin envia" on storage.objects
  for insert with check (bucket_id = 'covers' and public.is_admin());
drop policy if exists "capas: admin altera" on storage.objects;
create policy "capas: admin altera" on storage.objects
  for update using (bucket_id = 'covers' and public.is_admin());
drop policy if exists "capas: admin remove" on storage.objects;
create policy "capas: admin remove" on storage.objects
  for delete using (bucket_id = 'covers' and public.is_admin());

-- ---------------------------------------------------------------------
-- Categorias iniciais (edite à vontade no painel)
-- ---------------------------------------------------------------------
insert into public.categories (name, slug) values
  ('Literatura brasileira', 'literatura-brasileira'),
  ('Literatura estrangeira', 'literatura-estrangeira'),
  ('Infantil e juvenil', 'infantil-juvenil'),
  ('Não ficção', 'nao-ficcao'),
  ('Didáticos', 'didaticos'),
  ('Religião', 'religiao')
on conflict (slug) do nothing;

-- ---------------------------------------------------------------------
-- Colégios e listas de material (livros por série)
-- Pode rodar o arquivo inteiro de novo: tudo aqui é idempotente.
-- ---------------------------------------------------------------------
create table if not exists public.schools (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  logo_url text,
  description text,
  grades text[] not null default '{}',   -- séries na ordem em que aparecem no site
  sort_order int not null default 0,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.school_books (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  book_id uuid not null references public.books(id) on delete cascade,
  grade text not null,
  quantity int not null default 1 check (quantity > 0),
  created_at timestamptz not null default now(),
  unique (school_id, book_id, grade)
);

create index if not exists school_books_school_idx on public.school_books(school_id);

grant select on public.schools, public.school_books to anon, authenticated;
grant insert, update, delete on public.schools, public.school_books to authenticated;

alter table public.schools      enable row level security;
alter table public.school_books enable row level security;

drop policy if exists "colégios: leitura pública" on public.schools;
create policy "colégios: leitura pública" on public.schools
  for select using (active or public.is_admin());
drop policy if exists "colégios: admin escreve" on public.schools;
create policy "colégios: admin escreve" on public.schools
  for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "listas: leitura pública" on public.school_books;
create policy "listas: leitura pública" on public.school_books for select using (
  public.is_admin() or exists (select 1 from public.schools s where s.id = school_id and s.active)
);
drop policy if exists "listas: admin escreve" on public.school_books;
create policy "listas: admin escreve" on public.school_books
  for all using (public.is_admin()) with check (public.is_admin());

insert into public.schools (name, slug, logo_url, description, grades, sort_order) values
  ('Colégio Prevest', 'colegio-prevest', '/escolas/prevest.png',
   'Do 6º ano ao preparatório ENEM.',
   array['6º ano', '7º ano', '8º ano', '9º ano', '1ª série', '2ª série', '3ª série', 'Preparatório ENEM'], 1),
  ('Externato São José', 'externato-sao-jose', '/escolas/externato-sao-jose.jpg',
   'Escola para toda a vida.', '{}', 2)
on conflict (slug) do nothing;

-- ---------------------------------------------------------------------
-- Para virar admin: crie sua conta no site e depois rode
--   update public.profiles set is_admin = true where id =
--     (select id from auth.users where email = 'seu@email.com');
-- ---------------------------------------------------------------------
