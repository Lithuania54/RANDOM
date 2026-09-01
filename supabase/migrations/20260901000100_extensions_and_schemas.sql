-- Stage 5 database namespaces and geospatial foundation.

create schema if not exists extensions;
create schema if not exists private;
create schema if not exists ingest;

create extension if not exists postgis with schema extensions;

comment on schema public is
  'Intentionally exposed product relations. Every table uses explicit grants and RLS.';
comment on schema private is
  'Server/admin-only provenance and internal application records; never exposed through the Data API.';
comment on schema ingest is
  'Server/admin-only staging and audit records; never exposed through the Data API.';

revoke all on schema private from public, anon, authenticated;
revoke all on schema ingest from public, anon, authenticated;
grant usage on schema private, ingest to service_role;

alter default privileges for role postgres in schema public
  revoke all on tables from anon, authenticated;
alter default privileges for role postgres in schema public
  revoke all on sequences from anon, authenticated;
alter default privileges for role postgres in schema public
  revoke all on routines from anon, authenticated;

alter default privileges for role postgres in schema private
  revoke all on tables from public, anon, authenticated;
alter default privileges for role postgres in schema private
  revoke all on sequences from public, anon, authenticated;
alter default privileges for role postgres in schema private
  revoke all on routines from public, anon, authenticated;

alter default privileges for role postgres in schema ingest
  revoke all on tables from public, anon, authenticated;
alter default privileges for role postgres in schema ingest
  revoke all on sequences from public, anon, authenticated;
alter default privileges for role postgres in schema ingest
  revoke all on routines from public, anon, authenticated;
