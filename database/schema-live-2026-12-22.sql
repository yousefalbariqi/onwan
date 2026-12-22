--
-- PostgreSQL database dump
--

\restrict TyRxzhsb0vzzxQdvVXa2xAZ0DZcQ1Xi8haWkUrJPyt795hhEuVPbuw0RsdsAblq

-- Dumped from database version 17.11
-- Dumped by pg_dump version 18.6 (Postgres.app)

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

--
-- Name: public; Type: SCHEMA; Schema: -; Owner: -
--

CREATE SCHEMA public;


--
-- Name: SCHEMA public; Type: COMMENT; Schema: -; Owner: -
--

COMMENT ON SCHEMA public IS 'standard public schema';


--
-- Name: creation_draft_media_guard(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.creation_draft_media_guard() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
begin
 if new.page_json is not null then
   perform media_check_references(new.page_json);
   perform media_record_design(new.id::text, 'creation', new.page_json);
 end if;
 return new;
end $$;


--
-- Name: media_check_references(jsonb); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.media_check_references(data jsonb) RETURNS void
    LANGUAGE plpgsql
    AS $$
begin
 perform pg_advisory_xact_lock_shared(732022::bigint);
 if data::text ~* 'data:[^"[:space:]]*;base64,' then
   raise exception using errcode = 'P0001', message = 'media_inline_forbidden';
 end if;
 if exists(select 1 from regexp_matches(data::text, '/media/((?:files|wallpapers)/[A-Za-z0-9/._-]+)', 'g') m
           join media_deleted_keys d on d.key = m[1]) then
   raise exception using errcode = 'P0001', message = 'media_file_deleted';
 end if;
end $$;


--
-- Name: media_record_design(text, text, jsonb); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.media_record_design(owner text, prefix text, design jsonb) RETURNS void
    LANGUAGE plpgsql
    AS $$
declare l jsonb; ident text;
begin
 perform media_set_slot(owner, prefix || ':profile', design->>'profileImage');
 perform media_set_slot(owner, prefix || ':background', case when design#>>'{wallpaper,type}' in ('image','video') then design#>>'{wallpaper,value}' end);
 perform media_set_slot(owner, prefix || ':poster', case when design#>>'{wallpaper,type}' = 'video' then design#>>'{wallpaper,poster}' end);
 for l in select value from jsonb_array_elements(coalesce(design->'links', '[]'::jsonb)) loop
   ident := l->>'id';
   if coalesce(ident,'') = '' then continue; end if;
   perform media_set_slot(owner, prefix || ':link:' || ident || ':file', case when l->>'linkType' = 'file' then l->>'url' end);
   perform media_set_slot(owner, prefix || ':link:' || ident || ':icon', case when l->>'customIcon' not like 'icon:%' then l->>'customIcon' end);
   perform media_set_slot(owner, prefix || ':link:' || ident || ':image', l#>>'{display,image}');
 end loop;
end $$;


--
-- Name: media_reference_guard(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.media_reference_guard() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
declare data jsonb := to_jsonb(new); owner text; prefix text; design jsonb;
begin
 perform media_check_references(data);
 if tg_table_name = 'pages' then
   owner := data->>'user_id'; prefix := 'page:' || (data->>'id');
   -- Only changed drafts count; publishing the same draft uses the same slots.
   if data->'draft_json' is not null and data->'draft_json' <> 'null'::jsonb
      and (tg_op = 'INSERT' or data->'draft_json' is distinct from to_jsonb(old)->'draft_json') then
     perform media_record_design(owner, prefix, data->'draft_json');
   end if;
   if tg_op = 'INSERT' or data->'profile_image_url' is distinct from to_jsonb(old)->'profile_image_url' then
     perform media_set_slot(owner, prefix || ':profile', data->>'profile_image_url');
   end if;
   if tg_op = 'INSERT' or data->'wallpaper_json' is distinct from to_jsonb(old)->'wallpaper_json' then
     perform media_set_slot(owner, prefix || ':background', case when data#>>'{wallpaper_json,type}' in ('image','video') then data#>>'{wallpaper_json,value}' end);
     perform media_set_slot(owner, prefix || ':poster', case when data#>>'{wallpaper_json,type}' = 'video' then data#>>'{wallpaper_json,poster}' end);
   end if;
 elsif tg_table_name = 'page_links' then
   select user_id::text into owner from pages where id = new.page_id;
   prefix := 'page:' || new.page_id::text || ':link:' || new.id::text;
   perform media_set_slot(owner, prefix || ':file', case when data->>'link_type' = 'file' then data->>'url' end);
   perform media_set_slot(owner, prefix || ':icon', case when data->>'custom_icon' not like 'icon:%' then data->>'custom_icon' end);
   perform media_set_slot(owner, prefix || ':image', data#>>'{display_json,image}');
 elsif tg_table_name = 'partner_orders' then
   perform media_record_design(data->>'partner_id', 'order:' || (data->>'id'), data->'page_json');
 end if;
 return new;
end $$;


--
-- Name: media_set_slot(text, text, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.media_set_slot(owner text, slot_name text, new_value text) RETURNS void
    LANGUAGE plpgsql
    AS $$
declare previous text; n integer; today date := (clock_timestamp() at time zone 'Asia/Riyadh')::date;
begin
 if coalesce(new_value,'') ~* '^data:' then return; end if;
 perform pg_advisory_xact_lock(hashtextextended('media:' || owner, 0));
 select value into previous from media_slot_state where owner_id = owner and slot = slot_name;
 if coalesce(previous, '') <> '' and coalesce(new_value, '') <> '' and previous <> new_value then
   insert into media_replacement_counts values(owner, today, 1)
   on conflict(owner_id, day) do update set replacements = media_replacement_counts.replacements + 1
   returning replacements into n;
   if n > 20 then raise exception using errcode = 'P0001', message = 'media_replacement_limit'; end if;
 end if;
 -- Emptying a slot does not reset its history (delete then add cannot bypass the limit).
 if coalesce(new_value, '') <> '' then
   insert into media_slot_state values(owner, slot_name, new_value)
   on conflict(owner_id, slot) do update set value = excluded.value;
 end if;
end $$;


--
-- Name: nonprofit_publication_guard(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.nonprofit_publication_guard() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
begin
 if (tg_table_name='pages' and new.status='published') or (tg_table_name='subscriptions' and new.status='active') then
   if exists(select 1 from users where id=new.user_id and account_kind='nonprofit' and nonprofit_activated_at is null) then
     raise exception using errcode='P0001', message='nonprofit_manual_activation';
   end if;
 end if;
 return new;
end $$;


--
-- Name: nonprofit_quote_media_guard(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.nonprofit_quote_media_guard() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
begin perform media_check_references(new.page_json); return new; end $$;


--
-- Name: page_edit_revision(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.page_edit_revision() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
begin
  -- Approval/status changes must never discard someone's unpublished work.
  -- Approved-content changes make an existing draft a conflict to review.
  if (to_jsonb(new) - array['draft_json','draft_saved_at','draft_base_revision','edit_revision','published_revision','last_edit_operation','updated_at','status','suggested_username','suspension_reason','suspension_message','suspended_at'])
     is distinct from (to_jsonb(old) - array['draft_json','draft_saved_at','draft_base_revision','edit_revision','published_revision','last_edit_operation','updated_at','status','suggested_username','suspension_reason','suspension_message','suspended_at']) then
    new.published_revision = old.published_revision + 1;
  end if;
  if new.last_edit_operation is not distinct from old.last_edit_operation then
    new.last_edit_operation = null;
  end if;
  new.edit_revision = old.edit_revision + 1;
  return new;
end $$;


--
-- Name: prevent_reserved_username(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.prevent_reserved_username() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
begin
  if exists (
    select 1
    from reserved_usernames
    where reserved_usernames.username = new.username
  ) then
    raise exception 'username "%" is reserved', new.username;
  end if;

  return new;
end;
$$;


--
-- Name: set_updated_at(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.set_updated_at() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
begin
  new.updated_at = now();
  return new;
end;
$$;


SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: account_setup_tokens; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.account_setup_tokens (
    token_hash text NOT NULL,
    user_id uuid NOT NULL,
    expires_at timestamp with time zone NOT NULL,
    used_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: ai_bio_uses; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.ai_bio_uses (
    ip text NOT NULL,
    day date DEFAULT CURRENT_DATE NOT NULL,
    count integer DEFAULT 0 NOT NULL
);


--
-- Name: ai_editor_memory; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.ai_editor_memory (
    id bigint NOT NULL,
    user_id uuid NOT NULL,
    note text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT ai_editor_memory_note_check CHECK ((char_length(note) <= 300))
);


--
-- Name: ai_editor_memory_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.ai_editor_memory_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: ai_editor_memory_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.ai_editor_memory_id_seq OWNED BY public.ai_editor_memory.id;


--
-- Name: ai_editor_usage; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.ai_editor_usage (
    user_id uuid NOT NULL,
    month date DEFAULT (date_trunc('month'::text, now()))::date NOT NULL,
    input_tokens bigint DEFAULT 0 NOT NULL,
    output_tokens bigint DEFAULT 0 NOT NULL
);


--
-- Name: audit_log; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.audit_log (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    staff_id uuid,
    staff_name text NOT NULL,
    action character varying(60) NOT NULL,
    target_type character varying(30),
    target_id text,
    target_label text,
    details jsonb DEFAULT '{}'::jsonb NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: content_reviews; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.content_reviews (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    page_id uuid NOT NULL,
    snapshot_json jsonb NOT NULL,
    status character varying(20) DEFAULT 'pending'::character varying NOT NULL,
    reason text,
    reviewed_by text,
    reviewed_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT content_reviews_status_check CHECK (((status)::text = ANY (ARRAY[('pending'::character varying)::text, ('accepted'::character varying)::text, ('rejected'::character varying)::text])))
);


--
-- Name: creation_email_drafts; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.creation_email_drafts (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    email character varying(255) NOT NULL,
    client_key uuid NOT NULL,
    page_json jsonb,
    revision bigint DEFAULT 0 NOT NULL,
    last_operation text,
    revoked_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    account_user_id uuid,
    account_completed_at timestamp with time zone,
    terms_accepted_at timestamp with time zone,
    terms_version text
);


--
-- Name: custom_domains; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.custom_domains (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    user_id uuid NOT NULL,
    domain character varying(253) NOT NULL,
    price numeric(10,2) NOT NULL,
    status character varying(20) DEFAULT 'pending_payment'::character varying NOT NULL,
    payment_reference text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    paid_at timestamp with time zone,
    verified_at timestamp with time zone,
    activated_at timestamp with time zone,
    CONSTRAINT custom_domains_status_check CHECK (((status)::text = ANY ((ARRAY['pending_payment'::character varying, 'awaiting_dns'::character varying, 'dns_verified'::character varying, 'active'::character varying, 'removed'::character varying])::text[])))
);


--
-- Name: username_reservations; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.username_reservations (
    username character varying(50) NOT NULL,
    user_id uuid NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    expires_at timestamp with time zone
);


--
-- Name: usernames; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.usernames (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    user_id uuid NOT NULL,
    username character varying(30) NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT usernames_format_chk CHECK ((((username)::text = lower((username)::text)) AND ((username)::text ~ '^(?=.{1,30}$)(?!.*--)[a-z0-9]([a-z0-9-]*[a-z0-9])?$'::text)))
);


--
-- Name: users; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.users (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    phone character varying(20),
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    email character varying(255),
    password_hash text,
    email_verified_at timestamp with time zone,
    status character varying(20) DEFAULT 'active'::character varying NOT NULL,
    ban_reason text,
    banned_at timestamp with time zone,
    pending_email character varying(255),
    must_change_password boolean DEFAULT false NOT NULL,
    account_kind text DEFAULT 'standard'::text NOT NULL,
    nonprofit_activated_at timestamp with time zone,
    session_version integer DEFAULT 0 NOT NULL,
    CONSTRAINT users_account_kind_check CHECK ((account_kind = ANY (ARRAY['standard'::text, 'nonprofit'::text]))),
    CONSTRAINT users_status_chk CHECK (((status)::text = ANY (ARRAY[('active'::character varying)::text, ('banned'::character varying)::text])))
);


--
-- Name: customer_names; Type: VIEW; Schema: public; Owner: -
--

CREATE VIEW public.customer_names AS
 SELECT u.id AS user_id,
    COALESCE(un.username, ur.username) AS username,
    (un.username IS NOT NULL) AS is_fixed,
    ur.expires_at AS hold_expires_at
   FROM ((public.users u
     LEFT JOIN public.usernames un ON ((un.user_id = u.id)))
     LEFT JOIN public.username_reservations ur ON ((ur.user_id = u.id)));


--
-- Name: deleted_links; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.deleted_links (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    page_id uuid NOT NULL,
    link_json jsonb NOT NULL,
    deleted_by text NOT NULL,
    deleted_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: design_packages; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.design_packages (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    user_id uuid NOT NULL,
    status character varying(20) DEFAULT 'pending_payment'::character varying NOT NULL,
    price numeric(10,2),
    payment_reference text,
    requested_at timestamp with time zone DEFAULT now() NOT NULL,
    paid_at timestamp with time zone,
    design_approved_at timestamp with time zone,
    CONSTRAINT design_packages_status_check CHECK (((status)::text = ANY ((ARRAY['pending_payment'::character varying, 'active'::character varying, 'cancelled'::character varying])::text[])))
);


--
-- Name: discount_codes; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.discount_codes (
    code character varying(40) NOT NULL,
    kind character varying(10) NOT NULL,
    value numeric(10,2) NOT NULL,
    expires_at timestamp with time zone,
    max_uses integer,
    used_count integer DEFAULT 0 NOT NULL,
    is_active boolean DEFAULT true NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT discount_codes_kind_check CHECK (((kind)::text = ANY ((ARRAY['percent'::character varying, 'amount'::character varying])::text[]))),
    CONSTRAINT discount_codes_max_uses_check CHECK (((max_uses IS NULL) OR (max_uses > 0))),
    CONSTRAINT discount_codes_value_check CHECK ((value > (0)::numeric))
);


--
-- Name: geidea_orders; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.geidea_orders (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    user_id uuid NOT NULL,
    environment text NOT NULL,
    amount numeric(10,2) NOT NULL,
    currency text DEFAULT 'SAR'::text NOT NULL,
    session_id text,
    geidea_order_id text,
    status text DEFAULT 'open'::text NOT NULL,
    page_json jsonb NOT NULL,
    draft_saved_at timestamp with time zone,
    username text NOT NULL,
    is_test boolean,
    paid_at timestamp with time zone,
    fulfilled_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    plan text DEFAULT 'annual'::text NOT NULL,
    CONSTRAINT geidea_orders_amount_check CHECK ((amount > (0)::numeric)),
    CONSTRAINT geidea_orders_environment_check CHECK ((environment = ANY (ARRAY['test'::text, 'live'::text]))),
    CONSTRAINT geidea_orders_plan_check CHECK ((plan = ANY (ARRAY['monthly'::text, 'annual'::text]))),
    CONSTRAINT geidea_orders_status_check CHECK ((status = ANY (ARRAY['open'::text, 'paid'::text, 'published'::text, 'publication_failed'::text, 'failed'::text, 'needs_refund'::text])))
);


--
-- Name: gift_pages; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.gift_pages (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    token text NOT NULL,
    label text NOT NULL,
    page_json jsonb NOT NULL,
    created_by uuid,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    first_opened_at timestamp with time zone,
    last_opened_at timestamp with time zone,
    open_count integer DEFAULT 0 NOT NULL,
    claimed_at timestamp with time zone,
    user_id uuid,
    revoked_at timestamp with time zone
);


--
-- Name: login_failures; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.login_failures (
    id bigint NOT NULL,
    scope character varying(20) NOT NULL,
    identifier character varying(255) NOT NULL,
    failed_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: login_failures_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.login_failures_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: login_failures_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.login_failures_id_seq OWNED BY public.login_failures.id;


--
-- Name: media_cleanup_log; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.media_cleanup_log (
    id bigint NOT NULL,
    key text NOT NULL,
    unused_since timestamp with time zone NOT NULL,
    deleted_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: media_cleanup_log_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.media_cleanup_log_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: media_cleanup_log_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.media_cleanup_log_id_seq OWNED BY public.media_cleanup_log.id;


--
-- Name: media_deleted_keys; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.media_deleted_keys (
    key text NOT NULL,
    deleted_at timestamp with time zone DEFAULT now() NOT NULL,
    deleting boolean DEFAULT true NOT NULL
);


--
-- Name: media_orphans; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.media_orphans (
    key text NOT NULL,
    first_seen timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: media_replacement_counts; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.media_replacement_counts (
    owner_id text NOT NULL,
    day date NOT NULL,
    replacements integer NOT NULL
);


--
-- Name: media_slot_state; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.media_slot_state (
    owner_id text NOT NULL,
    slot text NOT NULL,
    value text NOT NULL
);


--
-- Name: media_upload_events; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.media_upload_events (
    id bigint NOT NULL,
    owner_id text NOT NULL,
    started_at timestamp with time zone DEFAULT clock_timestamp() NOT NULL,
    reserved_bytes bigint NOT NULL,
    CONSTRAINT media_upload_events_reserved_bytes_check CHECK ((reserved_bytes >= 0))
);


--
-- Name: media_upload_events_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.media_upload_events_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: media_upload_events_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.media_upload_events_id_seq OWNED BY public.media_upload_events.id;


--
-- Name: nfc_order_number_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.nfc_order_number_seq
    START WITH 5001
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: nfc_orders; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.nfc_orders (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    order_number integer DEFAULT nextval('public.nfc_order_number_seq'::regclass) NOT NULL,
    user_id uuid,
    quantity integer NOT NULL,
    unit_price numeric(10,2) NOT NULL,
    shipping_price numeric(10,2) NOT NULL,
    total numeric(10,2) NOT NULL,
    recipient_name character varying(160) NOT NULL,
    recipient_phone character varying(20) NOT NULL,
    city character varying(80) NOT NULL,
    address text NOT NULL,
    page_url text,
    status character varying(20) DEFAULT 'pending_payment'::character varying NOT NULL,
    payment_reference text,
    shipping_note text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    paid_at timestamp with time zone,
    shipped_at timestamp with time zone,
    contacted_at timestamp with time zone,
    contact_note text,
    CONSTRAINT nfc_orders_quantity_check CHECK ((quantity > 0)),
    CONSTRAINT nfc_orders_status_check CHECK (((status)::text = ANY ((ARRAY['pending_payment'::character varying, 'paid'::character varying, 'contacted'::character varying, 'shipped'::character varying, 'cancelled'::character varying])::text[])))
);


--
-- Name: nonprofit_creation_starts; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.nonprofit_creation_starts (
    user_id uuid NOT NULL,
    organization_name character varying(160) NOT NULL,
    contact_name character varying(160),
    email character varying(254) NOT NULL,
    phone character varying(30),
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    email_status text DEFAULT 'pending'::text NOT NULL,
    email_attempts integer DEFAULT 0 NOT NULL,
    email_attempted_at timestamp with time zone,
    CONSTRAINT nonprofit_creation_starts_email_status_check CHECK ((email_status = ANY (ARRAY['pending'::text, 'sending'::text, 'sent'::text, 'failed'::text])))
);


--
-- Name: nonprofit_hosting; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.nonprofit_hosting (
    user_id uuid NOT NULL,
    request_id uuid NOT NULL,
    starts_at timestamp with time zone NOT NULL,
    expires_at timestamp with time zone NOT NULL,
    months integer NOT NULL,
    CONSTRAINT nonprofit_hosting_check CHECK ((expires_at > starts_at)),
    CONSTRAINT nonprofit_hosting_months_check CHECK (((months >= 1) AND (months <= 120)))
);


--
-- Name: nonprofit_quote_requests; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.nonprofit_quote_requests (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    request_number bigint NOT NULL,
    user_id uuid NOT NULL,
    organization_name character varying(160) NOT NULL,
    contact_name character varying(160) NOT NULL,
    phone character varying(30) NOT NULL,
    email character varying(255) NOT NULL,
    notes text DEFAULT ''::text NOT NULL,
    page_json jsonb NOT NULL,
    status text DEFAULT 'pending'::text NOT NULL,
    admin_notes text DEFAULT ''::text NOT NULL,
    email_status text DEFAULT 'pending'::text NOT NULL,
    email_attempts integer DEFAULT 0 NOT NULL,
    email_attempted_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    version integer DEFAULT 1 NOT NULL,
    assigned_staff_id uuid,
    quote_json jsonb,
    sent_quote_json jsonb,
    quote_sent_at timestamp with time zone,
    payment_id uuid,
    paid_at timestamp with time zone,
    activated_at timestamp with time zone,
    CONSTRAINT nonprofit_quote_requests_email_status_check CHECK ((email_status = ANY (ARRAY['pending'::text, 'sending'::text, 'sent'::text, 'failed'::text]))),
    CONSTRAINT nonprofit_quote_requests_status_check CHECK ((status = ANY (ARRAY['pending'::text, 'contacted'::text, 'agreed'::text, 'quoted'::text, 'paid'::text, 'active'::text, 'cancelled'::text])))
);


--
-- Name: nonprofit_quote_requests_request_number_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.nonprofit_quote_requests_request_number_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: nonprofit_quote_requests_request_number_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.nonprofit_quote_requests_request_number_seq OWNED BY public.nonprofit_quote_requests.request_number;


--
-- Name: nonprofit_request_events; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.nonprofit_request_events (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    request_id uuid NOT NULL,
    staff_id uuid,
    staff_name text NOT NULL,
    action text NOT NULL,
    details jsonb DEFAULT '{}'::jsonb NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: ops_alerts; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.ops_alerts (
    kind text NOT NULL,
    last_sent_at timestamp with time zone DEFAULT now() NOT NULL,
    count integer DEFAULT 0 NOT NULL
);


--
-- Name: paddle_checkout_orders; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.paddle_checkout_orders (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    user_id uuid NOT NULL,
    environment text NOT NULL,
    price_id text NOT NULL,
    product_id text NOT NULL,
    transaction_id text,
    subscription_id text,
    customer_id text,
    status text DEFAULT 'preparing'::text NOT NULL,
    page_json jsonb NOT NULL,
    draft_saved_at timestamp with time zone,
    username text NOT NULL,
    amount_minor text,
    currency_code text,
    paid_at timestamp with time zone,
    fulfilled_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT paddle_checkout_orders_environment_check CHECK ((environment = 'sandbox'::text)),
    CONSTRAINT paddle_checkout_orders_status_check CHECK ((status = ANY (ARRAY['preparing'::text, 'open'::text, 'paid'::text, 'published'::text, 'publication_failed'::text])))
);


--
-- Name: paddle_customers; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.paddle_customers (
    customer_id text NOT NULL,
    email text,
    last_event_at timestamp with time zone NOT NULL
);


--
-- Name: paddle_subscriptions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.paddle_subscriptions (
    subscription_id text NOT NULL,
    customer_id text NOT NULL,
    status text NOT NULL,
    items jsonb NOT NULL,
    current_period_starts_at timestamp with time zone,
    current_period_ends_at timestamp with time zone,
    scheduled_change jsonb,
    last_event_at timestamp with time zone NOT NULL
);


--
-- Name: paddle_webhook_events; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.paddle_webhook_events (
    event_id text NOT NULL,
    event_type text NOT NULL,
    occurred_at timestamp with time zone NOT NULL,
    processed_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: page_links; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.page_links (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    page_id uuid NOT NULL,
    title character varying(120) NOT NULL,
    url text NOT NULL,
    platform character varying(50),
    sort_order integer DEFAULT 0 NOT NULL,
    icon_style character varying(20),
    text_position character varying(20),
    link_type character varying(20) DEFAULT 'url'::character varying NOT NULL,
    file_name text,
    file_mime_type character varying(100),
    file_size integer,
    file_category character varying(20),
    is_hidden boolean DEFAULT false NOT NULL,
    title_en character varying(255),
    display_json jsonb DEFAULT '{}'::jsonb NOT NULL,
    custom_icon text
);


--
-- Name: page_reports; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.page_reports (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    page_id uuid,
    username character varying(50) NOT NULL,
    message text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    handled_at timestamp with time zone,
    handled_by text
);


--
-- Name: page_save_counts; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.page_save_counts (
    user_id uuid NOT NULL,
    day date NOT NULL,
    saves integer DEFAULT 0 NOT NULL
);


--
-- Name: page_visits_daily; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.page_visits_daily (
    page_id uuid NOT NULL,
    day date NOT NULL,
    views integer DEFAULT 0 NOT NULL
);


--
-- Name: page_visits_monthly; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.page_visits_monthly (
    page_id uuid NOT NULL,
    month date NOT NULL,
    views integer DEFAULT 0 NOT NULL
);


--
-- Name: pages; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.pages (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    user_id uuid NOT NULL,
    display_name character varying(100),
    bio text,
    profile_image_url text,
    theme_json jsonb DEFAULT '{}'::jsonb NOT NULL,
    wallpaper_json jsonb DEFAULT '{}'::jsonb NOT NULL,
    button_style_json jsonb DEFAULT '{}'::jsonb NOT NULL,
    profile_style_json jsonb DEFAULT '{}'::jsonb NOT NULL,
    custom_colors_json jsonb DEFAULT '{}'::jsonb NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    extracted_colors_json jsonb DEFAULT '[]'::jsonb NOT NULL,
    status character varying(20) DEFAULT 'draft'::character varying NOT NULL,
    suspension_message text,
    suspended_at timestamp with time zone,
    contact_phone character varying(20),
    contact_email character varying(255),
    typography_json jsonb DEFAULT '{}'::jsonb NOT NULL,
    suspension_reason text,
    translations_json jsonb DEFAULT '{}'::jsonb NOT NULL,
    draft_json jsonb,
    draft_saved_at timestamp with time zone,
    suggested_username character varying(30),
    edit_revision bigint DEFAULT 0 NOT NULL,
    last_edit_operation text,
    published_revision bigint DEFAULT 0 NOT NULL,
    draft_base_revision bigint,
    wallet_artwork_json jsonb,
    CONSTRAINT pages_status_chk CHECK (((status)::text = ANY (ARRAY[('draft'::character varying)::text, ('published'::character varying)::text, ('suspended'::character varying)::text])))
);


--
-- Name: partner_commissions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.partner_commissions (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    partner_id uuid NOT NULL,
    order_id uuid NOT NULL,
    kind character varying(20) NOT NULL,
    amount numeric(10,2),
    rate numeric(5,2),
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT partner_commissions_kind_check CHECK (((kind)::text = ANY (ARRAY[('first'::character varying)::text, ('renewal'::character varying)::text])))
);


--
-- Name: partner_order_number_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.partner_order_number_seq
    START WITH 1001
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: partner_orders; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.partner_orders (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    order_number integer DEFAULT nextval('public.partner_order_number_seq'::regclass) NOT NULL,
    partner_id uuid NOT NULL,
    customer_name character varying(160) NOT NULL,
    customer_phone character varying(20) NOT NULL,
    customer_email character varying(255) NOT NULL,
    username character varying(50) NOT NULL,
    plan character varying(20) NOT NULL,
    sale_price numeric(10,2) NOT NULL,
    partner_price numeric(10,2) NOT NULL,
    page_json jsonb DEFAULT '{}'::jsonb NOT NULL,
    terms_accepted_at timestamp with time zone NOT NULL,
    status character varying(20) DEFAULT 'awaiting_payment'::character varying NOT NULL,
    payment_token text NOT NULL,
    payment_reference text,
    link_sent_at timestamp with time zone DEFAULT now(),
    completed_at timestamp with time zone,
    cancelled_at timestamp with time zone,
    user_id uuid,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    with_design boolean DEFAULT false NOT NULL,
    ready_at timestamp with time zone,
    sent_at timestamp with time zone,
    design_price numeric(10,2) DEFAULT 0 NOT NULL,
    partner_ack_text text,
    customer_terms_at timestamp with time zone,
    design_updated_at timestamp with time zone,
    approved_at timestamp with time zone,
    revision_requested_at timestamp with time zone,
    revision_note text,
    CONSTRAINT partner_orders_plan_check CHECK (((plan)::text = ANY (ARRAY[('monthly'::character varying)::text, ('annual'::character varying)::text]))),
    CONSTRAINT partner_orders_status_check CHECK (((status)::text = ANY ((ARRAY['draft'::character varying, 'awaiting_payment'::character varying, 'completed'::character varying, 'cancelled'::character varying])::text[])))
);


--
-- Name: partner_payouts; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.partner_payouts (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    partner_id uuid NOT NULL,
    amount numeric(10,2) NOT NULL,
    renewals_count integer DEFAULT 0 NOT NULL,
    note text,
    recorded_by text NOT NULL,
    paid_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT partner_payouts_amount_check CHECK ((amount > (0)::numeric))
);


--
-- Name: partner_referrals; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.partner_referrals (
    user_id uuid NOT NULL,
    partner_id uuid NOT NULL,
    sale_monthly numeric(10,2),
    sale_annual numeric(10,2),
    floor_monthly numeric(10,2),
    floor_annual numeric(10,2),
    converted_order_id uuid,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: partners; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.partners (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    shop_name character varying(160) NOT NULL,
    contact_name character varying(120) NOT NULL,
    email character varying(255) NOT NULL,
    phone character varying(20) NOT NULL,
    city character varying(80),
    password_hash text NOT NULL,
    status character varying(20) DEFAULT 'pending'::character varying NOT NULL,
    status_reason text,
    price_monthly numeric(10,2),
    price_annual numeric(10,2),
    renewal_rate numeric(5,2) DEFAULT 30 NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    sale_monthly numeric(10,2),
    sale_annual numeric(10,2),
    slug character varying(30),
    CONSTRAINT partners_status_check CHECK (((status)::text = ANY (ARRAY[('pending'::character varying)::text, ('active'::character varying)::text, ('suspended'::character varying)::text, ('violation'::character varying)::text, ('rejected'::character varying)::text, ('deleted'::character varying)::text])))
);


--
-- Name: payments; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.payments (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    user_id uuid,
    kind character varying(30) NOT NULL,
    amount numeric(10,2) NOT NULL,
    reference text,
    label text,
    recorded_by text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT payments_amount_check CHECK ((amount >= (0)::numeric)),
    CONSTRAINT payments_kind_check CHECK (((kind)::text = ANY ((ARRAY['subscription'::character varying, 'partner_subscription'::character varying, 'design'::character varying, 'nfc'::character varying, 'domain'::character varying])::text[])))
);


--
-- Name: plans; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.plans (
    plan character varying(20) NOT NULL,
    price_sar numeric(10,2),
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    discount_percent numeric(5,2),
    CONSTRAINT plans_discount_percent_check CHECK (((discount_percent IS NULL) OR ((discount_percent > (0)::numeric) AND (discount_percent < (100)::numeric)))),
    CONSTRAINT plans_plan_check CHECK (((plan)::text = ANY (ARRAY[('monthly'::character varying)::text, ('annual'::character varying)::text])))
);


--
-- Name: registration_cart_number_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.registration_cart_number_seq
    START WITH 9001
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: registration_carts; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.registration_carts (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    cart_number integer DEFAULT nextval('public.registration_cart_number_seq'::regclass) NOT NULL,
    user_id uuid NOT NULL,
    plan character varying(20) NOT NULL,
    plan_price numeric(10,2) NOT NULL,
    design_price numeric(10,2),
    nfc_quantity integer DEFAULT 0 NOT NULL,
    nfc_unit_price numeric(10,2),
    nfc_shipping_price numeric(10,2),
    nfc_recipient_name character varying(160),
    nfc_recipient_phone character varying(20),
    nfc_city character varying(80),
    nfc_address text,
    total numeric(10,2) NOT NULL,
    status character varying(20) DEFAULT 'pending_payment'::character varying NOT NULL,
    payment_reference text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    paid_at timestamp with time zone,
    plan_list_price numeric(10,2),
    general_discount numeric(10,2) DEFAULT 0 NOT NULL,
    discount_code character varying(40),
    code_discount numeric(10,2) DEFAULT 0 NOT NULL,
    custom_domain character varying(253),
    domain_price numeric(10,2),
    manual_published_at timestamp with time zone,
    manual_payment_url text,
    manual_invoice_url text,
    CONSTRAINT registration_carts_nfc_quantity_check CHECK ((nfc_quantity >= 0)),
    CONSTRAINT registration_carts_plan_check CHECK (((plan)::text = ANY ((ARRAY['monthly'::character varying, 'annual'::character varying])::text[]))),
    CONSTRAINT registration_carts_status_check CHECK (((status)::text = ANY ((ARRAY['pending_payment'::character varying, 'paid'::character varying, 'cancelled'::character varying])::text[])))
);


--
-- Name: reserved_usernames; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.reserved_usernames (
    username character varying(30) NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: settings; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.settings (
    key character varying(60) NOT NULL,
    value jsonb NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: staff; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.staff (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    email character varying(255) NOT NULL,
    name character varying(120) NOT NULL,
    password_hash text NOT NULL,
    role character varying(20) DEFAULT 'staff'::character varying NOT NULL,
    permissions jsonb DEFAULT '[]'::jsonb NOT NULL,
    is_active boolean DEFAULT true NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    title text,
    welcome text,
    CONSTRAINT staff_role_check CHECK (((role)::text = ANY (ARRAY[('manager'::character varying)::text, ('staff'::character varying)::text])))
);


--
-- Name: subscription_renewal_number_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.subscription_renewal_number_seq
    START WITH 7001
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: subscription_renewals; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.subscription_renewals (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    invoice_number integer DEFAULT nextval('public.subscription_renewal_number_seq'::regclass) NOT NULL,
    user_id uuid NOT NULL,
    plan character varying(20) NOT NULL,
    amount numeric(10,2) NOT NULL,
    status character varying(20) DEFAULT 'pending_payment'::character varying NOT NULL,
    due_at timestamp with time zone,
    payment_reference text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    paid_at timestamp with time zone,
    CONSTRAINT subscription_renewals_amount_check CHECK ((amount >= (0)::numeric)),
    CONSTRAINT subscription_renewals_plan_check CHECK (((plan)::text = ANY ((ARRAY['monthly'::character varying, 'annual'::character varying])::text[]))),
    CONSTRAINT subscription_renewals_status_check CHECK (((status)::text = ANY ((ARRAY['pending_payment'::character varying, 'paid'::character varying, 'cancelled'::character varying])::text[])))
);


--
-- Name: subscriptions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.subscriptions (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    user_id uuid NOT NULL,
    plan character varying(20) NOT NULL,
    status character varying(20) DEFAULT 'pending_payment'::character varying NOT NULL,
    starts_at timestamp with time zone,
    expires_at timestamp with time zone,
    payment_reference text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    custom_price numeric(10,2),
    paddle_subscription_id text,
    CONSTRAINT subscriptions_plan_check CHECK (((plan)::text = ANY ((ARRAY['monthly'::character varying, 'annual'::character varying, 'trial'::character varying])::text[]))),
    CONSTRAINT subscriptions_status_check CHECK (((status)::text = ANY (ARRAY[('pending_payment'::character varying)::text, ('active'::character varying)::text, ('expired'::character varying)::text])))
);


--
-- Name: support_requests; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.support_requests (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    user_id uuid NOT NULL,
    type character varying(30) NOT NULL,
    message text NOT NULL,
    status character varying(20) DEFAULT 'in_progress'::character varying NOT NULL,
    due_at timestamp with time zone,
    internal_notes text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    handled_by text,
    CONSTRAINT support_requests_status_check CHECK (((status)::text = ANY (ARRAY[('in_progress'::character varying)::text, ('completed'::character varying)::text, ('stalled'::character varying)::text]))),
    CONSTRAINT support_requests_type_check CHECK (((type)::text = ANY (ARRAY[('message'::character varying)::text, ('pause_page'::character varying)::text, ('reactivate_page'::character varying)::text, ('delete_account'::character varying)::text, ('change_subdomain'::character varying)::text, ('stop_renewal'::character varying)::text, ('more_storage'::character varying)::text, ('invoice'::character varying)::text])))
);


--
-- Name: username_redirects; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.username_redirects (
    old_username character varying(50) NOT NULL,
    user_id uuid NOT NULL,
    expires_at timestamp with time zone NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: verification_codes; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.verification_codes (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    email character varying(255) NOT NULL,
    phone character varying(20),
    code character varying(6) NOT NULL,
    username character varying(50),
    expires_at timestamp with time zone NOT NULL,
    used boolean DEFAULT false,
    created_at timestamp with time zone DEFAULT now(),
    purpose character varying(30) DEFAULT 'verify_email'::character varying NOT NULL,
    attempts integer DEFAULT 0 NOT NULL
);


--
-- Name: ai_editor_memory id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.ai_editor_memory ALTER COLUMN id SET DEFAULT nextval('public.ai_editor_memory_id_seq'::regclass);


--
-- Name: login_failures id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.login_failures ALTER COLUMN id SET DEFAULT nextval('public.login_failures_id_seq'::regclass);


--
-- Name: media_cleanup_log id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.media_cleanup_log ALTER COLUMN id SET DEFAULT nextval('public.media_cleanup_log_id_seq'::regclass);


--
-- Name: media_upload_events id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.media_upload_events ALTER COLUMN id SET DEFAULT nextval('public.media_upload_events_id_seq'::regclass);


--
-- Name: nonprofit_quote_requests request_number; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.nonprofit_quote_requests ALTER COLUMN request_number SET DEFAULT nextval('public.nonprofit_quote_requests_request_number_seq'::regclass);


--
-- Name: account_setup_tokens account_setup_tokens_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.account_setup_tokens
    ADD CONSTRAINT account_setup_tokens_pkey PRIMARY KEY (token_hash);


--
-- Name: ai_bio_uses ai_bio_uses_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.ai_bio_uses
    ADD CONSTRAINT ai_bio_uses_pkey PRIMARY KEY (ip, day);


--
-- Name: ai_editor_memory ai_editor_memory_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.ai_editor_memory
    ADD CONSTRAINT ai_editor_memory_pkey PRIMARY KEY (id);


--
-- Name: ai_editor_usage ai_editor_usage_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.ai_editor_usage
    ADD CONSTRAINT ai_editor_usage_pkey PRIMARY KEY (user_id, month);


--
-- Name: audit_log audit_log_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.audit_log
    ADD CONSTRAINT audit_log_pkey PRIMARY KEY (id);


--
-- Name: content_reviews content_reviews_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.content_reviews
    ADD CONSTRAINT content_reviews_pkey PRIMARY KEY (id);


--
-- Name: creation_email_drafts creation_email_drafts_email_client_key_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.creation_email_drafts
    ADD CONSTRAINT creation_email_drafts_email_client_key_key UNIQUE (email, client_key);


--
-- Name: creation_email_drafts creation_email_drafts_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.creation_email_drafts
    ADD CONSTRAINT creation_email_drafts_pkey PRIMARY KEY (id);


--
-- Name: custom_domains custom_domains_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.custom_domains
    ADD CONSTRAINT custom_domains_pkey PRIMARY KEY (id);


--
-- Name: deleted_links deleted_links_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.deleted_links
    ADD CONSTRAINT deleted_links_pkey PRIMARY KEY (id);


--
-- Name: design_packages design_packages_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.design_packages
    ADD CONSTRAINT design_packages_pkey PRIMARY KEY (id);


--
-- Name: discount_codes discount_codes_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.discount_codes
    ADD CONSTRAINT discount_codes_pkey PRIMARY KEY (code);


--
-- Name: geidea_orders geidea_orders_geidea_order_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.geidea_orders
    ADD CONSTRAINT geidea_orders_geidea_order_id_key UNIQUE (geidea_order_id);


--
-- Name: geidea_orders geidea_orders_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.geidea_orders
    ADD CONSTRAINT geidea_orders_pkey PRIMARY KEY (id);


--
-- Name: gift_pages gift_pages_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.gift_pages
    ADD CONSTRAINT gift_pages_pkey PRIMARY KEY (id);


--
-- Name: gift_pages gift_pages_token_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.gift_pages
    ADD CONSTRAINT gift_pages_token_key UNIQUE (token);


--
-- Name: login_failures login_failures_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.login_failures
    ADD CONSTRAINT login_failures_pkey PRIMARY KEY (id);


--
-- Name: media_cleanup_log media_cleanup_log_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.media_cleanup_log
    ADD CONSTRAINT media_cleanup_log_pkey PRIMARY KEY (id);


--
-- Name: media_deleted_keys media_deleted_keys_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.media_deleted_keys
    ADD CONSTRAINT media_deleted_keys_pkey PRIMARY KEY (key);


--
-- Name: media_orphans media_orphans_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.media_orphans
    ADD CONSTRAINT media_orphans_pkey PRIMARY KEY (key);


--
-- Name: media_replacement_counts media_replacement_counts_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.media_replacement_counts
    ADD CONSTRAINT media_replacement_counts_pkey PRIMARY KEY (owner_id, day);


--
-- Name: media_slot_state media_slot_state_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.media_slot_state
    ADD CONSTRAINT media_slot_state_pkey PRIMARY KEY (owner_id, slot);


--
-- Name: media_upload_events media_upload_events_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.media_upload_events
    ADD CONSTRAINT media_upload_events_pkey PRIMARY KEY (id);


--
-- Name: nfc_orders nfc_orders_order_number_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.nfc_orders
    ADD CONSTRAINT nfc_orders_order_number_key UNIQUE (order_number);


--
-- Name: nfc_orders nfc_orders_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.nfc_orders
    ADD CONSTRAINT nfc_orders_pkey PRIMARY KEY (id);


--
-- Name: nonprofit_creation_starts nonprofit_creation_starts_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.nonprofit_creation_starts
    ADD CONSTRAINT nonprofit_creation_starts_pkey PRIMARY KEY (user_id);


--
-- Name: nonprofit_hosting nonprofit_hosting_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.nonprofit_hosting
    ADD CONSTRAINT nonprofit_hosting_pkey PRIMARY KEY (user_id);


--
-- Name: nonprofit_hosting nonprofit_hosting_request_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.nonprofit_hosting
    ADD CONSTRAINT nonprofit_hosting_request_id_key UNIQUE (request_id);


--
-- Name: nonprofit_quote_requests nonprofit_quote_requests_payment_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.nonprofit_quote_requests
    ADD CONSTRAINT nonprofit_quote_requests_payment_id_key UNIQUE (payment_id);


--
-- Name: nonprofit_quote_requests nonprofit_quote_requests_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.nonprofit_quote_requests
    ADD CONSTRAINT nonprofit_quote_requests_pkey PRIMARY KEY (id);


--
-- Name: nonprofit_quote_requests nonprofit_quote_requests_request_number_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.nonprofit_quote_requests
    ADD CONSTRAINT nonprofit_quote_requests_request_number_key UNIQUE (request_number);


--
-- Name: nonprofit_quote_requests nonprofit_quote_requests_user_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.nonprofit_quote_requests
    ADD CONSTRAINT nonprofit_quote_requests_user_id_key UNIQUE (user_id);


--
-- Name: nonprofit_request_events nonprofit_request_events_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.nonprofit_request_events
    ADD CONSTRAINT nonprofit_request_events_pkey PRIMARY KEY (id);


--
-- Name: ops_alerts ops_alerts_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.ops_alerts
    ADD CONSTRAINT ops_alerts_pkey PRIMARY KEY (kind);


--
-- Name: paddle_checkout_orders paddle_checkout_orders_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.paddle_checkout_orders
    ADD CONSTRAINT paddle_checkout_orders_pkey PRIMARY KEY (id);


--
-- Name: paddle_checkout_orders paddle_checkout_orders_transaction_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.paddle_checkout_orders
    ADD CONSTRAINT paddle_checkout_orders_transaction_id_key UNIQUE (transaction_id);


--
-- Name: paddle_customers paddle_customers_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.paddle_customers
    ADD CONSTRAINT paddle_customers_pkey PRIMARY KEY (customer_id);


--
-- Name: paddle_subscriptions paddle_subscriptions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.paddle_subscriptions
    ADD CONSTRAINT paddle_subscriptions_pkey PRIMARY KEY (subscription_id);


--
-- Name: paddle_webhook_events paddle_webhook_events_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.paddle_webhook_events
    ADD CONSTRAINT paddle_webhook_events_pkey PRIMARY KEY (event_id);


--
-- Name: page_links page_links_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.page_links
    ADD CONSTRAINT page_links_pkey PRIMARY KEY (id);


--
-- Name: page_reports page_reports_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.page_reports
    ADD CONSTRAINT page_reports_pkey PRIMARY KEY (id);


--
-- Name: page_save_counts page_save_counts_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.page_save_counts
    ADD CONSTRAINT page_save_counts_pkey PRIMARY KEY (user_id, day);


--
-- Name: page_visits_daily page_visits_daily_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.page_visits_daily
    ADD CONSTRAINT page_visits_daily_pkey PRIMARY KEY (page_id, day);


--
-- Name: page_visits_monthly page_visits_monthly_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.page_visits_monthly
    ADD CONSTRAINT page_visits_monthly_pkey PRIMARY KEY (page_id, month);


--
-- Name: pages pages_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.pages
    ADD CONSTRAINT pages_pkey PRIMARY KEY (id);


--
-- Name: pages pages_user_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.pages
    ADD CONSTRAINT pages_user_id_key UNIQUE (user_id);


--
-- Name: partner_commissions partner_commissions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.partner_commissions
    ADD CONSTRAINT partner_commissions_pkey PRIMARY KEY (id);


--
-- Name: partner_orders partner_orders_order_number_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.partner_orders
    ADD CONSTRAINT partner_orders_order_number_key UNIQUE (order_number);


--
-- Name: partner_orders partner_orders_payment_token_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.partner_orders
    ADD CONSTRAINT partner_orders_payment_token_key UNIQUE (payment_token);


--
-- Name: partner_orders partner_orders_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.partner_orders
    ADD CONSTRAINT partner_orders_pkey PRIMARY KEY (id);


--
-- Name: partner_payouts partner_payouts_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.partner_payouts
    ADD CONSTRAINT partner_payouts_pkey PRIMARY KEY (id);


--
-- Name: partner_referrals partner_referrals_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.partner_referrals
    ADD CONSTRAINT partner_referrals_pkey PRIMARY KEY (user_id);


--
-- Name: partners partners_email_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.partners
    ADD CONSTRAINT partners_email_key UNIQUE (email);


--
-- Name: partners partners_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.partners
    ADD CONSTRAINT partners_pkey PRIMARY KEY (id);


--
-- Name: payments payments_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.payments
    ADD CONSTRAINT payments_pkey PRIMARY KEY (id);


--
-- Name: plans plans_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.plans
    ADD CONSTRAINT plans_pkey PRIMARY KEY (plan);


--
-- Name: registration_carts registration_carts_cart_number_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.registration_carts
    ADD CONSTRAINT registration_carts_cart_number_key UNIQUE (cart_number);


--
-- Name: registration_carts registration_carts_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.registration_carts
    ADD CONSTRAINT registration_carts_pkey PRIMARY KEY (id);


--
-- Name: reserved_usernames reserved_usernames_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.reserved_usernames
    ADD CONSTRAINT reserved_usernames_pkey PRIMARY KEY (username);


--
-- Name: settings settings_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.settings
    ADD CONSTRAINT settings_pkey PRIMARY KEY (key);


--
-- Name: staff staff_email_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.staff
    ADD CONSTRAINT staff_email_key UNIQUE (email);


--
-- Name: staff staff_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.staff
    ADD CONSTRAINT staff_pkey PRIMARY KEY (id);


--
-- Name: subscription_renewals subscription_renewals_invoice_number_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.subscription_renewals
    ADD CONSTRAINT subscription_renewals_invoice_number_key UNIQUE (invoice_number);


--
-- Name: subscription_renewals subscription_renewals_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.subscription_renewals
    ADD CONSTRAINT subscription_renewals_pkey PRIMARY KEY (id);


--
-- Name: subscriptions subscriptions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.subscriptions
    ADD CONSTRAINT subscriptions_pkey PRIMARY KEY (id);


--
-- Name: subscriptions subscriptions_user_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.subscriptions
    ADD CONSTRAINT subscriptions_user_id_key UNIQUE (user_id);


--
-- Name: support_requests support_requests_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.support_requests
    ADD CONSTRAINT support_requests_pkey PRIMARY KEY (id);


--
-- Name: username_redirects username_redirects_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.username_redirects
    ADD CONSTRAINT username_redirects_pkey PRIMARY KEY (old_username);


--
-- Name: username_reservations username_reservations_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.username_reservations
    ADD CONSTRAINT username_reservations_pkey PRIMARY KEY (username);


--
-- Name: username_reservations username_reservations_user_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.username_reservations
    ADD CONSTRAINT username_reservations_user_id_key UNIQUE (user_id);


--
-- Name: usernames usernames_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.usernames
    ADD CONSTRAINT usernames_pkey PRIMARY KEY (id);


--
-- Name: usernames usernames_username_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.usernames
    ADD CONSTRAINT usernames_username_key UNIQUE (username);


--
-- Name: users users_phone_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_phone_key UNIQUE (phone);


--
-- Name: users users_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_pkey PRIMARY KEY (id);


--
-- Name: verification_codes verification_codes_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.verification_codes
    ADD CONSTRAINT verification_codes_pkey PRIMARY KEY (id);


--
-- Name: ai_editor_memory_user; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ai_editor_memory_user ON public.ai_editor_memory USING btree (user_id, created_at DESC);


--
-- Name: creation_email_drafts_email_latest; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX creation_email_drafts_email_latest ON public.creation_email_drafts USING btree (email, updated_at DESC);


--
-- Name: geidea_orders_user; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX geidea_orders_user ON public.geidea_orders USING btree (user_id, created_at DESC);


--
-- Name: gift_pages_created_at; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX gift_pages_created_at ON public.gift_pages USING btree (created_at DESC);


--
-- Name: idx_audit_log_created; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_audit_log_created ON public.audit_log USING btree (created_at DESC);


--
-- Name: idx_audit_log_target; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_audit_log_target ON public.audit_log USING btree (target_type, target_id, created_at DESC);


--
-- Name: idx_content_reviews_status; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_content_reviews_status ON public.content_reviews USING btree (status, created_at DESC);


--
-- Name: idx_custom_domains_domain; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX idx_custom_domains_domain ON public.custom_domains USING btree (domain) WHERE ((status)::text <> 'removed'::text);


--
-- Name: idx_custom_domains_user; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX idx_custom_domains_user ON public.custom_domains USING btree (user_id) WHERE ((status)::text <> 'removed'::text);


--
-- Name: idx_deleted_links_page; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_deleted_links_page ON public.deleted_links USING btree (page_id, deleted_at DESC);


--
-- Name: idx_design_packages_user; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_design_packages_user ON public.design_packages USING btree (user_id, requested_at DESC);


--
-- Name: idx_login_failures_lookup; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_login_failures_lookup ON public.login_failures USING btree (scope, identifier, failed_at DESC);


--
-- Name: idx_nfc_orders_status; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_nfc_orders_status ON public.nfc_orders USING btree (status, created_at DESC);


--
-- Name: idx_page_links_page_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_page_links_page_id ON public.page_links USING btree (page_id);


--
-- Name: idx_page_links_page_sort; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_page_links_page_sort ON public.page_links USING btree (page_id, sort_order, id);


--
-- Name: idx_page_links_sort_order; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_page_links_sort_order ON public.page_links USING btree (page_id, sort_order);


--
-- Name: idx_page_reports_page; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_page_reports_page ON public.page_reports USING btree (page_id, created_at DESC);


--
-- Name: idx_pages_user_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_pages_user_id ON public.pages USING btree (user_id);


--
-- Name: idx_partner_commissions_partner; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_partner_commissions_partner ON public.partner_commissions USING btree (partner_id, created_at DESC);


--
-- Name: idx_partner_orders_partner; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_partner_orders_partner ON public.partner_orders USING btree (partner_id, created_at DESC);


--
-- Name: idx_partner_orders_username; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_partner_orders_username ON public.partner_orders USING btree (username) WHERE ((status)::text = 'awaiting_payment'::text);


--
-- Name: idx_partner_payouts_partner; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_partner_payouts_partner ON public.partner_payouts USING btree (partner_id, paid_at DESC);


--
-- Name: idx_partner_referrals_partner; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_partner_referrals_partner ON public.partner_referrals USING btree (partner_id);


--
-- Name: idx_payments_created; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_payments_created ON public.payments USING btree (created_at DESC);


--
-- Name: idx_registration_carts_open; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX idx_registration_carts_open ON public.registration_carts USING btree (user_id) WHERE ((status)::text = 'pending_payment'::text);


--
-- Name: idx_subscription_renewals_open; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX idx_subscription_renewals_open ON public.subscription_renewals USING btree (user_id) WHERE ((status)::text = 'pending_payment'::text);


--
-- Name: idx_subscription_renewals_status; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_subscription_renewals_status ON public.subscription_renewals USING btree (status, due_at);


--
-- Name: idx_support_requests_status; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_support_requests_status ON public.support_requests USING btree (status, created_at DESC);


--
-- Name: idx_usernames_user_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_usernames_user_id ON public.usernames USING btree (user_id);


--
-- Name: idx_users_email; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX idx_users_email ON public.users USING btree (email);


--
-- Name: idx_verification_codes_email_code; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_verification_codes_email_code ON public.verification_codes USING btree (email, code) WHERE (used = false);


--
-- Name: idx_verification_codes_lookup; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_verification_codes_lookup ON public.verification_codes USING btree (email, purpose, created_at DESC) WHERE (used = false);


--
-- Name: media_upload_events_owner_time; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX media_upload_events_owner_time ON public.media_upload_events USING btree (owner_id, started_at);


--
-- Name: nonprofit_creation_starts_pending_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX nonprofit_creation_starts_pending_idx ON public.nonprofit_creation_starts USING btree (created_at) WHERE ((email_status <> 'sent'::text) AND (email_attempts < 5));


--
-- Name: nonprofit_events_request; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX nonprofit_events_request ON public.nonprofit_request_events USING btree (request_id, created_at DESC);


--
-- Name: nonprofit_quote_status_time; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX nonprofit_quote_status_time ON public.nonprofit_quote_requests USING btree (status, created_at DESC);


--
-- Name: paddle_one_checkout_per_user; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX paddle_one_checkout_per_user ON public.paddle_checkout_orders USING btree (user_id, environment);


--
-- Name: partners_slug_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX partners_slug_key ON public.partners USING btree (slug) WHERE (slug IS NOT NULL);


--
-- Name: creation_email_drafts creation_draft_media_guard; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER creation_draft_media_guard BEFORE INSERT OR UPDATE OF page_json ON public.creation_email_drafts FOR EACH ROW EXECUTE FUNCTION public.creation_draft_media_guard();


--
-- Name: deleted_links media_reference_guard; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER media_reference_guard BEFORE INSERT OR UPDATE ON public.deleted_links FOR EACH ROW EXECUTE FUNCTION public.media_reference_guard();


--
-- Name: page_links media_reference_guard; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER media_reference_guard BEFORE INSERT OR UPDATE ON public.page_links FOR EACH ROW EXECUTE FUNCTION public.media_reference_guard();


--
-- Name: pages media_reference_guard; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER media_reference_guard BEFORE INSERT OR UPDATE ON public.pages FOR EACH ROW EXECUTE FUNCTION public.media_reference_guard();


--
-- Name: partner_orders media_reference_guard; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER media_reference_guard BEFORE INSERT OR UPDATE ON public.partner_orders FOR EACH ROW EXECUTE FUNCTION public.media_reference_guard();


--
-- Name: pages nonprofit_publication_guard; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER nonprofit_publication_guard BEFORE INSERT OR UPDATE ON public.pages FOR EACH ROW EXECUTE FUNCTION public.nonprofit_publication_guard();


--
-- Name: subscriptions nonprofit_publication_guard; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER nonprofit_publication_guard BEFORE INSERT OR UPDATE ON public.subscriptions FOR EACH ROW EXECUTE FUNCTION public.nonprofit_publication_guard();


--
-- Name: nonprofit_quote_requests nonprofit_quote_media_guard; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER nonprofit_quote_media_guard BEFORE INSERT OR UPDATE ON public.nonprofit_quote_requests FOR EACH ROW EXECUTE FUNCTION public.nonprofit_quote_media_guard();


--
-- Name: pages page_edit_revision_guard; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER page_edit_revision_guard BEFORE UPDATE ON public.pages FOR EACH ROW EXECUTE FUNCTION public.page_edit_revision();


--
-- Name: pages trg_pages_updated_at; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER trg_pages_updated_at BEFORE UPDATE ON public.pages FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();


--
-- Name: usernames trg_prevent_reserved_username; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER trg_prevent_reserved_username BEFORE INSERT OR UPDATE ON public.usernames FOR EACH ROW EXECUTE FUNCTION public.prevent_reserved_username();


--
-- Name: users trg_users_updated_at; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER trg_users_updated_at BEFORE UPDATE ON public.users FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();


--
-- Name: account_setup_tokens account_setup_tokens_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.account_setup_tokens
    ADD CONSTRAINT account_setup_tokens_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: ai_editor_memory ai_editor_memory_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.ai_editor_memory
    ADD CONSTRAINT ai_editor_memory_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: ai_editor_usage ai_editor_usage_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.ai_editor_usage
    ADD CONSTRAINT ai_editor_usage_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: audit_log audit_log_staff_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.audit_log
    ADD CONSTRAINT audit_log_staff_id_fkey FOREIGN KEY (staff_id) REFERENCES public.staff(id) ON DELETE SET NULL;


--
-- Name: content_reviews content_reviews_page_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.content_reviews
    ADD CONSTRAINT content_reviews_page_id_fkey FOREIGN KEY (page_id) REFERENCES public.pages(id) ON DELETE CASCADE;


--
-- Name: creation_email_drafts creation_email_drafts_account_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.creation_email_drafts
    ADD CONSTRAINT creation_email_drafts_account_user_id_fkey FOREIGN KEY (account_user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: custom_domains custom_domains_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.custom_domains
    ADD CONSTRAINT custom_domains_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: deleted_links deleted_links_page_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.deleted_links
    ADD CONSTRAINT deleted_links_page_id_fkey FOREIGN KEY (page_id) REFERENCES public.pages(id) ON DELETE CASCADE;


--
-- Name: design_packages design_packages_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.design_packages
    ADD CONSTRAINT design_packages_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: geidea_orders geidea_orders_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.geidea_orders
    ADD CONSTRAINT geidea_orders_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id);


--
-- Name: gift_pages gift_pages_created_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.gift_pages
    ADD CONSTRAINT gift_pages_created_by_fkey FOREIGN KEY (created_by) REFERENCES public.staff(id) ON DELETE SET NULL;


--
-- Name: gift_pages gift_pages_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.gift_pages
    ADD CONSTRAINT gift_pages_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: nfc_orders nfc_orders_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.nfc_orders
    ADD CONSTRAINT nfc_orders_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: nonprofit_creation_starts nonprofit_creation_starts_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.nonprofit_creation_starts
    ADD CONSTRAINT nonprofit_creation_starts_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: nonprofit_hosting nonprofit_hosting_request_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.nonprofit_hosting
    ADD CONSTRAINT nonprofit_hosting_request_id_fkey FOREIGN KEY (request_id) REFERENCES public.nonprofit_quote_requests(id);


--
-- Name: nonprofit_hosting nonprofit_hosting_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.nonprofit_hosting
    ADD CONSTRAINT nonprofit_hosting_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id);


--
-- Name: nonprofit_quote_requests nonprofit_quote_requests_assigned_staff_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.nonprofit_quote_requests
    ADD CONSTRAINT nonprofit_quote_requests_assigned_staff_id_fkey FOREIGN KEY (assigned_staff_id) REFERENCES public.staff(id) ON DELETE SET NULL;


--
-- Name: nonprofit_quote_requests nonprofit_quote_requests_payment_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.nonprofit_quote_requests
    ADD CONSTRAINT nonprofit_quote_requests_payment_id_fkey FOREIGN KEY (payment_id) REFERENCES public.payments(id);


--
-- Name: nonprofit_quote_requests nonprofit_quote_requests_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.nonprofit_quote_requests
    ADD CONSTRAINT nonprofit_quote_requests_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id);


--
-- Name: nonprofit_request_events nonprofit_request_events_request_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.nonprofit_request_events
    ADD CONSTRAINT nonprofit_request_events_request_id_fkey FOREIGN KEY (request_id) REFERENCES public.nonprofit_quote_requests(id) ON DELETE CASCADE;


--
-- Name: nonprofit_request_events nonprofit_request_events_staff_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.nonprofit_request_events
    ADD CONSTRAINT nonprofit_request_events_staff_id_fkey FOREIGN KEY (staff_id) REFERENCES public.staff(id) ON DELETE SET NULL;


--
-- Name: paddle_checkout_orders paddle_checkout_orders_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.paddle_checkout_orders
    ADD CONSTRAINT paddle_checkout_orders_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id);


--
-- Name: page_links page_links_page_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.page_links
    ADD CONSTRAINT page_links_page_id_fkey FOREIGN KEY (page_id) REFERENCES public.pages(id) ON DELETE CASCADE;


--
-- Name: page_reports page_reports_page_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.page_reports
    ADD CONSTRAINT page_reports_page_id_fkey FOREIGN KEY (page_id) REFERENCES public.pages(id) ON DELETE SET NULL;


--
-- Name: page_save_counts page_save_counts_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.page_save_counts
    ADD CONSTRAINT page_save_counts_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: page_visits_daily page_visits_daily_page_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.page_visits_daily
    ADD CONSTRAINT page_visits_daily_page_id_fkey FOREIGN KEY (page_id) REFERENCES public.pages(id) ON DELETE CASCADE;


--
-- Name: page_visits_monthly page_visits_monthly_page_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.page_visits_monthly
    ADD CONSTRAINT page_visits_monthly_page_id_fkey FOREIGN KEY (page_id) REFERENCES public.pages(id) ON DELETE CASCADE;


--
-- Name: pages pages_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.pages
    ADD CONSTRAINT pages_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: partner_commissions partner_commissions_order_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.partner_commissions
    ADD CONSTRAINT partner_commissions_order_id_fkey FOREIGN KEY (order_id) REFERENCES public.partner_orders(id);


--
-- Name: partner_commissions partner_commissions_partner_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.partner_commissions
    ADD CONSTRAINT partner_commissions_partner_id_fkey FOREIGN KEY (partner_id) REFERENCES public.partners(id);


--
-- Name: partner_orders partner_orders_partner_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.partner_orders
    ADD CONSTRAINT partner_orders_partner_id_fkey FOREIGN KEY (partner_id) REFERENCES public.partners(id);


--
-- Name: partner_orders partner_orders_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.partner_orders
    ADD CONSTRAINT partner_orders_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: partner_payouts partner_payouts_partner_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.partner_payouts
    ADD CONSTRAINT partner_payouts_partner_id_fkey FOREIGN KEY (partner_id) REFERENCES public.partners(id);


--
-- Name: partner_referrals partner_referrals_converted_order_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.partner_referrals
    ADD CONSTRAINT partner_referrals_converted_order_id_fkey FOREIGN KEY (converted_order_id) REFERENCES public.partner_orders(id);


--
-- Name: partner_referrals partner_referrals_partner_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.partner_referrals
    ADD CONSTRAINT partner_referrals_partner_id_fkey FOREIGN KEY (partner_id) REFERENCES public.partners(id);


--
-- Name: partner_referrals partner_referrals_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.partner_referrals
    ADD CONSTRAINT partner_referrals_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: payments payments_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.payments
    ADD CONSTRAINT payments_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: registration_carts registration_carts_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.registration_carts
    ADD CONSTRAINT registration_carts_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: subscription_renewals subscription_renewals_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.subscription_renewals
    ADD CONSTRAINT subscription_renewals_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: subscriptions subscriptions_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.subscriptions
    ADD CONSTRAINT subscriptions_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: support_requests support_requests_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.support_requests
    ADD CONSTRAINT support_requests_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: username_redirects username_redirects_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.username_redirects
    ADD CONSTRAINT username_redirects_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: username_reservations username_reservations_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.username_reservations
    ADD CONSTRAINT username_reservations_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: usernames usernames_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.usernames
    ADD CONSTRAINT usernames_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: account_setup_tokens; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.account_setup_tokens ENABLE ROW LEVEL SECURITY;

--
-- Name: ai_bio_uses; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.ai_bio_uses ENABLE ROW LEVEL SECURITY;

--
-- Name: ai_editor_memory; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.ai_editor_memory ENABLE ROW LEVEL SECURITY;

--
-- Name: ai_editor_usage; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.ai_editor_usage ENABLE ROW LEVEL SECURITY;

--
-- Name: audit_log; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.audit_log ENABLE ROW LEVEL SECURITY;

--
-- Name: content_reviews; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.content_reviews ENABLE ROW LEVEL SECURITY;

--
-- Name: creation_email_drafts; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.creation_email_drafts ENABLE ROW LEVEL SECURITY;

--
-- Name: custom_domains; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.custom_domains ENABLE ROW LEVEL SECURITY;

--
-- Name: deleted_links; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.deleted_links ENABLE ROW LEVEL SECURITY;

--
-- Name: design_packages; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.design_packages ENABLE ROW LEVEL SECURITY;

--
-- Name: discount_codes; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.discount_codes ENABLE ROW LEVEL SECURITY;

--
-- Name: gift_pages; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.gift_pages ENABLE ROW LEVEL SECURITY;

--
-- Name: login_failures; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.login_failures ENABLE ROW LEVEL SECURITY;

--
-- Name: media_cleanup_log; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.media_cleanup_log ENABLE ROW LEVEL SECURITY;

--
-- Name: media_deleted_keys; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.media_deleted_keys ENABLE ROW LEVEL SECURITY;

--
-- Name: media_orphans; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.media_orphans ENABLE ROW LEVEL SECURITY;

--
-- Name: media_replacement_counts; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.media_replacement_counts ENABLE ROW LEVEL SECURITY;

--
-- Name: media_slot_state; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.media_slot_state ENABLE ROW LEVEL SECURITY;

--
-- Name: media_upload_events; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.media_upload_events ENABLE ROW LEVEL SECURITY;

--
-- Name: nfc_orders; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.nfc_orders ENABLE ROW LEVEL SECURITY;

--
-- Name: nonprofit_creation_starts; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.nonprofit_creation_starts ENABLE ROW LEVEL SECURITY;

--
-- Name: nonprofit_hosting; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.nonprofit_hosting ENABLE ROW LEVEL SECURITY;

--
-- Name: nonprofit_quote_requests; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.nonprofit_quote_requests ENABLE ROW LEVEL SECURITY;

--
-- Name: nonprofit_request_events; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.nonprofit_request_events ENABLE ROW LEVEL SECURITY;

--
-- Name: ops_alerts; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.ops_alerts ENABLE ROW LEVEL SECURITY;

--
-- Name: paddle_checkout_orders; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.paddle_checkout_orders ENABLE ROW LEVEL SECURITY;

--
-- Name: paddle_customers; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.paddle_customers ENABLE ROW LEVEL SECURITY;

--
-- Name: paddle_subscriptions; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.paddle_subscriptions ENABLE ROW LEVEL SECURITY;

--
-- Name: paddle_webhook_events; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.paddle_webhook_events ENABLE ROW LEVEL SECURITY;

--
-- Name: page_links; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.page_links ENABLE ROW LEVEL SECURITY;

--
-- Name: page_reports; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.page_reports ENABLE ROW LEVEL SECURITY;

--
-- Name: page_save_counts; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.page_save_counts ENABLE ROW LEVEL SECURITY;

--
-- Name: page_visits_daily; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.page_visits_daily ENABLE ROW LEVEL SECURITY;

--
-- Name: page_visits_monthly; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.page_visits_monthly ENABLE ROW LEVEL SECURITY;

--
-- Name: pages; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.pages ENABLE ROW LEVEL SECURITY;

--
-- Name: partner_commissions; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.partner_commissions ENABLE ROW LEVEL SECURITY;

--
-- Name: partner_orders; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.partner_orders ENABLE ROW LEVEL SECURITY;

--
-- Name: partner_payouts; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.partner_payouts ENABLE ROW LEVEL SECURITY;

--
-- Name: partner_referrals; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.partner_referrals ENABLE ROW LEVEL SECURITY;

--
-- Name: partners; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.partners ENABLE ROW LEVEL SECURITY;

--
-- Name: payments; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;

--
-- Name: plans; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.plans ENABLE ROW LEVEL SECURITY;

--
-- Name: registration_carts; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.registration_carts ENABLE ROW LEVEL SECURITY;

--
-- Name: reserved_usernames; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.reserved_usernames ENABLE ROW LEVEL SECURITY;

--
-- Name: settings; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.settings ENABLE ROW LEVEL SECURITY;

--
-- Name: staff; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.staff ENABLE ROW LEVEL SECURITY;

--
-- Name: subscription_renewals; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.subscription_renewals ENABLE ROW LEVEL SECURITY;

--
-- Name: subscriptions; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.subscriptions ENABLE ROW LEVEL SECURITY;

--
-- Name: support_requests; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.support_requests ENABLE ROW LEVEL SECURITY;

--
-- Name: username_redirects; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.username_redirects ENABLE ROW LEVEL SECURITY;

--
-- Name: username_reservations; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.username_reservations ENABLE ROW LEVEL SECURITY;

--
-- Name: usernames; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.usernames ENABLE ROW LEVEL SECURITY;

--
-- Name: users; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;

--
-- Name: verification_codes; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.verification_codes ENABLE ROW LEVEL SECURITY;

--
-- Name: SCHEMA public; Type: ACL; Schema: -; Owner: -
--

GRANT USAGE ON SCHEMA public TO postgres;
GRANT USAGE ON SCHEMA public TO anon;
GRANT USAGE ON SCHEMA public TO authenticated;
GRANT USAGE ON SCHEMA public TO service_role;


--
-- Name: FUNCTION creation_draft_media_guard(); Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON FUNCTION public.creation_draft_media_guard() TO anon;
GRANT ALL ON FUNCTION public.creation_draft_media_guard() TO authenticated;
GRANT ALL ON FUNCTION public.creation_draft_media_guard() TO service_role;


--
-- Name: FUNCTION media_check_references(data jsonb); Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON FUNCTION public.media_check_references(data jsonb) TO anon;
GRANT ALL ON FUNCTION public.media_check_references(data jsonb) TO authenticated;
GRANT ALL ON FUNCTION public.media_check_references(data jsonb) TO service_role;


--
-- Name: FUNCTION media_record_design(owner text, prefix text, design jsonb); Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON FUNCTION public.media_record_design(owner text, prefix text, design jsonb) TO anon;
GRANT ALL ON FUNCTION public.media_record_design(owner text, prefix text, design jsonb) TO authenticated;
GRANT ALL ON FUNCTION public.media_record_design(owner text, prefix text, design jsonb) TO service_role;


--
-- Name: FUNCTION media_reference_guard(); Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON FUNCTION public.media_reference_guard() TO anon;
GRANT ALL ON FUNCTION public.media_reference_guard() TO authenticated;
GRANT ALL ON FUNCTION public.media_reference_guard() TO service_role;


--
-- Name: FUNCTION media_set_slot(owner text, slot_name text, new_value text); Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON FUNCTION public.media_set_slot(owner text, slot_name text, new_value text) TO anon;
GRANT ALL ON FUNCTION public.media_set_slot(owner text, slot_name text, new_value text) TO authenticated;
GRANT ALL ON FUNCTION public.media_set_slot(owner text, slot_name text, new_value text) TO service_role;


--
-- Name: FUNCTION nonprofit_publication_guard(); Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON FUNCTION public.nonprofit_publication_guard() TO anon;
GRANT ALL ON FUNCTION public.nonprofit_publication_guard() TO authenticated;
GRANT ALL ON FUNCTION public.nonprofit_publication_guard() TO service_role;


--
-- Name: FUNCTION nonprofit_quote_media_guard(); Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON FUNCTION public.nonprofit_quote_media_guard() TO anon;
GRANT ALL ON FUNCTION public.nonprofit_quote_media_guard() TO authenticated;
GRANT ALL ON FUNCTION public.nonprofit_quote_media_guard() TO service_role;


--
-- Name: FUNCTION page_edit_revision(); Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON FUNCTION public.page_edit_revision() TO anon;
GRANT ALL ON FUNCTION public.page_edit_revision() TO authenticated;
GRANT ALL ON FUNCTION public.page_edit_revision() TO service_role;


--
-- Name: FUNCTION prevent_reserved_username(); Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON FUNCTION public.prevent_reserved_username() TO anon;
GRANT ALL ON FUNCTION public.prevent_reserved_username() TO authenticated;
GRANT ALL ON FUNCTION public.prevent_reserved_username() TO service_role;


--
-- Name: FUNCTION set_updated_at(); Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON FUNCTION public.set_updated_at() TO anon;
GRANT ALL ON FUNCTION public.set_updated_at() TO authenticated;
GRANT ALL ON FUNCTION public.set_updated_at() TO service_role;


--
-- Name: TABLE account_setup_tokens; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.account_setup_tokens TO service_role;


--
-- Name: TABLE ai_bio_uses; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.ai_bio_uses TO anon;
GRANT ALL ON TABLE public.ai_bio_uses TO authenticated;
GRANT ALL ON TABLE public.ai_bio_uses TO service_role;


--
-- Name: TABLE ai_editor_memory; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.ai_editor_memory TO anon;
GRANT ALL ON TABLE public.ai_editor_memory TO authenticated;
GRANT ALL ON TABLE public.ai_editor_memory TO service_role;


--
-- Name: SEQUENCE ai_editor_memory_id_seq; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON SEQUENCE public.ai_editor_memory_id_seq TO anon;
GRANT ALL ON SEQUENCE public.ai_editor_memory_id_seq TO authenticated;
GRANT ALL ON SEQUENCE public.ai_editor_memory_id_seq TO service_role;


--
-- Name: TABLE ai_editor_usage; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.ai_editor_usage TO anon;
GRANT ALL ON TABLE public.ai_editor_usage TO authenticated;
GRANT ALL ON TABLE public.ai_editor_usage TO service_role;


--
-- Name: TABLE audit_log; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.audit_log TO service_role;


--
-- Name: TABLE content_reviews; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.content_reviews TO service_role;


--
-- Name: TABLE creation_email_drafts; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.creation_email_drafts TO anon;
GRANT ALL ON TABLE public.creation_email_drafts TO authenticated;
GRANT ALL ON TABLE public.creation_email_drafts TO service_role;


--
-- Name: TABLE custom_domains; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.custom_domains TO service_role;


--
-- Name: TABLE username_reservations; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.username_reservations TO service_role;


--
-- Name: TABLE usernames; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.usernames TO service_role;


--
-- Name: TABLE users; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.users TO service_role;


--
-- Name: TABLE customer_names; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.customer_names TO service_role;


--
-- Name: TABLE deleted_links; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.deleted_links TO service_role;


--
-- Name: TABLE design_packages; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.design_packages TO service_role;


--
-- Name: TABLE discount_codes; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.discount_codes TO service_role;


--
-- Name: TABLE geidea_orders; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.geidea_orders TO anon;
GRANT ALL ON TABLE public.geidea_orders TO authenticated;
GRANT ALL ON TABLE public.geidea_orders TO service_role;


--
-- Name: TABLE gift_pages; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.gift_pages TO anon;
GRANT ALL ON TABLE public.gift_pages TO authenticated;
GRANT ALL ON TABLE public.gift_pages TO service_role;


--
-- Name: TABLE login_failures; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.login_failures TO anon;
GRANT ALL ON TABLE public.login_failures TO authenticated;
GRANT ALL ON TABLE public.login_failures TO service_role;


--
-- Name: SEQUENCE login_failures_id_seq; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON SEQUENCE public.login_failures_id_seq TO anon;
GRANT ALL ON SEQUENCE public.login_failures_id_seq TO authenticated;
GRANT ALL ON SEQUENCE public.login_failures_id_seq TO service_role;


--
-- Name: TABLE media_cleanup_log; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.media_cleanup_log TO anon;
GRANT ALL ON TABLE public.media_cleanup_log TO authenticated;
GRANT ALL ON TABLE public.media_cleanup_log TO service_role;


--
-- Name: SEQUENCE media_cleanup_log_id_seq; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON SEQUENCE public.media_cleanup_log_id_seq TO anon;
GRANT ALL ON SEQUENCE public.media_cleanup_log_id_seq TO authenticated;
GRANT ALL ON SEQUENCE public.media_cleanup_log_id_seq TO service_role;


--
-- Name: TABLE media_deleted_keys; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.media_deleted_keys TO service_role;


--
-- Name: TABLE media_orphans; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.media_orphans TO anon;
GRANT ALL ON TABLE public.media_orphans TO authenticated;
GRANT ALL ON TABLE public.media_orphans TO service_role;


--
-- Name: TABLE media_replacement_counts; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.media_replacement_counts TO service_role;


--
-- Name: TABLE media_slot_state; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.media_slot_state TO service_role;


--
-- Name: TABLE media_upload_events; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.media_upload_events TO service_role;


--
-- Name: SEQUENCE media_upload_events_id_seq; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON SEQUENCE public.media_upload_events_id_seq TO anon;
GRANT ALL ON SEQUENCE public.media_upload_events_id_seq TO authenticated;
GRANT ALL ON SEQUENCE public.media_upload_events_id_seq TO service_role;


--
-- Name: SEQUENCE nfc_order_number_seq; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON SEQUENCE public.nfc_order_number_seq TO anon;
GRANT ALL ON SEQUENCE public.nfc_order_number_seq TO authenticated;
GRANT ALL ON SEQUENCE public.nfc_order_number_seq TO service_role;


--
-- Name: TABLE nfc_orders; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.nfc_orders TO service_role;


--
-- Name: TABLE nonprofit_creation_starts; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.nonprofit_creation_starts TO anon;
GRANT ALL ON TABLE public.nonprofit_creation_starts TO authenticated;
GRANT ALL ON TABLE public.nonprofit_creation_starts TO service_role;


--
-- Name: TABLE nonprofit_hosting; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.nonprofit_hosting TO anon;
GRANT ALL ON TABLE public.nonprofit_hosting TO authenticated;
GRANT ALL ON TABLE public.nonprofit_hosting TO service_role;


--
-- Name: TABLE nonprofit_quote_requests; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.nonprofit_quote_requests TO anon;
GRANT ALL ON TABLE public.nonprofit_quote_requests TO authenticated;
GRANT ALL ON TABLE public.nonprofit_quote_requests TO service_role;


--
-- Name: SEQUENCE nonprofit_quote_requests_request_number_seq; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON SEQUENCE public.nonprofit_quote_requests_request_number_seq TO anon;
GRANT ALL ON SEQUENCE public.nonprofit_quote_requests_request_number_seq TO authenticated;
GRANT ALL ON SEQUENCE public.nonprofit_quote_requests_request_number_seq TO service_role;


--
-- Name: TABLE nonprofit_request_events; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.nonprofit_request_events TO anon;
GRANT ALL ON TABLE public.nonprofit_request_events TO authenticated;
GRANT ALL ON TABLE public.nonprofit_request_events TO service_role;


--
-- Name: TABLE ops_alerts; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.ops_alerts TO anon;
GRANT ALL ON TABLE public.ops_alerts TO authenticated;
GRANT ALL ON TABLE public.ops_alerts TO service_role;


--
-- Name: TABLE paddle_checkout_orders; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.paddle_checkout_orders TO anon;
GRANT ALL ON TABLE public.paddle_checkout_orders TO authenticated;
GRANT ALL ON TABLE public.paddle_checkout_orders TO service_role;


--
-- Name: TABLE paddle_customers; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.paddle_customers TO anon;
GRANT ALL ON TABLE public.paddle_customers TO authenticated;
GRANT ALL ON TABLE public.paddle_customers TO service_role;


--
-- Name: TABLE paddle_subscriptions; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.paddle_subscriptions TO anon;
GRANT ALL ON TABLE public.paddle_subscriptions TO authenticated;
GRANT ALL ON TABLE public.paddle_subscriptions TO service_role;


--
-- Name: TABLE paddle_webhook_events; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.paddle_webhook_events TO anon;
GRANT ALL ON TABLE public.paddle_webhook_events TO authenticated;
GRANT ALL ON TABLE public.paddle_webhook_events TO service_role;


--
-- Name: TABLE page_links; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.page_links TO service_role;


--
-- Name: TABLE page_reports; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.page_reports TO service_role;


--
-- Name: TABLE page_save_counts; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.page_save_counts TO anon;
GRANT ALL ON TABLE public.page_save_counts TO authenticated;
GRANT ALL ON TABLE public.page_save_counts TO service_role;


--
-- Name: TABLE page_visits_daily; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.page_visits_daily TO service_role;


--
-- Name: TABLE page_visits_monthly; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.page_visits_monthly TO anon;
GRANT ALL ON TABLE public.page_visits_monthly TO authenticated;
GRANT ALL ON TABLE public.page_visits_monthly TO service_role;


--
-- Name: TABLE pages; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.pages TO service_role;


--
-- Name: TABLE partner_commissions; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.partner_commissions TO service_role;


--
-- Name: SEQUENCE partner_order_number_seq; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON SEQUENCE public.partner_order_number_seq TO anon;
GRANT ALL ON SEQUENCE public.partner_order_number_seq TO authenticated;
GRANT ALL ON SEQUENCE public.partner_order_number_seq TO service_role;


--
-- Name: TABLE partner_orders; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.partner_orders TO service_role;


--
-- Name: TABLE partner_payouts; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.partner_payouts TO service_role;


--
-- Name: TABLE partner_referrals; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.partner_referrals TO service_role;


--
-- Name: TABLE partners; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.partners TO service_role;


--
-- Name: TABLE payments; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.payments TO service_role;


--
-- Name: TABLE plans; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.plans TO service_role;


--
-- Name: SEQUENCE registration_cart_number_seq; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON SEQUENCE public.registration_cart_number_seq TO anon;
GRANT ALL ON SEQUENCE public.registration_cart_number_seq TO authenticated;
GRANT ALL ON SEQUENCE public.registration_cart_number_seq TO service_role;


--
-- Name: TABLE registration_carts; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.registration_carts TO service_role;


--
-- Name: TABLE reserved_usernames; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.reserved_usernames TO service_role;


--
-- Name: TABLE settings; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.settings TO service_role;


--
-- Name: TABLE staff; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.staff TO service_role;


--
-- Name: SEQUENCE subscription_renewal_number_seq; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON SEQUENCE public.subscription_renewal_number_seq TO anon;
GRANT ALL ON SEQUENCE public.subscription_renewal_number_seq TO authenticated;
GRANT ALL ON SEQUENCE public.subscription_renewal_number_seq TO service_role;


--
-- Name: TABLE subscription_renewals; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.subscription_renewals TO service_role;


--
-- Name: TABLE subscriptions; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.subscriptions TO service_role;


--
-- Name: TABLE support_requests; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.support_requests TO service_role;


--
-- Name: TABLE username_redirects; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.username_redirects TO service_role;


--
-- Name: TABLE verification_codes; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.verification_codes TO service_role;


--
-- Name: DEFAULT PRIVILEGES FOR SEQUENCES; Type: DEFAULT ACL; Schema: public; Owner: -
--

ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public GRANT ALL ON SEQUENCES TO postgres;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public GRANT ALL ON SEQUENCES TO anon;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public GRANT ALL ON SEQUENCES TO authenticated;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public GRANT ALL ON SEQUENCES TO service_role;


--
-- Name: DEFAULT PRIVILEGES FOR SEQUENCES; Type: DEFAULT ACL; Schema: public; Owner: -
--

ALTER DEFAULT PRIVILEGES FOR ROLE supabase_admin IN SCHEMA public GRANT ALL ON SEQUENCES TO postgres;
ALTER DEFAULT PRIVILEGES FOR ROLE supabase_admin IN SCHEMA public GRANT ALL ON SEQUENCES TO anon;
ALTER DEFAULT PRIVILEGES FOR ROLE supabase_admin IN SCHEMA public GRANT ALL ON SEQUENCES TO authenticated;
ALTER DEFAULT PRIVILEGES FOR ROLE supabase_admin IN SCHEMA public GRANT ALL ON SEQUENCES TO service_role;


--
-- Name: DEFAULT PRIVILEGES FOR FUNCTIONS; Type: DEFAULT ACL; Schema: public; Owner: -
--

ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public GRANT ALL ON FUNCTIONS TO postgres;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public GRANT ALL ON FUNCTIONS TO anon;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public GRANT ALL ON FUNCTIONS TO authenticated;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public GRANT ALL ON FUNCTIONS TO service_role;


--
-- Name: DEFAULT PRIVILEGES FOR FUNCTIONS; Type: DEFAULT ACL; Schema: public; Owner: -
--

ALTER DEFAULT PRIVILEGES FOR ROLE supabase_admin IN SCHEMA public GRANT ALL ON FUNCTIONS TO postgres;
ALTER DEFAULT PRIVILEGES FOR ROLE supabase_admin IN SCHEMA public GRANT ALL ON FUNCTIONS TO anon;
ALTER DEFAULT PRIVILEGES FOR ROLE supabase_admin IN SCHEMA public GRANT ALL ON FUNCTIONS TO authenticated;
ALTER DEFAULT PRIVILEGES FOR ROLE supabase_admin IN SCHEMA public GRANT ALL ON FUNCTIONS TO service_role;


--
-- Name: DEFAULT PRIVILEGES FOR TABLES; Type: DEFAULT ACL; Schema: public; Owner: -
--

ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public GRANT ALL ON TABLES TO postgres;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public GRANT ALL ON TABLES TO anon;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public GRANT ALL ON TABLES TO authenticated;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public GRANT ALL ON TABLES TO service_role;


--
-- Name: DEFAULT PRIVILEGES FOR TABLES; Type: DEFAULT ACL; Schema: public; Owner: -
--

ALTER DEFAULT PRIVILEGES FOR ROLE supabase_admin IN SCHEMA public GRANT ALL ON TABLES TO postgres;
ALTER DEFAULT PRIVILEGES FOR ROLE supabase_admin IN SCHEMA public GRANT ALL ON TABLES TO anon;
ALTER DEFAULT PRIVILEGES FOR ROLE supabase_admin IN SCHEMA public GRANT ALL ON TABLES TO authenticated;
ALTER DEFAULT PRIVILEGES FOR ROLE supabase_admin IN SCHEMA public GRANT ALL ON TABLES TO service_role;


--
-- PostgreSQL database dump complete
--

\unrestrict TyRxzhsb0vzzxQdvVXa2xAZ0DZcQ1Xi8haWkUrJPyt795hhEuVPbuw0RsdsAblq

