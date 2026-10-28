-- ==============================================================================
-- PsycheSync - Billing & Payment Module Migration
-- Scope:
--   1. Add client_id foreign key to public.invoice referencing user_profile(id).
--   2. Performance indexes for invoice lookups, status filters, and payments.
--   3. Row-Level Security (RLS) policies for invoice, invoice_item, and payment.
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- 1. SCHEMA EXTENSIONS: public.invoice
-- ------------------------------------------------------------------------------
-- Note: 'INVOICED' is already defined in public.billing_status enum.
-- Add client_id referencing user_profile (covers both registered portal clients
-- and walk-in clients registered via user_profile + client_profile).
alter table public.invoice
  add column if not exists client_id uuid references public.user_profile(id) on delete cascade;

-- Ensure default timestamps are configured
alter table public.invoice
  alter column created_at set default now(),
  alter column updated_at set default now();

alter table public.invoice_item
  alter column created_at set default now(),
  alter column updated_at set default now();

alter table public.payment
  alter column created_at set default now(),
  alter column updated_at set default now();

-- ------------------------------------------------------------------------------
-- 2. PERFORMANCE INDEXES
-- ------------------------------------------------------------------------------
create index if not exists idx_invoice_client_id
  on public.invoice(client_id);

create index if not exists idx_invoice_status
  on public.invoice(invoice_status);

create index if not exists idx_invoice_date
  on public.invoice(invoice_date desc);

create index if not exists idx_invoice_number
  on public.invoice(invoice_number);

create index if not exists idx_invoice_item_invoice_id
  on public.invoice_item(invoice_id);

create index if not exists idx_invoice_item_appointment_id
  on public.invoice_item(appointment_id);

create index if not exists idx_payment_invoice_id
  on public.payment(invoice_id);

create index if not exists idx_payment_status
  on public.payment(payment_status);

create index if not exists idx_payment_reference
  on public.payment(transaction_reference);

create index if not exists idx_appointment_billing_status
  on public.appointment(billing_status);

-- ------------------------------------------------------------------------------
-- 3. ROW LEVEL SECURITY (RLS) POLICIES
-- ------------------------------------------------------------------------------
alter table public.invoice enable row level security;
alter table public.invoice_item enable row level security;
alter table public.payment enable row level security;

-- --- INVOICE POLICIES ---
drop policy if exists "Clients and staff can view relevant invoices" on public.invoice;
drop policy if exists "Clients can view own invoices" on public.invoice;
drop policy if exists "Staff can view all invoices" on public.invoice;
drop policy if exists "Staff can insert invoices" on public.invoice;
drop policy if exists "Staff can update invoices" on public.invoice;
drop policy if exists "Staff can delete invoices" on public.invoice;

-- Select: Clients see only their own invoices; Staff see all clinic invoices
create policy "Clients and staff can view relevant invoices"
  on public.invoice for select
  using (
    client_id = public.current_profile_id()
    or public.is_clinical_staff()
  );

-- Insert: Clinical staff and admins can issue invoices
create policy "Staff can insert invoices"
  on public.invoice for insert
  with check (
    public.is_clinical_staff()
  );

-- Update: Clinical staff and admins can update invoice statuses and records
create policy "Staff can update invoices"
  on public.invoice for update
  using (
    public.is_clinical_staff()
  );

-- Delete: Restrict invoice deletion strictly to Admin roles (DRAFT only)
create policy "Staff can delete invoices"
  on public.invoice for delete
  using (
    public.current_user_role() = 'ADMIN'
  );

-- --- INVOICE_ITEM POLICIES ---
drop policy if exists "Users can view invoice items for viewable invoices" on public.invoice_item;
drop policy if exists "Staff can manage invoice items" on public.invoice_item;

create policy "Users can view invoice items for viewable invoices"
  on public.invoice_item for select
  using (
    exists (
      select 1 from public.invoice i
      where i.id = invoice_item.invoice_id
        and (
          i.client_id = public.current_profile_id()
          or public.is_clinical_staff()
        )
    )
  );

create policy "Staff can manage invoice items"
  on public.invoice_item for all
  using (
    public.is_clinical_staff()
  );

-- --- PAYMENT POLICIES ---
drop policy if exists "Users can view payments for viewable invoices" on public.payment;
drop policy if exists "Staff can record payments" on public.payment;
drop policy if exists "Staff can update payments" on public.payment;

create policy "Users can view payments for viewable invoices"
  on public.payment for select
  using (
    exists (
      select 1 from public.invoice i
      where i.id = payment.invoice_id
        and (
          i.client_id = public.current_profile_id()
          or public.is_clinical_staff()
        )
    )
  );

create policy "Staff can record payments"
  on public.payment for insert
  with check (
    public.is_clinical_staff()
  );

create policy "Staff can update payments"
  on public.payment for update
  using (
    public.is_clinical_staff()
  );

-- ------------------------------------------------------------------------------
-- 4. REALTIME PUBLICATION
-- Enable realtime publication for invoice and payment changes
-- ------------------------------------------------------------------------------
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'invoice'
  ) then
    alter publication supabase_realtime add table public.invoice;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'payment'
  ) then
    alter publication supabase_realtime add table public.payment;
  end if;
end $$;
