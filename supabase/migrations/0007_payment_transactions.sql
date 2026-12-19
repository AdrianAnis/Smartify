create table payment_transactions (
  transaction_id bigint generated always as identity primary key,
  user_id        bigint not null references users (user_id) on delete cascade,
  amount         integer not null check (amount > 0),
  description    text not null,
  method         text not null default 'QRIS',
  status         text not null default 'paid',
  created_at     timestamptz not null default now()
);

create index payment_transactions_user_created_idx on payment_transactions (user_id, created_at desc);

alter table payment_transactions enable row level security;

notify pgrst, 'reload schema';
