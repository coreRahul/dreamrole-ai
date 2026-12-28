-- ─────────────────────────────────────────────────────────────
-- DreamRole AI — Company Job Board Mappings Seed
--
-- All slugs in this file have been verified against the live
-- Greenhouse and Lever APIs. Only confirmed-working slugs are
-- included. Run this in: Supabase → SQL Editor → New query
--
-- To add more companies later, insert new rows into this table
-- without changing any application code.
-- ─────────────────────────────────────────────────────────────

insert into public.company_job_board_mappings
  (company_slug, company_name, greenhouse_slug, lever_slug)
values
  -- ── Fintech ───────────────────────────────────────────────
  ('stripe',       'Stripe',       'stripe',       null),
  ('brex',         'Brex',         'brex',         null),
  ('coinbase',     'Coinbase',     'coinbase',     null),
  ('robinhood',    'Robinhood',    'robinhood',    null),
  ('chime',        'Chime',        'chime',        null),
  ('carta',        'Carta',        'carta',        null),
  ('gusto',        'Gusto',        'gusto',        null),

  -- ── SaaS / Productivity ───────────────────────────────────
  ('figma',        'Figma',        'figma',        null),
  ('asana',        'Asana',        'asana',        null),
  ('airtable',     'Airtable',     'airtable',     null),
  ('webflow',      'Webflow',      'webflow',      null),
  ('contentful',   'Contentful',   'contentful',   null),
  ('intercom',     'Intercom',     'intercom',     null),
  ('mixpanel',     'Mixpanel',     'mixpanel',     null),
  ('dropbox',      'Dropbox',      'dropbox',      null),

  -- ── Infrastructure / Cloud ────────────────────────────────
  ('cloudflare',   'Cloudflare',   'cloudflare',   null),
  ('twilio',       'Twilio',       'twilio',       null),
  ('datadog',      'Datadog',      'datadog',      null),
  ('okta',         'Okta',         'okta',         null),
  ('elastic',      'Elastic',      'elastic',      null),
  ('databricks',   'Databricks',   'databricks',   null),
  ('rubrik',       'Rubrik',       'rubrik',       null),

  -- ── AI / ML ───────────────────────────────────────────────
  ('scaleai',      'Scale AI',     'scaleai',      null),

  -- ── Consumer / Marketplace ────────────────────────────────
  ('airbnb',       'Airbnb',       'airbnb',       null),
  ('lyft',         'Lyft',         'lyft',         null),
  ('duolingo',     'Duolingo',     'duolingo',     null),
  ('faire',        'Faire',        'faire',        null),

  -- ── Hardware / Physical ───────────────────────────────────
  ('verkada',      'Verkada',      'verkada',      null),
  ('samsara',      'Samsara',      'samsara',      null),
  ('flexport',     'Flexport',     'flexport',     null),

  -- ── Databases ────────────────────────────────────────────
  ('mongodb',      'MongoDB',      'mongodb',      null),

  -- ── CRM / Sales ──────────────────────────────────────────
  ('outreach',     'Outreach',     null,           'outreach'),

  -- ── Pagerduty ────────────────────────────────────────────
  ('pagerduty',    'PagerDuty',    'pagerduty',    null)

on conflict (company_slug) do update
  set
    company_name    = excluded.company_name,
    greenhouse_slug = excluded.greenhouse_slug,
    lever_slug      = excluded.lever_slug,
    updated_at      = now();
