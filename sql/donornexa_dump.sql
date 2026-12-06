--
-- PostgreSQL database dump
--

\restrict wqvTwcKlbdPawCVh3znIeJ3b6SezKFV2gcOfhgSSnYcZV0wJW6x1HzQj0q41chr

-- Dumped from database version 18.4
-- Dumped by pg_dump version 18.4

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

ALTER TABLE IF EXISTS ONLY public.remember_tokens DROP CONSTRAINT IF EXISTS remember_tokens_user_id_fkey;
ALTER TABLE IF EXISTS ONLY public.blood_requests DROP CONSTRAINT IF EXISTS fk_requests_hospital;
ALTER TABLE IF EXISTS ONLY public.notifications DROP CONSTRAINT IF EXISTS fk_notifications_user;
ALTER TABLE IF EXISTS ONLY public.request_matches DROP CONSTRAINT IF EXISTS fk_matches_request;
ALTER TABLE IF EXISTS ONLY public.request_matches DROP CONSTRAINT IF EXISTS fk_matches_donor;
ALTER TABLE IF EXISTS ONLY public.blood_inventory DROP CONSTRAINT IF EXISTS fk_inventory_hospital;
ALTER TABLE IF EXISTS ONLY public.hospitals DROP CONSTRAINT IF EXISTS fk_hospitals_user;
ALTER TABLE IF EXISTS ONLY public.hospitals DROP CONSTRAINT IF EXISTS fk_hospitals_city;
ALTER TABLE IF EXISTS ONLY public.donors DROP CONSTRAINT IF EXISTS fk_donors_user;
ALTER TABLE IF EXISTS ONLY public.donors DROP CONSTRAINT IF EXISTS fk_donors_city;
ALTER TABLE IF EXISTS ONLY public.donations DROP CONSTRAINT IF EXISTS fk_donations_verifier;
ALTER TABLE IF EXISTS ONLY public.donations DROP CONSTRAINT IF EXISTS fk_donations_match;
ALTER TABLE IF EXISTS ONLY public.audit_logs DROP CONSTRAINT IF EXISTS fk_audit_user;
DROP TRIGGER IF EXISTS trg_update_last_donation ON public.donations;
DROP TRIGGER IF EXISTS trg_prevent_audit_log_mutation ON public.audit_logs;
DROP TRIGGER IF EXISTS trg_audit_blood_request_status ON public.blood_requests;
DROP INDEX IF EXISTS public.idx_users_email;
DROP INDEX IF EXISTS public.idx_session_expire;
DROP INDEX IF EXISTS public.idx_remember_tokens_user;
DROP INDEX IF EXISTS public.idx_donors_matching;
DROP INDEX IF EXISTS public.idx_donors_city_id;
DROP INDEX IF EXISTS public.idx_donors_blood_group;
DROP INDEX IF EXISTS public.idx_blood_requests_status;
DROP INDEX IF EXISTS public.idx_blood_requests_required_by;
DROP INDEX IF EXISTS public.idx_blood_requests_blood_group;
DROP INDEX IF EXISTS public.idx_audit_logs_created_at;
DROP INDEX IF EXISTS public."IDX_session_expire";
ALTER TABLE IF EXISTS ONLY public.users DROP CONSTRAINT IF EXISTS users_pkey;
ALTER TABLE IF EXISTS ONLY public.users DROP CONSTRAINT IF EXISTS users_email_key;
ALTER TABLE IF EXISTS ONLY public.request_matches DROP CONSTRAINT IF EXISTS uq_request_donor;
ALTER TABLE IF EXISTS ONLY public.settings DROP CONSTRAINT IF EXISTS settings_pkey;
ALTER TABLE IF EXISTS ONLY public.session DROP CONSTRAINT IF EXISTS session_pkey;
ALTER TABLE IF EXISTS ONLY public.request_matches DROP CONSTRAINT IF EXISTS request_matches_pkey;
ALTER TABLE IF EXISTS ONLY public.remember_tokens DROP CONSTRAINT IF EXISTS remember_tokens_pkey;
ALTER TABLE IF EXISTS ONLY public.notifications DROP CONSTRAINT IF EXISTS notifications_pkey;
ALTER TABLE IF EXISTS ONLY public.hospitals DROP CONSTRAINT IF EXISTS hospitals_pkey;
ALTER TABLE IF EXISTS ONLY public.hospitals DROP CONSTRAINT IF EXISTS hospitals_licence_no_key;
ALTER TABLE IF EXISTS ONLY public.donors DROP CONSTRAINT IF EXISTS donors_pkey;
ALTER TABLE IF EXISTS ONLY public.donors DROP CONSTRAINT IF EXISTS donors_cnic_key;
ALTER TABLE IF EXISTS ONLY public.donations DROP CONSTRAINT IF EXISTS donations_pkey;
ALTER TABLE IF EXISTS ONLY public.donations DROP CONSTRAINT IF EXISTS donations_match_id_key;
ALTER TABLE IF EXISTS ONLY public.cities DROP CONSTRAINT IF EXISTS cities_pkey;
ALTER TABLE IF EXISTS ONLY public.cities DROP CONSTRAINT IF EXISTS cities_city_name_key;
ALTER TABLE IF EXISTS ONLY public.blood_requests DROP CONSTRAINT IF EXISTS blood_requests_pkey;
ALTER TABLE IF EXISTS ONLY public.blood_inventory DROP CONSTRAINT IF EXISTS blood_inventory_pkey;
ALTER TABLE IF EXISTS ONLY public.blood_compatibility DROP CONSTRAINT IF EXISTS blood_compatibility_pkey;
ALTER TABLE IF EXISTS ONLY public.audit_logs DROP CONSTRAINT IF EXISTS audit_logs_pkey;
ALTER TABLE IF EXISTS public.cities ALTER COLUMN id DROP DEFAULT;
DROP VIEW IF EXISTS public.v_eligible_donors;
DROP TABLE IF EXISTS public.users;
DROP TABLE IF EXISTS public.settings;
DROP TABLE IF EXISTS public.session;
DROP TABLE IF EXISTS public.request_matches;
DROP TABLE IF EXISTS public.remember_tokens;
DROP TABLE IF EXISTS public.notifications;
DROP TABLE IF EXISTS public.hospitals;
DROP TABLE IF EXISTS public.donors;
DROP TABLE IF EXISTS public.donations;
DROP SEQUENCE IF EXISTS public.cities_id_seq;
DROP TABLE IF EXISTS public.cities;
DROP TABLE IF EXISTS public.blood_requests;
DROP TABLE IF EXISTS public.blood_inventory;
DROP TABLE IF EXISTS public.blood_compatibility;
DROP TABLE IF EXISTS public.audit_logs;
DROP FUNCTION IF EXISTS public.fn_update_donor_last_donation();
DROP FUNCTION IF EXISTS public.fn_prevent_audit_log_mutation();
DROP FUNCTION IF EXISTS public.fn_audit_blood_request_status_change();
DROP TYPE IF EXISTS public.user_status;
DROP TYPE IF EXISTS public.user_role;
DROP TYPE IF EXISTS public.request_urgency;
DROP TYPE IF EXISTS public.request_status;
DROP TYPE IF EXISTS public.match_status;
DROP TYPE IF EXISTS public.hospital_verification_status;
DROP TYPE IF EXISTS public.blood_group_enum;
DROP EXTENSION IF EXISTS "uuid-ossp";
DROP EXTENSION IF EXISTS pgcrypto;
--
-- Name: pgcrypto; Type: EXTENSION; Schema: -; Owner: -
--

CREATE EXTENSION IF NOT EXISTS pgcrypto WITH SCHEMA public;


--
-- Name: EXTENSION pgcrypto; Type: COMMENT; Schema: -; Owner: -
--

COMMENT ON EXTENSION pgcrypto IS 'cryptographic functions';


--
-- Name: uuid-ossp; Type: EXTENSION; Schema: -; Owner: -
--

CREATE EXTENSION IF NOT EXISTS "uuid-ossp" WITH SCHEMA public;


--
-- Name: EXTENSION "uuid-ossp"; Type: COMMENT; Schema: -; Owner: -
--

COMMENT ON EXTENSION "uuid-ossp" IS 'generate universally unique identifiers (UUIDs)';


--
-- Name: blood_group_enum; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.blood_group_enum AS ENUM (
    'A+',
    'A-',
    'B+',
    'B-',
    'AB+',
    'AB-',
    'O+',
    'O-'
);


--
-- Name: hospital_verification_status; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.hospital_verification_status AS ENUM (
    'pending',
    'verified',
    'rejected'
);


--
-- Name: match_status; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.match_status AS ENUM (
    'notified',
    'accepted',
    'declined',
    'no_response',
    'donated'
);


--
-- Name: request_status; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.request_status AS ENUM (
    'open',
    'fulfilled',
    'closed',
    'cancelled',
    'expired'
);


--
-- Name: request_urgency; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.request_urgency AS ENUM (
    'critical',
    'urgent',
    'normal'
);


--
-- Name: user_role; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.user_role AS ENUM (
    'admin',
    'hospital',
    'donor'
);


--
-- Name: user_status; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.user_status AS ENUM (
    'active',
    'blocked',
    'pending'
);


--
-- Name: fn_audit_blood_request_status_change(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.fn_audit_blood_request_status_change() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
BEGIN
    IF OLD.status IS DISTINCT FROM NEW.status THEN
        INSERT INTO audit_logs (
            user_id,
            action,
            entity,
            entity_id,
            old_value,
            new_value,
            created_at
        ) VALUES (
            NEW.hospital_id,
            'STATUS_CHANGE',
            'blood_requests',
            NEW.id::TEXT,
            jsonb_build_object('status', OLD.status, 'units_fulfilled', OLD.units_fulfilled),
            jsonb_build_object('status', NEW.status, 'units_fulfilled', NEW.units_fulfilled),
            CURRENT_TIMESTAMP
        );
    END IF;
    RETURN NEW;
END;
$$;


--
-- Name: fn_prevent_audit_log_mutation(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.fn_prevent_audit_log_mutation() RETURNS trigger
    LANGUAGE plpgsql
    AS $$ BEGIN IF TG_OP = 'UPDATE' AND OLD.user_id IS NOT NULL AND NEW.user_id IS NULL AND NEW.id = OLD.id AND NEW.action = OLD.action AND NEW.entity = OLD.entity AND NEW.entity_id IS NOT DISTINCT FROM OLD.entity_id AND NEW.old_value IS NOT DISTINCT FROM OLD.old_value AND NEW.new_value IS NOT DISTINCT FROM OLD.new_value AND NEW.ip_address IS NOT DISTINCT FROM OLD.ip_address AND NEW.created_at = OLD.created_at AND NOT EXISTS (SELECT 1 FROM users WHERE id = OLD.user_id) THEN RETURN NEW; END IF; RAISE EXCEPTION 'Security Violation: audit_logs is strictly append-only; UPDATE and DELETE operations are prohibited' USING ERRCODE = '42501'; RETURN NULL; END; $$;


--
-- Name: fn_update_donor_last_donation(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.fn_update_donor_last_donation() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
DECLARE
    v_donor_id UUID;
    v_request_id UUID;
    v_needed INT;
    v_fulfilled INT;
BEGIN
    -- Retrieve donor_id and request_id from the linked request match
    SELECT donor_id, request_id INTO v_donor_id, v_request_id
    FROM request_matches
    WHERE id = NEW.match_id;

    IF v_donor_id IS NOT NULL THEN
        -- 1. Update donor last donation date and place on cooldown
        UPDATE donors
        SET
            last_donation_date = NEW.donated_on::DATE,
            is_available = false
        WHERE user_id = v_donor_id;

        -- 2. Update request match status to 'donated'
        UPDATE request_matches
        SET status = 'donated', responded_at = COALESCE(responded_at, NEW.donated_on)
        WHERE id = NEW.match_id;

        -- 3. Increment units fulfilled on blood request
        UPDATE blood_requests
        SET units_fulfilled = units_fulfilled + NEW.units
        WHERE id = v_request_id
        RETURNING units_needed, units_fulfilled INTO v_needed, v_fulfilled;

        -- 4. Mark request fulfilled if target met
        IF v_fulfilled >= v_needed THEN
            UPDATE blood_requests
            SET status = 'fulfilled'
            WHERE id = v_request_id;
        END IF;
    END IF;

    RETURN NEW;
END;
$$;


SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: audit_logs; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.audit_logs (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    user_id uuid,
    action character varying(100) NOT NULL,
    entity character varying(100) NOT NULL,
    entity_id character varying(100),
    old_value jsonb,
    new_value jsonb,
    ip_address character varying(50),
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


--
-- Name: blood_compatibility; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.blood_compatibility (
    donor_group public.blood_group_enum NOT NULL,
    recipient_group public.blood_group_enum NOT NULL
);


--
-- Name: blood_inventory; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.blood_inventory (
    hospital_id uuid NOT NULL,
    blood_group public.blood_group_enum NOT NULL,
    units_available integer DEFAULT 0 NOT NULL,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    CONSTRAINT blood_inventory_units_available_check CHECK ((units_available >= 0))
);


--
-- Name: blood_requests; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.blood_requests (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    hospital_id uuid NOT NULL,
    blood_group public.blood_group_enum NOT NULL,
    units_needed integer NOT NULL,
    units_fulfilled integer DEFAULT 0 NOT NULL,
    urgency public.request_urgency DEFAULT 'normal'::public.request_urgency NOT NULL,
    required_by timestamp with time zone NOT NULL,
    ward_notes text,
    status public.request_status DEFAULT 'open'::public.request_status NOT NULL,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    CONSTRAINT blood_requests_check CHECK (((units_fulfilled >= 0) AND (units_fulfilled <= units_needed))),
    CONSTRAINT blood_requests_units_needed_check CHECK ((units_needed > 0))
);


--
-- Name: cities; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.cities (
    id integer NOT NULL,
    city_name character varying(100) NOT NULL,
    province character varying(50) NOT NULL
);


--
-- Name: cities_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.cities_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: cities_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.cities_id_seq OWNED BY public.cities.id;


--
-- Name: donations; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.donations (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    match_id uuid NOT NULL,
    units integer DEFAULT 1 NOT NULL,
    donated_on timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    verified_by uuid,
    CONSTRAINT donations_units_check CHECK ((units > 0))
);


--
-- Name: donors; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.donors (
    user_id uuid NOT NULL,
    cnic character varying(15) NOT NULL,
    blood_group public.blood_group_enum NOT NULL,
    dob date NOT NULL,
    weight_kg numeric(5,2) NOT NULL,
    city_id integer NOT NULL,
    phone character varying(20) NOT NULL,
    last_donation_date date,
    is_available boolean DEFAULT true NOT NULL,
    photo character varying(255),
    response_rate numeric(5,2) DEFAULT 100.00 NOT NULL,
    CONSTRAINT donors_response_rate_check CHECK (((response_rate >= (0)::numeric) AND (response_rate <= (100)::numeric))),
    CONSTRAINT donors_weight_kg_check CHECK ((weight_kg >= (30)::numeric))
);


--
-- Name: hospitals; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.hospitals (
    user_id uuid NOT NULL,
    hospital_name character varying(200) NOT NULL,
    licence_no character varying(100) NOT NULL,
    licence_file character varying(255) NOT NULL,
    city_id integer NOT NULL,
    verification_status public.hospital_verification_status DEFAULT 'pending'::public.hospital_verification_status NOT NULL,
    trust_score integer DEFAULT 100 NOT NULL,
    rejection_reason text,
    CONSTRAINT hospitals_trust_score_check CHECK (((trust_score >= 0) AND (trust_score <= 100)))
);


--
-- Name: notifications; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.notifications (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    user_id uuid NOT NULL,
    message text NOT NULL,
    is_read boolean DEFAULT false NOT NULL,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


--
-- Name: remember_tokens; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.remember_tokens (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    user_id uuid NOT NULL,
    token_hash character varying(255) NOT NULL,
    expires_at timestamp with time zone NOT NULL,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP
);


--
-- Name: request_matches; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.request_matches (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    request_id uuid NOT NULL,
    donor_id uuid NOT NULL,
    score numeric(6,2) DEFAULT 0 NOT NULL,
    status public.match_status DEFAULT 'notified'::public.match_status NOT NULL,
    decline_reason text,
    notified_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    responded_at timestamp with time zone
);


--
-- Name: session; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.session (
    sid character varying NOT NULL,
    sess json NOT NULL,
    expire timestamp(6) without time zone NOT NULL
);


--
-- Name: settings; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.settings (
    key character varying(50) NOT NULL,
    value text NOT NULL
);


--
-- Name: users; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.users (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    name character varying(150) NOT NULL,
    email character varying(255) NOT NULL,
    password_hash character varying(255) NOT NULL,
    role public.user_role NOT NULL,
    status public.user_status DEFAULT 'pending'::public.user_status NOT NULL,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


--
-- Name: v_eligible_donors; Type: VIEW; Schema: public; Owner: -
--

CREATE VIEW public.v_eligible_donors AS
 SELECT d.user_id,
    u.name,
    u.email,
    d.cnic,
    d.blood_group,
    d.dob,
    (EXTRACT(year FROM age((CURRENT_DATE)::timestamp with time zone, (d.dob)::timestamp with time zone)))::integer AS age,
    d.weight_kg,
    d.city_id,
    c.city_name,
    c.province,
    d.phone,
    d.last_donation_date,
    d.is_available,
    d.response_rate,
    u.status AS user_status,
    (CURRENT_DATE - d.last_donation_date) AS days_since_last_donation,
    COALESCE(( SELECT (settings.value)::integer AS value
           FROM public.settings
          WHERE ((settings.key)::text = 'cool_down_days'::text)), 90) AS cool_down_days_required
   FROM ((public.donors d
     JOIN public.users u ON ((d.user_id = u.id)))
     JOIN public.cities c ON ((d.city_id = c.id)))
  WHERE ((u.status = 'active'::public.user_status) AND (d.is_available = true) AND (d.weight_kg >= 50.00) AND ((EXTRACT(year FROM age((CURRENT_DATE)::timestamp with time zone, (d.dob)::timestamp with time zone)) >= (18)::numeric) AND (EXTRACT(year FROM age((CURRENT_DATE)::timestamp with time zone, (d.dob)::timestamp with time zone)) <= (60)::numeric)) AND ((d.last_donation_date IS NULL) OR (d.last_donation_date <= (CURRENT_DATE - ((COALESCE(( SELECT (settings.value)::integer AS value
           FROM public.settings
          WHERE ((settings.key)::text = 'cool_down_days'::text)), 90))::double precision * '1 day'::interval)))));


--
-- Name: cities id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.cities ALTER COLUMN id SET DEFAULT nextval('public.cities_id_seq'::regclass);


--
-- Data for Name: audit_logs; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.audit_logs (id, user_id, action, entity, entity_id, old_value, new_value, ip_address, created_at) FROM stdin;
08cc5c8c-177f-46ad-aa29-4619317ce610	10000000-0000-0000-0000-000000000001	STATUS_CHANGE	blood_requests	30000000-0000-0000-0000-000000000001	{"status": "open", "units_fulfilled": 3}	{"status": "fulfilled", "units_fulfilled": 3}	\N	2026-12-01 13:00:04.69142+05
19590d48-1d86-4f1b-b0be-76d97f14109e	10000000-0000-0000-0000-000000000002	STATUS_CHANGE	blood_requests	30000000-0000-0000-0000-000000000005	{"status": "open", "units_fulfilled": 4}	{"status": "fulfilled", "units_fulfilled": 4}	\N	2026-12-01 13:00:04.69142+05
76208f69-0bd4-4f05-8eef-6a8a604a3b4d	10000000-0000-0000-0000-000000000003	STATUS_CHANGE	blood_requests	30000000-0000-0000-0000-000000000010	{"status": "open", "units_fulfilled": 2}	{"status": "fulfilled", "units_fulfilled": 2}	\N	2026-12-01 13:00:04.69142+05
e536fe1f-729b-404d-8d70-727640a013f4	10000000-0000-0000-0000-000000000004	STATUS_CHANGE	blood_requests	30000000-0000-0000-0000-000000000013	{"status": "open", "units_fulfilled": 3}	{"status": "fulfilled", "units_fulfilled": 3}	\N	2026-12-01 13:00:04.69142+05
9593c4ff-9023-4862-a498-9ea5d4b00175	10000000-0000-0000-0000-000000000005	STATUS_CHANGE	blood_requests	30000000-0000-0000-0000-000000000017	{"status": "open", "units_fulfilled": 2}	{"status": "fulfilled", "units_fulfilled": 2}	\N	2026-12-01 13:00:04.69142+05
74c3ae75-9528-4fb9-8bc5-5fa9d6c42187	00000000-0000-0000-0000-000000000001	VERIFY_HOSPITAL	hospitals	10000000-0000-0000-0000-000000000001	{"status": "pending"}	{"status": "verified"}	127.0.0.1	2026-01-11 09:00:00+05
81bbcd27-39a3-45e6-8b5e-b09634245e00	00000000-0000-0000-0000-000000000001	VERIFY_HOSPITAL	hospitals	10000000-0000-0000-0000-000000000002	{"status": "pending"}	{"status": "verified"}	127.0.0.1	2026-01-13 10:00:00+05
58c09c59-a077-4411-971a-dc07c08178ba	10000000-0000-0000-0000-000000000001	CREATE_REQUEST	blood_requests	30000000-0000-0000-0000-000000000001	\N	{"units": 3, "urgency": "critical", "blood_group": "O-"}	192.168.1.100	2026-11-20 12:00:00+05
5016e975-c671-449a-a201-74047ae88b7c	10000000-0000-0000-0000-000000000002	LOGIN_SUCCESS	users	10000000-0000-0000-0000-000000000002	\N	\N	127.0.0.1	2026-12-01 13:00:41.480887+05
16543bdb-cb28-46b1-a850-4f4e7f1f039c	10000000-0000-0000-0000-000000000001	LOGIN_SUCCESS	users	10000000-0000-0000-0000-000000000001	\N	\N	127.0.0.1	2026-12-01 13:00:41.54473+05
2c40b82f-9fd7-4b18-a07f-2603c8c34627	10000000-0000-0000-0000-000000000005	LOGIN_SUCCESS	users	10000000-0000-0000-0000-000000000005	\N	\N	127.0.0.1	2026-12-01 13:00:41.580717+05
80c8d37b-479c-4f02-83aa-86bf1ba08abc	20000000-0000-0000-0000-000000000010	LOGIN_SUCCESS	users	20000000-0000-0000-0000-000000000010	\N	\N	127.0.0.1	2026-12-01 13:00:41.612791+05
a6b287d4-7755-4e52-8969-7b469a93cdcd	10000000-0000-0000-0000-000000000002	CREATE_BLOOD_REQUEST	blood_requests	28b0040f-696e-480b-9bcf-976f5f92204f	\N	{"urgency": "urgent", "pool_scope": "local_city", "blood_group": "A+", "required_by": "2026-12-01T16:00:41.761Z", "units_needed": 2, "matched_donors_count": 4}	127.0.0.1	2026-12-01 13:00:41.76833+05
bb4873cc-c7bd-491f-94db-133736bb5cc2	10000000-0000-0000-0000-000000000002	CREATE_BLOOD_REQUEST	blood_requests	bcc53862-4ed1-42e1-a36c-72d615833780	\N	{"urgency": "critical", "pool_scope": "widened_all_cities", "blood_group": "O-", "required_by": "2026-12-01T10:00:41.831Z", "units_needed": 1, "matched_donors_count": 1}	127.0.0.1	2026-12-01 13:00:41.837071+05
c4f4dda5-0604-4e87-87c7-78cd4a08ffb1	10000000-0000-0000-0000-000000000002	CREATE_BLOOD_REQUEST	blood_requests	3825cf2e-c073-492b-b376-7614d6a1ea53	\N	{"urgency": "critical", "pool_scope": "widened_all_cities", "blood_group": "O-", "required_by": "2026-12-01T10:00:41.851Z", "units_needed": 1, "matched_donors_count": 1}	127.0.0.1	2026-12-01 13:00:41.860569+05
87decb12-7a61-403f-b721-bbea3e336584	10000000-0000-0000-0000-000000000002	CREATE_BLOOD_REQUEST	blood_requests	02bf3c9f-9547-4345-947b-25c320869c41	\N	{"urgency": "critical", "pool_scope": "widened_all_cities", "blood_group": "O-", "required_by": "2026-12-01T10:00:41.879Z", "units_needed": 1, "matched_donors_count": 1}	127.0.0.1	2026-12-01 13:00:41.884921+05
dc1ac78e-40c5-417e-bedb-439460a90ed4	10000000-0000-0000-0000-000000000002	CREATE_BLOOD_REQUEST	blood_requests	595f014e-6b18-4291-bf25-562ac1a963ba	\N	{"urgency": "normal", "pool_scope": "local_city", "blood_group": "A+", "required_by": "2026-12-01T20:00:42.018Z", "units_needed": 1, "matched_donors_count": 4}	127.0.0.1	2026-12-01 13:00:42.029339+05
dc588d1e-23e9-436e-8188-d0f8fd19ccdf	10000000-0000-0000-0000-000000000002	CREATE_BLOOD_REQUEST	blood_requests	b8092ad3-43bc-4092-9f23-3ef4cafa5ff3	\N	{"urgency": "normal", "pool_scope": "local_city", "blood_group": "B+", "required_by": "2026-12-01T18:00:42.117Z", "units_needed": 1, "matched_donors_count": 3}	127.0.0.1	2026-12-01 13:00:42.127948+05
aa29d0f2-271d-44d8-84db-a38bf9cd6002	10000000-0000-0000-0000-000000000002	STATUS_CHANGE	blood_requests	b8092ad3-43bc-4092-9f23-3ef4cafa5ff3	{"status": "open", "units_fulfilled": 1}	{"status": "fulfilled", "units_fulfilled": 1}	\N	2026-12-01 13:00:42.171274+05
3673ed75-427a-47ed-9b74-f900ec475de7	10000000-0000-0000-0000-000000000002	RECORD_DONATION	donations	22bbf5c8-3526-4782-8c75-dde56d879add	\N	{"units": 1, "donor_id": "20000000-0000-0000-0000-000000000022", "match_id": "5d199e2b-7ed1-4970-ba23-8291ee264b78", "request_id": "b8092ad3-43bc-4092-9f23-3ef4cafa5ff3", "blood_group": "B+"}	127.0.0.1	2026-12-01 13:00:42.171274+05
8347b84b-a5b1-44b1-9fce-142af686aaba	10000000-0000-0000-0000-000000000002	CREATE_BLOOD_REQUEST	blood_requests	40e3dbd5-e9d2-4349-92f6-f7ff3f9d38c9	\N	{"urgency": "normal", "pool_scope": "local_city", "blood_group": "AB+", "required_by": "2026-12-01T18:00:42.194Z", "units_needed": 1, "matched_donors_count": 5}	127.0.0.1	2026-12-01 13:00:42.199957+05
836a87b3-0ddf-4d57-b7ed-5285ab508ff0	10000000-0000-0000-0000-000000000002	STATUS_CHANGE	blood_requests	40e3dbd5-e9d2-4349-92f6-f7ff3f9d38c9	{"status": "open", "units_fulfilled": 0}	{"status": "closed", "units_fulfilled": 0}	\N	2026-12-01 13:00:42.226396+05
600ea8db-adbb-47b9-8ae6-4a0bbbc2c9fa	10000000-0000-0000-0000-000000000002	CLOSE_BLOOD_REQUEST	blood_requests	40e3dbd5-e9d2-4349-92f6-f7ff3f9d38c9	{"status": "open"}	{"status": "closed"}	127.0.0.1	2026-12-01 13:00:42.226396+05
d34628d4-4e0e-452b-977a-25c704d7e64b	10000000-0000-0000-0000-000000000002	CREATE_BLOOD_REQUEST	blood_requests	f04c76ed-106b-427d-94c3-45ae134f4056	\N	{"urgency": "normal", "pool_scope": "local_city", "blood_group": "AB+", "required_by": "2026-12-01T18:00:42.233Z", "units_needed": 1, "matched_donors_count": 5}	127.0.0.1	2026-12-01 13:00:42.241071+05
0b9f8ef4-0e6a-4d40-a537-68e4bef5dc41	10000000-0000-0000-0000-000000000002	STATUS_CHANGE	blood_requests	f04c76ed-106b-427d-94c3-45ae134f4056	{"status": "open", "units_fulfilled": 0}	{"status": "cancelled", "units_fulfilled": 0}	\N	2026-12-01 13:00:42.292129+05
9e0f3910-4ecf-432a-ac1d-45586b0ac679	10000000-0000-0000-0000-000000000002	CANCEL_BLOOD_REQUEST	blood_requests	f04c76ed-106b-427d-94c3-45ae134f4056	{"status": "open", "trust_score": 99}	{"reason": "Patient discharged prior to transfusion", "status": "cancelled", "trust_score": 94}	127.0.0.1	2026-12-01 13:00:42.292129+05
b0ff4396-a114-4aab-8fde-eb22c971aedc	10000000-0000-0000-0000-000000000002	UPDATE_INVENTORY	blood_inventory	10000000-0000-0000-0000-000000000002	\N	{"updated_items": [{"blood_group": "B+", "units_available": 17}]}	127.0.0.1	2026-12-01 13:00:42.319351+05
255665ce-af12-4c2d-8673-c34f787955ee	\N	LOGIN_FAILURE	users	\N	\N	{"email": "nonexistent.user.999@donornexa.pk", "reason": "user_not_found"}	127.0.0.1	2026-12-01 13:00:46.642746+05
263f94e4-44b8-44b1-84ed-2acd19a36472	00000000-0000-0000-0000-000000000001	LOGIN_FAILURE	users	\N	\N	{"email": "admin@donornexa.pk", "reason": "bad_password"}	127.0.0.1	2026-12-01 13:00:46.660951+05
8d50dd4f-7055-4552-8773-93d4b8f38fcd	20000000-0000-0000-0000-000000000031	LOGIN_BLOCKED	users	20000000-0000-0000-0000-000000000031	\N	\N	127.0.0.1	2026-12-01 13:00:46.681091+05
4d33b22d-1390-478d-9ff4-700fdc937488	00000000-0000-0000-0000-000000000001	LOGIN_SUCCESS	users	00000000-0000-0000-0000-000000000001	\N	\N	127.0.0.1	2026-12-01 13:00:46.702394+05
e4526b56-b992-49d9-85fb-ca0f229451c5	00000000-0000-0000-0000-000000000001	LOGOUT	users	00000000-0000-0000-0000-000000000001	\N	\N	127.0.0.1	2026-12-01 13:00:46.75354+05
9edda487-8bf4-44ed-a66f-0d4427f6d99b	\N	REGISTER_DONOR	donors	cf46b245-6b7e-4684-a86e-cb73b0bf70be	\N	{"email": "tc01.donor@example.com", "city_id": 1, "blood_group": "B+"}	127.0.0.1	2026-12-01 13:00:45.570609+05
83b8921f-35c1-4d07-9f6e-cb55f5d7fef9	\N	REGISTER_HOSPITAL	hospitals	0e813ad0-94ad-4cc5-8015-612b8cffac88	\N	{"licence_no": "SHCC-KHI-2026-9999", "hospital_name": "Metropolitan Blood & Trauma Hospital", "verification_status": "pending"}	127.0.0.1	2026-12-01 13:00:46.119503+05
a5d0f638-0d07-4989-a50d-c9821b5a4d03	20000000-0000-0000-0000-000000000010	LOGIN_SUCCESS	users	20000000-0000-0000-0000-000000000010	\N	\N	127.0.0.1	2026-12-01 13:00:49.993819+05
bbec1ea2-9dc0-4223-b7c0-73e81325f4c7	10000000-0000-0000-0000-000000000001	LOGIN_SUCCESS	users	10000000-0000-0000-0000-000000000001	\N	\N	127.0.0.1	2026-12-01 13:00:50.058229+05
1c1b741c-2cfe-4f2d-9ac0-9ffa1c36c8fb	20000000-0000-0000-0000-000000000001	LOGIN_SUCCESS	users	20000000-0000-0000-0000-000000000001	\N	\N	127.0.0.1	2026-12-01 13:00:50.465403+05
fe2033a4-a37a-41e7-872f-f065a999119c	20000000-0000-0000-0000-000000000001	LOGIN_SUCCESS	users	20000000-0000-0000-0000-000000000001	\N	\N	127.0.0.1	2026-12-01 13:00:50.510115+05
e57acc89-80d8-4951-b166-08aa20797f8d	10000000-0000-0000-0000-000000000001	STATUS_CHANGE	blood_requests	046811c0-aae1-44a8-9edf-63e6c7f62120	{"status": "open", "units_fulfilled": 1}	{"status": "fulfilled", "units_fulfilled": 1}	\N	2026-12-01 13:00:52.291908+05
7acf05f6-d5b7-4618-a832-a08c22a4ea9c	10000000-0000-0000-0000-000000000002	STATUS_CHANGE	blood_requests	a52460e5-50cb-40f5-a217-2e8da3a254b5	{"status": "open", "units_fulfilled": 0}	{"status": "cancelled", "units_fulfilled": 0}	\N	2026-12-01 13:00:52.312546+05
a2658351-314d-4c40-82d5-d4b4f11b0c79	20000000-0000-0000-0000-000000000001	ACCEPT_MATCH	request_matches	3059ef64-9bbf-47ac-8cb0-c692c0b1655a	{"request_id": "e1ea0bbb-839b-40b8-af96-ce298d4ab202", "match_status": "notified", "request_status": "open", "units_fulfilled": 0}	{"request_id": "e1ea0bbb-839b-40b8-af96-ce298d4ab202", "match_status": "accepted", "request_status": "open", "units_fulfilled": 1, "closed_remaining_notified_count": 0}	10.0.0.29	2026-12-01 13:28:05.308677+05
048afc20-40e7-4822-b4b8-602327355e32	20000000-0000-0000-0000-000000000007	ACCEPT_MATCH	request_matches	a4763bdd-a4b2-492b-bcc7-c6cc42d85eb5	{"request_id": "e1ea0bbb-839b-40b8-af96-ce298d4ab202", "match_status": "notified", "request_status": "open", "units_fulfilled": 1}	{"request_id": "e1ea0bbb-839b-40b8-af96-ce298d4ab202", "match_status": "accepted", "request_status": "open", "units_fulfilled": 2, "closed_remaining_notified_count": 0}	10.0.0.29	2026-12-01 13:28:05.455499+05
13ea3a6b-d63f-4845-9e26-3cd6bc640c85	20000000-0000-0000-0000-000000000004	ACCEPT_MATCH	request_matches	4c9d56a0-3045-466f-80de-1b309075aa1c	{"request_id": "e1ea0bbb-839b-40b8-af96-ce298d4ab202", "match_status": "notified", "request_status": "open", "units_fulfilled": 2}	{"request_id": "e1ea0bbb-839b-40b8-af96-ce298d4ab202", "match_status": "accepted", "request_status": "fulfilled", "units_fulfilled": 3, "closed_remaining_notified_count": 7}	10.0.0.29	2026-12-01 13:28:05.533647+05
661ae907-431d-45f3-9ae7-7f01dcc05e38	10000000-0000-0000-0000-000000000001	LOGIN_SUCCESS	users	10000000-0000-0000-0000-000000000001	\N	\N	127.0.0.1	2026-12-01 13:28:06.025662+05
37ce06b4-468c-4602-8a19-3f5547fcf4aa	20000000-0000-0000-0000-000000000001	LOGIN_SUCCESS	users	20000000-0000-0000-0000-000000000001	\N	\N	127.0.0.1	2026-12-01 13:28:06.073907+05
8f21863b-52e1-4fff-875b-e199d1301935	20000000-0000-0000-0000-000000000001	ACCEPT_MATCH	request_matches	e0243655-54db-4204-8728-4c42988e0439	{"request_id": "812cee83-79a2-484e-a360-012e256692e7", "match_status": "notified", "request_status": "open", "units_fulfilled": 0}	{"request_id": "812cee83-79a2-484e-a360-012e256692e7", "match_status": "accepted", "request_status": "fulfilled", "units_fulfilled": 1, "closed_remaining_notified_count": 0}	127.0.0.1	2026-12-01 13:28:06.126222+05
fd515663-cd99-423b-8489-a90ee3ba04b6	10000000-0000-0000-0000-000000000001	CONTACT_REVEALED	request_matches	e0243655-54db-4204-8728-4c42988e0439	\N	{"donor_id": "20000000-0000-0000-0000-000000000001", "request_id": "812cee83-79a2-484e-a360-012e256692e7", "hospital_id": "10000000-0000-0000-0000-000000000001", "revealed_to_hospital": true}	127.0.0.1	2026-12-01 13:28:06.161747+05
d15f21eb-4914-4654-b243-0ba98936788a	\N	LOGIN_FAILURE	users	\N	\N	{"email": "nonexistent.user.999@donornexa.pk", "reason": "user_not_found"}	127.0.0.1	2026-12-01 13:28:50.854777+05
b4afaacb-0afe-4065-8876-9b3f63fc377f	00000000-0000-0000-0000-000000000001	LOGIN_FAILURE	users	\N	\N	{"email": "admin@donornexa.pk", "reason": "bad_password"}	127.0.0.1	2026-12-01 13:28:50.875075+05
71b94c3d-d406-48f2-a8b2-7c2958d77361	20000000-0000-0000-0000-000000000031	LOGIN_BLOCKED	users	20000000-0000-0000-0000-000000000031	\N	\N	127.0.0.1	2026-12-01 13:28:50.901198+05
d526e744-a9b3-4820-8240-d3733cb62438	00000000-0000-0000-0000-000000000001	LOGIN_SUCCESS	users	00000000-0000-0000-0000-000000000001	\N	\N	127.0.0.1	2026-12-01 13:28:50.922338+05
241ea53e-5c2b-4dba-a075-847c36635f58	00000000-0000-0000-0000-000000000001	LOGOUT	users	00000000-0000-0000-0000-000000000001	\N	\N	127.0.0.1	2026-12-01 13:28:50.975321+05
d3db843f-5ad8-4b83-9cf2-01241f2c3490	\N	REGISTER_DONOR	donors	e8c97983-67ab-4bda-bb73-adef7dc6e828	\N	{"email": "tc01.donor@example.com", "city_id": 1, "blood_group": "B+"}	127.0.0.1	2026-12-01 13:28:49.812384+05
75e34d3a-09ec-4187-a1e4-3e81492945c3	\N	REGISTER_HOSPITAL	hospitals	b892dc02-d93f-498e-9518-96f6eb68a4a9	\N	{"licence_no": "SHCC-KHI-2026-9999", "hospital_name": "Metropolitan Blood & Trauma Hospital", "verification_status": "pending"}	127.0.0.1	2026-12-01 13:28:50.338401+05
936ae4e7-ecb8-48a6-bb83-1442da4e1188	20000000-0000-0000-0000-000000000001	ACCEPT_MATCH	request_matches	892fd76f-cb20-4dc7-afed-6de531e2eec0	{"request_id": "f09a1547-7eec-4131-8c07-b495c578aa58", "match_status": "notified", "request_status": "open", "units_fulfilled": 0}	{"request_id": "f09a1547-7eec-4131-8c07-b495c578aa58", "match_status": "accepted", "request_status": "open", "units_fulfilled": 1, "closed_remaining_notified_count": 0}	10.0.0.29	2026-12-01 13:28:53.866266+05
fcb417d1-0b2e-4574-a2f0-c62a29bc9910	20000000-0000-0000-0000-000000000002	ACCEPT_MATCH	request_matches	1225fd1e-9dad-4119-ace3-c1c53f49cd53	{"request_id": "f09a1547-7eec-4131-8c07-b495c578aa58", "match_status": "notified", "request_status": "open", "units_fulfilled": 1}	{"request_id": "f09a1547-7eec-4131-8c07-b495c578aa58", "match_status": "accepted", "request_status": "open", "units_fulfilled": 2, "closed_remaining_notified_count": 0}	10.0.0.29	2026-12-01 13:28:54.032483+05
6f8d9601-2557-4574-b02f-73346b1c05f6	10000000-0000-0000-0000-000000000002	STATUS_CHANGE	blood_requests	2c2da9c4-d07f-4593-a850-13263015e73a	{"status": "open", "units_fulfilled": 0}	{"status": "closed", "units_fulfilled": 0}	\N	2026-12-01 13:28:59.203114+05
8bd83da0-140c-4473-8f18-a468c10ea5e2	10000000-0000-0000-0000-000000000002	CLOSE_BLOOD_REQUEST	blood_requests	2c2da9c4-d07f-4593-a850-13263015e73a	{"status": "open"}	{"status": "closed"}	127.0.0.1	2026-12-01 13:28:59.203114+05
c1976b7b-6cdd-4e42-8143-10b08425c055	10000000-0000-0000-0000-000000000002	CREATE_BLOOD_REQUEST	blood_requests	7d6037a9-044e-4089-b3f3-f87f11242389	\N	{"urgency": "normal", "pool_scope": "local_city", "blood_group": "AB+", "required_by": "2026-12-01T18:28:59.213Z", "units_needed": 1, "matched_donors_count": 5}	127.0.0.1	2026-12-01 13:28:59.219549+05
db0a3672-d317-43cf-b74a-19a517c657b0	20000000-0000-0000-0000-000000000004	ACCEPT_MATCH	request_matches	e0cbae5f-1079-4068-818d-9e7fb4198c87	{"request_id": "f09a1547-7eec-4131-8c07-b495c578aa58", "match_status": "notified", "request_status": "open", "units_fulfilled": 2}	{"request_id": "f09a1547-7eec-4131-8c07-b495c578aa58", "match_status": "accepted", "request_status": "fulfilled", "units_fulfilled": 3, "closed_remaining_notified_count": 7}	10.0.0.29	2026-12-01 13:28:54.036779+05
74f079b7-76b8-43fd-a767-dc8d8664976f	10000000-0000-0000-0000-000000000001	LOGIN_SUCCESS	users	10000000-0000-0000-0000-000000000001	\N	\N	127.0.0.1	2026-12-01 13:28:54.581934+05
4f4e8810-302b-48bf-b1b8-ea09cab73d5e	20000000-0000-0000-0000-000000000001	LOGIN_SUCCESS	users	20000000-0000-0000-0000-000000000001	\N	\N	127.0.0.1	2026-12-01 13:28:54.63418+05
580324b0-ddb3-42d2-8055-d3cc36d0f449	20000000-0000-0000-0000-000000000001	ACCEPT_MATCH	request_matches	6ced333f-8b75-42f6-97b5-b0d91187462e	{"request_id": "f86388ef-687d-4872-8b37-e61da5fe9f47", "match_status": "notified", "request_status": "open", "units_fulfilled": 0}	{"request_id": "f86388ef-687d-4872-8b37-e61da5fe9f47", "match_status": "accepted", "request_status": "fulfilled", "units_fulfilled": 1, "closed_remaining_notified_count": 0}	127.0.0.1	2026-12-01 13:28:54.688132+05
6f870658-6b76-4df3-8271-97d815eafa86	10000000-0000-0000-0000-000000000001	CONTACT_REVEALED	request_matches	6ced333f-8b75-42f6-97b5-b0d91187462e	\N	{"donor_id": "20000000-0000-0000-0000-000000000001", "request_id": "f86388ef-687d-4872-8b37-e61da5fe9f47", "hospital_id": "10000000-0000-0000-0000-000000000001", "revealed_to_hospital": true}	127.0.0.1	2026-12-01 13:28:54.7186+05
2021c36e-8e15-4967-8ae9-d1f52bb759fb	10000000-0000-0000-0000-000000000002	LOGIN_SUCCESS	users	10000000-0000-0000-0000-000000000002	\N	\N	127.0.0.1	2026-12-01 13:28:58.418359+05
79779aec-1a25-413c-a3d9-6cc8dadd58c8	10000000-0000-0000-0000-000000000001	LOGIN_SUCCESS	users	10000000-0000-0000-0000-000000000001	\N	\N	127.0.0.1	2026-12-01 13:28:58.491396+05
78b0480d-1210-4ad2-80cb-aebd4030ab6a	10000000-0000-0000-0000-000000000005	LOGIN_SUCCESS	users	10000000-0000-0000-0000-000000000005	\N	\N	127.0.0.1	2026-12-01 13:28:58.532314+05
94151635-52aa-4614-9fbc-1428a6a0859a	20000000-0000-0000-0000-000000000010	LOGIN_SUCCESS	users	20000000-0000-0000-0000-000000000010	\N	\N	127.0.0.1	2026-12-01 13:28:58.569347+05
2b320886-99e2-422a-a46e-f457233337d3	10000000-0000-0000-0000-000000000002	CREATE_BLOOD_REQUEST	blood_requests	861550d2-173d-4c99-95fc-22f306b49825	\N	{"urgency": "urgent", "pool_scope": "local_city", "blood_group": "A+", "required_by": "2026-12-01T16:28:58.723Z", "units_needed": 2, "matched_donors_count": 3}	127.0.0.1	2026-12-01 13:28:58.73318+05
94870235-4633-4049-890b-09638879edb6	10000000-0000-0000-0000-000000000002	CREATE_BLOOD_REQUEST	blood_requests	4b6e1618-3972-4d94-897f-c9a441fd6d4d	\N	{"urgency": "critical", "pool_scope": "widened_all_cities", "blood_group": "O-", "required_by": "2026-12-01T10:28:58.785Z", "units_needed": 1, "matched_donors_count": 1}	127.0.0.1	2026-12-01 13:28:58.793313+05
7953aecc-d472-46da-a433-7abbe030dc55	10000000-0000-0000-0000-000000000002	CREATE_BLOOD_REQUEST	blood_requests	c02b1ba8-9324-4aef-94da-64b3d75fec12	\N	{"urgency": "critical", "pool_scope": "widened_all_cities", "blood_group": "O-", "required_by": "2026-12-01T10:28:58.806Z", "units_needed": 1, "matched_donors_count": 1}	127.0.0.1	2026-12-01 13:28:58.816649+05
5d6960f0-b87e-4b21-9739-2eddba1d21c8	10000000-0000-0000-0000-000000000002	CREATE_BLOOD_REQUEST	blood_requests	44d37de6-057f-4dde-8a6a-3d38b21efa27	\N	{"urgency": "critical", "pool_scope": "widened_all_cities", "blood_group": "O-", "required_by": "2026-12-01T10:28:58.834Z", "units_needed": 1, "matched_donors_count": 1}	127.0.0.1	2026-12-01 13:28:58.841711+05
9d2f53f2-2b98-4213-960b-5dbc20339936	10000000-0000-0000-0000-000000000002	CREATE_BLOOD_REQUEST	blood_requests	ef07e462-ee22-4d1b-b2ca-99daa1d800ce	\N	{"urgency": "normal", "pool_scope": "local_city", "blood_group": "A+", "required_by": "2026-12-01T20:28:58.996Z", "units_needed": 1, "matched_donors_count": 3}	127.0.0.1	2026-12-01 13:28:59.002732+05
b2c6ba1e-9df4-456c-8377-ed8cfb40cdb2	10000000-0000-0000-0000-000000000002	STATUS_CHANGE	blood_requests	ef07e462-ee22-4d1b-b2ca-99daa1d800ce	{"status": "open", "units_fulfilled": 0}	{"status": "fulfilled", "units_fulfilled": 1}	\N	2026-12-01 13:28:59.04869+05
728c13de-01f1-4c45-9ca3-8fd661a52fa5	20000000-0000-0000-0000-000000000010	ACCEPT_MATCH	request_matches	00cbe68e-d34d-4d61-9eeb-87ae12ca96e3	{"request_id": "ef07e462-ee22-4d1b-b2ca-99daa1d800ce", "match_status": "notified", "request_status": "open", "units_fulfilled": 0}	{"request_id": "ef07e462-ee22-4d1b-b2ca-99daa1d800ce", "match_status": "accepted", "request_status": "fulfilled", "units_fulfilled": 1, "closed_remaining_notified_count": 2}	127.0.0.1	2026-12-01 13:28:59.04869+05
960a74e5-7721-43fe-83a6-b8a37167e9ec	20000000-0000-0000-0000-000000000010	REQUEST_FULFILLED	blood_requests	ef07e462-ee22-4d1b-b2ca-99daa1d800ce	{"status": "open", "units_fulfilled": 0}	{"status": "fulfilled", "units_fulfilled": 1, "closed_remaining_notified_count": 2}	127.0.0.1	2026-12-01 13:28:59.04869+05
0b4222ca-c963-4401-88b7-6c10a4008914	10000000-0000-0000-0000-000000000002	CONTACT_REVEALED	request_matches	00cbe68e-d34d-4d61-9eeb-87ae12ca96e3	\N	{"donor_id": "20000000-0000-0000-0000-000000000010", "request_id": "ef07e462-ee22-4d1b-b2ca-99daa1d800ce", "hospital_id": "10000000-0000-0000-0000-000000000002", "revealed_to_hospital": true}	127.0.0.1	2026-12-01 13:28:59.072226+05
e7f24dbe-a6aa-4ef5-af90-b7c8d3855640	10000000-0000-0000-0000-000000000002	CREATE_BLOOD_REQUEST	blood_requests	11b8379e-5463-40d1-8604-3fa828d96e66	\N	{"urgency": "normal", "pool_scope": "local_city", "blood_group": "B+", "required_by": "2026-12-01T18:28:59.080Z", "units_needed": 1, "matched_donors_count": 2}	127.0.0.1	2026-12-01 13:28:59.086096+05
5e671524-9ace-47c0-9614-a67bf0d08703	10000000-0000-0000-0000-000000000002	STATUS_CHANGE	blood_requests	11b8379e-5463-40d1-8604-3fa828d96e66	{"status": "open", "units_fulfilled": 1}	{"status": "fulfilled", "units_fulfilled": 1}	\N	2026-12-01 13:28:59.128755+05
91115d4b-96af-4e69-9c2f-6b8becd5c74b	10000000-0000-0000-0000-000000000002	RECORD_DONATION	donations	60ee3164-9646-4252-84bb-bfa025da55aa	\N	{"units": 1, "donor_id": "20000000-0000-0000-0000-000000000002", "match_id": "cab2c099-6b58-4e1b-b73f-ca2fb4f070ad", "request_id": "11b8379e-5463-40d1-8604-3fa828d96e66", "blood_group": "B+"}	127.0.0.1	2026-12-01 13:28:59.128755+05
9241460f-2527-4b76-8b60-36fa673efbe9	10000000-0000-0000-0000-000000000002	CREATE_BLOOD_REQUEST	blood_requests	2c2da9c4-d07f-4593-a850-13263015e73a	\N	{"urgency": "normal", "pool_scope": "local_city", "blood_group": "AB+", "required_by": "2026-12-01T18:28:59.153Z", "units_needed": 1, "matched_donors_count": 5}	127.0.0.1	2026-12-01 13:28:59.161009+05
796b5d99-515d-4536-b532-f620432c9a68	20000000-0000-0000-0000-000000000031	LOGIN_BLOCKED	users	20000000-0000-0000-0000-000000000031	\N	\N	127.0.0.1	2026-12-01 13:41:06.381737+05
087f2df9-8cb8-42ed-b23e-39bc40377a91	00000000-0000-0000-0000-000000000001	LOGIN_SUCCESS	users	00000000-0000-0000-0000-000000000001	\N	\N	127.0.0.1	2026-12-01 13:41:06.402165+05
724cc227-03f3-4f4a-82b6-8b0bd7fcf967	00000000-0000-0000-0000-000000000001	LOGOUT	users	00000000-0000-0000-0000-000000000001	\N	\N	127.0.0.1	2026-12-01 13:41:06.455978+05
2eb46fd5-98cd-4a76-9a42-a869746f0c2f	20000000-0000-0000-0000-000000000001	LOGIN_SUCCESS	users	20000000-0000-0000-0000-000000000001	\N	\N	127.0.0.1	2026-12-01 13:41:20.539775+05
d0aaa8f0-029f-44c9-8344-592598ecea14	00000000-0000-0000-0000-000000000001	LOGOUT	users	00000000-0000-0000-0000-000000000001	\N	\N	127.0.0.1	2026-12-01 14:55:44.800099+05
c7cefe5a-80cb-4249-b95f-e8fba321a80b	\N	REGISTER_DONOR	donors	2887cd70-f734-47d6-8c7b-e57b42a8af23	\N	{"email": "tc01.donor@example.com", "city_id": 1, "blood_group": "B+"}	127.0.0.1	2026-12-01 14:55:43.794949+05
76924f53-0ae5-4b5b-9d93-657ea8c248d9	\N	REGISTER_HOSPITAL	hospitals	fcf5b1cc-07df-4a62-9ea7-bc4ad3ba03c8	\N	{"licence_no": "SHCC-KHI-2026-9999", "hospital_name": "Metropolitan Blood & Trauma Hospital", "verification_status": "pending"}	127.0.0.1	2026-12-01 14:55:44.261843+05
8271b71f-1f8f-4722-9472-2a4e0e7c9af0	10000000-0000-0000-0000-000000000002	STATUS_CHANGE	blood_requests	7d6037a9-044e-4089-b3f3-f87f11242389	{"status": "open", "units_fulfilled": 0}	{"status": "cancelled", "units_fulfilled": 0}	\N	2026-12-01 13:28:59.240463+05
525cdcaa-00bd-4ca4-b631-19e4f90231ef	10000000-0000-0000-0000-000000000002	CANCEL_BLOOD_REQUEST	blood_requests	7d6037a9-044e-4089-b3f3-f87f11242389	{"status": "open", "trust_score": 99}	{"reason": "Patient discharged prior to transfusion", "status": "cancelled", "trust_score": 94}	127.0.0.1	2026-12-01 13:28:59.240463+05
f2388486-87fb-4381-8e79-106e0efd9ccb	10000000-0000-0000-0000-000000000002	UPDATE_INVENTORY	blood_inventory	10000000-0000-0000-0000-000000000002	\N	{"updated_items": [{"blood_group": "B+", "units_available": 17}]}	127.0.0.1	2026-12-01 13:28:59.283188+05
4f3b5d5d-3aef-497b-a21b-033ac591baaf	20000000-0000-0000-0000-000000000010	LOGIN_SUCCESS	users	20000000-0000-0000-0000-000000000010	\N	\N	127.0.0.1	2026-12-01 13:29:02.698892+05
699a0dc2-04f2-4be5-a740-3eee6df6c022	10000000-0000-0000-0000-000000000001	LOGIN_SUCCESS	users	10000000-0000-0000-0000-000000000001	\N	\N	127.0.0.1	2026-12-01 13:29:02.763398+05
8ac10986-1cab-48dc-afca-0b0cac000253	20000000-0000-0000-0000-000000000010	ACCEPT_MATCH	request_matches	40000000-0000-0000-0000-000000000005	{"request_id": "30000000-0000-0000-0000-000000000002", "match_status": "notified", "request_status": "open", "units_fulfilled": 0}	{"request_id": "30000000-0000-0000-0000-000000000002", "match_status": "accepted", "request_status": "open", "units_fulfilled": 1, "closed_remaining_notified_count": 0}	127.0.0.1	2026-12-01 13:29:03.179562+05
74fa4140-2ecf-4c43-99bd-a26de0291855	20000000-0000-0000-0000-000000000001	LOGIN_SUCCESS	users	20000000-0000-0000-0000-000000000001	\N	\N	127.0.0.1	2026-12-01 13:29:03.263287+05
ee166762-6d33-46b5-8422-144f1cd79bae	20000000-0000-0000-0000-000000000001	LOGIN_SUCCESS	users	20000000-0000-0000-0000-000000000001	\N	\N	127.0.0.1	2026-12-01 13:29:03.312206+05
f6b8c694-0d56-487a-94e1-068d715ca8fc	10000000-0000-0000-0000-000000000001	STATUS_CHANGE	blood_requests	0d4ea083-10be-44b3-9078-f7317ad5fddc	{"status": "open", "units_fulfilled": 1}	{"status": "fulfilled", "units_fulfilled": 1}	\N	2026-12-01 13:29:04.953571+05
2e383b57-2401-4e4e-8ec5-39c89ebe96c6	10000000-0000-0000-0000-000000000002	STATUS_CHANGE	blood_requests	4d9ea88c-0100-44e0-8b1f-fe2d2ec1e404	{"status": "open", "units_fulfilled": 0}	{"status": "cancelled", "units_fulfilled": 0}	\N	2026-12-01 13:29:04.972232+05
e021a964-8cb1-4207-a6b1-bf777b93ca16	10000000-0000-0000-0000-000000000001	STATUS_CHANGE	blood_requests	30000000-0000-0000-0000-000000000003	{"status": "open", "units_fulfilled": 0}	{"status": "expired", "units_fulfilled": 0}	\N	2026-12-01 13:38:47.45495+05
7ba8e5dd-742c-4b31-a3ec-8f4fa851d7d6	10000000-0000-0000-0000-000000000002	STATUS_CHANGE	blood_requests	30000000-0000-0000-0000-000000000006	{"status": "open", "units_fulfilled": 0}	{"status": "expired", "units_fulfilled": 0}	\N	2026-12-01 13:38:47.45495+05
438c065f-edd2-4964-b3b6-0f619ad15537	10000000-0000-0000-0000-000000000003	STATUS_CHANGE	blood_requests	30000000-0000-0000-0000-000000000009	{"status": "open", "units_fulfilled": 0}	{"status": "expired", "units_fulfilled": 0}	\N	2026-12-01 13:38:47.45495+05
48e34492-6818-41f5-8667-d7fd67e8ddfb	10000000-0000-0000-0000-000000000004	STATUS_CHANGE	blood_requests	30000000-0000-0000-0000-000000000014	{"status": "open", "units_fulfilled": 0}	{"status": "expired", "units_fulfilled": 0}	\N	2026-12-01 13:38:47.45495+05
e6eceef9-21d0-47b7-91b8-0cf3e9a3bd9f	10000000-0000-0000-0000-000000000005	STATUS_CHANGE	blood_requests	30000000-0000-0000-0000-000000000018	{"status": "open", "units_fulfilled": 0}	{"status": "expired", "units_fulfilled": 0}	\N	2026-12-01 13:38:47.45495+05
1ef3ab81-bc45-40ae-956f-59ab7ea4d2af	\N	REQUEST_EXPIRED	blood_requests	30000000-0000-0000-0000-000000000003	{"status": "open", "required_by": "2026-11-30T21:00:00.000Z", "units_fulfilled": 0}	{"actor": "system", "status": "expired", "no_response_matches_count": 0}	system	2026-12-01 13:38:47.45495+05
5bc90624-b11e-4bb5-88b1-273a36947f25	\N	REQUEST_EXPIRED	blood_requests	30000000-0000-0000-0000-000000000006	{"status": "open", "required_by": "2026-12-01T07:00:00.000Z", "units_fulfilled": 0}	{"actor": "system", "status": "expired", "no_response_matches_count": 0}	system	2026-12-01 13:38:47.45495+05
eced3a4e-021f-4868-a88c-0a3abcacfe54	\N	REQUEST_EXPIRED	blood_requests	30000000-0000-0000-0000-000000000009	{"status": "open", "required_by": "2026-11-30T20:00:00.000Z", "units_fulfilled": 0}	{"actor": "system", "status": "expired", "no_response_matches_count": 0}	system	2026-12-01 13:38:47.45495+05
b551f9f6-88d6-4f08-a85c-2110e540b3a0	\N	REQUEST_EXPIRED	blood_requests	30000000-0000-0000-0000-000000000014	{"status": "open", "required_by": "2026-11-30T22:00:00.000Z", "units_fulfilled": 0}	{"actor": "system", "status": "expired", "no_response_matches_count": 0}	system	2026-12-01 13:38:47.45495+05
b0a43492-8716-4d61-9fcc-ff517818a095	\N	REQUEST_EXPIRED	blood_requests	30000000-0000-0000-0000-000000000018	{"status": "open", "required_by": "2026-12-01T05:00:00.000Z", "units_fulfilled": 0}	{"actor": "system", "status": "expired", "no_response_matches_count": 0}	system	2026-12-01 13:38:47.45495+05
1823e033-7a5e-4c24-8367-c3ce68198f8f	\N	MATCH_RESPONSE_TIMEOUT	blood_requests	30000000-0000-0000-0000-000000000002	\N	{"actor": "system", "window_minutes": 120, "timed_out_matches_count": 1}	system	2026-12-01 13:38:47.45495+05
a0336b81-f5c9-4ed8-84f2-d4df21bfcbb1	\N	NOTIFY_NEXT_BATCH	blood_requests	30000000-0000-0000-0000-000000000002	\N	{"actor": "system", "pool_scope": "local_city", "newly_notified_count": 2, "marked_no_response_count": 0}	system	2026-12-01 13:38:47.45495+05
135408ca-a0a0-469b-8344-09f6bf1d6ba9	20000000-0000-0000-0000-000000000010	LOGIN_SUCCESS	users	20000000-0000-0000-0000-000000000010	\N	\N	127.0.0.1	2026-12-01 13:38:47.98022+05
fc1499bd-1222-4eb1-be9c-cfdff528ec97	10000000-0000-0000-0000-000000000001	STATUS_CHANGE	blood_requests	30000000-0000-0000-0000-000000000003	{"status": "expired", "units_fulfilled": 0}	{"status": "open", "units_fulfilled": 0}	\N	2026-12-01 13:38:48.04054+05
a72cfcb6-34d3-40ee-80ec-7e76e332fdeb	10000000-0000-0000-0000-000000000002	STATUS_CHANGE	blood_requests	30000000-0000-0000-0000-000000000006	{"status": "expired", "units_fulfilled": 0}	{"status": "open", "units_fulfilled": 0}	\N	2026-12-01 13:38:48.045418+05
408d7311-53ee-4aa6-80d3-12c1e9c3b250	10000000-0000-0000-0000-000000000003	STATUS_CHANGE	blood_requests	30000000-0000-0000-0000-000000000009	{"status": "expired", "units_fulfilled": 0}	{"status": "open", "units_fulfilled": 0}	\N	2026-12-01 13:38:48.048345+05
d35eb3ff-09e7-4cfb-8cad-1ef67fe8294c	10000000-0000-0000-0000-000000000004	STATUS_CHANGE	blood_requests	30000000-0000-0000-0000-000000000014	{"status": "expired", "units_fulfilled": 0}	{"status": "open", "units_fulfilled": 0}	\N	2026-12-01 13:38:48.050566+05
199ede96-e1e2-4687-b7d8-ab1317e5735d	10000000-0000-0000-0000-000000000005	STATUS_CHANGE	blood_requests	30000000-0000-0000-0000-000000000018	{"status": "expired", "units_fulfilled": 0}	{"status": "open", "units_fulfilled": 0}	\N	2026-12-01 13:38:48.05227+05
b5f0f127-1f33-4695-97e1-9efe656debb3	10000000-0000-0000-0000-000000000001	STATUS_CHANGE	blood_requests	30000000-0000-0000-0000-000000000003	{"status": "open", "units_fulfilled": 0}	{"status": "expired", "units_fulfilled": 0}	\N	2026-12-01 13:40:12.75568+05
a3930323-4cc4-4d91-8f56-07af5067b320	10000000-0000-0000-0000-000000000002	STATUS_CHANGE	blood_requests	30000000-0000-0000-0000-000000000006	{"status": "open", "units_fulfilled": 0}	{"status": "expired", "units_fulfilled": 0}	\N	2026-12-01 13:40:12.75568+05
d68c2395-4483-47a1-a6a3-0ffe5da5734f	10000000-0000-0000-0000-000000000003	STATUS_CHANGE	blood_requests	30000000-0000-0000-0000-000000000009	{"status": "open", "units_fulfilled": 0}	{"status": "expired", "units_fulfilled": 0}	\N	2026-12-01 13:40:12.75568+05
988ad7e7-8a00-4f1e-8d84-e0f092fae7f0	10000000-0000-0000-0000-000000000004	STATUS_CHANGE	blood_requests	30000000-0000-0000-0000-000000000014	{"status": "open", "units_fulfilled": 0}	{"status": "expired", "units_fulfilled": 0}	\N	2026-12-01 13:40:12.75568+05
f783640f-705d-4ba9-a2c0-9fda80cddae4	10000000-0000-0000-0000-000000000005	STATUS_CHANGE	blood_requests	30000000-0000-0000-0000-000000000018	{"status": "open", "units_fulfilled": 0}	{"status": "expired", "units_fulfilled": 0}	\N	2026-12-01 13:40:12.75568+05
0e406e1a-c057-46c0-b652-612e51cd5ebf	\N	REQUEST_EXPIRED	blood_requests	30000000-0000-0000-0000-000000000003	{"status": "open", "required_by": "2026-11-30T21:00:00.000Z", "units_fulfilled": 0}	{"actor": "system", "status": "expired", "no_response_matches_count": 0}	system	2026-12-01 13:40:12.75568+05
222f2ada-a3f5-4385-9044-b2814679e135	\N	REQUEST_EXPIRED	blood_requests	30000000-0000-0000-0000-000000000006	{"status": "open", "required_by": "2026-12-01T07:00:00.000Z", "units_fulfilled": 0}	{"actor": "system", "status": "expired", "no_response_matches_count": 0}	system	2026-12-01 13:40:12.75568+05
b94e4910-678a-422a-9a82-b36f73a96e3c	\N	REQUEST_EXPIRED	blood_requests	30000000-0000-0000-0000-000000000009	{"status": "open", "required_by": "2026-11-30T20:00:00.000Z", "units_fulfilled": 0}	{"actor": "system", "status": "expired", "no_response_matches_count": 0}	system	2026-12-01 13:40:12.75568+05
6cb28500-111b-4fc0-a569-730118bb757c	\N	REQUEST_EXPIRED	blood_requests	30000000-0000-0000-0000-000000000014	{"status": "open", "required_by": "2026-11-30T22:00:00.000Z", "units_fulfilled": 0}	{"actor": "system", "status": "expired", "no_response_matches_count": 0}	system	2026-12-01 13:40:12.75568+05
248330d1-4323-47f6-a9b5-d2806d6caf12	\N	REQUEST_EXPIRED	blood_requests	30000000-0000-0000-0000-000000000018	{"status": "open", "required_by": "2026-12-01T05:00:00.000Z", "units_fulfilled": 0}	{"actor": "system", "status": "expired", "no_response_matches_count": 0}	system	2026-12-01 13:40:12.75568+05
bceb6dce-da4e-4fbf-a81d-2a11839f318d	\N	MATCH_RESPONSE_TIMEOUT	blood_requests	30000000-0000-0000-0000-000000000002	\N	{"actor": "system", "window_minutes": 120, "timed_out_matches_count": 1}	system	2026-12-01 13:40:12.75568+05
5c9acb85-0cdc-45ad-ab8b-059431a060a9	\N	NOTIFY_NEXT_BATCH	blood_requests	30000000-0000-0000-0000-000000000002	\N	{"actor": "system", "pool_scope": "local_city", "newly_notified_count": 0, "marked_no_response_count": 0}	system	2026-12-01 13:40:12.75568+05
c294b769-ef20-4782-a292-83e89cdbf5c9	20000000-0000-0000-0000-000000000010	LOGIN_SUCCESS	users	20000000-0000-0000-0000-000000000010	\N	\N	127.0.0.1	2026-12-01 13:40:13.256217+05
a634888f-0fcc-40d5-b549-666389fe0034	10000000-0000-0000-0000-000000000001	STATUS_CHANGE	blood_requests	30000000-0000-0000-0000-000000000003	{"status": "expired", "units_fulfilled": 0}	{"status": "open", "units_fulfilled": 0}	\N	2026-12-01 13:40:13.314407+05
98594761-3f75-4fc2-8a12-932025124946	10000000-0000-0000-0000-000000000002	STATUS_CHANGE	blood_requests	30000000-0000-0000-0000-000000000006	{"status": "expired", "units_fulfilled": 0}	{"status": "open", "units_fulfilled": 0}	\N	2026-12-01 13:40:13.319432+05
e4156e55-90c3-4674-aa9d-d592b8c1b708	10000000-0000-0000-0000-000000000003	STATUS_CHANGE	blood_requests	30000000-0000-0000-0000-000000000009	{"status": "expired", "units_fulfilled": 0}	{"status": "open", "units_fulfilled": 0}	\N	2026-12-01 13:40:13.322744+05
aa0ae1b7-c9b8-4bb2-a1cf-fad209b97e05	10000000-0000-0000-0000-000000000004	STATUS_CHANGE	blood_requests	30000000-0000-0000-0000-000000000014	{"status": "expired", "units_fulfilled": 0}	{"status": "open", "units_fulfilled": 0}	\N	2026-12-01 13:40:13.324669+05
d2296847-eedc-4e13-ab70-aae0f8b4d48a	10000000-0000-0000-0000-000000000005	STATUS_CHANGE	blood_requests	30000000-0000-0000-0000-000000000018	{"status": "expired", "units_fulfilled": 0}	{"status": "open", "units_fulfilled": 0}	\N	2026-12-01 13:40:13.326728+05
65835cdf-f67b-4c0b-8d97-38b3e7c0a138	\N	LOGIN_FAILURE	users	\N	\N	{"email": "nonexistent.user.999@donornexa.pk", "reason": "user_not_found"}	127.0.0.1	2026-12-01 13:41:06.335256+05
d02ff47c-cbdc-4ba3-902e-6b8ea6cf252b	00000000-0000-0000-0000-000000000001	LOGIN_FAILURE	users	\N	\N	{"email": "admin@donornexa.pk", "reason": "bad_password"}	127.0.0.1	2026-12-01 13:41:06.358826+05
3ba16d6e-bdc2-467d-b79d-1d6da21c47df	\N	REGISTER_DONOR	donors	e388a7ae-b349-4a2c-9cff-b980b538a5a0	\N	{"email": "tc01.donor@example.com", "city_id": 1, "blood_group": "B+"}	127.0.0.1	2026-12-01 13:41:05.30361+05
a75a23bd-34d8-4fd2-b718-19c890b55a3f	\N	REGISTER_HOSPITAL	hospitals	9f50d6e5-ec37-4a5c-8069-713122b89e8a	\N	{"licence_no": "SHCC-KHI-2026-9999", "hospital_name": "Metropolitan Blood & Trauma Hospital", "verification_status": "pending"}	127.0.0.1	2026-12-01 13:41:05.837709+05
3f214719-8942-4031-89a8-07257335579c	10000000-0000-0000-0000-000000000002	LOGIN_SUCCESS	users	10000000-0000-0000-0000-000000000002	\N	\N	127.0.0.1	2026-12-01 13:41:09.281793+05
41e3d8af-7c29-4e5c-a7f5-bd43ad74b495	10000000-0000-0000-0000-000000000001	LOGIN_SUCCESS	users	10000000-0000-0000-0000-000000000001	\N	\N	127.0.0.1	2026-12-01 13:41:09.339077+05
ea1fe0f7-b14d-4dd5-810b-53797c5cc612	10000000-0000-0000-0000-000000000005	LOGIN_SUCCESS	users	10000000-0000-0000-0000-000000000005	\N	\N	127.0.0.1	2026-12-01 13:41:09.373857+05
6e7935c6-f762-4acb-a266-30c611ed8842	20000000-0000-0000-0000-000000000010	LOGIN_SUCCESS	users	20000000-0000-0000-0000-000000000010	\N	\N	127.0.0.1	2026-12-01 13:41:09.409951+05
a391284f-1c18-4e24-b50e-4240dd802323	10000000-0000-0000-0000-000000000002	CREATE_BLOOD_REQUEST	blood_requests	e413f4c5-d008-468d-ad09-d3feb0fff3e2	\N	{"urgency": "urgent", "pool_scope": "local_city", "blood_group": "A+", "required_by": "2026-12-01T16:41:09.557Z", "units_needed": 2, "matched_donors_count": 3}	127.0.0.1	2026-12-01 13:41:09.570594+05
d1f6dda8-52e8-437d-9739-846885504322	10000000-0000-0000-0000-000000000001	LOGIN_SUCCESS	users	10000000-0000-0000-0000-000000000001	\N	\N	127.0.0.1	2026-12-01 13:41:13.440433+05
f9916dab-2950-4eb1-817f-690d080ee617	20000000-0000-0000-0000-000000000001	LOGIN_SUCCESS	users	20000000-0000-0000-0000-000000000001	\N	\N	127.0.0.1	2026-12-01 13:41:13.48544+05
3f4d34a1-13ec-4e14-9363-27569a80451c	00000000-0000-0000-0000-000000000001	LOGIN_SUCCESS	users	00000000-0000-0000-0000-000000000001	\N	\N	127.0.0.1	2026-12-01 14:55:44.747469+05
6b6537eb-f949-4455-b3d6-7704aa870919	10000000-0000-0000-0000-000000000002	CREATE_BLOOD_REQUEST	blood_requests	74f7ff9a-640b-4cd9-9d6d-eb2304fc5719	\N	{"urgency": "critical", "pool_scope": "widened_all_cities", "blood_group": "O-", "required_by": "2026-12-01T10:41:09.606Z", "units_needed": 1, "matched_donors_count": 1}	127.0.0.1	2026-12-01 13:41:09.614775+05
15bc9e92-4c69-46a6-9c90-44de1db067dc	10000000-0000-0000-0000-000000000002	CREATE_BLOOD_REQUEST	blood_requests	d3ca4881-b021-4aa4-8bc0-0d45177f6484	\N	{"urgency": "critical", "pool_scope": "widened_all_cities", "blood_group": "O-", "required_by": "2026-12-01T10:41:09.627Z", "units_needed": 1, "matched_donors_count": 1}	127.0.0.1	2026-12-01 13:41:09.63575+05
83aadabd-5a1b-4b54-813b-b10072997577	10000000-0000-0000-0000-000000000002	CREATE_BLOOD_REQUEST	blood_requests	89dd02d3-d6f1-4bd0-b482-17c6293d5199	\N	{"urgency": "critical", "pool_scope": "widened_all_cities", "blood_group": "O-", "required_by": "2026-12-01T10:41:09.648Z", "units_needed": 1, "matched_donors_count": 1}	127.0.0.1	2026-12-01 13:41:09.655222+05
efba245e-32a5-47fb-97a0-2ea40053f99f	10000000-0000-0000-0000-000000000002	CREATE_BLOOD_REQUEST	blood_requests	8ae0b67a-14d9-4c66-b3cc-39f25ef1185d	\N	{"urgency": "normal", "pool_scope": "local_city", "blood_group": "A+", "required_by": "2026-12-01T20:41:09.799Z", "units_needed": 1, "matched_donors_count": 3}	127.0.0.1	2026-12-01 13:41:09.804619+05
fc7bba08-53ee-4cbb-aea1-e920f301d277	10000000-0000-0000-0000-000000000002	STATUS_CHANGE	blood_requests	8ae0b67a-14d9-4c66-b3cc-39f25ef1185d	{"status": "open", "units_fulfilled": 0}	{"status": "fulfilled", "units_fulfilled": 1}	\N	2026-12-01 13:41:09.855497+05
97dcf7db-05f7-4587-98a7-8d85bc62a2cd	20000000-0000-0000-0000-000000000010	ACCEPT_MATCH	request_matches	0cbce9c3-39b2-45a9-b895-bc2f15e38f48	{"request_id": "8ae0b67a-14d9-4c66-b3cc-39f25ef1185d", "match_status": "notified", "request_status": "open", "units_fulfilled": 0}	{"request_id": "8ae0b67a-14d9-4c66-b3cc-39f25ef1185d", "match_status": "accepted", "request_status": "fulfilled", "units_fulfilled": 1, "closed_remaining_notified_count": 2}	127.0.0.1	2026-12-01 13:41:09.855497+05
35f038fd-9464-4424-8107-1e1a548385f6	20000000-0000-0000-0000-000000000010	REQUEST_FULFILLED	blood_requests	8ae0b67a-14d9-4c66-b3cc-39f25ef1185d	{"status": "open", "units_fulfilled": 0}	{"status": "fulfilled", "units_fulfilled": 1, "closed_remaining_notified_count": 2}	127.0.0.1	2026-12-01 13:41:09.855497+05
956f432e-834c-44c7-b37e-a399c5efeb3a	10000000-0000-0000-0000-000000000002	CONTACT_REVEALED	request_matches	0cbce9c3-39b2-45a9-b895-bc2f15e38f48	\N	{"donor_id": "20000000-0000-0000-0000-000000000010", "request_id": "8ae0b67a-14d9-4c66-b3cc-39f25ef1185d", "hospital_id": "10000000-0000-0000-0000-000000000002", "revealed_to_hospital": true}	127.0.0.1	2026-12-01 13:41:09.878767+05
409f60a2-316f-40eb-9137-ab89e761c238	10000000-0000-0000-0000-000000000002	CREATE_BLOOD_REQUEST	blood_requests	026631d1-0f52-4aa2-9d73-f94053e64216	\N	{"urgency": "normal", "pool_scope": "local_city", "blood_group": "B+", "required_by": "2026-12-01T18:41:09.886Z", "units_needed": 1, "matched_donors_count": 2}	127.0.0.1	2026-12-01 13:41:09.891499+05
b4531f92-ce76-4b4c-9ec0-8858adffa235	10000000-0000-0000-0000-000000000002	STATUS_CHANGE	blood_requests	026631d1-0f52-4aa2-9d73-f94053e64216	{"status": "open", "units_fulfilled": 1}	{"status": "fulfilled", "units_fulfilled": 1}	\N	2026-12-01 13:41:09.92446+05
c9936cb8-0aa4-4f3c-802a-0b19fc0245be	10000000-0000-0000-0000-000000000002	RECORD_DONATION	donations	beab6a34-41bd-4a5c-8b66-7eda7c6b8d77	\N	{"units": 1, "donor_id": "20000000-0000-0000-0000-000000000002", "match_id": "63ffda50-770c-40ae-8e40-eba4fd33119f", "request_id": "026631d1-0f52-4aa2-9d73-f94053e64216", "blood_group": "B+"}	127.0.0.1	2026-12-01 13:41:09.92446+05
7c8dc70f-bc74-4fbc-a049-363a4c1840b8	10000000-0000-0000-0000-000000000002	CREATE_BLOOD_REQUEST	blood_requests	e3ccaf1f-9f65-44db-a64c-57baf201ab8f	\N	{"urgency": "normal", "pool_scope": "local_city", "blood_group": "AB+", "required_by": "2026-12-01T18:41:09.942Z", "units_needed": 1, "matched_donors_count": 5}	127.0.0.1	2026-12-01 13:41:09.950621+05
004a0426-ed91-42a9-9992-f4831a7e2e22	10000000-0000-0000-0000-000000000002	STATUS_CHANGE	blood_requests	e3ccaf1f-9f65-44db-a64c-57baf201ab8f	{"status": "open", "units_fulfilled": 0}	{"status": "closed", "units_fulfilled": 0}	\N	2026-12-01 13:41:09.990758+05
50a1251b-3f9f-4350-a161-7a0504cdfaea	10000000-0000-0000-0000-000000000002	CLOSE_BLOOD_REQUEST	blood_requests	e3ccaf1f-9f65-44db-a64c-57baf201ab8f	{"status": "open"}	{"status": "closed"}	127.0.0.1	2026-12-01 13:41:09.990758+05
a59f6a6c-a798-4a83-a175-050166dbc4b5	10000000-0000-0000-0000-000000000002	CREATE_BLOOD_REQUEST	blood_requests	564ab29c-1178-40e9-9310-9c3a0ca93429	\N	{"urgency": "normal", "pool_scope": "local_city", "blood_group": "AB+", "required_by": "2026-12-01T18:41:09.999Z", "units_needed": 1, "matched_donors_count": 5}	127.0.0.1	2026-12-01 13:41:10.004394+05
4c5e9c29-7100-4368-b656-b43c5dc6653f	10000000-0000-0000-0000-000000000002	STATUS_CHANGE	blood_requests	564ab29c-1178-40e9-9310-9c3a0ca93429	{"status": "open", "units_fulfilled": 0}	{"status": "cancelled", "units_fulfilled": 0}	\N	2026-12-01 13:41:10.032797+05
db2d3ec7-8f9a-43af-bb8c-f530048c2927	10000000-0000-0000-0000-000000000002	CANCEL_BLOOD_REQUEST	blood_requests	564ab29c-1178-40e9-9310-9c3a0ca93429	{"status": "open", "trust_score": 99}	{"reason": "Patient discharged prior to transfusion", "status": "cancelled", "trust_score": 94}	127.0.0.1	2026-12-01 13:41:10.032797+05
0f919a28-80d9-4fd8-88d8-bb158d9ccb14	10000000-0000-0000-0000-000000000002	UPDATE_INVENTORY	blood_inventory	10000000-0000-0000-0000-000000000002	\N	{"updated_items": [{"blood_group": "B+", "units_available": 17}]}	127.0.0.1	2026-12-01 13:41:10.067858+05
e986e9c6-1f2f-4d8a-8c04-3056f28eafbd	20000000-0000-0000-0000-000000000001	ACCEPT_MATCH	request_matches	0cebca23-238a-44a2-a27f-3d309c1103da	{"request_id": "340220b5-469e-4776-95cf-73ed0ed06a0d", "match_status": "notified", "request_status": "open", "units_fulfilled": 0}	{"request_id": "340220b5-469e-4776-95cf-73ed0ed06a0d", "match_status": "accepted", "request_status": "open", "units_fulfilled": 1, "closed_remaining_notified_count": 0}	10.0.0.29	2026-12-01 13:41:12.877012+05
037f68ea-ce71-4da5-866c-0b2a533c68b9	20000000-0000-0000-0000-000000000003	ACCEPT_MATCH	request_matches	34d7134b-d43a-4e8f-b9d6-d6016177e2ff	{"request_id": "340220b5-469e-4776-95cf-73ed0ed06a0d", "match_status": "notified", "request_status": "open", "units_fulfilled": 1}	{"request_id": "340220b5-469e-4776-95cf-73ed0ed06a0d", "match_status": "accepted", "request_status": "open", "units_fulfilled": 2, "closed_remaining_notified_count": 0}	10.0.0.29	2026-12-01 13:41:13.066691+05
9fee271f-7786-4a93-8df1-7bcb8c74ad47	20000000-0000-0000-0000-000000000008	ACCEPT_MATCH	request_matches	c45937c5-6e67-4296-a4ef-6fa3c10b820d	{"request_id": "340220b5-469e-4776-95cf-73ed0ed06a0d", "match_status": "notified", "request_status": "open", "units_fulfilled": 2}	{"request_id": "340220b5-469e-4776-95cf-73ed0ed06a0d", "match_status": "accepted", "request_status": "fulfilled", "units_fulfilled": 3, "closed_remaining_notified_count": 7}	10.0.0.29	2026-12-01 13:41:13.072169+05
c32ab836-fd0b-41d9-b1d1-c827316b4aa7	10000000-0000-0000-0000-000000000001	LOGIN_SUCCESS	users	10000000-0000-0000-0000-000000000001	\N	\N	127.0.0.1	2026-12-01 13:41:20.089098+05
403f0fa0-e2cf-4ce8-99e2-b1430f171d6e	20000000-0000-0000-0000-000000000010	ACCEPT_MATCH	request_matches	40000000-0000-0000-0000-000000000005	{"request_id": "30000000-0000-0000-0000-000000000002", "match_status": "notified", "request_status": "open", "units_fulfilled": 0}	{"request_id": "30000000-0000-0000-0000-000000000002", "match_status": "accepted", "request_status": "open", "units_fulfilled": 1, "closed_remaining_notified_count": 0}	127.0.0.1	2026-12-01 13:41:20.438979+05
63dd7d92-563e-4ac2-8e1e-c19af210d102	20000000-0000-0000-0000-000000000001	LOGIN_SUCCESS	users	20000000-0000-0000-0000-000000000001	\N	\N	127.0.0.1	2026-12-01 13:41:20.492091+05
1261f47f-b0e9-4792-a04b-6f659e40dca2	20000000-0000-0000-0000-000000000001	ACCEPT_MATCH	request_matches	afe0d959-d714-4d26-8d06-53536c6e47f7	{"request_id": "de340f87-bf1f-42c2-b6f0-7b69b1ee4b4b", "match_status": "notified", "request_status": "open", "units_fulfilled": 0}	{"request_id": "de340f87-bf1f-42c2-b6f0-7b69b1ee4b4b", "match_status": "accepted", "request_status": "fulfilled", "units_fulfilled": 1, "closed_remaining_notified_count": 0}	127.0.0.1	2026-12-01 13:41:13.530408+05
112eb8f6-90fc-4c7b-a0dd-199992db4cae	10000000-0000-0000-0000-000000000001	CONTACT_REVEALED	request_matches	afe0d959-d714-4d26-8d06-53536c6e47f7	\N	{"donor_id": "20000000-0000-0000-0000-000000000001", "request_id": "de340f87-bf1f-42c2-b6f0-7b69b1ee4b4b", "hospital_id": "10000000-0000-0000-0000-000000000001", "revealed_to_hospital": true}	127.0.0.1	2026-12-01 13:41:13.556316+05
f64acc57-cf5d-4538-869c-a825c696e615	10000000-0000-0000-0000-000000000001	STATUS_CHANGE	blood_requests	30000000-0000-0000-0000-000000000003	{"status": "open", "units_fulfilled": 0}	{"status": "expired", "units_fulfilled": 0}	\N	2026-12-01 13:41:16.489757+05
032ce8e8-fb65-4014-9c39-d15aa42f7ee3	10000000-0000-0000-0000-000000000002	STATUS_CHANGE	blood_requests	30000000-0000-0000-0000-000000000006	{"status": "open", "units_fulfilled": 0}	{"status": "expired", "units_fulfilled": 0}	\N	2026-12-01 13:41:16.489757+05
c567234a-2e17-45c6-859a-d65319dc0f82	10000000-0000-0000-0000-000000000003	STATUS_CHANGE	blood_requests	30000000-0000-0000-0000-000000000009	{"status": "open", "units_fulfilled": 0}	{"status": "expired", "units_fulfilled": 0}	\N	2026-12-01 13:41:16.489757+05
70e2f547-7848-4a81-9d74-88c4ce67570f	10000000-0000-0000-0000-000000000004	STATUS_CHANGE	blood_requests	30000000-0000-0000-0000-000000000014	{"status": "open", "units_fulfilled": 0}	{"status": "expired", "units_fulfilled": 0}	\N	2026-12-01 13:41:16.489757+05
b80f6e77-1dff-4c9d-99e2-df6f3ec6b0b1	10000000-0000-0000-0000-000000000005	STATUS_CHANGE	blood_requests	30000000-0000-0000-0000-000000000018	{"status": "open", "units_fulfilled": 0}	{"status": "expired", "units_fulfilled": 0}	\N	2026-12-01 13:41:16.489757+05
d4562f64-1b10-4a1f-a6e4-b435183f5715	\N	REQUEST_EXPIRED	blood_requests	30000000-0000-0000-0000-000000000003	{"status": "open", "required_by": "2026-11-30T21:00:00.000Z", "units_fulfilled": 0}	{"actor": "system", "status": "expired", "no_response_matches_count": 0}	system	2026-12-01 13:41:16.489757+05
7b2c2e0f-2ed5-49a1-807d-ebda562cca24	\N	REQUEST_EXPIRED	blood_requests	30000000-0000-0000-0000-000000000006	{"status": "open", "required_by": "2026-12-01T07:00:00.000Z", "units_fulfilled": 0}	{"actor": "system", "status": "expired", "no_response_matches_count": 0}	system	2026-12-01 13:41:16.489757+05
9b19c396-7283-41ea-9ab4-f6d08447f449	\N	REQUEST_EXPIRED	blood_requests	30000000-0000-0000-0000-000000000009	{"status": "open", "required_by": "2026-11-30T20:00:00.000Z", "units_fulfilled": 0}	{"actor": "system", "status": "expired", "no_response_matches_count": 0}	system	2026-12-01 13:41:16.489757+05
345b7008-bdda-43ea-9300-9fdf4f7c9686	\N	REQUEST_EXPIRED	blood_requests	30000000-0000-0000-0000-000000000014	{"status": "open", "required_by": "2026-11-30T22:00:00.000Z", "units_fulfilled": 0}	{"actor": "system", "status": "expired", "no_response_matches_count": 0}	system	2026-12-01 13:41:16.489757+05
20d1c076-e80b-4254-8e2d-a827978e4d00	\N	REQUEST_EXPIRED	blood_requests	30000000-0000-0000-0000-000000000018	{"status": "open", "required_by": "2026-12-01T05:00:00.000Z", "units_fulfilled": 0}	{"actor": "system", "status": "expired", "no_response_matches_count": 0}	system	2026-12-01 13:41:16.489757+05
549e6a82-4851-4b42-9e62-53fcd39c1a16	\N	MATCH_RESPONSE_TIMEOUT	blood_requests	30000000-0000-0000-0000-000000000002	\N	{"actor": "system", "window_minutes": 120, "timed_out_matches_count": 1}	system	2026-12-01 13:41:16.489757+05
92584864-1377-46a9-a2f8-845db44e0c8c	\N	NOTIFY_NEXT_BATCH	blood_requests	30000000-0000-0000-0000-000000000002	\N	{"actor": "system", "pool_scope": "local_city", "newly_notified_count": 0, "marked_no_response_count": 0}	system	2026-12-01 13:41:16.489757+05
1ee4aabd-11f2-49c6-b8f3-162e859c6f97	20000000-0000-0000-0000-000000000010	LOGIN_SUCCESS	users	20000000-0000-0000-0000-000000000010	\N	\N	127.0.0.1	2026-12-01 13:41:16.901919+05
5bf5cef4-b57d-47a7-9429-8e6cb17d55c8	10000000-0000-0000-0000-000000000001	STATUS_CHANGE	blood_requests	30000000-0000-0000-0000-000000000003	{"status": "expired", "units_fulfilled": 0}	{"status": "open", "units_fulfilled": 0}	\N	2026-12-01 13:41:16.982073+05
9124d22a-d956-4e66-b544-b1d7470f0b68	10000000-0000-0000-0000-000000000002	STATUS_CHANGE	blood_requests	30000000-0000-0000-0000-000000000006	{"status": "expired", "units_fulfilled": 0}	{"status": "open", "units_fulfilled": 0}	\N	2026-12-01 13:41:16.986007+05
36690b48-2f5b-472a-8524-317edbdc0f49	10000000-0000-0000-0000-000000000003	STATUS_CHANGE	blood_requests	30000000-0000-0000-0000-000000000009	{"status": "expired", "units_fulfilled": 0}	{"status": "open", "units_fulfilled": 0}	\N	2026-12-01 13:41:16.988704+05
327e3a5e-cab5-4d0e-bc7f-85c6c6706596	10000000-0000-0000-0000-000000000004	STATUS_CHANGE	blood_requests	30000000-0000-0000-0000-000000000014	{"status": "expired", "units_fulfilled": 0}	{"status": "open", "units_fulfilled": 0}	\N	2026-12-01 13:41:16.990924+05
2a759a1f-dc93-4cc6-9f5b-d63531466e8a	10000000-0000-0000-0000-000000000005	STATUS_CHANGE	blood_requests	30000000-0000-0000-0000-000000000018	{"status": "expired", "units_fulfilled": 0}	{"status": "open", "units_fulfilled": 0}	\N	2026-12-01 13:41:16.992913+05
4b1adc8b-f818-4af8-9030-33512ef566a6	20000000-0000-0000-0000-000000000010	LOGIN_SUCCESS	users	20000000-0000-0000-0000-000000000010	\N	\N	127.0.0.1	2026-12-01 13:41:20.033973+05
c20cabbc-ab74-4597-aa59-1aae9f731424	10000000-0000-0000-0000-000000000001	STATUS_CHANGE	blood_requests	8c428042-b3c9-4b47-80e4-e3eec1318b95	{"status": "open", "units_fulfilled": 1}	{"status": "fulfilled", "units_fulfilled": 1}	\N	2026-12-01 13:41:22.235448+05
4959e388-e1d1-4ba5-84a8-b0b73f6be91b	10000000-0000-0000-0000-000000000002	STATUS_CHANGE	blood_requests	3a396246-1319-4ef8-a3c7-b6a184324c38	{"status": "open", "units_fulfilled": 0}	{"status": "cancelled", "units_fulfilled": 0}	\N	2026-12-01 13:41:22.257714+05
8b98b2f3-16d5-4a08-88d0-d0a392f262e9	00000000-0000-0000-0000-000000000001	LOGIN_SUCCESS	users	00000000-0000-0000-0000-000000000001	\N	\N	127.0.0.1	2026-12-01 14:02:41.535364+05
8c88e4a5-1036-44c9-9731-6d51dd02c185	20000000-0000-0000-0000-000000000005	LOGIN_SUCCESS	users	20000000-0000-0000-0000-000000000005	\N	\N	127.0.0.1	2026-12-01 14:02:41.603686+05
6cbb5268-e538-4f71-90cc-d7d3972b54f3	00000000-0000-0000-0000-000000000001	REJECT_HOSPITAL	hospitals	10000000-0000-0000-0000-000000000005	{"rejection_reason": null, "verification_status": "pending"}	{"rejection_reason": "Submitted PDF certificate scan is blurry and illegible", "verification_status": "rejected"}	127.0.0.1	2026-12-01 14:02:41.954058+05
107ac2d0-b97d-4fa7-8a15-186e723825f7	00000000-0000-0000-0000-000000000001	VERIFY_HOSPITAL	hospitals	10000000-0000-0000-0000-000000000005	{"rejection_reason": "Submitted PDF certificate scan is blurry and illegible", "verification_status": "rejected"}	{"rejection_reason": null, "verification_status": "verified"}	127.0.0.1	2026-12-01 14:02:41.987785+05
d9dce6e5-d877-4f49-807b-0cd40b5472d2	00000000-0000-0000-0000-000000000001	BLOCK_USER	users	20000000-0000-0000-0000-000000000005	{"status": "active"}	{"status": "blocked"}	127.0.0.1	2026-12-01 14:02:42.052752+05
2dba180c-c21b-43e8-8f85-940875b5ba22	00000000-0000-0000-0000-000000000001	CREATE_CITY	cities	9	\N	{"id": 9, "province": "Sindh", "city_name": "Sukkur Test City"}	127.0.0.1	2026-12-01 14:02:42.094816+05
c925a765-997f-4210-986a-93fab76b60c3	00000000-0000-0000-0000-000000000001	UPDATE_CITY	cities	9	{"id": 9, "province": "Sindh", "city_name": "Sukkur Test City"}	{"id": 9, "province": "Sindh", "city_name": "Sukkur Updated"}	127.0.0.1	2026-12-01 14:02:42.1115+05
a2ec515b-16fe-4514-98f4-f4f2b99e7112	00000000-0000-0000-0000-000000000001	UPDATE_SETTINGS	settings	system_config	{"top_n": "5", "cool_down_days": "90", "critical_top_n": "10", "platform_phone": "+92-21-111-366-676", "emergency_hotline": "1122", "urgent_expiry_hours": "6", "match_weight_recency": "20", "critical_expiry_hours": "2", "match_weight_same_city": "25", "max_broadcast_radius_km": "25", "match_weight_exact_group": "40", "match_weight_nearby_city": "10", "match_weight_response_rate": "15", "match_penalty_recent_decline": "10", "match_response_window_minutes": "120", "match_penalty_recent_notification_24h": "15", "critical_match_response_window_minutes": "30"}	{"top_n": 6, "cool_down_days": 95, "match_weight_exact_group": 45, "critical_match_response_window_minutes": 25}	127.0.0.1	2026-12-01 14:02:42.175914+05
015ffc41-6f66-4552-9bfd-2405f37718fb	00000000-0000-0000-0000-000000000001	EXPORT_CSV	requests	\N	\N	{"export_type": "requests"}	127.0.0.1	2026-12-01 14:02:42.241013+05
541da905-caad-455b-b486-b643f7d516f4	00000000-0000-0000-0000-000000000001	EXPORT_CSV	donors	\N	\N	{"export_type": "donors"}	127.0.0.1	2026-12-01 14:02:42.269673+05
78a26aca-48f9-45d9-89fe-50c08d2d312f	00000000-0000-0000-0000-000000000001	EXPORT_CSV	hospitals	\N	\N	{"export_type": "hospitals"}	127.0.0.1	2026-12-01 14:02:42.287002+05
9c110b86-75b7-421f-82a8-ef2e2458cec7	00000000-0000-0000-0000-000000000001	EXPORT_CSV	audit-logs	\N	\N	{"export_type": "audit-logs"}	127.0.0.1	2026-12-01 14:02:42.305625+05
e7a49eee-0ee6-49e3-96f6-5b08f3efd104	00000000-0000-0000-0000-000000000001	LOGIN_SUCCESS	users	00000000-0000-0000-0000-000000000001	\N	\N	127.0.0.1	2026-12-01 14:54:56.745133+05
bc801c2d-1b77-488b-b563-a17650d82418	20000000-0000-0000-0000-000000000005	LOGIN_SUCCESS	users	20000000-0000-0000-0000-000000000005	\N	\N	127.0.0.1	2026-12-01 14:54:56.786865+05
8ef3ad84-b91a-4847-9d4a-6602ba0753d8	00000000-0000-0000-0000-000000000001	REJECT_HOSPITAL	hospitals	10000000-0000-0000-0000-000000000005	{"rejection_reason": null, "verification_status": "pending"}	{"rejection_reason": "Submitted PDF certificate scan is blurry and illegible", "verification_status": "rejected"}	127.0.0.1	2026-12-01 14:54:57.008251+05
7c341ed8-babb-4789-be92-7e439451a610	00000000-0000-0000-0000-000000000001	VERIFY_HOSPITAL	hospitals	10000000-0000-0000-0000-000000000005	{"rejection_reason": "Submitted PDF certificate scan is blurry and illegible", "verification_status": "rejected"}	{"rejection_reason": null, "verification_status": "verified"}	127.0.0.1	2026-12-01 14:54:57.025058+05
afcf695d-0a13-4fd4-8c9f-33051614b237	00000000-0000-0000-0000-000000000001	BLOCK_USER	users	20000000-0000-0000-0000-000000000005	{"status": "active"}	{"status": "blocked"}	127.0.0.1	2026-12-01 14:54:57.070618+05
d77f2a29-5595-48d6-a0f1-250b70b282b1	20000000-0000-0000-0000-000000000005	LOGIN_BLOCKED	users	20000000-0000-0000-0000-000000000005	\N	\N	127.0.0.1	2026-12-01 14:54:57.105681+05
a86a5146-4bfe-4a77-a89e-7633bd2ef4f4	00000000-0000-0000-0000-000000000001	UNBLOCK_USER	users	20000000-0000-0000-0000-000000000005	{"status": "blocked"}	{"status": "active"}	127.0.0.1	2026-12-01 14:54:57.115965+05
dcc33bbf-5596-4f82-9403-96e3a84e390d	00000000-0000-0000-0000-000000000001	CREATE_CITY	cities	10	\N	{"id": 10, "province": "Sindh", "city_name": "Sukkur Test City"}	127.0.0.1	2026-12-01 14:54:57.125755+05
c42d885f-1a7c-42e6-a815-6e74337dc90b	00000000-0000-0000-0000-000000000001	UPDATE_CITY	cities	10	{"id": 10, "province": "Sindh", "city_name": "Sukkur Test City"}	{"id": 10, "province": "Sindh", "city_name": "Sukkur Updated"}	127.0.0.1	2026-12-01 14:54:57.137826+05
fc801179-4ecc-4d7b-96d7-6d2c225b0bab	00000000-0000-0000-0000-000000000001	DELETE_CITY	cities	10	{"id": 10, "province": "Sindh", "city_name": "Sukkur Updated"}	\N	127.0.0.1	2026-12-01 14:54:57.192147+05
70d6c193-7659-4749-b567-c70232cde433	00000000-0000-0000-0000-000000000001	UPDATE_SETTINGS	settings	system_config	{"top_n": "5", "cool_down_days": "90", "critical_top_n": "10", "platform_phone": "+92-21-111-366-676", "emergency_hotline": "1122", "urgent_expiry_hours": "6", "match_weight_recency": "20", "critical_expiry_hours": "2", "match_weight_same_city": "25", "max_broadcast_radius_km": "25", "match_weight_exact_group": "40", "match_weight_nearby_city": "10", "match_weight_response_rate": "15", "match_penalty_recent_decline": "10", "match_response_window_minutes": "120", "match_penalty_recent_notification_24h": "15", "critical_match_response_window_minutes": "30"}	{"top_n": 6, "cool_down_days": 95, "match_weight_exact_group": 45, "critical_match_response_window_minutes": 25}	127.0.0.1	2026-12-01 14:54:57.216491+05
8b058dec-fd58-4bf9-afc7-f74b9a921c05	00000000-0000-0000-0000-000000000001	EXPORT_CSV	requests	\N	\N	{"export_type": "requests"}	127.0.0.1	2026-12-01 14:54:57.254463+05
dbfc9699-2c85-41df-84c9-6912c5aca503	00000000-0000-0000-0000-000000000001	EXPORT_CSV	donors	\N	\N	{"export_type": "donors"}	127.0.0.1	2026-12-01 14:54:57.271528+05
7347c473-8d1c-40b6-a1ee-b8aeb33ce034	00000000-0000-0000-0000-000000000001	EXPORT_CSV	hospitals	\N	\N	{"export_type": "hospitals"}	127.0.0.1	2026-12-01 14:54:57.288607+05
18a2352d-e6c9-4677-b0e2-1f872ab8d5a7	00000000-0000-0000-0000-000000000001	EXPORT_CSV	audit-logs	\N	\N	{"export_type": "audit-logs"}	127.0.0.1	2026-12-01 14:54:57.304942+05
963b253c-e038-4b16-81b0-b60ce519f562	\N	LOGIN_FAILURE	users	\N	\N	{"email": "nonexistent.user.999@donornexa.pk", "reason": "user_not_found"}	127.0.0.1	2026-12-01 14:55:44.685526+05
a8fa8d52-525c-45a6-b731-ab9144a414f2	00000000-0000-0000-0000-000000000001	LOGIN_FAILURE	users	\N	\N	{"email": "admin@donornexa.pk", "reason": "bad_password"}	127.0.0.1	2026-12-01 14:55:44.712193+05
e65274dd-d81a-4598-adc7-b6e5edd2c27f	20000000-0000-0000-0000-000000000031	LOGIN_BLOCKED	users	20000000-0000-0000-0000-000000000031	\N	\N	127.0.0.1	2026-12-01 14:55:44.729944+05
d23c55cb-cde7-46f7-8f4e-81c1ccd5ada4	00000000-0000-0000-0000-000000000001	LOGIN_SUCCESS	users	00000000-0000-0000-0000-000000000001	\N	\N	127.0.0.1	2026-12-01 14:55:47.197492+05
43aedb4b-23ae-4442-96a7-e3e9ada1c6e5	20000000-0000-0000-0000-000000000005	LOGIN_SUCCESS	users	20000000-0000-0000-0000-000000000005	\N	\N	127.0.0.1	2026-12-01 14:55:47.239658+05
c7617c43-22ec-4c86-9707-c280b9bdc644	00000000-0000-0000-0000-000000000001	REJECT_HOSPITAL	hospitals	10000000-0000-0000-0000-000000000005	{"rejection_reason": null, "verification_status": "pending"}	{"rejection_reason": "Submitted PDF certificate scan is blurry and illegible", "verification_status": "rejected"}	127.0.0.1	2026-12-01 14:55:47.503384+05
38318253-4660-4d4f-b651-c825f0ab8dbf	00000000-0000-0000-0000-000000000001	VERIFY_HOSPITAL	hospitals	10000000-0000-0000-0000-000000000005	{"rejection_reason": "Submitted PDF certificate scan is blurry and illegible", "verification_status": "rejected"}	{"rejection_reason": null, "verification_status": "verified"}	127.0.0.1	2026-12-01 14:55:47.52063+05
d9947cac-7025-4c12-99bd-0a3496cd36a5	00000000-0000-0000-0000-000000000001	BLOCK_USER	users	20000000-0000-0000-0000-000000000005	{"status": "active"}	{"status": "blocked"}	127.0.0.1	2026-12-01 14:55:47.570766+05
da301ed0-93e3-43f9-936f-cf2af6d30bd3	20000000-0000-0000-0000-000000000005	LOGIN_BLOCKED	users	20000000-0000-0000-0000-000000000005	\N	\N	127.0.0.1	2026-12-01 14:55:47.615186+05
a885b935-eac8-4d02-bcf2-b8c71748af43	00000000-0000-0000-0000-000000000001	UNBLOCK_USER	users	20000000-0000-0000-0000-000000000005	{"status": "blocked"}	{"status": "active"}	127.0.0.1	2026-12-01 14:55:47.630745+05
5d2a7e26-d135-4aca-867d-ce20019ccd98	00000000-0000-0000-0000-000000000001	CREATE_CITY	cities	11	\N	{"id": 11, "province": "Sindh", "city_name": "Sukkur Test City"}	127.0.0.1	2026-12-01 14:55:47.64325+05
b47a7383-e771-462f-b6fd-48832846cfbc	00000000-0000-0000-0000-000000000001	UPDATE_CITY	cities	11	{"id": 11, "province": "Sindh", "city_name": "Sukkur Test City"}	{"id": 11, "province": "Sindh", "city_name": "Sukkur Updated"}	127.0.0.1	2026-12-01 14:55:47.655803+05
dbc3ccef-a88f-4f16-8a2a-982b6dfac364	00000000-0000-0000-0000-000000000001	DELETE_CITY	cities	11	{"id": 11, "province": "Sindh", "city_name": "Sukkur Updated"}	\N	127.0.0.1	2026-12-01 14:55:47.685374+05
a2b28a64-caad-4dcd-8ee6-282d3c998101	00000000-0000-0000-0000-000000000001	UPDATE_SETTINGS	settings	system_config	{"top_n": "5", "cool_down_days": "90", "critical_top_n": "10", "platform_phone": "+92-21-111-366-676", "emergency_hotline": "1122", "urgent_expiry_hours": "6", "match_weight_recency": "20", "critical_expiry_hours": "2", "match_weight_same_city": "25", "max_broadcast_radius_km": "25", "match_weight_exact_group": "40", "match_weight_nearby_city": "10", "match_weight_response_rate": "15", "match_penalty_recent_decline": "10", "match_response_window_minutes": "120", "match_penalty_recent_notification_24h": "15", "critical_match_response_window_minutes": "30"}	{"top_n": 6, "cool_down_days": 95, "match_weight_exact_group": 45, "critical_match_response_window_minutes": 25}	127.0.0.1	2026-12-01 14:55:47.705123+05
29bfb871-bc69-4d37-a3d4-b5de0413c3cb	00000000-0000-0000-0000-000000000001	EXPORT_CSV	requests	\N	\N	{"export_type": "requests"}	127.0.0.1	2026-12-01 14:55:47.736334+05
18760b14-96bb-4e7e-9f28-ad74dae7ded5	00000000-0000-0000-0000-000000000001	EXPORT_CSV	donors	\N	\N	{"export_type": "donors"}	127.0.0.1	2026-12-01 14:55:47.751074+05
fb5def87-07e1-40d7-86b5-0819661b78df	00000000-0000-0000-0000-000000000001	EXPORT_CSV	hospitals	\N	\N	{"export_type": "hospitals"}	127.0.0.1	2026-12-01 14:55:47.763853+05
e58f087e-3979-4b01-9ee2-b70432e7deaa	00000000-0000-0000-0000-000000000001	EXPORT_CSV	audit-logs	\N	\N	{"export_type": "audit-logs"}	127.0.0.1	2026-12-01 14:55:47.776926+05
95993b2a-7203-44ff-a2ac-5e9dd5713e49	10000000-0000-0000-0000-000000000002	LOGIN_SUCCESS	users	10000000-0000-0000-0000-000000000002	\N	\N	127.0.0.1	2026-12-01 14:55:50.2696+05
63e41c76-6743-4419-b465-38828eb8b04c	10000000-0000-0000-0000-000000000001	LOGIN_SUCCESS	users	10000000-0000-0000-0000-000000000001	\N	\N	127.0.0.1	2026-12-01 14:55:50.326064+05
7ed3b00e-a1e9-403b-8802-17a83f1294b6	10000000-0000-0000-0000-000000000005	LOGIN_SUCCESS	users	10000000-0000-0000-0000-000000000005	\N	\N	127.0.0.1	2026-12-01 14:55:50.362557+05
ca31222a-7655-4079-a1f5-9b8cfccb7228	20000000-0000-0000-0000-000000000010	LOGIN_SUCCESS	users	20000000-0000-0000-0000-000000000010	\N	\N	127.0.0.1	2026-12-01 14:55:50.394425+05
7bcb3b6b-d27e-4062-a4f3-18a4ad20ae71	10000000-0000-0000-0000-000000000002	CREATE_BLOOD_REQUEST	blood_requests	9ec79790-76dd-4e3f-a0e1-3dd3911ea1e4	\N	{"urgency": "urgent", "pool_scope": "local_city", "blood_group": "A+", "required_by": "2026-12-01T17:55:50.532Z", "units_needed": 2, "matched_donors_count": 3}	127.0.0.1	2026-12-01 14:55:50.539608+05
cd28fb06-3ae7-493f-92df-e3c4cb93a334	10000000-0000-0000-0000-000000000002	CREATE_BLOOD_REQUEST	blood_requests	d9fdc641-306f-44b3-88b1-cba53fea071d	\N	{"urgency": "critical", "pool_scope": "widened_all_cities", "blood_group": "O-", "required_by": "2026-12-01T11:55:50.595Z", "units_needed": 1, "matched_donors_count": 1}	127.0.0.1	2026-12-01 14:55:50.602618+05
73c40967-e70d-430f-99b4-0fbbdce5a501	10000000-0000-0000-0000-000000000002	CREATE_BLOOD_REQUEST	blood_requests	963c1047-c892-47db-a14d-4f0e91f7b80d	\N	{"urgency": "critical", "pool_scope": "widened_all_cities", "blood_group": "O-", "required_by": "2026-12-01T11:55:50.617Z", "units_needed": 1, "matched_donors_count": 1}	127.0.0.1	2026-12-01 14:55:50.626436+05
08ccdd00-7009-4254-9544-91f960bd500a	10000000-0000-0000-0000-000000000002	CREATE_BLOOD_REQUEST	blood_requests	7b2877d0-6519-491a-b50d-3a907ea6d8a1	\N	{"urgency": "critical", "pool_scope": "widened_all_cities", "blood_group": "O-", "required_by": "2026-12-01T11:55:50.637Z", "units_needed": 1, "matched_donors_count": 1}	127.0.0.1	2026-12-01 14:55:50.647669+05
5f0a5fb8-e163-4b52-99cc-65e773ad16fd	10000000-0000-0000-0000-000000000002	CREATE_BLOOD_REQUEST	blood_requests	7a8a5586-3d41-42f6-bc62-37459d4075d6	\N	{"urgency": "normal", "pool_scope": "local_city", "blood_group": "A+", "required_by": "2026-12-01T21:55:50.796Z", "units_needed": 1, "matched_donors_count": 3}	127.0.0.1	2026-12-01 14:55:50.803103+05
594059a7-d75b-4117-8958-ca9df1fd7a05	10000000-0000-0000-0000-000000000002	STATUS_CHANGE	blood_requests	7a8a5586-3d41-42f6-bc62-37459d4075d6	{"status": "open", "units_fulfilled": 0}	{"status": "fulfilled", "units_fulfilled": 1}	\N	2026-12-01 14:55:50.843803+05
47388765-9446-418e-9b37-3ac62451c4ef	20000000-0000-0000-0000-000000000010	ACCEPT_MATCH	request_matches	b1f19fe9-4c4e-46c5-ad0c-3437c1f4142f	{"request_id": "7a8a5586-3d41-42f6-bc62-37459d4075d6", "match_status": "notified", "request_status": "open", "units_fulfilled": 0}	{"request_id": "7a8a5586-3d41-42f6-bc62-37459d4075d6", "match_status": "accepted", "request_status": "fulfilled", "units_fulfilled": 1, "closed_remaining_notified_count": 2}	127.0.0.1	2026-12-01 14:55:50.843803+05
5a8d0b83-bd58-40ad-a8ad-ca9368f4ad93	20000000-0000-0000-0000-000000000010	REQUEST_FULFILLED	blood_requests	7a8a5586-3d41-42f6-bc62-37459d4075d6	{"status": "open", "units_fulfilled": 0}	{"status": "fulfilled", "units_fulfilled": 1, "closed_remaining_notified_count": 2}	127.0.0.1	2026-12-01 14:55:50.843803+05
0d0894ae-8f8a-4cb7-8da2-1eb8f3c1bcc2	10000000-0000-0000-0000-000000000002	CONTACT_REVEALED	request_matches	b1f19fe9-4c4e-46c5-ad0c-3437c1f4142f	\N	{"donor_id": "20000000-0000-0000-0000-000000000010", "request_id": "7a8a5586-3d41-42f6-bc62-37459d4075d6", "hospital_id": "10000000-0000-0000-0000-000000000002", "revealed_to_hospital": true}	127.0.0.1	2026-12-01 14:55:50.87385+05
a451862f-d5d6-47df-8efa-8e34d0392895	10000000-0000-0000-0000-000000000002	CREATE_BLOOD_REQUEST	blood_requests	28ad1fae-9680-46a4-8071-a1552a2a0555	\N	{"urgency": "normal", "pool_scope": "local_city", "blood_group": "B+", "required_by": "2026-12-01T19:55:50.881Z", "units_needed": 1, "matched_donors_count": 2}	127.0.0.1	2026-12-01 14:55:50.887315+05
870fa8de-d18f-4369-8c17-dfc0eb77fd4a	10000000-0000-0000-0000-000000000002	STATUS_CHANGE	blood_requests	28ad1fae-9680-46a4-8071-a1552a2a0555	{"status": "open", "units_fulfilled": 1}	{"status": "fulfilled", "units_fulfilled": 1}	\N	2026-12-01 14:55:50.92011+05
b1f5b7fa-19ab-4daf-a82c-c2c48fe14f13	20000000-0000-0000-0000-000000000005	LOGIN_SUCCESS	users	20000000-0000-0000-0000-000000000005	\N	\N	198.51.100.14	2026-12-01 20:02:43.421125+05
a0835c2d-8ab5-460c-a7a5-66c0ebe20bdb	10000000-0000-0000-0000-000000000002	RECORD_DONATION	donations	81b52959-e70e-4a30-9f73-bb4ab96b6e66	\N	{"units": 1, "donor_id": "20000000-0000-0000-0000-000000000002", "match_id": "41964a85-842d-46aa-86b8-0f7ba7d9e83d", "request_id": "28ad1fae-9680-46a4-8071-a1552a2a0555", "blood_group": "B+"}	127.0.0.1	2026-12-01 14:55:50.92011+05
54aab006-f79e-425e-a701-ab0e920df052	10000000-0000-0000-0000-000000000002	CREATE_BLOOD_REQUEST	blood_requests	b6ec2b0c-ca60-4be8-8e5c-e8da262eb18c	\N	{"urgency": "normal", "pool_scope": "local_city", "blood_group": "AB+", "required_by": "2026-12-01T19:55:50.935Z", "units_needed": 1, "matched_donors_count": 5}	127.0.0.1	2026-12-01 14:55:50.941272+05
6093de59-1607-4508-a830-456e6d28e9ab	10000000-0000-0000-0000-000000000002	STATUS_CHANGE	blood_requests	b6ec2b0c-ca60-4be8-8e5c-e8da262eb18c	{"status": "open", "units_fulfilled": 0}	{"status": "closed", "units_fulfilled": 0}	\N	2026-12-01 14:55:50.987373+05
efb98914-0c3e-460f-b5e4-be8258afa233	10000000-0000-0000-0000-000000000002	CLOSE_BLOOD_REQUEST	blood_requests	b6ec2b0c-ca60-4be8-8e5c-e8da262eb18c	{"status": "open"}	{"status": "closed"}	127.0.0.1	2026-12-01 14:55:50.987373+05
05316bdb-52d9-41f7-9175-e4713201d999	10000000-0000-0000-0000-000000000002	CREATE_BLOOD_REQUEST	blood_requests	40e7c3f5-86a2-43d0-8e68-386004006918	\N	{"urgency": "normal", "pool_scope": "local_city", "blood_group": "AB+", "required_by": "2026-12-01T19:55:50.995Z", "units_needed": 1, "matched_donors_count": 5}	127.0.0.1	2026-12-01 14:55:51.002377+05
f23e6a8c-d1c9-4b09-a497-b5eca6b9742f	10000000-0000-0000-0000-000000000002	STATUS_CHANGE	blood_requests	40e7c3f5-86a2-43d0-8e68-386004006918	{"status": "open", "units_fulfilled": 0}	{"status": "cancelled", "units_fulfilled": 0}	\N	2026-12-01 14:55:51.027318+05
91bbb1b7-951b-4aaa-91a9-8a74b04e6cd3	10000000-0000-0000-0000-000000000002	CANCEL_BLOOD_REQUEST	blood_requests	40e7c3f5-86a2-43d0-8e68-386004006918	{"status": "open", "trust_score": 99}	{"reason": "Patient discharged prior to transfusion", "status": "cancelled", "trust_score": 94}	127.0.0.1	2026-12-01 14:55:51.027318+05
10e8835e-4a05-4a87-99a3-5580205fb105	10000000-0000-0000-0000-000000000002	UPDATE_INVENTORY	blood_inventory	10000000-0000-0000-0000-000000000002	\N	{"updated_items": [{"blood_group": "B+", "units_available": 17}]}	127.0.0.1	2026-12-01 14:55:51.057726+05
5340855b-9b27-4643-8d3c-8e7167a42be3	20000000-0000-0000-0000-000000000010	LOGIN_SUCCESS	users	20000000-0000-0000-0000-000000000010	\N	\N	127.0.0.1	2026-12-01 14:55:53.710649+05
e9b3ef79-dc88-4bb6-8299-6b22758c5f52	10000000-0000-0000-0000-000000000001	LOGIN_SUCCESS	users	10000000-0000-0000-0000-000000000001	\N	\N	127.0.0.1	2026-12-01 14:55:53.763114+05
001ac802-7369-4f54-8757-1b0d272371d0	20000000-0000-0000-0000-000000000010	ACCEPT_MATCH	request_matches	40000000-0000-0000-0000-000000000005	{"request_id": "30000000-0000-0000-0000-000000000002", "match_status": "notified", "request_status": "open", "units_fulfilled": 0}	{"request_id": "30000000-0000-0000-0000-000000000002", "match_status": "accepted", "request_status": "open", "units_fulfilled": 1, "closed_remaining_notified_count": 0}	127.0.0.1	2026-12-01 14:55:54.114331+05
916d3f78-f5c6-4cd0-9171-d1cd9c118ad0	20000000-0000-0000-0000-000000000001	LOGIN_SUCCESS	users	20000000-0000-0000-0000-000000000001	\N	\N	127.0.0.1	2026-12-01 14:55:54.176298+05
0e5af683-66ac-4bd6-be40-ee6ab70c36dc	20000000-0000-0000-0000-000000000001	LOGIN_SUCCESS	users	20000000-0000-0000-0000-000000000001	\N	\N	127.0.0.1	2026-12-01 14:55:54.216295+05
5b25f7f5-12e3-4f22-9d0d-65279bded170	20000000-0000-0000-0000-000000000001	ACCEPT_MATCH	request_matches	905b0904-4452-448a-a110-d4e38ae4bdb1	{"request_id": "5daf43cd-7560-4b8e-ab54-d367e6b70925", "match_status": "notified", "request_status": "open", "units_fulfilled": 0}	{"request_id": "5daf43cd-7560-4b8e-ab54-d367e6b70925", "match_status": "accepted", "request_status": "open", "units_fulfilled": 1, "closed_remaining_notified_count": 0}	10.0.0.29	2026-12-01 14:55:57.419724+05
801dae49-e240-4ee6-8d5a-602552e5ffa5	20000000-0000-0000-0000-000000000003	ACCEPT_MATCH	request_matches	fce887d8-b04c-449d-b82f-ec8fd7ec4e81	{"request_id": "5daf43cd-7560-4b8e-ab54-d367e6b70925", "match_status": "notified", "request_status": "open", "units_fulfilled": 1}	{"request_id": "5daf43cd-7560-4b8e-ab54-d367e6b70925", "match_status": "accepted", "request_status": "open", "units_fulfilled": 2, "closed_remaining_notified_count": 0}	10.0.0.29	2026-12-01 14:55:57.517587+05
56a80ddd-60ec-4db5-9037-fba6e36a49df	20000000-0000-0000-0000-000000000005	ACCEPT_MATCH	request_matches	389040cb-8315-48a8-8255-e90ac6d6ebf4	{"request_id": "5daf43cd-7560-4b8e-ab54-d367e6b70925", "match_status": "notified", "request_status": "open", "units_fulfilled": 2}	{"request_id": "5daf43cd-7560-4b8e-ab54-d367e6b70925", "match_status": "accepted", "request_status": "fulfilled", "units_fulfilled": 3, "closed_remaining_notified_count": 7}	10.0.0.29	2026-12-01 14:55:57.520694+05
61d1be5d-3d9a-46ff-a788-6c74f9241710	10000000-0000-0000-0000-000000000001	LOGIN_SUCCESS	users	10000000-0000-0000-0000-000000000001	\N	\N	127.0.0.1	2026-12-01 14:55:57.977427+05
a87fb9cc-b4a0-4ef3-93f0-256a82f81c08	20000000-0000-0000-0000-000000000001	LOGIN_SUCCESS	users	20000000-0000-0000-0000-000000000001	\N	\N	127.0.0.1	2026-12-01 14:55:58.022034+05
012b189b-8121-494f-8bf0-f4973cb9cdb1	20000000-0000-0000-0000-000000000001	ACCEPT_MATCH	request_matches	d7854fb8-2c1f-4250-a532-2895035e8bab	{"request_id": "778779a0-c40e-4abe-bbe4-492d98d77062", "match_status": "notified", "request_status": "open", "units_fulfilled": 0}	{"request_id": "778779a0-c40e-4abe-bbe4-492d98d77062", "match_status": "accepted", "request_status": "fulfilled", "units_fulfilled": 1, "closed_remaining_notified_count": 0}	127.0.0.1	2026-12-01 14:55:58.065089+05
99f698e2-3269-45a6-9dff-23b1816fb2bd	10000000-0000-0000-0000-000000000001	CONTACT_REVEALED	request_matches	d7854fb8-2c1f-4250-a532-2895035e8bab	\N	{"donor_id": "20000000-0000-0000-0000-000000000001", "request_id": "778779a0-c40e-4abe-bbe4-492d98d77062", "hospital_id": "10000000-0000-0000-0000-000000000001", "revealed_to_hospital": true}	127.0.0.1	2026-12-01 14:55:58.090081+05
ee7499c4-17e9-4994-aa83-39e19588fe93	10000000-0000-0000-0000-000000000001	STATUS_CHANGE	blood_requests	30000000-0000-0000-0000-000000000003	{"status": "open", "units_fulfilled": 0}	{"status": "expired", "units_fulfilled": 0}	\N	2026-12-01 14:56:02.99818+05
c92797ad-aecb-4117-8d4b-f3b01f2042bc	10000000-0000-0000-0000-000000000002	STATUS_CHANGE	blood_requests	30000000-0000-0000-0000-000000000006	{"status": "open", "units_fulfilled": 0}	{"status": "expired", "units_fulfilled": 0}	\N	2026-12-01 14:56:02.99818+05
22b7c0d9-d6fe-41a8-b0b6-02f03dee3867	10000000-0000-0000-0000-000000000003	STATUS_CHANGE	blood_requests	30000000-0000-0000-0000-000000000009	{"status": "open", "units_fulfilled": 0}	{"status": "expired", "units_fulfilled": 0}	\N	2026-12-01 14:56:02.99818+05
c9d10402-c79d-47b6-9067-2ac41550ce77	10000000-0000-0000-0000-000000000004	STATUS_CHANGE	blood_requests	30000000-0000-0000-0000-000000000014	{"status": "open", "units_fulfilled": 0}	{"status": "expired", "units_fulfilled": 0}	\N	2026-12-01 14:56:02.99818+05
7f631556-49e3-4bc1-85f3-9706907ad911	10000000-0000-0000-0000-000000000004	STATUS_CHANGE	blood_requests	30000000-0000-0000-0000-000000000015	{"status": "open", "units_fulfilled": 0}	{"status": "expired", "units_fulfilled": 0}	\N	2026-12-01 14:56:02.99818+05
b109842c-8a03-4251-87e5-54aade1bca61	10000000-0000-0000-0000-000000000005	STATUS_CHANGE	blood_requests	30000000-0000-0000-0000-000000000018	{"status": "open", "units_fulfilled": 0}	{"status": "expired", "units_fulfilled": 0}	\N	2026-12-01 14:56:02.99818+05
6932c7de-0f6a-4ea9-b999-9fe014239ce5	\N	REQUEST_EXPIRED	blood_requests	30000000-0000-0000-0000-000000000003	{"status": "open", "required_by": "2026-11-30T21:00:00.000Z", "units_fulfilled": 0}	{"actor": "system", "status": "expired", "no_response_matches_count": 0}	system	2026-12-01 14:56:02.99818+05
00f03d71-b903-4a6e-b7e3-54b42682eac4	\N	REQUEST_EXPIRED	blood_requests	30000000-0000-0000-0000-000000000006	{"status": "open", "required_by": "2026-12-01T07:00:00.000Z", "units_fulfilled": 0}	{"actor": "system", "status": "expired", "no_response_matches_count": 0}	system	2026-12-01 14:56:02.99818+05
747e7192-5123-43b9-be6b-4afb93a592f0	\N	REQUEST_EXPIRED	blood_requests	30000000-0000-0000-0000-000000000009	{"status": "open", "required_by": "2026-11-30T20:00:00.000Z", "units_fulfilled": 0}	{"actor": "system", "status": "expired", "no_response_matches_count": 0}	system	2026-12-01 14:56:02.99818+05
a03dab7a-1c11-4740-9df4-2e2eb23739d3	\N	REQUEST_EXPIRED	blood_requests	30000000-0000-0000-0000-000000000014	{"status": "open", "required_by": "2026-11-30T22:00:00.000Z", "units_fulfilled": 0}	{"actor": "system", "status": "expired", "no_response_matches_count": 0}	system	2026-12-01 14:56:02.99818+05
ea13a47a-f300-4d61-9239-4ffdf429b0db	\N	REQUEST_EXPIRED	blood_requests	30000000-0000-0000-0000-000000000015	{"status": "open", "required_by": "2026-12-01T09:00:00.000Z", "units_fulfilled": 0}	{"actor": "system", "status": "expired", "no_response_matches_count": 0}	system	2026-12-01 14:56:02.99818+05
d0ebec47-cc38-4a7d-880b-28507755126a	\N	REQUEST_EXPIRED	blood_requests	30000000-0000-0000-0000-000000000018	{"status": "open", "required_by": "2026-12-01T05:00:00.000Z", "units_fulfilled": 0}	{"actor": "system", "status": "expired", "no_response_matches_count": 0}	system	2026-12-01 14:56:02.99818+05
510f2077-5ad7-4324-b0af-fb01a90ff06d	\N	MATCH_RESPONSE_TIMEOUT	blood_requests	30000000-0000-0000-0000-000000000002	\N	{"actor": "system", "window_minutes": 120, "timed_out_matches_count": 1}	system	2026-12-01 14:56:02.99818+05
714995f6-b91e-45ac-a027-72969a52fd61	\N	NOTIFY_NEXT_BATCH	blood_requests	30000000-0000-0000-0000-000000000002	\N	{"actor": "system", "pool_scope": "local_city", "newly_notified_count": 0, "marked_no_response_count": 0}	system	2026-12-01 14:56:02.99818+05
c258f58d-b335-432a-ad15-aa4c8a6174d5	20000000-0000-0000-0000-000000000010	LOGIN_SUCCESS	users	20000000-0000-0000-0000-000000000010	\N	\N	127.0.0.1	2026-12-01 14:56:03.394639+05
7657e4d1-64c2-49ae-a0c8-5f6095acd41d	10000000-0000-0000-0000-000000000001	STATUS_CHANGE	blood_requests	30000000-0000-0000-0000-000000000003	{"status": "expired", "units_fulfilled": 0}	{"status": "open", "units_fulfilled": 0}	\N	2026-12-01 14:56:03.454481+05
3578973c-4b8f-4f1d-9e07-0047f6f79a0b	10000000-0000-0000-0000-000000000002	STATUS_CHANGE	blood_requests	30000000-0000-0000-0000-000000000006	{"status": "expired", "units_fulfilled": 0}	{"status": "open", "units_fulfilled": 0}	\N	2026-12-01 14:56:03.455708+05
c37178ee-46a9-47ee-876d-d9780e83d30d	10000000-0000-0000-0000-000000000003	STATUS_CHANGE	blood_requests	30000000-0000-0000-0000-000000000009	{"status": "expired", "units_fulfilled": 0}	{"status": "open", "units_fulfilled": 0}	\N	2026-12-01 14:56:03.460846+05
dc24a859-6ffd-4e2b-a2bd-25c83652acbf	10000000-0000-0000-0000-000000000004	STATUS_CHANGE	blood_requests	30000000-0000-0000-0000-000000000014	{"status": "expired", "units_fulfilled": 0}	{"status": "open", "units_fulfilled": 0}	\N	2026-12-01 14:56:03.46358+05
13c8b879-acb3-40ee-ae32-67048a8940a8	10000000-0000-0000-0000-000000000004	STATUS_CHANGE	blood_requests	30000000-0000-0000-0000-000000000015	{"status": "expired", "units_fulfilled": 0}	{"status": "open", "units_fulfilled": 0}	\N	2026-12-01 14:56:03.464857+05
ccb7762e-0311-4e92-ae2c-4c592e0d4660	10000000-0000-0000-0000-000000000005	STATUS_CHANGE	blood_requests	30000000-0000-0000-0000-000000000018	{"status": "expired", "units_fulfilled": 0}	{"status": "open", "units_fulfilled": 0}	\N	2026-12-01 14:56:03.46626+05
91828518-a4d4-4603-89d3-18ab1dc6d9f3	10000000-0000-0000-0000-000000000001	STATUS_CHANGE	blood_requests	47d71d49-b5a5-4082-ba89-0f44b807e71e	{"status": "open", "units_fulfilled": 1}	{"status": "fulfilled", "units_fulfilled": 1}	\N	2026-12-01 14:56:04.80131+05
9f1564b2-356d-448d-b95d-6bbf804c03e6	10000000-0000-0000-0000-000000000002	STATUS_CHANGE	blood_requests	ddf973a9-1bea-45bb-afa6-c1aa1b781dc6	{"status": "open", "units_fulfilled": 0}	{"status": "cancelled", "units_fulfilled": 0}	\N	2026-12-01 14:56:04.819614+05
435a9df5-9723-4126-bf4b-44ded8ddf56d	10000000-0000-0000-0000-000000000001	LOGIN_SUCCESS	users	10000000-0000-0000-0000-000000000001	\N	\N	198.51.100.11	2026-12-01 15:10:18.506273+05
267ae591-088b-4683-a875-59618735ffed	10000000-0000-0000-0000-000000000002	LOGIN_SUCCESS	users	10000000-0000-0000-0000-000000000002	\N	\N	198.51.100.12	2026-12-01 15:10:18.590009+05
25c9da37-ab89-4cf9-95b5-e83d2abfd46a	20000000-0000-0000-0000-000000000001	LOGIN_SUCCESS	users	20000000-0000-0000-0000-000000000001	\N	\N	198.51.100.13	2026-12-01 15:10:18.63078+05
871a2c4e-0835-48cb-b85c-b6090bf1058a	20000000-0000-0000-0000-000000000005	LOGIN_SUCCESS	users	20000000-0000-0000-0000-000000000005	\N	\N	198.51.100.14	2026-12-01 15:10:18.691037+05
6e673fea-4f2e-4d3b-9669-60608347402b	10000000-0000-0000-0000-000000000001	APPEND_ONLY_IMMUTABILITY_TEST	audit_logs	10000000-0000-0000-0000-000000000001	\N	{"verified": true}	198.51.100.99	2026-12-01 15:10:18.70756+05
abf2b4ff-2490-4b8c-95e6-478dbf9ff07f	20000000-0000-0000-0000-000000000005	DECLINE_MATCH	request_matches	c035b082-1e5b-48be-a418-b971351aa197	{"status": "notified", "request_id": "87e0e65d-b51e-4eca-bd60-dd2ec068b074"}	{"status": "declined", "request_id": "87e0e65d-b51e-4eca-bd60-dd2ec068b074", "decline_reason": "Out of station"}	198.51.100.55	2026-12-01 15:10:18.823437+05
240b969f-ba50-47e4-872d-82b82efb4bf4	10000000-0000-0000-0000-000000000001	LOGIN_SUCCESS	users	10000000-0000-0000-0000-000000000001	\N	\N	198.51.100.11	2026-12-01 15:11:07.740314+05
90756a41-3800-4103-9745-e13d3f2abfbe	10000000-0000-0000-0000-000000000002	LOGIN_SUCCESS	users	10000000-0000-0000-0000-000000000002	\N	\N	198.51.100.12	2026-12-01 15:11:07.788398+05
9cb788fc-31f0-4b06-a74e-6d78fd6f0935	20000000-0000-0000-0000-000000000001	LOGIN_SUCCESS	users	20000000-0000-0000-0000-000000000001	\N	\N	198.51.100.13	2026-12-01 15:11:07.821772+05
7a2296f2-d3b3-4872-b7c9-cb730c3ed14c	20000000-0000-0000-0000-000000000005	LOGIN_SUCCESS	users	20000000-0000-0000-0000-000000000005	\N	\N	198.51.100.14	2026-12-01 15:11:07.860721+05
b0ff5ed3-efec-44c2-9ab2-848ecffbeed4	10000000-0000-0000-0000-000000000001	APPEND_ONLY_IMMUTABILITY_TEST	audit_logs	10000000-0000-0000-0000-000000000001	\N	{"verified": true}	198.51.100.99	2026-12-01 15:11:07.875313+05
428a9d8d-5e3d-4b12-adc3-12a8240e1aac	10000000-0000-0000-0000-000000000001	STATUS_CHANGE	blood_requests	7e305ea2-78a0-4959-80be-6c8929b24200	{"status": "open", "units_fulfilled": 0}	{"status": "fulfilled", "units_fulfilled": 1}	\N	2026-12-01 15:11:08.153154+05
e724a4ee-4676-4995-a6ef-328c25ef0e7a	20000000-0000-0000-0000-000000000001	ACCEPT_MATCH	request_matches	da9829ec-0e4c-43be-ae41-8d2b19408d02	{"request_id": "7e305ea2-78a0-4959-80be-6c8929b24200", "match_status": "notified", "request_status": "open", "units_fulfilled": 0}	{"request_id": "7e305ea2-78a0-4959-80be-6c8929b24200", "match_status": "accepted", "request_status": "fulfilled", "units_fulfilled": 1, "closed_remaining_notified_count": 0}	203.0.113.73	2026-12-01 15:11:08.153154+05
7ee57fdf-25ff-4076-9ef1-ce2f816b5e1f	20000000-0000-0000-0000-000000000001	REQUEST_FULFILLED	blood_requests	7e305ea2-78a0-4959-80be-6c8929b24200	{"status": "open", "units_fulfilled": 0}	{"status": "fulfilled", "units_fulfilled": 1, "closed_remaining_notified_count": 0}	203.0.113.73	2026-12-01 15:11:08.153154+05
8b1b8eb0-b891-41bc-ae20-24e61d967096	10000000-0000-0000-0000-000000000001	CONTACT_REVEALED	request_matches	da9829ec-0e4c-43be-ae41-8d2b19408d02	\N	{"donor_id": "20000000-0000-0000-0000-000000000001", "request_id": "7e305ea2-78a0-4959-80be-6c8929b24200", "hospital_id": "10000000-0000-0000-0000-000000000001", "revealed_to_hospital": true}	203.0.113.77	2026-12-01 15:11:08.196828+05
9cddabed-e67c-43bf-99eb-3856404a1e3d	20000000-0000-0000-0000-000000000005	DECLINE_MATCH	request_matches	5948d31a-7e92-4d12-be10-1ebb12b40904	{"status": "notified", "request_id": "cb154339-256a-4960-811b-216a8c302eb6"}	{"status": "declined", "request_id": "cb154339-256a-4960-811b-216a8c302eb6", "decline_reason": "Out of station"}	198.51.100.55	2026-12-01 15:11:08.216106+05
311608fd-373f-4e71-b415-131825019056	\N	LOGIN_FAILURE	users	\N	\N	{"email": "nonexistent.user.999@donornexa.pk", "reason": "user_not_found"}	127.0.0.1	2026-12-01 15:11:27.104069+05
dc0c736c-9fc8-4aa9-a15b-72a38c702034	00000000-0000-0000-0000-000000000001	LOGIN_FAILURE	users	\N	\N	{"email": "admin@donornexa.pk", "reason": "bad_password"}	127.0.0.1	2026-12-01 15:11:27.136103+05
3a27671a-c40d-4ad0-bee0-e48314b61dac	20000000-0000-0000-0000-000000000031	LOGIN_BLOCKED	users	20000000-0000-0000-0000-000000000031	\N	\N	127.0.0.1	2026-12-01 15:11:27.158046+05
68d2a19e-8c96-4a45-add5-5f10d9c42d07	00000000-0000-0000-0000-000000000001	LOGIN_SUCCESS	users	00000000-0000-0000-0000-000000000001	\N	\N	127.0.0.1	2026-12-01 15:11:27.182161+05
4084c69d-182a-4365-b850-09854fc2bf86	00000000-0000-0000-0000-000000000001	LOGOUT	users	00000000-0000-0000-0000-000000000001	\N	\N	127.0.0.1	2026-12-01 15:11:27.236599+05
4c7f9e89-c4ae-4408-a1c1-f5c7ebddbb3f	20000000-0000-0000-0000-000000000010	LOGIN_SUCCESS	users	20000000-0000-0000-0000-000000000010	\N	\N	127.0.0.1	2026-12-01 15:11:29.980861+05
51971397-9aeb-4471-919c-3109127900ef	10000000-0000-0000-0000-000000000001	LOGIN_SUCCESS	users	10000000-0000-0000-0000-000000000001	\N	\N	127.0.0.1	2026-12-01 15:11:30.035144+05
9f88276a-e713-4e67-9a6b-6a5858f7369b	20000000-0000-0000-0000-000000000010	DECLINE_MATCH	request_matches	40000000-0000-0000-0000-000000000005	{"status": "notified", "request_id": "30000000-0000-0000-0000-000000000002"}	{"status": "declined", "request_id": "30000000-0000-0000-0000-000000000002", "decline_reason": "Traveling outside Karachi for 3 days"}	127.0.0.1	2026-12-01 15:11:30.402402+05
cda0a8bd-3826-4864-97ae-61af7564a0e9	20000000-0000-0000-0000-000000000010	ACCEPT_MATCH	request_matches	40000000-0000-0000-0000-000000000005	{"request_id": "30000000-0000-0000-0000-000000000002", "match_status": "notified", "request_status": "open", "units_fulfilled": 0}	{"request_id": "30000000-0000-0000-0000-000000000002", "match_status": "accepted", "request_status": "open", "units_fulfilled": 1, "closed_remaining_notified_count": 0}	127.0.0.1	2026-12-01 15:11:30.417631+05
465fe557-367b-4015-957d-911312044959	20000000-0000-0000-0000-000000000001	LOGIN_SUCCESS	users	20000000-0000-0000-0000-000000000001	\N	\N	127.0.0.1	2026-12-01 15:11:30.473406+05
61da80d6-2ada-4aaf-a8f4-847d7ed46626	20000000-0000-0000-0000-000000000001	LOGIN_SUCCESS	users	20000000-0000-0000-0000-000000000001	\N	\N	127.0.0.1	2026-12-01 15:11:30.519506+05
5b0c18b2-2b4e-41d4-aedf-0470511ce411	10000000-0000-0000-0000-000000000002	LOGIN_SUCCESS	users	10000000-0000-0000-0000-000000000002	\N	\N	127.0.0.1	2026-12-01 15:11:33.416219+05
d23548ee-427c-48fa-9888-fd5d31a0d4c6	10000000-0000-0000-0000-000000000001	LOGIN_SUCCESS	users	10000000-0000-0000-0000-000000000001	\N	\N	127.0.0.1	2026-12-01 15:11:33.475614+05
edfcd272-c740-4de5-bb3c-0ea6d7604dea	10000000-0000-0000-0000-000000000005	LOGIN_SUCCESS	users	10000000-0000-0000-0000-000000000005	\N	\N	127.0.0.1	2026-12-01 15:11:33.506346+05
deedaeae-eac5-4936-a29e-8bf3d56b20ba	20000000-0000-0000-0000-000000000010	LOGIN_SUCCESS	users	20000000-0000-0000-0000-000000000010	\N	\N	127.0.0.1	2026-12-01 15:11:33.541074+05
f94e6354-e184-49f9-a1a5-64dfc5e4135f	10000000-0000-0000-0000-000000000002	CREATE_BLOOD_REQUEST	blood_requests	8281c487-3c47-43fc-bee7-4cf9a18500f9	\N	{"urgency": "urgent", "pool_scope": "local_city", "blood_group": "A+", "required_by": "2026-12-01T18:11:33.687Z", "units_needed": 2, "matched_donors_count": 3}	127.0.0.1	2026-12-01 15:11:33.696186+05
cdb14b1b-a69e-4105-95d1-ddbe2be8228a	10000000-0000-0000-0000-000000000002	CREATE_BLOOD_REQUEST	blood_requests	3de9ebe9-e52e-4947-8ce6-08f376f89faa	\N	{"urgency": "critical", "pool_scope": "widened_all_cities", "blood_group": "O-", "required_by": "2026-12-01T12:11:33.742Z", "units_needed": 1, "matched_donors_count": 1}	127.0.0.1	2026-12-01 15:11:33.77601+05
8fad7bf7-86c9-444e-a9e4-54d0c754c2f0	10000000-0000-0000-0000-000000000002	CREATE_BLOOD_REQUEST	blood_requests	c0a98c84-cb79-4ce5-a5f7-6e6459185993	\N	{"urgency": "critical", "pool_scope": "widened_all_cities", "blood_group": "O-", "required_by": "2026-12-01T12:11:33.790Z", "units_needed": 1, "matched_donors_count": 1}	127.0.0.1	2026-12-01 15:11:33.80153+05
42a5663e-42f3-4010-aedd-745740b930db	10000000-0000-0000-0000-000000000002	CREATE_BLOOD_REQUEST	blood_requests	a92ee649-bcd9-42ae-9812-7ecc4ac03d6e	\N	{"urgency": "critical", "pool_scope": "widened_all_cities", "blood_group": "O-", "required_by": "2026-12-01T12:11:33.817Z", "units_needed": 1, "matched_donors_count": 1}	127.0.0.1	2026-12-01 15:11:33.824427+05
3822662f-ef66-4816-abd7-68a182912f68	10000000-0000-0000-0000-000000000002	CREATE_BLOOD_REQUEST	blood_requests	3abd9482-bf5d-4cfc-9257-119c5b456765	\N	{"urgency": "normal", "pool_scope": "local_city", "blood_group": "A+", "required_by": "2026-12-01T22:11:33.986Z", "units_needed": 1, "matched_donors_count": 3}	127.0.0.1	2026-12-01 15:11:33.995291+05
727a3f0c-8fba-4505-9f4f-4e57e3993620	10000000-0000-0000-0000-000000000002	STATUS_CHANGE	blood_requests	3abd9482-bf5d-4cfc-9257-119c5b456765	{"status": "open", "units_fulfilled": 0}	{"status": "fulfilled", "units_fulfilled": 1}	\N	2026-12-01 15:11:34.041722+05
b7ddc3f5-f353-4656-a7a7-892ff2deec0b	20000000-0000-0000-0000-000000000010	ACCEPT_MATCH	request_matches	a48d263d-00c7-4e5f-b1a5-dc3f29c4b937	{"request_id": "3abd9482-bf5d-4cfc-9257-119c5b456765", "match_status": "notified", "request_status": "open", "units_fulfilled": 0}	{"request_id": "3abd9482-bf5d-4cfc-9257-119c5b456765", "match_status": "accepted", "request_status": "fulfilled", "units_fulfilled": 1, "closed_remaining_notified_count": 2}	127.0.0.1	2026-12-01 15:11:34.041722+05
ef509254-4de1-4558-a00e-f848a88e7118	20000000-0000-0000-0000-000000000010	REQUEST_FULFILLED	blood_requests	3abd9482-bf5d-4cfc-9257-119c5b456765	{"status": "open", "units_fulfilled": 0}	{"status": "fulfilled", "units_fulfilled": 1, "closed_remaining_notified_count": 2}	127.0.0.1	2026-12-01 15:11:34.041722+05
ef3c3ecc-af5f-4e24-a9ab-bd574e43cc78	10000000-0000-0000-0000-000000000002	CONTACT_REVEALED	request_matches	a48d263d-00c7-4e5f-b1a5-dc3f29c4b937	\N	{"donor_id": "20000000-0000-0000-0000-000000000010", "request_id": "3abd9482-bf5d-4cfc-9257-119c5b456765", "hospital_id": "10000000-0000-0000-0000-000000000002", "revealed_to_hospital": true}	127.0.0.1	2026-12-01 15:11:34.081049+05
647f6643-0296-426a-ad79-246ee4cb7a4b	10000000-0000-0000-0000-000000000002	CREATE_BLOOD_REQUEST	blood_requests	2d91f09b-6a52-4fdb-9cbd-ef0a93224eb2	\N	{"urgency": "normal", "pool_scope": "local_city", "blood_group": "B+", "required_by": "2026-12-01T20:11:34.085Z", "units_needed": 1, "matched_donors_count": 2}	127.0.0.1	2026-12-01 15:11:34.091552+05
81c0b00c-a21c-432e-998f-59c0b45db142	10000000-0000-0000-0000-000000000002	STATUS_CHANGE	blood_requests	2d91f09b-6a52-4fdb-9cbd-ef0a93224eb2	{"status": "open", "units_fulfilled": 1}	{"status": "fulfilled", "units_fulfilled": 1}	\N	2026-12-01 15:11:34.131956+05
5202ec10-a5c8-44da-ab49-9d23acb894ef	10000000-0000-0000-0000-000000000002	RECORD_DONATION	donations	3362eddb-6129-4007-871b-a74847071a16	\N	{"units": 1, "donor_id": "20000000-0000-0000-0000-000000000002", "match_id": "75c837bd-cbbe-489b-a03c-9db4c29bc7dd", "request_id": "2d91f09b-6a52-4fdb-9cbd-ef0a93224eb2", "blood_group": "B+"}	127.0.0.1	2026-12-01 15:11:34.131956+05
787c9fee-9c13-4e54-8b69-8409f3a229b0	10000000-0000-0000-0000-000000000002	CREATE_BLOOD_REQUEST	blood_requests	f50f267a-ade8-46b5-a89f-e86539fdb7b5	\N	{"urgency": "normal", "pool_scope": "local_city", "blood_group": "AB+", "required_by": "2026-12-01T20:11:34.149Z", "units_needed": 1, "matched_donors_count": 5}	127.0.0.1	2026-12-01 15:11:34.155066+05
82470805-a434-4706-9338-38477de80d45	10000000-0000-0000-0000-000000000002	STATUS_CHANGE	blood_requests	f50f267a-ade8-46b5-a89f-e86539fdb7b5	{"status": "open", "units_fulfilled": 0}	{"status": "closed", "units_fulfilled": 0}	\N	2026-12-01 15:11:34.198824+05
277c7c62-7553-4389-ba36-4c80ad2a4f45	10000000-0000-0000-0000-000000000002	CLOSE_BLOOD_REQUEST	blood_requests	f50f267a-ade8-46b5-a89f-e86539fdb7b5	{"status": "open"}	{"status": "closed"}	127.0.0.1	2026-12-01 15:11:34.198824+05
3ca49b45-2d77-4a2c-a021-d383089c0b3f	10000000-0000-0000-0000-000000000002	CREATE_BLOOD_REQUEST	blood_requests	8714d77f-d05f-40cb-b0dc-42acc50ec1d2	\N	{"urgency": "normal", "pool_scope": "local_city", "blood_group": "AB+", "required_by": "2026-12-01T20:11:34.203Z", "units_needed": 1, "matched_donors_count": 5}	127.0.0.1	2026-12-01 15:11:34.209516+05
9a9b67c8-f991-41de-b710-777784435037	10000000-0000-0000-0000-000000000002	STATUS_CHANGE	blood_requests	8714d77f-d05f-40cb-b0dc-42acc50ec1d2	{"status": "open", "units_fulfilled": 0}	{"status": "cancelled", "units_fulfilled": 0}	\N	2026-12-01 15:11:34.23317+05
cef76fe9-a8eb-473d-851e-49075be4e159	10000000-0000-0000-0000-000000000002	CANCEL_BLOOD_REQUEST	blood_requests	8714d77f-d05f-40cb-b0dc-42acc50ec1d2	{"status": "open", "trust_score": 99}	{"reason": "Patient discharged prior to transfusion", "status": "cancelled", "trust_score": 94}	127.0.0.1	2026-12-01 15:11:34.23317+05
700d7b3e-f257-4bb8-9311-be928c3afffc	10000000-0000-0000-0000-000000000002	UPDATE_INVENTORY	blood_inventory	10000000-0000-0000-0000-000000000002	\N	{"updated_items": [{"blood_group": "B+", "units_available": 17}]}	127.0.0.1	2026-12-01 15:11:34.26766+05
3d8c542f-06db-424f-bcc5-34f5ef88c52f	20000000-0000-0000-0000-000000000001	ACCEPT_MATCH	request_matches	c6a91425-fea2-4909-b7bf-cd60dfab92c6	{"request_id": "6f9d8475-28c6-4d6f-a97f-c5d05f670e9b", "match_status": "notified", "request_status": "open", "units_fulfilled": 0}	{"request_id": "6f9d8475-28c6-4d6f-a97f-c5d05f670e9b", "match_status": "accepted", "request_status": "open", "units_fulfilled": 1, "closed_remaining_notified_count": 0}	10.0.0.29	2026-12-01 15:11:36.707406+05
32e04b7d-9b9b-406c-b1cd-2fdd72cf637a	20000000-0000-0000-0000-000000000002	ACCEPT_MATCH	request_matches	8af1f5c8-7a4b-4278-b12a-bf12b1c1b268	{"request_id": "6f9d8475-28c6-4d6f-a97f-c5d05f670e9b", "match_status": "notified", "request_status": "open", "units_fulfilled": 1}	{"request_id": "6f9d8475-28c6-4d6f-a97f-c5d05f670e9b", "match_status": "accepted", "request_status": "open", "units_fulfilled": 2, "closed_remaining_notified_count": 0}	10.0.0.29	2026-12-01 15:11:36.821498+05
776ada81-8a9b-4271-a870-d8948c5e723b	10000000-0000-0000-0000-000000000001	STATUS_CHANGE	blood_requests	6f9d8475-28c6-4d6f-a97f-c5d05f670e9b	{"status": "open", "units_fulfilled": 2}	{"status": "fulfilled", "units_fulfilled": 3}	\N	2026-12-01 15:11:36.921051+05
2d872f5c-3716-41d5-be22-af409b441348	20000000-0000-0000-0000-000000000007	ACCEPT_MATCH	request_matches	9deca1f9-5620-4965-a58e-354c5747c8a1	{"request_id": "6f9d8475-28c6-4d6f-a97f-c5d05f670e9b", "match_status": "notified", "request_status": "open", "units_fulfilled": 2}	{"request_id": "6f9d8475-28c6-4d6f-a97f-c5d05f670e9b", "match_status": "accepted", "request_status": "fulfilled", "units_fulfilled": 3, "closed_remaining_notified_count": 7}	10.0.0.29	2026-12-01 15:11:36.921051+05
319983b2-7502-40ec-8b60-1a5166167bbc	20000000-0000-0000-0000-000000000007	REQUEST_FULFILLED	blood_requests	6f9d8475-28c6-4d6f-a97f-c5d05f670e9b	{"status": "open", "units_fulfilled": 2}	{"status": "fulfilled", "units_fulfilled": 3, "closed_remaining_notified_count": 7}	10.0.0.29	2026-12-01 15:11:36.921051+05
12be6ceb-6a41-4c69-af3d-1a8aa17caa94	10000000-0000-0000-0000-000000000001	LOGIN_SUCCESS	users	10000000-0000-0000-0000-000000000001	\N	\N	127.0.0.1	2026-12-01 15:11:37.377116+05
e1ef09b5-8487-4e95-8b1e-02203b1842c6	20000000-0000-0000-0000-000000000001	LOGIN_SUCCESS	users	20000000-0000-0000-0000-000000000001	\N	\N	127.0.0.1	2026-12-01 15:11:37.410313+05
4971a043-8484-4782-98ff-250020f3244b	10000000-0000-0000-0000-000000000001	STATUS_CHANGE	blood_requests	7075d86e-ec4c-43f0-8715-19914b3a966d	{"status": "open", "units_fulfilled": 0}	{"status": "fulfilled", "units_fulfilled": 1}	\N	2026-12-01 15:11:37.447323+05
c0bf0753-ad9c-4e37-a88b-c49d1200fba1	20000000-0000-0000-0000-000000000001	ACCEPT_MATCH	request_matches	1a413bb9-727b-47aa-aab1-cd71b4e5ba87	{"request_id": "7075d86e-ec4c-43f0-8715-19914b3a966d", "match_status": "notified", "request_status": "open", "units_fulfilled": 0}	{"request_id": "7075d86e-ec4c-43f0-8715-19914b3a966d", "match_status": "accepted", "request_status": "fulfilled", "units_fulfilled": 1, "closed_remaining_notified_count": 0}	127.0.0.1	2026-12-01 15:11:37.447323+05
06dc98fd-4318-47ed-9a3e-1562d7917edc	20000000-0000-0000-0000-000000000001	REQUEST_FULFILLED	blood_requests	7075d86e-ec4c-43f0-8715-19914b3a966d	{"status": "open", "units_fulfilled": 0}	{"status": "fulfilled", "units_fulfilled": 1, "closed_remaining_notified_count": 0}	127.0.0.1	2026-12-01 15:11:37.447323+05
24f6610f-f613-4375-9c36-114cb6e3936a	10000000-0000-0000-0000-000000000001	CONTACT_REVEALED	request_matches	1a413bb9-727b-47aa-aab1-cd71b4e5ba87	\N	{"donor_id": "20000000-0000-0000-0000-000000000001", "request_id": "7075d86e-ec4c-43f0-8715-19914b3a966d", "hospital_id": "10000000-0000-0000-0000-000000000001", "revealed_to_hospital": true}	127.0.0.1	2026-12-01 15:11:37.469994+05
a7abec45-a1ff-401e-b7d0-0e7f3dbae343	00000000-0000-0000-0000-000000000001	LOGIN_SUCCESS	users	00000000-0000-0000-0000-000000000001	\N	\N	127.0.0.1	2026-12-01 15:11:41.463331+05
0aa99b87-a942-4b89-871d-8a9f4f48070f	20000000-0000-0000-0000-000000000005	LOGIN_SUCCESS	users	20000000-0000-0000-0000-000000000005	\N	\N	127.0.0.1	2026-12-01 15:11:41.507695+05
609b98a8-2652-4613-a9b1-2e41cfde5963	00000000-0000-0000-0000-000000000001	REJECT_HOSPITAL	hospitals	10000000-0000-0000-0000-000000000005	{"rejection_reason": null, "verification_status": "pending"}	{"rejection_reason": "Submitted PDF certificate scan is blurry and illegible", "verification_status": "rejected"}	127.0.0.1	2026-12-01 15:11:41.845115+05
934743ab-5c47-465a-af8a-dad62bc532b2	00000000-0000-0000-0000-000000000001	VERIFY_HOSPITAL	hospitals	10000000-0000-0000-0000-000000000005	{"rejection_reason": "Submitted PDF certificate scan is blurry and illegible", "verification_status": "rejected"}	{"rejection_reason": null, "verification_status": "verified"}	127.0.0.1	2026-12-01 15:11:41.867043+05
accf1947-0aee-4ad3-be04-bc1f49708daf	00000000-0000-0000-0000-000000000001	BLOCK_USER	users	20000000-0000-0000-0000-000000000005	{"status": "active"}	{"status": "blocked"}	127.0.0.1	2026-12-01 15:11:41.93872+05
9da35693-f629-4e82-b0be-07824c751b88	20000000-0000-0000-0000-000000000005	LOGIN_BLOCKED	users	20000000-0000-0000-0000-000000000005	\N	\N	127.0.0.1	2026-12-01 15:11:41.987444+05
9a688919-18ec-408b-9924-fe961231a16a	00000000-0000-0000-0000-000000000001	UNBLOCK_USER	users	20000000-0000-0000-0000-000000000005	{"status": "blocked"}	{"status": "active"}	127.0.0.1	2026-12-01 15:11:42.004577+05
2513ad19-dca2-4996-8507-e6d340f855b9	00000000-0000-0000-0000-000000000001	CREATE_CITY	cities	12	\N	{"id": 12, "province": "Sindh", "city_name": "Sukkur Test City"}	127.0.0.1	2026-12-01 15:11:42.018997+05
094a91ed-c1da-4125-a896-dfd7bd282f0e	00000000-0000-0000-0000-000000000001	UPDATE_CITY	cities	12	{"id": 12, "province": "Sindh", "city_name": "Sukkur Test City"}	{"id": 12, "province": "Sindh", "city_name": "Sukkur Updated"}	127.0.0.1	2026-12-01 15:11:42.036215+05
66942a74-b6ce-4836-94e7-a315ba1c9cbb	00000000-0000-0000-0000-000000000001	DELETE_CITY	cities	12	{"id": 12, "province": "Sindh", "city_name": "Sukkur Updated"}	\N	127.0.0.1	2026-12-01 15:11:42.065541+05
9859e991-9778-4491-ae4d-b1143f3081f4	00000000-0000-0000-0000-000000000001	UPDATE_SETTINGS	settings	system_config	{"top_n": "5", "cool_down_days": "90", "critical_top_n": "10", "platform_phone": "+92-21-111-366-676", "emergency_hotline": "1122", "urgent_expiry_hours": "6", "match_weight_recency": "20", "critical_expiry_hours": "2", "match_weight_same_city": "25", "max_broadcast_radius_km": "25", "match_weight_exact_group": "40", "match_weight_nearby_city": "10", "match_weight_response_rate": "15", "match_penalty_recent_decline": "10", "match_response_window_minutes": "120", "match_penalty_recent_notification_24h": "15", "critical_match_response_window_minutes": "30"}	{"top_n": 6, "cool_down_days": 95, "match_weight_exact_group": 45, "critical_match_response_window_minutes": 25}	127.0.0.1	2026-12-01 15:11:42.092359+05
11d85549-94aa-4f38-9f6b-4c90898fc05c	00000000-0000-0000-0000-000000000001	EXPORT_CSV	requests	\N	\N	{"export_type": "requests"}	127.0.0.1	2026-12-01 15:11:42.151583+05
7f085913-7a4e-420e-a5a6-a8fd29b2ea06	00000000-0000-0000-0000-000000000001	EXPORT_CSV	donors	\N	\N	{"export_type": "donors"}	127.0.0.1	2026-12-01 15:11:42.166655+05
a8e1ff5b-a9b8-4d6e-af19-116c34797cd7	00000000-0000-0000-0000-000000000001	EXPORT_CSV	hospitals	\N	\N	{"export_type": "hospitals"}	127.0.0.1	2026-12-01 15:11:42.186821+05
328c41e2-1aa9-427b-b799-62a6c426d30c	00000000-0000-0000-0000-000000000001	EXPORT_CSV	audit-logs	\N	\N	{"export_type": "audit-logs"}	127.0.0.1	2026-12-01 15:11:42.20377+05
4410a3ad-2de8-498a-94c2-2a782ef78330	10000000-0000-0000-0000-000000000001	LOGIN_SUCCESS	users	10000000-0000-0000-0000-000000000001	\N	\N	198.51.100.11	2026-12-01 15:11:45.496873+05
7600514a-9dc8-41c7-bbee-94c1bc133223	10000000-0000-0000-0000-000000000002	LOGIN_SUCCESS	users	10000000-0000-0000-0000-000000000002	\N	\N	198.51.100.12	2026-12-01 15:11:45.546972+05
53de85e8-9fb5-489e-9fdc-c429da7c6ac4	20000000-0000-0000-0000-000000000001	LOGIN_SUCCESS	users	20000000-0000-0000-0000-000000000001	\N	\N	198.51.100.13	2026-12-01 15:11:45.580443+05
cccb1840-c41a-4a1e-a022-561f85386050	20000000-0000-0000-0000-000000000005	LOGIN_SUCCESS	users	20000000-0000-0000-0000-000000000005	\N	\N	198.51.100.14	2026-12-01 15:11:45.621114+05
0f5a7c3d-f5d6-44f9-8cc7-93447b5e6c2f	10000000-0000-0000-0000-000000000001	APPEND_ONLY_IMMUTABILITY_TEST	audit_logs	10000000-0000-0000-0000-000000000001	\N	{"verified": true}	198.51.100.99	2026-12-01 15:11:45.636869+05
2284d8ec-26c0-45c9-ac04-f149422e0076	10000000-0000-0000-0000-000000000001	STATUS_CHANGE	blood_requests	28036338-1442-440d-8c5a-d17abab69226	{"status": "open", "units_fulfilled": 0}	{"status": "fulfilled", "units_fulfilled": 1}	\N	2026-12-01 15:11:46.042179+05
39a18168-e6e8-42e0-9f00-0d2268f674d4	20000000-0000-0000-0000-000000000001	ACCEPT_MATCH	request_matches	4f96c31b-a55d-444b-985c-b8fac766aae1	{"request_id": "28036338-1442-440d-8c5a-d17abab69226", "match_status": "notified", "request_status": "open", "units_fulfilled": 0}	{"request_id": "28036338-1442-440d-8c5a-d17abab69226", "match_status": "accepted", "request_status": "fulfilled", "units_fulfilled": 1, "closed_remaining_notified_count": 0}	203.0.113.73	2026-12-01 15:11:46.042179+05
c945460f-78d2-4325-9698-51ed3c5102a0	20000000-0000-0000-0000-000000000001	REQUEST_FULFILLED	blood_requests	28036338-1442-440d-8c5a-d17abab69226	{"status": "open", "units_fulfilled": 0}	{"status": "fulfilled", "units_fulfilled": 1, "closed_remaining_notified_count": 0}	203.0.113.73	2026-12-01 15:11:46.042179+05
fcd93ec1-ad98-407a-b387-800f3dc33461	10000000-0000-0000-0000-000000000001	CONTACT_REVEALED	request_matches	4f96c31b-a55d-444b-985c-b8fac766aae1	\N	{"donor_id": "20000000-0000-0000-0000-000000000001", "request_id": "28036338-1442-440d-8c5a-d17abab69226", "hospital_id": "10000000-0000-0000-0000-000000000001", "revealed_to_hospital": true}	203.0.113.77	2026-12-01 15:11:46.078729+05
605bd147-2ac8-4c22-ab96-ef75e4ad2d2f	20000000-0000-0000-0000-000000000005	DECLINE_MATCH	request_matches	176310fe-678e-4786-9082-139b83a74e55	{"status": "notified", "request_id": "f4891e5a-951d-4178-8a17-dc1fc2befc57"}	{"status": "declined", "request_id": "f4891e5a-951d-4178-8a17-dc1fc2befc57", "decline_reason": "Out of station"}	198.51.100.55	2026-12-01 15:11:46.101849+05
bc1d0206-21a6-43b6-85f2-875c5f6fbca3	10000000-0000-0000-0000-000000000001	STATUS_CHANGE	blood_requests	c40330ac-4301-496a-a5b0-e3971cfa34b7	{"status": "open", "units_fulfilled": 0}	{"status": "expired", "units_fulfilled": 0}	\N	2026-12-01 15:11:49.182775+05
c3b4b536-6438-4150-b708-b7e238f8dbad	10000000-0000-0000-0000-000000000001	STATUS_CHANGE	blood_requests	30000000-0000-0000-0000-000000000003	{"status": "open", "units_fulfilled": 0}	{"status": "expired", "units_fulfilled": 0}	\N	2026-12-01 15:11:49.182775+05
13fd7fca-2d28-42ce-8a60-3d332fa5d8f6	10000000-0000-0000-0000-000000000002	STATUS_CHANGE	blood_requests	30000000-0000-0000-0000-000000000006	{"status": "open", "units_fulfilled": 0}	{"status": "expired", "units_fulfilled": 0}	\N	2026-12-01 15:11:49.182775+05
7be5fd2f-97a6-45b6-98e7-945177dc2554	10000000-0000-0000-0000-000000000003	STATUS_CHANGE	blood_requests	30000000-0000-0000-0000-000000000009	{"status": "open", "units_fulfilled": 0}	{"status": "expired", "units_fulfilled": 0}	\N	2026-12-01 15:11:49.182775+05
f9582906-74bb-41c5-985b-1380d4353069	10000000-0000-0000-0000-000000000004	STATUS_CHANGE	blood_requests	30000000-0000-0000-0000-000000000014	{"status": "open", "units_fulfilled": 0}	{"status": "expired", "units_fulfilled": 0}	\N	2026-12-01 15:11:49.182775+05
b365b580-7591-4155-9781-d0acf839fc74	10000000-0000-0000-0000-000000000004	STATUS_CHANGE	blood_requests	30000000-0000-0000-0000-000000000015	{"status": "open", "units_fulfilled": 0}	{"status": "expired", "units_fulfilled": 0}	\N	2026-12-01 15:11:49.182775+05
4bc0c3dc-e290-4dcf-b938-4c6916f84140	10000000-0000-0000-0000-000000000001	APPEND_ONLY_IMMUTABILITY_TEST	audit_logs	10000000-0000-0000-0000-000000000001	\N	{"verified": true}	198.51.100.99	2026-12-01 20:02:43.437118+05
4382aef5-8647-4d9e-b2cf-557cf819bdc1	10000000-0000-0000-0000-000000000005	STATUS_CHANGE	blood_requests	30000000-0000-0000-0000-000000000018	{"status": "open", "units_fulfilled": 0}	{"status": "expired", "units_fulfilled": 0}	\N	2026-12-01 15:11:49.182775+05
8afd525a-c1ed-409b-9d1f-0dab8b672ff6	\N	REQUEST_EXPIRED	blood_requests	c40330ac-4301-496a-a5b0-e3971cfa34b7	{"status": "open", "required_by": "2026-12-01T09:56:49.172Z", "units_fulfilled": 0}	{"actor": "system", "status": "expired", "no_response_matches_count": 1}	system	2026-12-01 15:11:49.182775+05
e90d8c5a-883d-4b93-8cb2-a9d1552039d6	\N	REQUEST_EXPIRED	blood_requests	30000000-0000-0000-0000-000000000003	{"status": "open", "required_by": "2026-11-30T21:00:00.000Z", "units_fulfilled": 0}	{"actor": "system", "status": "expired", "no_response_matches_count": 0}	system	2026-12-01 15:11:49.182775+05
0954b636-2bc9-4511-8f80-75c4ad16778f	\N	REQUEST_EXPIRED	blood_requests	30000000-0000-0000-0000-000000000006	{"status": "open", "required_by": "2026-12-01T07:00:00.000Z", "units_fulfilled": 0}	{"actor": "system", "status": "expired", "no_response_matches_count": 0}	system	2026-12-01 15:11:49.182775+05
e98e0b98-6485-444f-82c3-4718eee89aab	\N	REQUEST_EXPIRED	blood_requests	30000000-0000-0000-0000-000000000009	{"status": "open", "required_by": "2026-11-30T20:00:00.000Z", "units_fulfilled": 0}	{"actor": "system", "status": "expired", "no_response_matches_count": 0}	system	2026-12-01 15:11:49.182775+05
eecb6aa8-abe6-4836-9da9-11543f7b5e20	\N	REQUEST_EXPIRED	blood_requests	30000000-0000-0000-0000-000000000014	{"status": "open", "required_by": "2026-11-30T22:00:00.000Z", "units_fulfilled": 0}	{"actor": "system", "status": "expired", "no_response_matches_count": 0}	system	2026-12-01 15:11:49.182775+05
6160cfdf-371d-4a5b-9b47-e74a1744012d	\N	REQUEST_EXPIRED	blood_requests	30000000-0000-0000-0000-000000000015	{"status": "open", "required_by": "2026-12-01T09:00:00.000Z", "units_fulfilled": 0}	{"actor": "system", "status": "expired", "no_response_matches_count": 0}	system	2026-12-01 15:11:49.182775+05
83b5fd1f-274b-4c20-be89-981fdbe093fd	\N	REQUEST_EXPIRED	blood_requests	30000000-0000-0000-0000-000000000018	{"status": "open", "required_by": "2026-12-01T05:00:00.000Z", "units_fulfilled": 0}	{"actor": "system", "status": "expired", "no_response_matches_count": 0}	system	2026-12-01 15:11:49.182775+05
4aa33d5f-64a5-4b6f-9258-310c0f5f18ca	\N	MATCH_RESPONSE_TIMEOUT	blood_requests	30000000-0000-0000-0000-000000000002	\N	{"actor": "system", "window_minutes": 120, "timed_out_matches_count": 1}	system	2026-12-01 15:11:49.182775+05
84b18420-3846-4ad9-8256-ffb6818c38e7	\N	NOTIFY_NEXT_BATCH	blood_requests	30000000-0000-0000-0000-000000000002	\N	{"actor": "system", "pool_scope": "local_city", "newly_notified_count": 0, "marked_no_response_count": 0}	system	2026-12-01 15:11:49.182775+05
ad8681a4-25cb-4c3a-8bf7-d2d4058f87cb	10000000-0000-0000-0000-000000000001	STATUS_CHANGE	blood_requests	a6ec55a3-f734-4f5d-a1c5-756daea35d7c	{"status": "open", "units_fulfilled": 0}	{"status": "expired", "units_fulfilled": 0}	\N	2026-12-01 15:11:49.254882+05
6719f3bb-f6a2-43e1-ab22-b182cb3f5c9c	\N	REQUEST_EXPIRED	blood_requests	a6ec55a3-f734-4f5d-a1c5-756daea35d7c	{"status": "open", "required_by": "2026-12-01T10:06:49.253Z", "units_fulfilled": 0}	{"actor": "system", "status": "expired", "no_response_matches_count": 0}	system	2026-12-01 15:11:49.254882+05
e15465ad-8b29-4813-b5b4-ae25deeabb4d	\N	MATCH_RESPONSE_TIMEOUT	blood_requests	97de7ebf-f0f9-4092-9b64-e6e3f8da8357	\N	{"actor": "system", "window_minutes": 30, "timed_out_matches_count": 1}	system	2026-12-01 15:11:49.36867+05
01ff29fb-7685-490c-b58a-bdc34c8455e7	\N	NOTIFY_NEXT_BATCH	blood_requests	97de7ebf-f0f9-4092-9b64-e6e3f8da8357	\N	{"actor": "system", "pool_scope": "widened_all_cities", "newly_notified_count": 10, "marked_no_response_count": 0}	system	2026-12-01 15:11:49.36867+05
e2eebdd3-d249-4878-a208-318a0efd1dd9	20000000-0000-0000-0000-000000000010	LOGIN_SUCCESS	users	20000000-0000-0000-0000-000000000010	\N	\N	127.0.0.1	2026-12-01 15:11:49.523696+05
929532cb-8492-43a5-8bd8-ba067240ee6e	10000000-0000-0000-0000-000000000001	STATUS_CHANGE	blood_requests	30000000-0000-0000-0000-000000000003	{"status": "expired", "units_fulfilled": 0}	{"status": "open", "units_fulfilled": 0}	\N	2026-12-01 15:11:49.585756+05
962641a5-b490-47a6-add6-7c8c61aa9279	10000000-0000-0000-0000-000000000002	STATUS_CHANGE	blood_requests	30000000-0000-0000-0000-000000000006	{"status": "expired", "units_fulfilled": 0}	{"status": "open", "units_fulfilled": 0}	\N	2026-12-01 15:11:49.586684+05
c32ccfb8-b955-4d4c-aaec-94424d25cb63	10000000-0000-0000-0000-000000000003	STATUS_CHANGE	blood_requests	30000000-0000-0000-0000-000000000009	{"status": "expired", "units_fulfilled": 0}	{"status": "open", "units_fulfilled": 0}	\N	2026-12-01 15:11:49.588374+05
3b9fce06-f30a-4f5c-b58d-84026654d128	10000000-0000-0000-0000-000000000004	STATUS_CHANGE	blood_requests	30000000-0000-0000-0000-000000000014	{"status": "expired", "units_fulfilled": 0}	{"status": "open", "units_fulfilled": 0}	\N	2026-12-01 15:11:49.5896+05
8c0d894f-1b81-4616-9b0c-df8ff19c3f6a	10000000-0000-0000-0000-000000000004	STATUS_CHANGE	blood_requests	30000000-0000-0000-0000-000000000015	{"status": "expired", "units_fulfilled": 0}	{"status": "open", "units_fulfilled": 0}	\N	2026-12-01 15:11:49.590326+05
93392b56-4871-4fcb-b588-5fc282e44e2c	10000000-0000-0000-0000-000000000005	STATUS_CHANGE	blood_requests	30000000-0000-0000-0000-000000000018	{"status": "expired", "units_fulfilled": 0}	{"status": "open", "units_fulfilled": 0}	\N	2026-12-01 15:11:49.591044+05
48c382a4-a390-4a8c-9f95-f9eb99768e62	10000000-0000-0000-0000-000000000001	STATUS_CHANGE	blood_requests	3a244113-794c-4be0-8e68-fd787027dbac	{"status": "open", "units_fulfilled": 1}	{"status": "fulfilled", "units_fulfilled": 1}	\N	2026-12-01 15:11:50.792868+05
b76b27de-3523-4996-9fe6-f423b4dfa879	10000000-0000-0000-0000-000000000002	STATUS_CHANGE	blood_requests	7b33b830-d581-4206-825c-c8e3d19993ab	{"status": "open", "units_fulfilled": 0}	{"status": "cancelled", "units_fulfilled": 0}	\N	2026-12-01 15:11:50.821572+05
5c08026e-4b79-485b-a8d5-c868b76581a1	\N	REGISTER_DONOR	donors	917e29f6-a258-44f4-95c7-0b5720de9de2	\N	{"email": "tc01.donor@example.com", "city_id": 1, "blood_group": "B+"}	127.0.0.1	2026-12-01 15:11:26.15583+05
bc20c9c5-8c6f-432d-84c4-b83dd5e1af7d	\N	REGISTER_HOSPITAL	hospitals	50e31779-f2c0-4b83-ab5c-df2673e79553	\N	{"licence_no": "SHCC-KHI-2026-9999", "hospital_name": "Metropolitan Blood & Trauma Hospital", "verification_status": "pending"}	127.0.0.1	2026-12-01 15:11:26.624927+05
f4249417-3739-41cb-91ab-9538e6e5abca	\N	LOGIN_FAILURE	users	\N	\N	{"email": "nonexistent.user.999@donornexa.pk", "reason": "user_not_found"}	127.0.0.1	2026-12-01 15:14:00.773317+05
781914b6-6ae7-4233-88a0-d0b16ca4b87d	00000000-0000-0000-0000-000000000001	LOGIN_FAILURE	users	\N	\N	{"email": "admin@donornexa.pk", "reason": "bad_password"}	127.0.0.1	2026-12-01 15:14:00.793631+05
912e6eaf-9443-4aae-a7d0-4e712f7eeee4	20000000-0000-0000-0000-000000000031	LOGIN_BLOCKED	users	20000000-0000-0000-0000-000000000031	\N	\N	127.0.0.1	2026-12-01 15:14:00.814842+05
d8317223-eb99-437a-b35f-bde75d2f0782	00000000-0000-0000-0000-000000000001	LOGIN_SUCCESS	users	00000000-0000-0000-0000-000000000001	\N	\N	127.0.0.1	2026-12-01 15:14:00.837003+05
58053add-de64-4baf-9c05-a4a0fc4c59dc	00000000-0000-0000-0000-000000000001	LOGOUT	users	00000000-0000-0000-0000-000000000001	\N	\N	127.0.0.1	2026-12-01 15:14:00.896892+05
843f90e0-6e98-49df-aaeb-bcdbd3186421	\N	REGISTER_DONOR	donors	318ed4bc-34f2-46cc-9ec6-e0eb30f71819	\N	{"email": "tc01.donor@example.com", "city_id": 1, "blood_group": "B+"}	127.0.0.1	2026-12-01 15:13:59.43814+05
c8e225e0-5868-427b-8ed8-2c75dc637ec7	\N	REGISTER_HOSPITAL	hospitals	5e60258a-4057-4429-9e12-7d28b6041f60	\N	{"licence_no": "SHCC-KHI-2026-9999", "hospital_name": "Metropolitan Blood & Trauma Hospital", "verification_status": "pending"}	127.0.0.1	2026-12-01 15:13:59.962993+05
b74b9af8-6075-4b84-9b3f-7fb3d9e33ea6	20000000-0000-0000-0000-000000000010	LOGIN_SUCCESS	users	20000000-0000-0000-0000-000000000010	\N	\N	127.0.0.1	2026-12-01 15:14:04.491183+05
908c6d45-e3b3-413b-83dd-88d1b3c6f7d0	10000000-0000-0000-0000-000000000001	LOGIN_SUCCESS	users	10000000-0000-0000-0000-000000000001	\N	\N	127.0.0.1	2026-12-01 15:14:04.554097+05
d5dfa4dc-ca86-4e2c-9c75-55efd81f125e	20000000-0000-0000-0000-000000000010	DECLINE_MATCH	request_matches	40000000-0000-0000-0000-000000000005	{"status": "notified", "request_id": "30000000-0000-0000-0000-000000000002"}	{"status": "declined", "request_id": "30000000-0000-0000-0000-000000000002", "decline_reason": "Traveling outside Karachi for 3 days"}	127.0.0.1	2026-12-01 15:14:05.024576+05
1129d6cc-d50f-40d3-8f56-0f1bcfe3de6f	20000000-0000-0000-0000-000000000010	ACCEPT_MATCH	request_matches	40000000-0000-0000-0000-000000000005	{"request_id": "30000000-0000-0000-0000-000000000002", "match_status": "notified", "request_status": "open", "units_fulfilled": 0}	{"request_id": "30000000-0000-0000-0000-000000000002", "match_status": "accepted", "request_status": "open", "units_fulfilled": 1, "closed_remaining_notified_count": 0}	127.0.0.1	2026-12-01 15:14:05.045398+05
acbae287-00fc-449d-802f-11bb8c6a1cbd	20000000-0000-0000-0000-000000000001	LOGIN_SUCCESS	users	20000000-0000-0000-0000-000000000001	\N	\N	127.0.0.1	2026-12-01 15:14:05.125676+05
ef166bec-94f8-440e-9a57-aeba86678bee	20000000-0000-0000-0000-000000000001	LOGIN_SUCCESS	users	20000000-0000-0000-0000-000000000001	\N	\N	127.0.0.1	2026-12-01 15:14:05.184145+05
fb5ac56c-a954-4c72-a73f-6027cdc67866	10000000-0000-0000-0000-000000000002	LOGIN_SUCCESS	users	10000000-0000-0000-0000-000000000002	\N	\N	127.0.0.1	2026-12-01 15:14:12.681503+05
75790a91-6308-4b4e-8e92-77c3d1ab5f92	10000000-0000-0000-0000-000000000001	LOGIN_SUCCESS	users	10000000-0000-0000-0000-000000000001	\N	\N	127.0.0.1	2026-12-01 15:14:12.746091+05
72b95b4a-b6ce-4fc4-801b-6360599a29d5	10000000-0000-0000-0000-000000000005	LOGIN_SUCCESS	users	10000000-0000-0000-0000-000000000005	\N	\N	127.0.0.1	2026-12-01 15:14:12.786303+05
086801f7-8e66-4fb0-ada6-4bc41165537d	20000000-0000-0000-0000-000000000010	LOGIN_SUCCESS	users	20000000-0000-0000-0000-000000000010	\N	\N	127.0.0.1	2026-12-01 15:14:12.827294+05
410af0fe-168e-464e-8572-54520fac78ac	10000000-0000-0000-0000-000000000002	CREATE_BLOOD_REQUEST	blood_requests	235cc802-0e60-4624-b227-cd81361719d6	\N	{"urgency": "urgent", "pool_scope": "local_city", "blood_group": "A+", "required_by": "2026-12-01T18:14:13.003Z", "units_needed": 2, "matched_donors_count": 3}	127.0.0.1	2026-12-01 15:14:13.014292+05
c277c1dd-ba41-4e10-9b39-2849edc699b4	10000000-0000-0000-0000-000000000002	CREATE_BLOOD_REQUEST	blood_requests	439b3be4-b55c-4675-9981-532137de9352	\N	{"urgency": "critical", "pool_scope": "widened_all_cities", "blood_group": "O-", "required_by": "2026-12-01T12:14:13.099Z", "units_needed": 1, "matched_donors_count": 1}	127.0.0.1	2026-12-01 15:14:13.106466+05
55e02901-ae94-4f07-854a-37f932113a97	10000000-0000-0000-0000-000000000002	CREATE_BLOOD_REQUEST	blood_requests	9879163e-6c0c-47ff-91df-4cc04391ef50	\N	{"urgency": "critical", "pool_scope": "widened_all_cities", "blood_group": "O-", "required_by": "2026-12-01T12:14:13.120Z", "units_needed": 1, "matched_donors_count": 1}	127.0.0.1	2026-12-01 15:14:13.126846+05
7b258a88-e35e-41ad-81c8-e3ef54e3ec83	10000000-0000-0000-0000-000000000002	CREATE_BLOOD_REQUEST	blood_requests	d46b6133-7549-41ff-aee3-dfaa917c84fe	\N	{"urgency": "critical", "pool_scope": "widened_all_cities", "blood_group": "O-", "required_by": "2026-12-01T12:14:13.145Z", "units_needed": 1, "matched_donors_count": 1}	127.0.0.1	2026-12-01 15:14:13.155113+05
29499198-e9de-475e-9e6b-8d6c5a8651de	10000000-0000-0000-0000-000000000002	CREATE_BLOOD_REQUEST	blood_requests	cfbbf09d-ead4-4a58-91e8-ba2a5640adf6	\N	{"urgency": "normal", "pool_scope": "local_city", "blood_group": "A+", "required_by": "2026-12-01T22:14:13.320Z", "units_needed": 1, "matched_donors_count": 3}	127.0.0.1	2026-12-01 15:14:13.337505+05
7dd9342f-6e99-44d2-be52-5a8985745372	10000000-0000-0000-0000-000000000002	STATUS_CHANGE	blood_requests	cfbbf09d-ead4-4a58-91e8-ba2a5640adf6	{"status": "open", "units_fulfilled": 0}	{"status": "fulfilled", "units_fulfilled": 1}	\N	2026-12-01 15:14:13.400321+05
7e7f72cd-5b71-43f7-959d-7b1a7e259452	20000000-0000-0000-0000-000000000010	ACCEPT_MATCH	request_matches	4a1445a3-d0f1-4973-a326-133b88fe7d78	{"request_id": "cfbbf09d-ead4-4a58-91e8-ba2a5640adf6", "match_status": "notified", "request_status": "open", "units_fulfilled": 0}	{"request_id": "cfbbf09d-ead4-4a58-91e8-ba2a5640adf6", "match_status": "accepted", "request_status": "fulfilled", "units_fulfilled": 1, "closed_remaining_notified_count": 2}	127.0.0.1	2026-12-01 15:14:13.400321+05
3730646a-fb67-4358-81d8-bae690b0ae80	20000000-0000-0000-0000-000000000010	REQUEST_FULFILLED	blood_requests	cfbbf09d-ead4-4a58-91e8-ba2a5640adf6	{"status": "open", "units_fulfilled": 0}	{"status": "fulfilled", "units_fulfilled": 1, "closed_remaining_notified_count": 2}	127.0.0.1	2026-12-01 15:14:13.400321+05
4db017fd-a715-4106-90d7-aa4f155f86a4	10000000-0000-0000-0000-000000000002	CONTACT_REVEALED	request_matches	4a1445a3-d0f1-4973-a326-133b88fe7d78	\N	{"donor_id": "20000000-0000-0000-0000-000000000010", "request_id": "cfbbf09d-ead4-4a58-91e8-ba2a5640adf6", "hospital_id": "10000000-0000-0000-0000-000000000002", "revealed_to_hospital": true}	127.0.0.1	2026-12-01 15:14:13.439032+05
a5dd3add-e2a1-46bf-9fea-b53f2a5300b9	10000000-0000-0000-0000-000000000002	CREATE_BLOOD_REQUEST	blood_requests	290eb363-972f-462c-be0c-2b99bf54c3cd	\N	{"urgency": "normal", "pool_scope": "local_city", "blood_group": "B+", "required_by": "2026-12-01T20:14:13.443Z", "units_needed": 1, "matched_donors_count": 2}	127.0.0.1	2026-12-01 15:14:13.454647+05
58b11a89-534d-4377-874b-86bf15a4dfb4	10000000-0000-0000-0000-000000000002	STATUS_CHANGE	blood_requests	290eb363-972f-462c-be0c-2b99bf54c3cd	{"status": "open", "units_fulfilled": 1}	{"status": "fulfilled", "units_fulfilled": 1}	\N	2026-12-01 15:14:13.517856+05
383e1178-bb01-489a-8725-6846f0340ee4	10000000-0000-0000-0000-000000000002	RECORD_DONATION	donations	ddb93cb3-95d7-4548-b5dc-648a54aec7bf	\N	{"units": 1, "donor_id": "20000000-0000-0000-0000-000000000002", "match_id": "14ce0012-0d4f-48d7-a969-09192cac80de", "request_id": "290eb363-972f-462c-be0c-2b99bf54c3cd", "blood_group": "B+"}	127.0.0.1	2026-12-01 15:14:13.517856+05
47321b56-0191-474c-bec9-e567ef53e480	10000000-0000-0000-0000-000000000002	CREATE_BLOOD_REQUEST	blood_requests	4870867a-49a4-4972-b48d-e54c5bed8787	\N	{"urgency": "normal", "pool_scope": "local_city", "blood_group": "AB+", "required_by": "2026-12-01T20:14:13.545Z", "units_needed": 1, "matched_donors_count": 5}	127.0.0.1	2026-12-01 15:14:13.555387+05
f3e187f6-462f-43b5-8f64-6c1c1c5454d1	10000000-0000-0000-0000-000000000002	STATUS_CHANGE	blood_requests	4870867a-49a4-4972-b48d-e54c5bed8787	{"status": "open", "units_fulfilled": 0}	{"status": "closed", "units_fulfilled": 0}	\N	2026-12-01 15:14:13.61782+05
09015840-8490-4e27-be21-ae0f23ccd9c2	10000000-0000-0000-0000-000000000002	CLOSE_BLOOD_REQUEST	blood_requests	4870867a-49a4-4972-b48d-e54c5bed8787	{"status": "open"}	{"status": "closed"}	127.0.0.1	2026-12-01 15:14:13.61782+05
96108d66-8425-4acf-b670-f755aed8d457	10000000-0000-0000-0000-000000000002	CREATE_BLOOD_REQUEST	blood_requests	20455148-c9c9-4a26-ba28-d2e861f4628f	\N	{"urgency": "normal", "pool_scope": "local_city", "blood_group": "AB+", "required_by": "2026-12-01T20:14:13.625Z", "units_needed": 1, "matched_donors_count": 5}	127.0.0.1	2026-12-01 15:14:13.63573+05
97aa8e09-dd8b-4d31-bc5d-3280d10066e0	20000000-0000-0000-0000-000000000001	LOGIN_SUCCESS	users	20000000-0000-0000-0000-000000000001	\N	\N	127.0.0.1	2026-12-01 20:05:04.62804+05
7804eced-8bb9-4843-a740-74034cf307b9	10000000-0000-0000-0000-000000000002	STATUS_CHANGE	blood_requests	20455148-c9c9-4a26-ba28-d2e861f4628f	{"status": "open", "units_fulfilled": 0}	{"status": "cancelled", "units_fulfilled": 0}	\N	2026-12-01 15:14:13.673419+05
ba0ab41e-3e78-4253-a51e-a935dfe8385e	10000000-0000-0000-0000-000000000002	CANCEL_BLOOD_REQUEST	blood_requests	20455148-c9c9-4a26-ba28-d2e861f4628f	{"status": "open", "trust_score": 99}	{"reason": "Patient discharged prior to transfusion", "status": "cancelled", "trust_score": 94}	127.0.0.1	2026-12-01 15:14:13.673419+05
d2d01a4d-511e-4704-a468-51e5084ccefe	10000000-0000-0000-0000-000000000002	UPDATE_INVENTORY	blood_inventory	10000000-0000-0000-0000-000000000002	\N	{"updated_items": [{"blood_group": "B+", "units_available": 17}]}	127.0.0.1	2026-12-01 15:14:13.741868+05
3622d9e2-ba29-4be7-8540-ed0a449511e6	00000000-0000-0000-0000-000000000001	LOGIN_SUCCESS	users	00000000-0000-0000-0000-000000000001	\N	\N	127.0.0.1	2026-12-01 15:14:26.866006+05
99928d21-17a8-46d6-aa24-d982054570bf	20000000-0000-0000-0000-000000000005	LOGIN_SUCCESS	users	20000000-0000-0000-0000-000000000005	\N	\N	127.0.0.1	2026-12-01 15:14:26.909353+05
aa4d8853-8bdf-460e-98e1-207d3ddf6fcc	00000000-0000-0000-0000-000000000001	REJECT_HOSPITAL	hospitals	10000000-0000-0000-0000-000000000005	{"rejection_reason": null, "verification_status": "pending"}	{"rejection_reason": "Submitted PDF certificate scan is blurry and illegible", "verification_status": "rejected"}	127.0.0.1	2026-12-01 15:14:27.360788+05
d702b6eb-3d76-4e6f-874c-2d1dd00f67f4	00000000-0000-0000-0000-000000000001	VERIFY_HOSPITAL	hospitals	10000000-0000-0000-0000-000000000005	{"rejection_reason": "Submitted PDF certificate scan is blurry and illegible", "verification_status": "rejected"}	{"rejection_reason": null, "verification_status": "verified"}	127.0.0.1	2026-12-01 15:14:27.384642+05
91bbddeb-5815-49b1-be53-4e9978e9abb9	00000000-0000-0000-0000-000000000001	BLOCK_USER	users	20000000-0000-0000-0000-000000000005	{"status": "active"}	{"status": "blocked"}	127.0.0.1	2026-12-01 15:14:27.448711+05
736d2d5a-555a-46b0-9c53-3cdb26d06ec8	20000000-0000-0000-0000-000000000005	LOGIN_BLOCKED	users	20000000-0000-0000-0000-000000000005	\N	\N	127.0.0.1	2026-12-01 15:14:27.505356+05
c18ecca8-2bf9-463a-a767-03808dd8e049	00000000-0000-0000-0000-000000000001	UNBLOCK_USER	users	20000000-0000-0000-0000-000000000005	{"status": "blocked"}	{"status": "active"}	127.0.0.1	2026-12-01 15:14:27.522966+05
e550c7d6-20c7-4f08-9055-3c156ee829b2	00000000-0000-0000-0000-000000000001	CREATE_CITY	cities	13	\N	{"id": 13, "province": "Sindh", "city_name": "Sukkur Test City"}	127.0.0.1	2026-12-01 15:14:27.539331+05
8d7a1816-7868-4823-b75b-877eecc1e0eb	00000000-0000-0000-0000-000000000001	UPDATE_CITY	cities	13	{"id": 13, "province": "Sindh", "city_name": "Sukkur Test City"}	{"id": 13, "province": "Sindh", "city_name": "Sukkur Updated"}	127.0.0.1	2026-12-01 15:14:27.556554+05
3c458fb9-47e4-4a60-8985-f85f19667efb	00000000-0000-0000-0000-000000000001	DELETE_CITY	cities	13	{"id": 13, "province": "Sindh", "city_name": "Sukkur Updated"}	\N	127.0.0.1	2026-12-01 15:14:27.594507+05
0fd13c1e-4eb5-4906-bfc6-d9ca2c599422	00000000-0000-0000-0000-000000000001	UPDATE_SETTINGS	settings	system_config	{"top_n": "5", "cool_down_days": "90", "critical_top_n": "10", "platform_phone": "+92-21-111-366-676", "emergency_hotline": "1122", "urgent_expiry_hours": "6", "match_weight_recency": "20", "critical_expiry_hours": "2", "match_weight_same_city": "25", "max_broadcast_radius_km": "25", "match_weight_exact_group": "40", "match_weight_nearby_city": "10", "match_weight_response_rate": "15", "match_penalty_recent_decline": "10", "match_response_window_minutes": "120", "match_penalty_recent_notification_24h": "15", "critical_match_response_window_minutes": "30"}	{"top_n": 6, "cool_down_days": 95, "match_weight_exact_group": 45, "critical_match_response_window_minutes": 25}	127.0.0.1	2026-12-01 15:14:27.624091+05
b479464c-f4df-401f-aa87-5d938973ad8c	00000000-0000-0000-0000-000000000001	EXPORT_CSV	requests	\N	\N	{"export_type": "requests"}	127.0.0.1	2026-12-01 15:14:27.672295+05
d03a34ef-87a1-4a85-8720-6339f96dd695	00000000-0000-0000-0000-000000000001	EXPORT_CSV	donors	\N	\N	{"export_type": "donors"}	127.0.0.1	2026-12-01 15:14:27.707428+05
a367edff-4514-4130-b601-12457006db36	00000000-0000-0000-0000-000000000001	EXPORT_CSV	hospitals	\N	\N	{"export_type": "hospitals"}	127.0.0.1	2026-12-01 15:14:27.723724+05
9e49b41c-b2c4-444e-adf4-543ad6ca6fb8	00000000-0000-0000-0000-000000000001	EXPORT_CSV	audit-logs	\N	\N	{"export_type": "audit-logs"}	127.0.0.1	2026-12-01 15:14:27.736957+05
e0b6b8e9-9e54-46f7-9c10-680d33600bb5	10000000-0000-0000-0000-000000000001	LOGIN_SUCCESS	users	10000000-0000-0000-0000-000000000001	\N	\N	198.51.100.11	2026-12-01 15:14:32.357291+05
a5ca1416-2ad6-423a-879e-892ece9b35d8	10000000-0000-0000-0000-000000000002	LOGIN_SUCCESS	users	10000000-0000-0000-0000-000000000002	\N	\N	198.51.100.12	2026-12-01 15:14:32.41882+05
64a6812b-1679-41e3-b520-5974bb870fba	20000000-0000-0000-0000-000000000001	LOGIN_SUCCESS	users	20000000-0000-0000-0000-000000000001	\N	\N	198.51.100.13	2026-12-01 15:14:32.456221+05
a3478e26-264c-4c6e-9a9e-c0a8770d5c1b	20000000-0000-0000-0000-000000000005	LOGIN_SUCCESS	users	20000000-0000-0000-0000-000000000005	\N	\N	198.51.100.14	2026-12-01 15:14:32.502198+05
0bd073f6-abc9-4ea6-8856-83f71dc8e509	10000000-0000-0000-0000-000000000001	APPEND_ONLY_IMMUTABILITY_TEST	audit_logs	10000000-0000-0000-0000-000000000001	\N	{"verified": true}	198.51.100.99	2026-12-01 15:14:32.516679+05
f32eff97-2d5a-4489-97a3-c7d55d484b92	10000000-0000-0000-0000-000000000001	STATUS_CHANGE	blood_requests	06e1a673-53f4-40bc-9ba8-7e82405c1195	{"status": "open", "units_fulfilled": 0}	{"status": "fulfilled", "units_fulfilled": 1}	\N	2026-12-01 15:14:32.884184+05
63c48703-d271-4e38-a2bd-1bc65d291b2f	20000000-0000-0000-0000-000000000001	ACCEPT_MATCH	request_matches	9e671acc-19be-4986-9005-fb10af715ceb	{"request_id": "06e1a673-53f4-40bc-9ba8-7e82405c1195", "match_status": "notified", "request_status": "open", "units_fulfilled": 0}	{"request_id": "06e1a673-53f4-40bc-9ba8-7e82405c1195", "match_status": "accepted", "request_status": "fulfilled", "units_fulfilled": 1, "closed_remaining_notified_count": 0}	203.0.113.73	2026-12-01 15:14:32.884184+05
5a8aed12-a4ce-4014-9970-cfbbda56080b	20000000-0000-0000-0000-000000000001	REQUEST_FULFILLED	blood_requests	06e1a673-53f4-40bc-9ba8-7e82405c1195	{"status": "open", "units_fulfilled": 0}	{"status": "fulfilled", "units_fulfilled": 1, "closed_remaining_notified_count": 0}	203.0.113.73	2026-12-01 15:14:32.884184+05
8cddce86-4d11-46e9-9173-47b3733be447	10000000-0000-0000-0000-000000000001	CONTACT_REVEALED	request_matches	9e671acc-19be-4986-9005-fb10af715ceb	\N	{"donor_id": "20000000-0000-0000-0000-000000000001", "request_id": "06e1a673-53f4-40bc-9ba8-7e82405c1195", "hospital_id": "10000000-0000-0000-0000-000000000001", "revealed_to_hospital": true}	203.0.113.77	2026-12-01 15:14:32.917475+05
4828f696-049f-4fd9-9d08-e68baa331bf5	20000000-0000-0000-0000-000000000005	DECLINE_MATCH	request_matches	81e1ed54-4552-4412-9279-0aec8add9b9f	{"status": "notified", "request_id": "e893f5d0-470f-4737-800f-2c47c2c58bbb"}	{"status": "declined", "request_id": "e893f5d0-470f-4737-800f-2c47c2c58bbb", "decline_reason": "Out of station"}	198.51.100.55	2026-12-01 15:14:32.937219+05
83c1fd40-e604-4ce4-9130-cc17a9c054d9	20000000-0000-0000-0000-000000000001	ACCEPT_MATCH	request_matches	efdddf55-6818-4c12-b3b9-30cfe002f543	{"request_id": "2ec62ed3-f6b1-49bc-8981-4bb1fbca4be6", "match_status": "notified", "request_status": "open", "units_fulfilled": 0}	{"request_id": "2ec62ed3-f6b1-49bc-8981-4bb1fbca4be6", "match_status": "accepted", "request_status": "open", "units_fulfilled": 1, "closed_remaining_notified_count": 0}	10.0.0.29	2026-12-01 15:14:35.720716+05
0706b803-7fd6-4953-954b-aa498a5ce603	20000000-0000-0000-0000-000000000003	ACCEPT_MATCH	request_matches	60aba4fc-f9eb-47d8-b0c5-7dd6219f66e0	{"request_id": "2ec62ed3-f6b1-49bc-8981-4bb1fbca4be6", "match_status": "notified", "request_status": "open", "units_fulfilled": 1}	{"request_id": "2ec62ed3-f6b1-49bc-8981-4bb1fbca4be6", "match_status": "accepted", "request_status": "open", "units_fulfilled": 2, "closed_remaining_notified_count": 0}	10.0.0.29	2026-12-01 15:14:35.88233+05
58166acb-0f8c-4154-b864-430412802b93	20000000-0000-0000-0000-000000000001	LOGIN_SUCCESS	users	20000000-0000-0000-0000-000000000001	\N	\N	127.0.0.1	2026-12-01 20:05:04.665613+05
c722d61e-43a4-4184-afe2-e02dde4b7579	10000000-0000-0000-0000-000000000001	STATUS_CHANGE	blood_requests	2ec62ed3-f6b1-49bc-8981-4bb1fbca4be6	{"status": "open", "units_fulfilled": 2}	{"status": "fulfilled", "units_fulfilled": 3}	\N	2026-12-01 15:14:35.98252+05
91c0c5cd-fe02-4bb8-97b5-458058d61014	20000000-0000-0000-0000-000000000005	ACCEPT_MATCH	request_matches	c32436c9-3697-417f-8984-8e050c2e5280	{"request_id": "2ec62ed3-f6b1-49bc-8981-4bb1fbca4be6", "match_status": "notified", "request_status": "open", "units_fulfilled": 2}	{"request_id": "2ec62ed3-f6b1-49bc-8981-4bb1fbca4be6", "match_status": "accepted", "request_status": "fulfilled", "units_fulfilled": 3, "closed_remaining_notified_count": 7}	10.0.0.29	2026-12-01 15:14:35.98252+05
149af9b8-79e5-4f30-83e4-c3be809979f9	20000000-0000-0000-0000-000000000005	REQUEST_FULFILLED	blood_requests	2ec62ed3-f6b1-49bc-8981-4bb1fbca4be6	{"status": "open", "units_fulfilled": 2}	{"status": "fulfilled", "units_fulfilled": 3, "closed_remaining_notified_count": 7}	10.0.0.29	2026-12-01 15:14:35.98252+05
dc50f265-2ffa-4df4-b587-c6ba947398d3	10000000-0000-0000-0000-000000000001	LOGIN_SUCCESS	users	10000000-0000-0000-0000-000000000001	\N	\N	127.0.0.1	2026-12-01 15:14:36.466689+05
29be165e-8478-422b-bf2b-992c85a8f424	20000000-0000-0000-0000-000000000001	LOGIN_SUCCESS	users	20000000-0000-0000-0000-000000000001	\N	\N	127.0.0.1	2026-12-01 15:14:36.544204+05
ecd5707c-fb62-47e0-a4e2-1ee2fc4affea	10000000-0000-0000-0000-000000000001	STATUS_CHANGE	blood_requests	0e430b62-7114-4ae1-b32d-4b175180dca9	{"status": "open", "units_fulfilled": 0}	{"status": "fulfilled", "units_fulfilled": 1}	\N	2026-12-01 15:14:36.600136+05
e70ee9fe-dfd0-4152-b9c7-a1e817083f7d	20000000-0000-0000-0000-000000000001	ACCEPT_MATCH	request_matches	0ed0f6c2-ab45-4729-9611-5c292229efea	{"request_id": "0e430b62-7114-4ae1-b32d-4b175180dca9", "match_status": "notified", "request_status": "open", "units_fulfilled": 0}	{"request_id": "0e430b62-7114-4ae1-b32d-4b175180dca9", "match_status": "accepted", "request_status": "fulfilled", "units_fulfilled": 1, "closed_remaining_notified_count": 0}	127.0.0.1	2026-12-01 15:14:36.600136+05
cf2deebe-16ae-41ba-bb28-ec038b0bcc46	20000000-0000-0000-0000-000000000001	REQUEST_FULFILLED	blood_requests	0e430b62-7114-4ae1-b32d-4b175180dca9	{"status": "open", "units_fulfilled": 0}	{"status": "fulfilled", "units_fulfilled": 1, "closed_remaining_notified_count": 0}	127.0.0.1	2026-12-01 15:14:36.600136+05
fca5e3f3-22d7-4e67-83fd-dd9d8429f506	10000000-0000-0000-0000-000000000001	CONTACT_REVEALED	request_matches	0ed0f6c2-ab45-4729-9611-5c292229efea	\N	{"donor_id": "20000000-0000-0000-0000-000000000001", "request_id": "0e430b62-7114-4ae1-b32d-4b175180dca9", "hospital_id": "10000000-0000-0000-0000-000000000001", "revealed_to_hospital": true}	127.0.0.1	2026-12-01 15:14:36.632163+05
b0bccfbb-5a14-4773-9ac2-51ce45d2e15b	10000000-0000-0000-0000-000000000001	STATUS_CHANGE	blood_requests	30000000-0000-0000-0000-000000000003	{"status": "open", "units_fulfilled": 0}	{"status": "expired", "units_fulfilled": 0}	\N	2026-12-01 15:14:39.761114+05
df42e8a1-e52b-4b44-8dea-357cbaaf0ee3	10000000-0000-0000-0000-000000000002	STATUS_CHANGE	blood_requests	30000000-0000-0000-0000-000000000006	{"status": "open", "units_fulfilled": 0}	{"status": "expired", "units_fulfilled": 0}	\N	2026-12-01 15:14:39.761114+05
0c0842af-63a0-4378-93e5-3cb3fc210b08	10000000-0000-0000-0000-000000000003	STATUS_CHANGE	blood_requests	30000000-0000-0000-0000-000000000009	{"status": "open", "units_fulfilled": 0}	{"status": "expired", "units_fulfilled": 0}	\N	2026-12-01 15:14:39.761114+05
0767baba-062a-43e7-a8c0-736b62947bf3	10000000-0000-0000-0000-000000000004	STATUS_CHANGE	blood_requests	30000000-0000-0000-0000-000000000014	{"status": "open", "units_fulfilled": 0}	{"status": "expired", "units_fulfilled": 0}	\N	2026-12-01 15:14:39.761114+05
d7d37535-2472-4e3c-a9e1-cc99889202a3	10000000-0000-0000-0000-000000000004	STATUS_CHANGE	blood_requests	30000000-0000-0000-0000-000000000015	{"status": "open", "units_fulfilled": 0}	{"status": "expired", "units_fulfilled": 0}	\N	2026-12-01 15:14:39.761114+05
cf7b522d-1d2c-47ad-a0a7-912d2abb0238	10000000-0000-0000-0000-000000000005	STATUS_CHANGE	blood_requests	30000000-0000-0000-0000-000000000018	{"status": "open", "units_fulfilled": 0}	{"status": "expired", "units_fulfilled": 0}	\N	2026-12-01 15:14:39.761114+05
94429e9f-fb3b-4a3c-b4af-742b320af6ed	10000000-0000-0000-0000-000000000001	STATUS_CHANGE	blood_requests	0047c5de-1139-411f-b7f5-36fb581bb9a3	{"status": "open", "units_fulfilled": 0}	{"status": "expired", "units_fulfilled": 0}	\N	2026-12-01 15:14:39.761114+05
6e1e32c9-68e5-4349-98d2-95801a5b6ec1	\N	REQUEST_EXPIRED	blood_requests	30000000-0000-0000-0000-000000000003	{"status": "open", "required_by": "2026-11-30T21:00:00.000Z", "units_fulfilled": 0}	{"actor": "system", "status": "expired", "no_response_matches_count": 0}	system	2026-12-01 15:14:39.761114+05
79258afb-4d1f-44f7-80a4-adcfbe1a6164	\N	REQUEST_EXPIRED	blood_requests	30000000-0000-0000-0000-000000000006	{"status": "open", "required_by": "2026-12-01T07:00:00.000Z", "units_fulfilled": 0}	{"actor": "system", "status": "expired", "no_response_matches_count": 0}	system	2026-12-01 15:14:39.761114+05
e912d63b-1a9c-478a-a49d-5dc169e5b7c0	\N	REQUEST_EXPIRED	blood_requests	30000000-0000-0000-0000-000000000009	{"status": "open", "required_by": "2026-11-30T20:00:00.000Z", "units_fulfilled": 0}	{"actor": "system", "status": "expired", "no_response_matches_count": 0}	system	2026-12-01 15:14:39.761114+05
faec58f8-0d90-496d-88aa-c7ef0c7fcfc6	\N	REQUEST_EXPIRED	blood_requests	30000000-0000-0000-0000-000000000014	{"status": "open", "required_by": "2026-11-30T22:00:00.000Z", "units_fulfilled": 0}	{"actor": "system", "status": "expired", "no_response_matches_count": 0}	system	2026-12-01 15:14:39.761114+05
a2ec15d6-3ebf-48fd-898a-6d08b09ec757	\N	REQUEST_EXPIRED	blood_requests	30000000-0000-0000-0000-000000000015	{"status": "open", "required_by": "2026-12-01T09:00:00.000Z", "units_fulfilled": 0}	{"actor": "system", "status": "expired", "no_response_matches_count": 0}	system	2026-12-01 15:14:39.761114+05
f18b0fab-66c9-4f68-ab2d-7d5853efae53	\N	REQUEST_EXPIRED	blood_requests	30000000-0000-0000-0000-000000000018	{"status": "open", "required_by": "2026-12-01T05:00:00.000Z", "units_fulfilled": 0}	{"actor": "system", "status": "expired", "no_response_matches_count": 0}	system	2026-12-01 15:14:39.761114+05
7150a1fb-552e-44ec-b0fa-067a1bbf4432	\N	REQUEST_EXPIRED	blood_requests	0047c5de-1139-411f-b7f5-36fb581bb9a3	{"status": "open", "required_by": "2026-12-01T09:59:39.754Z", "units_fulfilled": 0}	{"actor": "system", "status": "expired", "no_response_matches_count": 1}	system	2026-12-01 15:14:39.761114+05
51737851-6261-4d3a-97dc-0c37100b2d65	\N	MATCH_RESPONSE_TIMEOUT	blood_requests	30000000-0000-0000-0000-000000000002	\N	{"actor": "system", "window_minutes": 120, "timed_out_matches_count": 1}	system	2026-12-01 15:14:39.761114+05
60ac3695-9ee3-4fc2-b22c-e25eff8f9df8	\N	NOTIFY_NEXT_BATCH	blood_requests	30000000-0000-0000-0000-000000000002	\N	{"actor": "system", "pool_scope": "local_city", "newly_notified_count": 0, "marked_no_response_count": 0}	system	2026-12-01 15:14:39.761114+05
fb7a516b-7c7e-4ef0-b499-cd7f4732a908	10000000-0000-0000-0000-000000000001	STATUS_CHANGE	blood_requests	0a7f3f62-28cf-4ad1-a106-d704aec5bb00	{"status": "open", "units_fulfilled": 0}	{"status": "expired", "units_fulfilled": 0}	\N	2026-12-01 15:14:39.851417+05
affeea48-ad24-4c61-987a-16c5cc447d43	\N	REQUEST_EXPIRED	blood_requests	0a7f3f62-28cf-4ad1-a106-d704aec5bb00	{"status": "open", "required_by": "2026-12-01T10:09:39.849Z", "units_fulfilled": 0}	{"actor": "system", "status": "expired", "no_response_matches_count": 0}	system	2026-12-01 15:14:39.851417+05
963a576b-845a-4ba0-9a89-6abd05e92dba	\N	MATCH_RESPONSE_TIMEOUT	blood_requests	5f9ec671-68b9-42ae-af2b-9f7d91f97168	\N	{"actor": "system", "window_minutes": 30, "timed_out_matches_count": 1}	system	2026-12-01 15:14:39.987336+05
43bb99dc-805f-43c9-88cf-2c99abd6eb86	\N	NOTIFY_NEXT_BATCH	blood_requests	5f9ec671-68b9-42ae-af2b-9f7d91f97168	\N	{"actor": "system", "pool_scope": "widened_all_cities", "newly_notified_count": 10, "marked_no_response_count": 0}	system	2026-12-01 15:14:39.987336+05
6eef6ca4-b752-47e4-b043-8f8d1c8ce418	20000000-0000-0000-0000-000000000010	LOGIN_SUCCESS	users	20000000-0000-0000-0000-000000000010	\N	\N	127.0.0.1	2026-12-01 15:14:40.159682+05
12d67436-9e75-46f3-89b7-a3e01a777c05	10000000-0000-0000-0000-000000000001	STATUS_CHANGE	blood_requests	30000000-0000-0000-0000-000000000003	{"status": "expired", "units_fulfilled": 0}	{"status": "open", "units_fulfilled": 0}	\N	2026-12-01 15:14:40.219595+05
d8b61196-9139-4e69-9138-abb4104a3d77	10000000-0000-0000-0000-000000000002	STATUS_CHANGE	blood_requests	30000000-0000-0000-0000-000000000006	{"status": "expired", "units_fulfilled": 0}	{"status": "open", "units_fulfilled": 0}	\N	2026-12-01 15:14:40.221964+05
82ab64f8-8009-4ae4-9705-f3b3e14c7bf6	10000000-0000-0000-0000-000000000003	STATUS_CHANGE	blood_requests	30000000-0000-0000-0000-000000000009	{"status": "expired", "units_fulfilled": 0}	{"status": "open", "units_fulfilled": 0}	\N	2026-12-01 15:14:40.223485+05
f018a40f-fece-4cae-aa57-5b793cc456f4	10000000-0000-0000-0000-000000000004	STATUS_CHANGE	blood_requests	30000000-0000-0000-0000-000000000014	{"status": "expired", "units_fulfilled": 0}	{"status": "open", "units_fulfilled": 0}	\N	2026-12-01 15:14:40.225098+05
8999ddb8-96d6-4b5b-9106-9e0f0cbd63cc	10000000-0000-0000-0000-000000000004	STATUS_CHANGE	blood_requests	30000000-0000-0000-0000-000000000015	{"status": "expired", "units_fulfilled": 0}	{"status": "open", "units_fulfilled": 0}	\N	2026-12-01 15:14:40.226054+05
afc9bc26-dc71-4524-8d67-744bc0d00c2b	10000000-0000-0000-0000-000000000005	STATUS_CHANGE	blood_requests	30000000-0000-0000-0000-000000000018	{"status": "expired", "units_fulfilled": 0}	{"status": "open", "units_fulfilled": 0}	\N	2026-12-01 15:14:40.226864+05
5ce9cf08-b017-406b-9697-1edf764a663b	10000000-0000-0000-0000-000000000001	STATUS_CHANGE	blood_requests	e2cf6660-3592-43a0-bb65-f303ebec0133	{"status": "open", "units_fulfilled": 1}	{"status": "fulfilled", "units_fulfilled": 1}	\N	2026-12-01 15:14:41.788012+05
46ed3b98-85ad-4e2a-9656-9d478945fa26	10000000-0000-0000-0000-000000000002	STATUS_CHANGE	blood_requests	2c158c68-1da5-4cda-a779-ef714acff31b	{"status": "open", "units_fulfilled": 0}	{"status": "cancelled", "units_fulfilled": 0}	\N	2026-12-01 15:14:41.809045+05
5329aa42-ab4a-4b53-a91f-4bd9afed6a17	00000000-0000-0000-0000-000000000001	LOGIN_SUCCESS	users	00000000-0000-0000-0000-000000000001	\N	\N	203.0.113.101	2026-12-01 20:02:05.020035+05
492c1001-e221-45b4-8a00-ad3ed243c174	20000000-0000-0000-0000-000000000001	LOGIN_SUCCESS	users	20000000-0000-0000-0000-000000000001	\N	\N	203.0.113.102	2026-12-01 20:02:05.079267+05
b943777f-1ced-4e5e-a175-c0bdc72bf6af	10000000-0000-0000-0000-000000000001	LOGIN_SUCCESS	users	10000000-0000-0000-0000-000000000001	\N	\N	203.0.113.103	2026-12-01 20:02:05.135376+05
03f5601b-2838-466f-b788-98c155c8cd7f	20000000-0000-0000-0000-000000000001	LOGIN_SUCCESS	users	20000000-0000-0000-0000-000000000001	\N	\N	203.0.113.105	2026-12-01 20:02:05.464604+05
9788f1d5-a649-4bb1-a2b9-831fa6b3cb03	10000000-0000-0000-0000-000000000002	LOGIN_SUCCESS	users	10000000-0000-0000-0000-000000000002	\N	\N	127.0.0.1	2026-12-01 20:02:27.366708+05
93f9f006-f747-48ea-81fc-29ab5bba830f	10000000-0000-0000-0000-000000000001	LOGIN_SUCCESS	users	10000000-0000-0000-0000-000000000001	\N	\N	127.0.0.1	2026-12-01 20:02:27.420032+05
5cd5f34b-0c5a-4a34-bac6-81efba9a3bac	10000000-0000-0000-0000-000000000005	LOGIN_SUCCESS	users	10000000-0000-0000-0000-000000000005	\N	\N	127.0.0.1	2026-12-01 20:02:27.448024+05
a1047ac5-d187-4eea-a474-c897b3dfc635	20000000-0000-0000-0000-000000000010	LOGIN_SUCCESS	users	20000000-0000-0000-0000-000000000010	\N	\N	127.0.0.1	2026-12-01 20:02:27.481272+05
66335afd-52c6-4c79-a965-096ae0708ba2	10000000-0000-0000-0000-000000000002	CREATE_BLOOD_REQUEST	blood_requests	92c78973-c590-4857-a9d4-d0ad0fc898f0	\N	{"urgency": "urgent", "pool_scope": "local_city", "blood_group": "A+", "required_by": "2026-12-01T23:02:27.608Z", "units_needed": 2, "matched_donors_count": 3}	127.0.0.1	2026-12-01 20:02:27.619773+05
153ec8ad-6c2d-431a-86d1-59a647a005d8	10000000-0000-0000-0000-000000000002	CREATE_BLOOD_REQUEST	blood_requests	44b80e43-9962-4254-9837-34552d5fecf6	\N	{"urgency": "critical", "pool_scope": "widened_all_cities", "blood_group": "O-", "required_by": "2026-12-01T17:02:27.699Z", "units_needed": 1, "matched_donors_count": 1}	127.0.0.1	2026-12-01 20:02:27.706192+05
14f4c3a5-788d-4a74-933f-38e8cd2a9d8d	10000000-0000-0000-0000-000000000002	CREATE_BLOOD_REQUEST	blood_requests	10ff6d26-6789-43dd-bd54-6de1f6e0a3e7	\N	{"urgency": "critical", "pool_scope": "widened_all_cities", "blood_group": "O-", "required_by": "2026-12-01T17:02:27.717Z", "units_needed": 1, "matched_donors_count": 1}	127.0.0.1	2026-12-01 20:02:27.727398+05
f1dd7b68-896c-498c-98ff-4ee9d30fe56a	10000000-0000-0000-0000-000000000002	CREATE_BLOOD_REQUEST	blood_requests	57bb36d5-7d2d-43ff-a90d-3d45bbb51df4	\N	{"urgency": "critical", "pool_scope": "widened_all_cities", "blood_group": "O-", "required_by": "2026-12-01T17:02:27.737Z", "units_needed": 1, "matched_donors_count": 1}	127.0.0.1	2026-12-01 20:02:27.743666+05
a7e70c95-d219-44df-953a-277fe951be48	10000000-0000-0000-0000-000000000002	CREATE_BLOOD_REQUEST	blood_requests	3f5048de-a705-4e1c-93b4-9c180ca11415	\N	{"urgency": "normal", "pool_scope": "local_city", "blood_group": "A+", "required_by": "2026-12-02T03:02:27.885Z", "units_needed": 1, "matched_donors_count": 3}	127.0.0.1	2026-12-01 20:02:27.89173+05
1df02b60-1d2b-40bc-8d5e-3324eef30e48	10000000-0000-0000-0000-000000000002	STATUS_CHANGE	blood_requests	3f5048de-a705-4e1c-93b4-9c180ca11415	{"status": "open", "units_fulfilled": 0}	{"status": "fulfilled", "units_fulfilled": 1}	\N	2026-12-01 20:02:27.926781+05
4433c32d-179e-4927-96ba-811b9a49e308	20000000-0000-0000-0000-000000000010	ACCEPT_MATCH	request_matches	39e48cc5-d8d0-4e2d-8a28-f431b4c8c2a5	{"request_id": "3f5048de-a705-4e1c-93b4-9c180ca11415", "match_status": "notified", "request_status": "open", "units_fulfilled": 0}	{"request_id": "3f5048de-a705-4e1c-93b4-9c180ca11415", "match_status": "accepted", "request_status": "fulfilled", "units_fulfilled": 1, "closed_remaining_notified_count": 2}	127.0.0.1	2026-12-01 20:02:27.926781+05
8e7ad50b-0b81-40b7-bc05-7df370121bd1	20000000-0000-0000-0000-000000000010	REQUEST_FULFILLED	blood_requests	3f5048de-a705-4e1c-93b4-9c180ca11415	{"status": "open", "units_fulfilled": 0}	{"status": "fulfilled", "units_fulfilled": 1, "closed_remaining_notified_count": 2}	127.0.0.1	2026-12-01 20:02:27.926781+05
27068be6-1d0a-4d03-be6f-f9f817d78b35	10000000-0000-0000-0000-000000000002	CONTACT_REVEALED	request_matches	39e48cc5-d8d0-4e2d-8a28-f431b4c8c2a5	\N	{"donor_id": "20000000-0000-0000-0000-000000000010", "request_id": "3f5048de-a705-4e1c-93b4-9c180ca11415", "hospital_id": "10000000-0000-0000-0000-000000000002", "revealed_to_hospital": true}	127.0.0.1	2026-12-01 20:02:28.007835+05
68fe15bc-f28a-4a69-a0be-8d6e3fc9b069	10000000-0000-0000-0000-000000000002	CREATE_BLOOD_REQUEST	blood_requests	5e3eac04-f5e0-4c42-bce9-584d8871a3f1	\N	{"urgency": "normal", "pool_scope": "local_city", "blood_group": "B+", "required_by": "2026-12-02T01:02:28.011Z", "units_needed": 1, "matched_donors_count": 2}	127.0.0.1	2026-12-01 20:02:28.020758+05
ec5f537f-f0d5-4da2-8cc4-63d180f4604b	10000000-0000-0000-0000-000000000002	STATUS_CHANGE	blood_requests	5e3eac04-f5e0-4c42-bce9-584d8871a3f1	{"status": "open", "units_fulfilled": 1}	{"status": "fulfilled", "units_fulfilled": 1}	\N	2026-12-01 20:02:28.049489+05
3fc0d18e-6ee6-4d69-9f4f-93ad4b6c0e99	10000000-0000-0000-0000-000000000002	RECORD_DONATION	donations	d350ab44-0390-46a2-8fb6-ea028e419aa7	\N	{"units": 1, "donor_id": "20000000-0000-0000-0000-000000000002", "match_id": "4130b7e4-e259-43c8-8112-f148ea5e5ac4", "request_id": "5e3eac04-f5e0-4c42-bce9-584d8871a3f1", "blood_group": "B+"}	127.0.0.1	2026-12-01 20:02:28.049489+05
132dda64-22a6-465e-991a-d9fd4eb85a5d	10000000-0000-0000-0000-000000000002	CREATE_BLOOD_REQUEST	blood_requests	ac3154b8-4dec-44fa-8406-3f9e5ce5c1ed	\N	{"urgency": "normal", "pool_scope": "local_city", "blood_group": "AB+", "required_by": "2026-12-02T01:02:28.067Z", "units_needed": 1, "matched_donors_count": 5}	127.0.0.1	2026-12-01 20:02:28.074419+05
8f519bcf-6719-4f22-af34-6f87251f5687	10000000-0000-0000-0000-000000000002	STATUS_CHANGE	blood_requests	ac3154b8-4dec-44fa-8406-3f9e5ce5c1ed	{"status": "open", "units_fulfilled": 0}	{"status": "closed", "units_fulfilled": 0}	\N	2026-12-01 20:02:28.112095+05
2cf7789d-c9ea-4f6c-bc2b-7a8198e92199	10000000-0000-0000-0000-000000000002	CLOSE_BLOOD_REQUEST	blood_requests	ac3154b8-4dec-44fa-8406-3f9e5ce5c1ed	{"status": "open"}	{"status": "closed"}	127.0.0.1	2026-12-01 20:02:28.112095+05
c4034ed4-664f-4992-8393-607b25b9b681	10000000-0000-0000-0000-000000000002	CREATE_BLOOD_REQUEST	blood_requests	2d8ecea2-2b74-47b9-b4f7-8010416d9811	\N	{"urgency": "normal", "pool_scope": "local_city", "blood_group": "AB+", "required_by": "2026-12-02T01:02:28.120Z", "units_needed": 1, "matched_donors_count": 5}	127.0.0.1	2026-12-01 20:02:28.126586+05
5653a7b3-15f2-4f59-93dd-83390b9e08fb	10000000-0000-0000-0000-000000000002	STATUS_CHANGE	blood_requests	2d8ecea2-2b74-47b9-b4f7-8010416d9811	{"status": "open", "units_fulfilled": 0}	{"status": "cancelled", "units_fulfilled": 0}	\N	2026-12-01 20:02:28.145607+05
034784d6-f80b-4da7-8d83-f4b617005a6d	10000000-0000-0000-0000-000000000002	CANCEL_BLOOD_REQUEST	blood_requests	2d8ecea2-2b74-47b9-b4f7-8010416d9811	{"status": "open", "trust_score": 99}	{"reason": "Patient discharged prior to transfusion", "status": "cancelled", "trust_score": 94}	127.0.0.1	2026-12-01 20:02:28.145607+05
24c218c4-73af-47e5-bd6d-ee686f853859	10000000-0000-0000-0000-000000000002	UPDATE_INVENTORY	blood_inventory	10000000-0000-0000-0000-000000000002	\N	{"updated_items": [{"blood_group": "B+", "units_available": 17}]}	127.0.0.1	2026-12-01 20:02:28.177829+05
43ed455f-fa0e-4834-a82c-22c4e5f13fef	20000000-0000-0000-0000-000000000010	LOGIN_SUCCESS	users	20000000-0000-0000-0000-000000000010	\N	\N	127.0.0.1	2026-12-01 20:02:31.15513+05
43efb760-2124-4a14-8a12-7c5f4e617125	10000000-0000-0000-0000-000000000001	LOGIN_SUCCESS	users	10000000-0000-0000-0000-000000000001	\N	\N	127.0.0.1	2026-12-01 20:02:31.202206+05
2760bb63-769a-431c-9e79-eeed3544c333	20000000-0000-0000-0000-000000000001	LOGIN_SUCCESS	users	20000000-0000-0000-0000-000000000001	\N	\N	127.0.0.1	2026-12-01 20:02:31.563981+05
4d935c2c-0bf9-4487-ab62-3f7781164126	20000000-0000-0000-0000-000000000001	LOGIN_SUCCESS	users	20000000-0000-0000-0000-000000000001	\N	\N	127.0.0.1	2026-12-01 20:02:31.602745+05
9000345e-fd18-4653-b1cb-8bdfba8f2e24	00000000-0000-0000-0000-000000000001	LOGIN_SUCCESS	users	00000000-0000-0000-0000-000000000001	\N	\N	127.0.0.1	2026-12-01 20:02:33.894694+05
b94cf1aa-362b-41d3-a7cd-785eb2b303be	20000000-0000-0000-0000-000000000005	LOGIN_SUCCESS	users	20000000-0000-0000-0000-000000000005	\N	\N	127.0.0.1	2026-12-01 20:02:33.936126+05
bfa1ca34-6d16-4a2b-9dfc-d25701188fa2	00000000-0000-0000-0000-000000000001	CREATE_CITY	cities	14	\N	{"id": 14, "province": "Sindh", "city_name": "Sukkur Test City"}	127.0.0.1	2026-12-01 20:02:34.238+05
cab8906f-8aad-47b0-8f18-874f7c10e5d2	00000000-0000-0000-0000-000000000001	UPDATE_CITY	cities	14	{"id": 14, "province": "Sindh", "city_name": "Sukkur Test City"}	{"id": 14, "province": "Sindh", "city_name": "Sukkur Updated"}	127.0.0.1	2026-12-01 20:02:34.255392+05
0894ead8-c045-4bf3-8b81-7ade702b9ccb	00000000-0000-0000-0000-000000000001	DELETE_CITY	cities	14	{"id": 14, "province": "Sindh", "city_name": "Sukkur Updated"}	\N	127.0.0.1	2026-12-01 20:02:34.290089+05
c7a64793-21ee-488a-b672-eaf86c97b03c	00000000-0000-0000-0000-000000000001	UPDATE_SETTINGS	settings	system_config	{"top_n": "5", "cool_down_days": "90", "critical_top_n": "10", "platform_phone": "+92-21-111-366-676", "emergency_hotline": "1122", "urgent_expiry_hours": "6", "match_weight_recency": "20", "critical_expiry_hours": "2", "match_weight_same_city": "25", "max_broadcast_radius_km": "25", "match_weight_exact_group": "40", "match_weight_nearby_city": "10", "match_weight_response_rate": "15", "match_penalty_recent_decline": "10", "match_response_window_minutes": "120", "match_penalty_recent_notification_24h": "15", "critical_match_response_window_minutes": "30"}	{"top_n": 6, "cool_down_days": 95, "match_weight_exact_group": 45, "critical_match_response_window_minutes": 25}	127.0.0.1	2026-12-01 20:02:34.315943+05
0a721cc9-5256-4ec2-890e-52f4fbf35784	00000000-0000-0000-0000-000000000001	EXPORT_CSV	requests	\N	\N	{"export_type": "requests"}	127.0.0.1	2026-12-01 20:02:34.353999+05
9e0e316e-2e65-4ec0-939d-adcd8adb99b4	00000000-0000-0000-0000-000000000001	EXPORT_CSV	donors	\N	\N	{"export_type": "donors"}	127.0.0.1	2026-12-01 20:02:34.382508+05
c31af30e-9330-41b9-b13e-34ad0d55f573	00000000-0000-0000-0000-000000000001	EXPORT_CSV	hospitals	\N	\N	{"export_type": "hospitals"}	127.0.0.1	2026-12-01 20:02:34.401392+05
213f0d3e-c0ae-4e5e-838a-f2779380744b	00000000-0000-0000-0000-000000000001	EXPORT_CSV	audit-logs	\N	\N	{"export_type": "audit-logs"}	127.0.0.1	2026-12-01 20:02:34.412509+05
982be72f-3cbd-45b6-9011-9ff8b069a1b4	\N	LOGIN_FAILURE	users	\N	\N	{"email": "nonexistent.user.999@donornexa.pk", "reason": "user_not_found"}	127.0.0.1	2026-12-01 20:02:38.365952+05
c89d9d22-db18-4a56-817b-6f75101fa68d	00000000-0000-0000-0000-000000000001	LOGIN_FAILURE	users	\N	\N	{"email": "admin@donornexa.pk", "reason": "bad_password"}	127.0.0.1	2026-12-01 20:02:38.383789+05
761dac70-69b6-4b29-ae96-42ab9415360d	20000000-0000-0000-0000-000000000031	LOGIN_BLOCKED	users	20000000-0000-0000-0000-000000000031	\N	\N	127.0.0.1	2026-12-01 20:02:38.401596+05
9f0cf0e8-4d4b-484b-b861-b6dad6620787	00000000-0000-0000-0000-000000000001	LOGIN_SUCCESS	users	00000000-0000-0000-0000-000000000001	\N	\N	127.0.0.1	2026-12-01 20:02:38.42263+05
8cb931bd-c46d-4f88-a7f3-9058ebcff01b	00000000-0000-0000-0000-000000000001	LOGOUT	users	00000000-0000-0000-0000-000000000001	\N	\N	127.0.0.1	2026-12-01 20:02:38.480533+05
886fe3a3-7957-4ecc-ba8f-58626150f318	\N	REGISTER_DONOR	donors	e60efc4c-6b6d-4acf-9da7-4e3de9f178bd	\N	{"email": "tc01.donor@example.com", "city_id": 1, "blood_group": "B+"}	127.0.0.1	2026-12-01 20:02:37.272061+05
1fc960fa-4a0a-45f3-aa49-4907cab7a659	\N	REGISTER_HOSPITAL	hospitals	7bbb9d9f-c7a1-4f56-a106-00c8310f9955	\N	{"licence_no": "SHCC-KHI-2026-9999", "hospital_name": "Metropolitan Blood & Trauma Hospital", "verification_status": "pending"}	127.0.0.1	2026-12-01 20:02:37.889363+05
1be9e038-e802-4911-9ca7-fdb31064f875	10000000-0000-0000-0000-000000000003	STATUS_CHANGE	blood_requests	30000000-0000-0000-0000-000000000011	{"status": "open", "units_fulfilled": 0}	{"status": "expired", "units_fulfilled": 0}	\N	2026-12-01 20:02:40.625598+05
5e8db860-9849-4ea9-85fa-7f16b398fc8b	10000000-0000-0000-0000-000000000004	STATUS_CHANGE	blood_requests	30000000-0000-0000-0000-000000000014	{"status": "open", "units_fulfilled": 0}	{"status": "expired", "units_fulfilled": 0}	\N	2026-12-01 20:02:40.625598+05
07e7ac7f-6a13-42b4-a57f-9d84be01b99c	10000000-0000-0000-0000-000000000001	STATUS_CHANGE	blood_requests	8334019e-5299-4333-b380-4f3bb5a85230	{"status": "open", "units_fulfilled": 0}	{"status": "expired", "units_fulfilled": 0}	\N	2026-12-01 20:02:40.625598+05
bd017b1c-bb75-40b3-9d13-8be8fc168165	10000000-0000-0000-0000-000000000004	STATUS_CHANGE	blood_requests	30000000-0000-0000-0000-000000000015	{"status": "open", "units_fulfilled": 0}	{"status": "expired", "units_fulfilled": 0}	\N	2026-12-01 20:02:40.625598+05
a857353b-f883-45f2-9af9-d35a5e3ed160	10000000-0000-0000-0000-000000000005	STATUS_CHANGE	blood_requests	30000000-0000-0000-0000-000000000018	{"status": "open", "units_fulfilled": 0}	{"status": "expired", "units_fulfilled": 0}	\N	2026-12-01 20:02:40.625598+05
bd32d19b-6c14-4b11-933a-414b2898c190	00000000-0000-0000-0000-000000000001	LOGIN_SUCCESS	users	00000000-0000-0000-0000-000000000001	\N	\N	127.0.0.1	2026-12-01 20:05:06.615248+05
ae765cde-a690-4085-89fb-51a57e057caa	20000000-0000-0000-0000-000000000005	LOGIN_SUCCESS	users	20000000-0000-0000-0000-000000000005	\N	\N	127.0.0.1	2026-12-01 20:05:06.652277+05
4960725c-275a-4985-9670-11436aace30a	10000000-0000-0000-0000-000000000001	STATUS_CHANGE	blood_requests	30000000-0000-0000-0000-000000000003	{"status": "open", "units_fulfilled": 0}	{"status": "expired", "units_fulfilled": 0}	\N	2026-12-01 20:02:40.625598+05
20d20264-a2ae-4923-98f3-70e773172a8a	10000000-0000-0000-0000-000000000002	STATUS_CHANGE	blood_requests	30000000-0000-0000-0000-000000000006	{"status": "open", "units_fulfilled": 0}	{"status": "expired", "units_fulfilled": 0}	\N	2026-12-01 20:02:40.625598+05
3b261e36-fab8-404e-b156-d92448d4dd6a	10000000-0000-0000-0000-000000000003	STATUS_CHANGE	blood_requests	30000000-0000-0000-0000-000000000009	{"status": "open", "units_fulfilled": 0}	{"status": "expired", "units_fulfilled": 0}	\N	2026-12-01 20:02:40.625598+05
56a67479-e436-497c-abc0-697cc6810b55	10000000-0000-0000-0000-000000000005	STATUS_CHANGE	blood_requests	30000000-0000-0000-0000-000000000019	{"status": "open", "units_fulfilled": 0}	{"status": "expired", "units_fulfilled": 0}	\N	2026-12-01 20:02:40.625598+05
b83da978-ead8-41b7-b185-7e031ded4996	\N	REQUEST_EXPIRED	blood_requests	30000000-0000-0000-0000-000000000011	{"status": "open", "required_by": "2026-12-01T13:00:00.000Z", "units_fulfilled": 0}	{"actor": "system", "status": "expired", "no_response_matches_count": 0}	system	2026-12-01 20:02:40.625598+05
d4e2ac4f-9093-486c-b6a7-980a70aceff8	\N	REQUEST_EXPIRED	blood_requests	30000000-0000-0000-0000-000000000014	{"status": "open", "required_by": "2026-11-30T22:00:00.000Z", "units_fulfilled": 0}	{"actor": "system", "status": "expired", "no_response_matches_count": 0}	system	2026-12-01 20:02:40.625598+05
d6807de7-f59b-4c35-a29e-7bacb704709e	\N	REQUEST_EXPIRED	blood_requests	8334019e-5299-4333-b380-4f3bb5a85230	{"status": "open", "required_by": "2026-12-01T14:47:40.617Z", "units_fulfilled": 0}	{"actor": "system", "status": "expired", "no_response_matches_count": 1}	system	2026-12-01 20:02:40.625598+05
ac6f8471-bf7f-4629-a69f-92b22fa9a4eb	\N	REQUEST_EXPIRED	blood_requests	30000000-0000-0000-0000-000000000015	{"status": "open", "required_by": "2026-12-01T09:00:00.000Z", "units_fulfilled": 0}	{"actor": "system", "status": "expired", "no_response_matches_count": 0}	system	2026-12-01 20:02:40.625598+05
9827715d-dd64-42fd-a1dc-122c58257462	\N	REQUEST_EXPIRED	blood_requests	30000000-0000-0000-0000-000000000018	{"status": "open", "required_by": "2026-12-01T05:00:00.000Z", "units_fulfilled": 0}	{"actor": "system", "status": "expired", "no_response_matches_count": 0}	system	2026-12-01 20:02:40.625598+05
9269b5e0-1a4c-440e-b508-aca107aca926	\N	REQUEST_EXPIRED	blood_requests	30000000-0000-0000-0000-000000000003	{"status": "open", "required_by": "2026-11-30T21:00:00.000Z", "units_fulfilled": 0}	{"actor": "system", "status": "expired", "no_response_matches_count": 0}	system	2026-12-01 20:02:40.625598+05
55c89be6-19b3-49dd-b486-53e74d1d8cc7	\N	REQUEST_EXPIRED	blood_requests	30000000-0000-0000-0000-000000000006	{"status": "open", "required_by": "2026-12-01T07:00:00.000Z", "units_fulfilled": 0}	{"actor": "system", "status": "expired", "no_response_matches_count": 0}	system	2026-12-01 20:02:40.625598+05
d9a2d053-bb08-497f-8e36-708a4801366a	\N	REQUEST_EXPIRED	blood_requests	30000000-0000-0000-0000-000000000009	{"status": "open", "required_by": "2026-11-30T20:00:00.000Z", "units_fulfilled": 0}	{"actor": "system", "status": "expired", "no_response_matches_count": 0}	system	2026-12-01 20:02:40.625598+05
bc037ffe-130f-4df0-ba18-0ad06b950b06	\N	REQUEST_EXPIRED	blood_requests	30000000-0000-0000-0000-000000000019	{"status": "open", "required_by": "2026-12-01T11:00:00.000Z", "units_fulfilled": 0}	{"actor": "system", "status": "expired", "no_response_matches_count": 0}	system	2026-12-01 20:02:40.625598+05
16dfa71c-a84c-4f3c-9965-889ba1bd49c5	\N	MATCH_RESPONSE_TIMEOUT	blood_requests	30000000-0000-0000-0000-000000000002	\N	{"actor": "system", "window_minutes": 120, "timed_out_matches_count": 3}	system	2026-12-01 20:02:40.625598+05
7723fd68-ad41-4d82-89e6-4116728a368b	\N	NOTIFY_NEXT_BATCH	blood_requests	30000000-0000-0000-0000-000000000002	\N	{"actor": "system", "pool_scope": "local_city", "newly_notified_count": 0, "marked_no_response_count": 0}	system	2026-12-01 20:02:40.625598+05
7394891c-d936-4e76-9dcf-c12aec363aa7	10000000-0000-0000-0000-000000000001	STATUS_CHANGE	blood_requests	57832671-2385-4621-8f45-080184822084	{"status": "open", "units_fulfilled": 0}	{"status": "expired", "units_fulfilled": 0}	\N	2026-12-01 20:02:40.71339+05
ea56aca9-711c-468f-bf07-8db7399c9046	\N	REQUEST_EXPIRED	blood_requests	57832671-2385-4621-8f45-080184822084	{"status": "open", "required_by": "2026-12-01T14:57:40.711Z", "units_fulfilled": 0}	{"actor": "system", "status": "expired", "no_response_matches_count": 0}	system	2026-12-01 20:02:40.71339+05
e14f929f-863c-4ea4-a5f0-3a121a00dcdd	\N	MATCH_RESPONSE_TIMEOUT	blood_requests	26906a59-0c84-4ee5-85cb-6cca77848b8a	\N	{"actor": "system", "window_minutes": 30, "timed_out_matches_count": 1}	system	2026-12-01 20:02:40.839266+05
c098c94a-9e24-4a2f-ac6e-e26d841ffaa7	\N	NOTIFY_NEXT_BATCH	blood_requests	26906a59-0c84-4ee5-85cb-6cca77848b8a	\N	{"actor": "system", "pool_scope": "widened_all_cities", "newly_notified_count": 10, "marked_no_response_count": 0}	system	2026-12-01 20:02:40.839266+05
4fd2daad-e9c1-484e-9be9-017ec5d6eb19	20000000-0000-0000-0000-000000000010	LOGIN_SUCCESS	users	20000000-0000-0000-0000-000000000010	\N	\N	127.0.0.1	2026-12-01 20:02:41.005573+05
a8e6f474-228c-4d58-9836-75d11d42c7a9	10000000-0000-0000-0000-000000000003	STATUS_CHANGE	blood_requests	30000000-0000-0000-0000-000000000011	{"status": "expired", "units_fulfilled": 0}	{"status": "open", "units_fulfilled": 0}	\N	2026-12-01 20:02:41.035351+05
df5ce425-1265-4266-8a56-c497903b0454	10000000-0000-0000-0000-000000000004	STATUS_CHANGE	blood_requests	30000000-0000-0000-0000-000000000014	{"status": "expired", "units_fulfilled": 0}	{"status": "open", "units_fulfilled": 0}	\N	2026-12-01 20:02:41.038704+05
5423c9f0-a0c3-407c-bfcd-7cce64723564	10000000-0000-0000-0000-000000000004	STATUS_CHANGE	blood_requests	30000000-0000-0000-0000-000000000015	{"status": "expired", "units_fulfilled": 0}	{"status": "open", "units_fulfilled": 0}	\N	2026-12-01 20:02:41.03974+05
a11e4d19-151d-4106-be93-4ef3eab2a267	10000000-0000-0000-0000-000000000005	STATUS_CHANGE	blood_requests	30000000-0000-0000-0000-000000000018	{"status": "expired", "units_fulfilled": 0}	{"status": "open", "units_fulfilled": 0}	\N	2026-12-01 20:02:41.040876+05
fb366c7f-cf9f-4090-956a-998700021d37	10000000-0000-0000-0000-000000000001	STATUS_CHANGE	blood_requests	30000000-0000-0000-0000-000000000003	{"status": "expired", "units_fulfilled": 0}	{"status": "open", "units_fulfilled": 0}	\N	2026-12-01 20:02:41.041908+05
2e6a4f8e-42fb-4ecf-9de9-23f1cae9af0c	10000000-0000-0000-0000-000000000002	STATUS_CHANGE	blood_requests	30000000-0000-0000-0000-000000000006	{"status": "expired", "units_fulfilled": 0}	{"status": "open", "units_fulfilled": 0}	\N	2026-12-01 20:02:41.042943+05
30f8034d-6366-448c-91c3-e696cbabd7b2	10000000-0000-0000-0000-000000000003	STATUS_CHANGE	blood_requests	30000000-0000-0000-0000-000000000009	{"status": "expired", "units_fulfilled": 0}	{"status": "open", "units_fulfilled": 0}	\N	2026-12-01 20:02:41.044702+05
55125604-ca92-4d78-b215-9aa850712dc9	10000000-0000-0000-0000-000000000005	STATUS_CHANGE	blood_requests	30000000-0000-0000-0000-000000000019	{"status": "expired", "units_fulfilled": 0}	{"status": "open", "units_fulfilled": 0}	\N	2026-12-01 20:02:41.045672+05
28fc1c46-5d9e-4eda-85a3-9ef7a9473581	10000000-0000-0000-0000-000000000001	LOGIN_SUCCESS	users	10000000-0000-0000-0000-000000000001	\N	\N	198.51.100.11	2026-12-01 20:02:43.307636+05
7d598d9c-7eaa-423d-97ba-107ace6ff4a9	10000000-0000-0000-0000-000000000002	LOGIN_SUCCESS	users	10000000-0000-0000-0000-000000000002	\N	\N	198.51.100.12	2026-12-01 20:02:43.351582+05
5209ac78-af66-4ec1-8a88-62c964061545	20000000-0000-0000-0000-000000000001	LOGIN_SUCCESS	users	20000000-0000-0000-0000-000000000001	\N	\N	198.51.100.13	2026-12-01 20:02:43.382109+05
eddafbc5-2d18-4df2-925e-18b9fe7d6015	10000000-0000-0000-0000-000000000001	STATUS_CHANGE	blood_requests	670b8384-e356-43ab-8db3-57996b1a5c5a	{"status": "open", "units_fulfilled": 0}	{"status": "fulfilled", "units_fulfilled": 1}	\N	2026-12-01 20:02:43.727615+05
70c1821f-a3d8-4850-8933-747ca56c9f31	20000000-0000-0000-0000-000000000001	ACCEPT_MATCH	request_matches	c4713260-8c77-4c0d-9831-c8a916541d80	{"request_id": "670b8384-e356-43ab-8db3-57996b1a5c5a", "match_status": "notified", "request_status": "open", "units_fulfilled": 0}	{"request_id": "670b8384-e356-43ab-8db3-57996b1a5c5a", "match_status": "accepted", "request_status": "fulfilled", "units_fulfilled": 1, "closed_remaining_notified_count": 0}	203.0.113.73	2026-12-01 20:02:43.727615+05
d4821720-b372-43e8-8c32-7b2b23cca54b	20000000-0000-0000-0000-000000000001	REQUEST_FULFILLED	blood_requests	670b8384-e356-43ab-8db3-57996b1a5c5a	{"status": "open", "units_fulfilled": 0}	{"status": "fulfilled", "units_fulfilled": 1, "closed_remaining_notified_count": 0}	203.0.113.73	2026-12-01 20:02:43.727615+05
2d44e13b-591f-420d-b1ab-46791ad087f6	10000000-0000-0000-0000-000000000001	CONTACT_REVEALED	request_matches	c4713260-8c77-4c0d-9831-c8a916541d80	\N	{"donor_id": "20000000-0000-0000-0000-000000000001", "request_id": "670b8384-e356-43ab-8db3-57996b1a5c5a", "hospital_id": "10000000-0000-0000-0000-000000000001", "revealed_to_hospital": true}	203.0.113.77	2026-12-01 20:02:43.762537+05
23539d91-7ea2-4a07-8f5e-98d7e72861a2	20000000-0000-0000-0000-000000000005	DECLINE_MATCH	request_matches	68cde20e-5d51-45f0-814f-557282a9a53c	{"status": "notified", "request_id": "2adc99ff-b023-471d-9b53-137711ada28a"}	{"status": "declined", "request_id": "2adc99ff-b023-471d-9b53-137711ada28a", "decline_reason": "Out of station"}	198.51.100.55	2026-12-01 20:02:43.785083+05
c59e7149-4e21-48cd-b11b-59723231c70a	20000000-0000-0000-0000-000000000001	ACCEPT_MATCH	request_matches	364aba9b-1eb4-41a2-9229-a27d4ad3b08c	{"request_id": "d0f68ad3-6c51-4648-9970-39f0de9c9fc0", "match_status": "notified", "request_status": "open", "units_fulfilled": 0}	{"request_id": "d0f68ad3-6c51-4648-9970-39f0de9c9fc0", "match_status": "accepted", "request_status": "open", "units_fulfilled": 1, "closed_remaining_notified_count": 0}	10.0.0.29	2026-12-01 20:02:46.693052+05
254454f7-6c48-410d-9463-b26175b3e148	20000000-0000-0000-0000-000000000007	ACCEPT_MATCH	request_matches	074eab42-3d1d-4d43-b786-3e51a64c7d94	{"request_id": "d0f68ad3-6c51-4648-9970-39f0de9c9fc0", "match_status": "notified", "request_status": "open", "units_fulfilled": 1}	{"request_id": "d0f68ad3-6c51-4648-9970-39f0de9c9fc0", "match_status": "accepted", "request_status": "open", "units_fulfilled": 2, "closed_remaining_notified_count": 0}	10.0.0.29	2026-12-01 20:02:46.828126+05
e1f9befa-7a4a-4117-8483-6a317e3b0ba8	10000000-0000-0000-0000-000000000001	STATUS_CHANGE	blood_requests	d0f68ad3-6c51-4648-9970-39f0de9c9fc0	{"status": "open", "units_fulfilled": 2}	{"status": "fulfilled", "units_fulfilled": 3}	\N	2026-12-01 20:02:46.847241+05
14451ea1-4eae-433f-8148-e53d4d5c7d4b	20000000-0000-0000-0000-000000000004	ACCEPT_MATCH	request_matches	8548ed0c-f888-42e8-b095-fa41c3396271	{"request_id": "d0f68ad3-6c51-4648-9970-39f0de9c9fc0", "match_status": "notified", "request_status": "open", "units_fulfilled": 2}	{"request_id": "d0f68ad3-6c51-4648-9970-39f0de9c9fc0", "match_status": "accepted", "request_status": "fulfilled", "units_fulfilled": 3, "closed_remaining_notified_count": 7}	10.0.0.29	2026-12-01 20:02:46.847241+05
8d428f7f-a0ac-490e-8269-961fc3c13f48	20000000-0000-0000-0000-000000000004	REQUEST_FULFILLED	blood_requests	d0f68ad3-6c51-4648-9970-39f0de9c9fc0	{"status": "open", "units_fulfilled": 2}	{"status": "fulfilled", "units_fulfilled": 3, "closed_remaining_notified_count": 7}	10.0.0.29	2026-12-01 20:02:46.847241+05
36631537-095e-46ee-b6d1-a8d6db889bf2	10000000-0000-0000-0000-000000000001	LOGIN_SUCCESS	users	10000000-0000-0000-0000-000000000001	\N	\N	127.0.0.1	2026-12-01 20:02:47.211505+05
1b6e329e-4bbc-414f-83e5-a2ba42f4e73c	20000000-0000-0000-0000-000000000001	LOGIN_SUCCESS	users	20000000-0000-0000-0000-000000000001	\N	\N	127.0.0.1	2026-12-01 20:02:47.253365+05
fc3005df-9f7c-46d1-bcd5-71d800a5acb9	10000000-0000-0000-0000-000000000001	STATUS_CHANGE	blood_requests	0d8a243c-202d-43a5-ae9f-0e5d7e90e40d	{"status": "open", "units_fulfilled": 0}	{"status": "fulfilled", "units_fulfilled": 1}	\N	2026-12-01 20:02:47.299323+05
9e907ecb-6611-428d-b533-ddc6153a8149	20000000-0000-0000-0000-000000000001	ACCEPT_MATCH	request_matches	1fd2be51-6813-4b1a-9e3b-a23aac7b2d9c	{"request_id": "0d8a243c-202d-43a5-ae9f-0e5d7e90e40d", "match_status": "notified", "request_status": "open", "units_fulfilled": 0}	{"request_id": "0d8a243c-202d-43a5-ae9f-0e5d7e90e40d", "match_status": "accepted", "request_status": "fulfilled", "units_fulfilled": 1, "closed_remaining_notified_count": 0}	127.0.0.1	2026-12-01 20:02:47.299323+05
6301e353-132f-4412-b782-9cc3d4df71a5	20000000-0000-0000-0000-000000000001	REQUEST_FULFILLED	blood_requests	0d8a243c-202d-43a5-ae9f-0e5d7e90e40d	{"status": "open", "units_fulfilled": 0}	{"status": "fulfilled", "units_fulfilled": 1, "closed_remaining_notified_count": 0}	127.0.0.1	2026-12-01 20:02:47.299323+05
7f94b18c-0e95-42f9-8169-6e09a84f863a	10000000-0000-0000-0000-000000000001	CONTACT_REVEALED	request_matches	1fd2be51-6813-4b1a-9e3b-a23aac7b2d9c	\N	{"donor_id": "20000000-0000-0000-0000-000000000001", "request_id": "0d8a243c-202d-43a5-ae9f-0e5d7e90e40d", "hospital_id": "10000000-0000-0000-0000-000000000001", "revealed_to_hospital": true}	127.0.0.1	2026-12-01 20:02:47.326512+05
f3b43e73-345c-44c5-aa34-6727ad8e6ec4	00000000-0000-0000-0000-000000000001	LOGIN_SUCCESS	users	00000000-0000-0000-0000-000000000001	\N	\N	203.0.113.101	2026-12-01 20:02:49.730923+05
3aa622cb-922b-405a-b6c3-849187b4338c	20000000-0000-0000-0000-000000000001	LOGIN_SUCCESS	users	20000000-0000-0000-0000-000000000001	\N	\N	203.0.113.102	2026-12-01 20:02:49.775866+05
6f77a776-1dae-4f30-94e0-97c7791d685e	10000000-0000-0000-0000-000000000001	LOGIN_SUCCESS	users	10000000-0000-0000-0000-000000000001	\N	\N	203.0.113.103	2026-12-01 20:02:49.816999+05
16cb7f79-3478-466d-8ccd-b0fac5cba33b	20000000-0000-0000-0000-000000000001	LOGIN_SUCCESS	users	20000000-0000-0000-0000-000000000001	\N	\N	203.0.113.105	2026-12-01 20:02:50.132381+05
81547c13-5d5e-4157-abc7-633f6d146ced	10000000-0000-0000-0000-000000000001	STATUS_CHANGE	blood_requests	47b1e0e8-0e3e-49f2-a399-e170359492e5	{"status": "open", "units_fulfilled": 1}	{"status": "fulfilled", "units_fulfilled": 1}	\N	2026-12-01 20:02:51.788453+05
7d0d4637-8925-4772-91f9-8d2dcd87ee55	10000000-0000-0000-0000-000000000002	STATUS_CHANGE	blood_requests	1bca492a-70e6-4e83-8cf8-40114bf85561	{"status": "open", "units_fulfilled": 0}	{"status": "cancelled", "units_fulfilled": 0}	\N	2026-12-01 20:02:51.807149+05
c9e3f064-30ed-453b-98b4-95e7cd28e45b	20000000-0000-0000-0000-000000000010	LOGIN_SUCCESS	users	20000000-0000-0000-0000-000000000010	\N	\N	127.0.0.1	2026-12-01 20:05:04.247357+05
a3a4fe0a-73e4-48be-b7e7-4a52fc27c750	10000000-0000-0000-0000-000000000001	LOGIN_SUCCESS	users	10000000-0000-0000-0000-000000000001	\N	\N	127.0.0.1	2026-12-01 20:05:04.288592+05
57056db7-89bd-43ee-948b-36d970bf825b	20000000-0000-0000-0000-000000000010	DECLINE_MATCH	request_matches	40000000-0000-0000-0000-000000000005	{"status": "notified", "request_id": "30000000-0000-0000-0000-000000000002"}	{"status": "declined", "request_id": "30000000-0000-0000-0000-000000000002", "decline_reason": "Traveling outside Karachi for 3 days"}	127.0.0.1	2026-12-01 20:05:04.579085+05
e0d36a6d-6afa-415d-9f63-ba2dc36fb3e4	20000000-0000-0000-0000-000000000010	ACCEPT_MATCH	request_matches	40000000-0000-0000-0000-000000000005	{"request_id": "30000000-0000-0000-0000-000000000002", "match_status": "notified", "request_status": "open", "units_fulfilled": 0}	{"request_id": "30000000-0000-0000-0000-000000000002", "match_status": "accepted", "request_status": "open", "units_fulfilled": 1, "closed_remaining_notified_count": 0}	127.0.0.1	2026-12-01 20:05:04.59226+05
2827ff31-2117-4a4c-94a5-58f7cd4cb084	00000000-0000-0000-0000-000000000001	REJECT_HOSPITAL	hospitals	10000000-0000-0000-0000-000000000005	{"rejection_reason": null, "verification_status": "pending"}	{"rejection_reason": "Submitted PDF certificate scan is blurry and illegible", "verification_status": "rejected"}	127.0.0.1	2026-12-01 20:05:06.94322+05
68b9d890-e544-46c6-b4dc-5f619e1b2ebe	00000000-0000-0000-0000-000000000001	VERIFY_HOSPITAL	hospitals	10000000-0000-0000-0000-000000000005	{"rejection_reason": "Submitted PDF certificate scan is blurry and illegible", "verification_status": "rejected"}	{"rejection_reason": null, "verification_status": "verified"}	127.0.0.1	2026-12-01 20:05:06.961057+05
533a2ae8-3c6b-4820-8d92-c399c17689dd	00000000-0000-0000-0000-000000000001	BLOCK_USER	users	20000000-0000-0000-0000-000000000005	{"status": "active"}	{"status": "blocked"}	127.0.0.1	2026-12-01 20:05:07.033775+05
16207e8a-21a0-49ca-9265-3ff9b3846122	20000000-0000-0000-0000-000000000005	LOGIN_BLOCKED	users	20000000-0000-0000-0000-000000000005	\N	\N	127.0.0.1	2026-12-01 20:05:07.088291+05
bd8854ea-636a-4562-b1b3-e8f0ae60e415	00000000-0000-0000-0000-000000000001	UNBLOCK_USER	users	20000000-0000-0000-0000-000000000005	{"status": "blocked"}	{"status": "active"}	127.0.0.1	2026-12-01 20:05:07.100695+05
a7a08efb-b420-4722-9d44-e1af1f3fb879	00000000-0000-0000-0000-000000000001	CREATE_CITY	cities	15	\N	{"id": 15, "province": "Sindh", "city_name": "Sukkur Test City"}	127.0.0.1	2026-12-01 20:05:07.114859+05
25533d22-a639-4bdc-b6d3-01bdd44bfb44	00000000-0000-0000-0000-000000000001	UPDATE_CITY	cities	15	{"id": 15, "province": "Sindh", "city_name": "Sukkur Test City"}	{"id": 15, "province": "Sindh", "city_name": "Sukkur Updated"}	127.0.0.1	2026-12-01 20:05:07.130548+05
ff42a1b1-9f18-4dc4-aa0d-8a5a1d69bd6e	00000000-0000-0000-0000-000000000001	DELETE_CITY	cities	15	{"id": 15, "province": "Sindh", "city_name": "Sukkur Updated"}	\N	127.0.0.1	2026-12-01 20:05:07.15712+05
9b4821e9-17ad-4829-aaeb-223c0edf03d6	00000000-0000-0000-0000-000000000001	UPDATE_SETTINGS	settings	system_config	{"top_n": "5", "cool_down_days": "90", "critical_top_n": "10", "platform_phone": "+92-21-111-366-676", "emergency_hotline": "1122", "urgent_expiry_hours": "6", "match_weight_recency": "20", "critical_expiry_hours": "2", "match_weight_same_city": "25", "max_broadcast_radius_km": "25", "match_weight_exact_group": "40", "match_weight_nearby_city": "10", "match_weight_response_rate": "15", "match_penalty_recent_decline": "10", "match_response_window_minutes": "120", "match_penalty_recent_notification_24h": "15", "critical_match_response_window_minutes": "30"}	{"top_n": 6, "cool_down_days": 95, "match_weight_exact_group": 45, "critical_match_response_window_minutes": 25}	127.0.0.1	2026-12-01 20:05:07.19249+05
4d7fdebe-8735-4b95-b0ce-cfd3835cadc9	00000000-0000-0000-0000-000000000001	EXPORT_CSV	requests	\N	\N	{"export_type": "requests"}	127.0.0.1	2026-12-01 20:05:07.22552+05
e0585729-12c2-4678-b3e0-6aa89b38ba54	00000000-0000-0000-0000-000000000001	EXPORT_CSV	donors	\N	\N	{"export_type": "donors"}	127.0.0.1	2026-12-01 20:05:07.23833+05
f530f218-2ee2-4353-9591-885e17867f20	00000000-0000-0000-0000-000000000001	EXPORT_CSV	hospitals	\N	\N	{"export_type": "hospitals"}	127.0.0.1	2026-12-01 20:05:07.255895+05
fe8c462e-f32e-43b1-98d6-405dc02f60c8	00000000-0000-0000-0000-000000000001	EXPORT_CSV	audit-logs	\N	\N	{"export_type": "audit-logs"}	127.0.0.1	2026-12-01 20:05:07.266416+05
2a445f2c-0750-4c2a-8945-fe42f005ca61	10000000-0000-0000-0000-000000000001	STATUS_CHANGE	blood_requests	30000000-0000-0000-0000-000000000003	{"status": "open", "units_fulfilled": 0}	{"status": "expired", "units_fulfilled": 0}	\N	2026-12-01 20:05:09.459522+05
74ab0dd7-5705-4ab2-9418-fe42a404e607	10000000-0000-0000-0000-000000000001	STATUS_CHANGE	blood_requests	c213ddb5-94ab-4cae-a081-4219c674de28	{"status": "open", "units_fulfilled": 0}	{"status": "expired", "units_fulfilled": 0}	\N	2026-12-01 20:05:09.459522+05
fdcb6b2e-df65-46e4-bd8e-76387c7fc5cb	10000000-0000-0000-0000-000000000002	STATUS_CHANGE	blood_requests	30000000-0000-0000-0000-000000000006	{"status": "open", "units_fulfilled": 0}	{"status": "expired", "units_fulfilled": 0}	\N	2026-12-01 20:05:09.459522+05
40382617-dccc-4cac-a7d9-8d73ebe7cedc	10000000-0000-0000-0000-000000000003	STATUS_CHANGE	blood_requests	30000000-0000-0000-0000-000000000009	{"status": "open", "units_fulfilled": 0}	{"status": "expired", "units_fulfilled": 0}	\N	2026-12-01 20:05:09.459522+05
023750fd-afd2-4174-8257-cacd10ac4d21	10000000-0000-0000-0000-000000000003	STATUS_CHANGE	blood_requests	30000000-0000-0000-0000-000000000011	{"status": "open", "units_fulfilled": 0}	{"status": "expired", "units_fulfilled": 0}	\N	2026-12-01 20:05:09.459522+05
208847be-006e-47d2-8a0d-7e84059bf38e	10000000-0000-0000-0000-000000000004	STATUS_CHANGE	blood_requests	30000000-0000-0000-0000-000000000014	{"status": "open", "units_fulfilled": 0}	{"status": "expired", "units_fulfilled": 0}	\N	2026-12-01 20:05:09.459522+05
34ea15f3-42b2-445e-aae2-5e2bb3192cb3	10000000-0000-0000-0000-000000000004	STATUS_CHANGE	blood_requests	30000000-0000-0000-0000-000000000015	{"status": "open", "units_fulfilled": 0}	{"status": "expired", "units_fulfilled": 0}	\N	2026-12-01 20:05:09.459522+05
8131b51e-8943-45fa-b80a-f93e3494e74a	10000000-0000-0000-0000-000000000005	STATUS_CHANGE	blood_requests	30000000-0000-0000-0000-000000000018	{"status": "open", "units_fulfilled": 0}	{"status": "expired", "units_fulfilled": 0}	\N	2026-12-01 20:05:09.459522+05
47a01e95-fd82-47de-ae2d-3c1c1306c5db	10000000-0000-0000-0000-000000000005	STATUS_CHANGE	blood_requests	30000000-0000-0000-0000-000000000019	{"status": "open", "units_fulfilled": 0}	{"status": "expired", "units_fulfilled": 0}	\N	2026-12-01 20:05:09.459522+05
cc49cb99-2cbf-4871-aded-40dddfc0d553	\N	REQUEST_EXPIRED	blood_requests	30000000-0000-0000-0000-000000000003	{"status": "open", "required_by": "2026-11-30T21:00:00.000Z", "units_fulfilled": 0}	{"actor": "system", "status": "expired", "no_response_matches_count": 0}	system	2026-12-01 20:05:09.459522+05
f183570e-7c33-48c7-8027-79bd76a444d1	\N	REQUEST_EXPIRED	blood_requests	c213ddb5-94ab-4cae-a081-4219c674de28	{"status": "open", "required_by": "2026-12-01T14:50:09.453Z", "units_fulfilled": 0}	{"actor": "system", "status": "expired", "no_response_matches_count": 1}	system	2026-12-01 20:05:09.459522+05
e4c7a919-cd19-4936-abdf-a5872fc3d502	\N	REQUEST_EXPIRED	blood_requests	30000000-0000-0000-0000-000000000006	{"status": "open", "required_by": "2026-12-01T07:00:00.000Z", "units_fulfilled": 0}	{"actor": "system", "status": "expired", "no_response_matches_count": 0}	system	2026-12-01 20:05:09.459522+05
72365f2c-5350-4cd6-9b21-0d8ff19ac3b3	\N	REQUEST_EXPIRED	blood_requests	30000000-0000-0000-0000-000000000009	{"status": "open", "required_by": "2026-11-30T20:00:00.000Z", "units_fulfilled": 0}	{"actor": "system", "status": "expired", "no_response_matches_count": 0}	system	2026-12-01 20:05:09.459522+05
6f12ef89-6853-4042-9c60-cdee8ae57791	\N	REQUEST_EXPIRED	blood_requests	30000000-0000-0000-0000-000000000011	{"status": "open", "required_by": "2026-12-01T13:00:00.000Z", "units_fulfilled": 0}	{"actor": "system", "status": "expired", "no_response_matches_count": 0}	system	2026-12-01 20:05:09.459522+05
aedff3cc-0d5f-461d-9b26-9ab1d9c8cb18	\N	REQUEST_EXPIRED	blood_requests	30000000-0000-0000-0000-000000000014	{"status": "open", "required_by": "2026-11-30T22:00:00.000Z", "units_fulfilled": 0}	{"actor": "system", "status": "expired", "no_response_matches_count": 0}	system	2026-12-01 20:05:09.459522+05
dc7fe94a-6525-4dda-872b-dbe16185d579	\N	REQUEST_EXPIRED	blood_requests	30000000-0000-0000-0000-000000000015	{"status": "open", "required_by": "2026-12-01T09:00:00.000Z", "units_fulfilled": 0}	{"actor": "system", "status": "expired", "no_response_matches_count": 0}	system	2026-12-01 20:05:09.459522+05
af6f9215-76d6-4218-a021-04a327947445	\N	REQUEST_EXPIRED	blood_requests	30000000-0000-0000-0000-000000000018	{"status": "open", "required_by": "2026-12-01T05:00:00.000Z", "units_fulfilled": 0}	{"actor": "system", "status": "expired", "no_response_matches_count": 0}	system	2026-12-01 20:05:09.459522+05
321af3ad-9b20-4c02-b700-96c8392a6f83	\N	REQUEST_EXPIRED	blood_requests	30000000-0000-0000-0000-000000000019	{"status": "open", "required_by": "2026-12-01T11:00:00.000Z", "units_fulfilled": 0}	{"actor": "system", "status": "expired", "no_response_matches_count": 0}	system	2026-12-01 20:05:09.459522+05
57615e8d-8b9b-4ac6-bf03-3ae76d28fb64	\N	MATCH_RESPONSE_TIMEOUT	blood_requests	30000000-0000-0000-0000-000000000002	\N	{"actor": "system", "window_minutes": 120, "timed_out_matches_count": 3}	system	2026-12-01 20:05:09.459522+05
4f408f85-546e-44c9-9fb6-be6c42763ca2	\N	NOTIFY_NEXT_BATCH	blood_requests	30000000-0000-0000-0000-000000000002	\N	{"actor": "system", "pool_scope": "local_city", "newly_notified_count": 0, "marked_no_response_count": 0}	system	2026-12-01 20:05:09.459522+05
f2db3011-a9c8-4b4f-a0d9-6871e7037cd0	10000000-0000-0000-0000-000000000001	STATUS_CHANGE	blood_requests	e0b2a5d6-bcaa-4e4c-bf4b-b5f885e4cac7	{"status": "open", "units_fulfilled": 0}	{"status": "expired", "units_fulfilled": 0}	\N	2026-12-01 20:05:09.533912+05
88c59c1a-b4c1-449b-80b9-ac4c6e71a88d	\N	REQUEST_EXPIRED	blood_requests	e0b2a5d6-bcaa-4e4c-bf4b-b5f885e4cac7	{"status": "open", "required_by": "2026-12-01T15:00:09.531Z", "units_fulfilled": 0}	{"actor": "system", "status": "expired", "no_response_matches_count": 0}	system	2026-12-01 20:05:09.533912+05
fe50cdd8-3261-4873-9b8a-b8ff09e772a1	\N	MATCH_RESPONSE_TIMEOUT	blood_requests	cbb9756b-40ad-46b2-bd53-effbdc7c2694	\N	{"actor": "system", "window_minutes": 30, "timed_out_matches_count": 1}	system	2026-12-01 20:05:09.649313+05
7a517549-e480-4aa3-9a8b-928802f166ef	\N	NOTIFY_NEXT_BATCH	blood_requests	cbb9756b-40ad-46b2-bd53-effbdc7c2694	\N	{"actor": "system", "pool_scope": "widened_all_cities", "newly_notified_count": 10, "marked_no_response_count": 0}	system	2026-12-01 20:05:09.649313+05
b2d68720-d8f2-4404-a349-61db149204e5	20000000-0000-0000-0000-000000000010	LOGIN_SUCCESS	users	20000000-0000-0000-0000-000000000010	\N	\N	127.0.0.1	2026-12-01 20:05:09.810156+05
8332eaf1-15ce-4703-ade2-a00919641cc0	10000000-0000-0000-0000-000000000001	STATUS_CHANGE	blood_requests	30000000-0000-0000-0000-000000000003	{"status": "expired", "units_fulfilled": 0}	{"status": "open", "units_fulfilled": 0}	\N	2026-12-01 20:05:09.864632+05
3ca5a38f-72ab-4ec0-b562-04e43fcbb3eb	10000000-0000-0000-0000-000000000002	STATUS_CHANGE	blood_requests	30000000-0000-0000-0000-000000000006	{"status": "expired", "units_fulfilled": 0}	{"status": "open", "units_fulfilled": 0}	\N	2026-12-01 20:05:09.869139+05
fee41c43-57f3-46b9-955e-9a6a52488c81	10000000-0000-0000-0000-000000000003	STATUS_CHANGE	blood_requests	30000000-0000-0000-0000-000000000009	{"status": "expired", "units_fulfilled": 0}	{"status": "open", "units_fulfilled": 0}	\N	2026-12-01 20:05:09.872073+05
bbce5aad-bf2a-48fe-b1a4-ce8c84940cfd	10000000-0000-0000-0000-000000000003	STATUS_CHANGE	blood_requests	30000000-0000-0000-0000-000000000011	{"status": "expired", "units_fulfilled": 0}	{"status": "open", "units_fulfilled": 0}	\N	2026-12-01 20:05:09.873379+05
ce25e014-481d-421a-b8d0-b4c8863504d6	10000000-0000-0000-0000-000000000004	STATUS_CHANGE	blood_requests	30000000-0000-0000-0000-000000000014	{"status": "expired", "units_fulfilled": 0}	{"status": "open", "units_fulfilled": 0}	\N	2026-12-01 20:05:09.875573+05
9ba6a042-6e17-4a13-b28e-fa7d9be83b85	10000000-0000-0000-0000-000000000004	STATUS_CHANGE	blood_requests	30000000-0000-0000-0000-000000000015	{"status": "expired", "units_fulfilled": 0}	{"status": "open", "units_fulfilled": 0}	\N	2026-12-01 20:05:09.876716+05
bbe1f51b-f611-4e0c-933e-049993c29d82	10000000-0000-0000-0000-000000000005	STATUS_CHANGE	blood_requests	30000000-0000-0000-0000-000000000018	{"status": "expired", "units_fulfilled": 0}	{"status": "open", "units_fulfilled": 0}	\N	2026-12-01 20:05:09.877716+05
a48a4419-8386-4e0e-a4c2-91c5a22d0cca	10000000-0000-0000-0000-000000000005	STATUS_CHANGE	blood_requests	30000000-0000-0000-0000-000000000019	{"status": "expired", "units_fulfilled": 0}	{"status": "open", "units_fulfilled": 0}	\N	2026-12-01 20:05:09.87865+05
28e796c1-cf40-48dc-b2ae-cf89923056b4	\N	LOGIN_FAILURE	users	\N	\N	{"email": "nonexistent.user.999@donornexa.pk", "reason": "user_not_found"}	127.0.0.1	2026-12-01 20:05:13.377582+05
5c303e23-62ba-465b-8262-1ac6729e242e	00000000-0000-0000-0000-000000000001	LOGIN_FAILURE	users	\N	\N	{"email": "admin@donornexa.pk", "reason": "bad_password"}	127.0.0.1	2026-12-01 20:05:13.398979+05
3a1ff7fe-dbe6-46c3-a88d-b300173549db	20000000-0000-0000-0000-000000000031	LOGIN_BLOCKED	users	20000000-0000-0000-0000-000000000031	\N	\N	127.0.0.1	2026-12-01 20:05:13.418754+05
d474fb01-79f8-4046-9186-1c56ddc8c0c1	00000000-0000-0000-0000-000000000001	LOGIN_SUCCESS	users	00000000-0000-0000-0000-000000000001	\N	\N	127.0.0.1	2026-12-01 20:05:13.436138+05
b3b2e8ec-6920-442f-b77f-8b180873c78c	00000000-0000-0000-0000-000000000001	LOGOUT	users	00000000-0000-0000-0000-000000000001	\N	\N	127.0.0.1	2026-12-01 20:05:13.479496+05
960bbf95-1589-40e7-aad8-0d7a4ef8f2e9	\N	REGISTER_HOSPITAL	hospitals	1eda8758-2e90-4ee8-8f09-8850ccc06080	\N	{"licence_no": "SHCC-KHI-2026-9999", "hospital_name": "Metropolitan Blood & Trauma Hospital", "verification_status": "pending"}	127.0.0.1	2026-12-01 20:05:12.955581+05
0867a15d-9fec-4f4c-a068-611a0d096339	\N	REGISTER_DONOR	donors	a3a66d03-7696-40f4-bd1d-4d06cd432ddd	\N	{"email": "tc01.donor@example.com", "city_id": 1, "blood_group": "B+"}	127.0.0.1	2026-12-01 20:05:12.504774+05
b463dba3-b261-4032-a70e-6052e54d066a	10000000-0000-0000-0000-000000000002	LOGIN_SUCCESS	users	10000000-0000-0000-0000-000000000002	\N	\N	127.0.0.1	2026-12-01 20:05:15.578456+05
41fdf353-418d-4dd0-9f20-730fbeb3bf59	10000000-0000-0000-0000-000000000001	LOGIN_SUCCESS	users	10000000-0000-0000-0000-000000000001	\N	\N	127.0.0.1	2026-12-01 20:05:15.63955+05
9b958a73-9be3-49d9-b2ab-39d8f7bde229	10000000-0000-0000-0000-000000000005	LOGIN_SUCCESS	users	10000000-0000-0000-0000-000000000005	\N	\N	127.0.0.1	2026-12-01 20:05:15.676557+05
6bb698e0-9fbb-4c31-8876-9673f1a26a09	20000000-0000-0000-0000-000000000010	LOGIN_SUCCESS	users	20000000-0000-0000-0000-000000000010	\N	\N	127.0.0.1	2026-12-01 20:05:15.708538+05
e7e14821-5b0f-423d-abb7-95f16db50d6c	10000000-0000-0000-0000-000000000002	CREATE_BLOOD_REQUEST	blood_requests	acb9bad4-7b92-4a15-9838-da3728211cfb	\N	{"urgency": "urgent", "pool_scope": "local_city", "blood_group": "A+", "required_by": "2026-12-01T23:05:15.852Z", "units_needed": 2, "matched_donors_count": 3}	127.0.0.1	2026-12-01 20:05:15.86054+05
12399dd6-7b83-43b2-a3fa-35f55af59dce	10000000-0000-0000-0000-000000000002	CREATE_BLOOD_REQUEST	blood_requests	0ac68070-7a34-4b9f-8fb6-1489618fe0b9	\N	{"urgency": "critical", "pool_scope": "widened_all_cities", "blood_group": "O-", "required_by": "2026-12-01T17:05:15.895Z", "units_needed": 1, "matched_donors_count": 1}	127.0.0.1	2026-12-01 20:05:15.907154+05
fb63f127-b2b2-4d32-b668-46322c53a944	10000000-0000-0000-0000-000000000002	CREATE_BLOOD_REQUEST	blood_requests	99677df4-0a03-40e1-a841-ec292f9291a1	\N	{"urgency": "critical", "pool_scope": "widened_all_cities", "blood_group": "O-", "required_by": "2026-12-01T17:05:15.918Z", "units_needed": 1, "matched_donors_count": 1}	127.0.0.1	2026-12-01 20:05:15.925179+05
fbbe4279-7ca2-4258-9c8f-0a1c9a7f058e	10000000-0000-0000-0000-000000000002	CREATE_BLOOD_REQUEST	blood_requests	4ca2c671-63b7-4050-a10e-1d4740c36207	\N	{"urgency": "critical", "pool_scope": "widened_all_cities", "blood_group": "O-", "required_by": "2026-12-01T17:05:15.936Z", "units_needed": 1, "matched_donors_count": 1}	127.0.0.1	2026-12-01 20:05:15.942497+05
24107115-4e4a-4a6b-ae93-ac34ca20b3bc	10000000-0000-0000-0000-000000000002	CREATE_BLOOD_REQUEST	blood_requests	2bd1fbd3-ac25-4b7b-a607-02c4c00102d9	\N	{"urgency": "normal", "pool_scope": "local_city", "blood_group": "A+", "required_by": "2026-12-02T03:05:16.063Z", "units_needed": 1, "matched_donors_count": 3}	127.0.0.1	2026-12-01 20:05:16.072423+05
95cb1870-9328-48e4-a32a-2fc8995eb1d0	10000000-0000-0000-0000-000000000002	STATUS_CHANGE	blood_requests	2bd1fbd3-ac25-4b7b-a607-02c4c00102d9	{"status": "open", "units_fulfilled": 0}	{"status": "fulfilled", "units_fulfilled": 1}	\N	2026-12-01 20:05:16.105702+05
666c95e0-0fe0-4944-b5e2-081969552dea	20000000-0000-0000-0000-000000000010	ACCEPT_MATCH	request_matches	cd9837f9-e846-44c4-92d9-789103a2a014	{"request_id": "2bd1fbd3-ac25-4b7b-a607-02c4c00102d9", "match_status": "notified", "request_status": "open", "units_fulfilled": 0}	{"request_id": "2bd1fbd3-ac25-4b7b-a607-02c4c00102d9", "match_status": "accepted", "request_status": "fulfilled", "units_fulfilled": 1, "closed_remaining_notified_count": 2}	127.0.0.1	2026-12-01 20:05:16.105702+05
bc21b923-98ee-4c70-9b60-992c13b61a9b	20000000-0000-0000-0000-000000000010	REQUEST_FULFILLED	blood_requests	2bd1fbd3-ac25-4b7b-a607-02c4c00102d9	{"status": "open", "units_fulfilled": 0}	{"status": "fulfilled", "units_fulfilled": 1, "closed_remaining_notified_count": 2}	127.0.0.1	2026-12-01 20:05:16.105702+05
fa8c2e69-42be-4ee4-8b78-4714cd545c3e	10000000-0000-0000-0000-000000000002	CONTACT_REVEALED	request_matches	cd9837f9-e846-44c4-92d9-789103a2a014	\N	{"donor_id": "20000000-0000-0000-0000-000000000010", "request_id": "2bd1fbd3-ac25-4b7b-a607-02c4c00102d9", "hospital_id": "10000000-0000-0000-0000-000000000002", "revealed_to_hospital": true}	127.0.0.1	2026-12-01 20:05:16.126924+05
b99a9508-713b-4ef7-9420-2bd492cc9562	10000000-0000-0000-0000-000000000002	CREATE_BLOOD_REQUEST	blood_requests	c4115263-ce3b-4496-91c6-9edcd4bd6bfa	\N	{"urgency": "normal", "pool_scope": "local_city", "blood_group": "B+", "required_by": "2026-12-02T01:05:16.130Z", "units_needed": 1, "matched_donors_count": 2}	127.0.0.1	2026-12-01 20:05:16.139581+05
704088b1-9ed5-4dab-89d9-5085dcb47430	10000000-0000-0000-0000-000000000002	STATUS_CHANGE	blood_requests	c4115263-ce3b-4496-91c6-9edcd4bd6bfa	{"status": "open", "units_fulfilled": 1}	{"status": "fulfilled", "units_fulfilled": 1}	\N	2026-12-01 20:05:16.164904+05
829b2366-ca54-425c-8d63-e9aa09d959e6	10000000-0000-0000-0000-000000000002	RECORD_DONATION	donations	2559cf12-e468-4e8d-aa3b-ff05d547e26c	\N	{"units": 1, "donor_id": "20000000-0000-0000-0000-000000000002", "match_id": "3bda7fbe-c8d7-4a17-9f4f-5e76ea29d7b0", "request_id": "c4115263-ce3b-4496-91c6-9edcd4bd6bfa", "blood_group": "B+"}	127.0.0.1	2026-12-01 20:05:16.164904+05
7dcc6497-e262-4708-91d7-b2d9cf0d1622	10000000-0000-0000-0000-000000000002	CREATE_BLOOD_REQUEST	blood_requests	3e48a600-037d-424d-bbf2-1b1d12bddb05	\N	{"urgency": "normal", "pool_scope": "local_city", "blood_group": "AB+", "required_by": "2026-12-02T01:05:16.178Z", "units_needed": 1, "matched_donors_count": 5}	127.0.0.1	2026-12-01 20:05:16.18522+05
3f8ce428-78bf-4ed7-898d-c175ee75d24b	10000000-0000-0000-0000-000000000002	STATUS_CHANGE	blood_requests	3e48a600-037d-424d-bbf2-1b1d12bddb05	{"status": "open", "units_fulfilled": 0}	{"status": "closed", "units_fulfilled": 0}	\N	2026-12-01 20:05:16.220832+05
94da0bda-37ab-487d-8a15-5d9487c79b67	10000000-0000-0000-0000-000000000002	CLOSE_BLOOD_REQUEST	blood_requests	3e48a600-037d-424d-bbf2-1b1d12bddb05	{"status": "open"}	{"status": "closed"}	127.0.0.1	2026-12-01 20:05:16.220832+05
89dbe9ca-0214-442b-9b72-2a05e3fdafd5	10000000-0000-0000-0000-000000000002	CREATE_BLOOD_REQUEST	blood_requests	ec7b33c8-8e90-458d-8789-24e2856e440e	\N	{"urgency": "normal", "pool_scope": "local_city", "blood_group": "AB+", "required_by": "2026-12-02T01:05:16.225Z", "units_needed": 1, "matched_donors_count": 5}	127.0.0.1	2026-12-01 20:05:16.231426+05
3f575488-0e08-48d9-96ad-b14ad20b0c16	10000000-0000-0000-0000-000000000002	STATUS_CHANGE	blood_requests	ec7b33c8-8e90-458d-8789-24e2856e440e	{"status": "open", "units_fulfilled": 0}	{"status": "cancelled", "units_fulfilled": 0}	\N	2026-12-01 20:05:16.248218+05
cc58fa0b-f738-48a1-9c98-786c82324b1a	10000000-0000-0000-0000-000000000002	CANCEL_BLOOD_REQUEST	blood_requests	ec7b33c8-8e90-458d-8789-24e2856e440e	{"status": "open", "trust_score": 99}	{"reason": "Patient discharged prior to transfusion", "status": "cancelled", "trust_score": 94}	127.0.0.1	2026-12-01 20:05:16.248218+05
e3b575a2-ca41-4cfd-b052-5fba4f8b6826	10000000-0000-0000-0000-000000000002	UPDATE_INVENTORY	blood_inventory	10000000-0000-0000-0000-000000000002	\N	{"updated_items": [{"blood_group": "B+", "units_available": 17}]}	127.0.0.1	2026-12-01 20:05:16.27832+05
69d702fe-917a-4823-9498-1210529ea0f7	20000000-0000-0000-0000-000000000001	ACCEPT_MATCH	request_matches	c60e68ca-ec56-45ee-be2b-c19365f30ef2	{"request_id": "656ecd8d-9218-4d26-852c-b2b73682ec73", "match_status": "notified", "request_status": "open", "units_fulfilled": 0}	{"request_id": "656ecd8d-9218-4d26-852c-b2b73682ec73", "match_status": "accepted", "request_status": "open", "units_fulfilled": 1, "closed_remaining_notified_count": 0}	10.0.0.29	2026-12-01 20:05:18.062754+05
dae1c5f6-f79d-47b1-8a63-2016bb711c13	20000000-0000-0000-0000-000000000003	ACCEPT_MATCH	request_matches	37e99e5f-06fc-4ac9-9eca-a6055a728fee	{"request_id": "656ecd8d-9218-4d26-852c-b2b73682ec73", "match_status": "notified", "request_status": "open", "units_fulfilled": 1}	{"request_id": "656ecd8d-9218-4d26-852c-b2b73682ec73", "match_status": "accepted", "request_status": "open", "units_fulfilled": 2, "closed_remaining_notified_count": 0}	10.0.0.29	2026-12-01 20:05:18.207573+05
44484774-e89f-4b30-a20f-669a6059f059	10000000-0000-0000-0000-000000000001	STATUS_CHANGE	blood_requests	656ecd8d-9218-4d26-852c-b2b73682ec73	{"status": "open", "units_fulfilled": 2}	{"status": "fulfilled", "units_fulfilled": 3}	\N	2026-12-01 20:05:18.214897+05
04af8b00-dbf1-46f4-94e8-b4b019654e7e	20000000-0000-0000-0000-000000000004	ACCEPT_MATCH	request_matches	6a519b35-3c91-4956-9bf5-b81993fe9c56	{"request_id": "656ecd8d-9218-4d26-852c-b2b73682ec73", "match_status": "notified", "request_status": "open", "units_fulfilled": 2}	{"request_id": "656ecd8d-9218-4d26-852c-b2b73682ec73", "match_status": "accepted", "request_status": "fulfilled", "units_fulfilled": 3, "closed_remaining_notified_count": 7}	10.0.0.29	2026-12-01 20:05:18.214897+05
024f3239-df44-4feb-98b6-1acb565d0ef0	20000000-0000-0000-0000-000000000004	REQUEST_FULFILLED	blood_requests	656ecd8d-9218-4d26-852c-b2b73682ec73	{"status": "open", "units_fulfilled": 2}	{"status": "fulfilled", "units_fulfilled": 3, "closed_remaining_notified_count": 7}	10.0.0.29	2026-12-01 20:05:18.214897+05
d02b1fdd-efa2-41a0-8b86-ba01725deff5	10000000-0000-0000-0000-000000000001	LOGIN_SUCCESS	users	10000000-0000-0000-0000-000000000001	\N	\N	127.0.0.1	2026-12-01 20:05:18.588672+05
c9486ce2-ab3e-447c-816a-3d1fc824ddfc	20000000-0000-0000-0000-000000000001	LOGIN_SUCCESS	users	20000000-0000-0000-0000-000000000001	\N	\N	127.0.0.1	2026-12-01 20:05:18.627772+05
1ad9720e-4d63-4ec8-8348-92da4ae1d94d	10000000-0000-0000-0000-000000000001	STATUS_CHANGE	blood_requests	dc5ef1cf-49f6-41a5-bede-6ed9ee57ca4c	{"status": "open", "units_fulfilled": 0}	{"status": "fulfilled", "units_fulfilled": 1}	\N	2026-12-01 20:05:18.662971+05
7dcc7c5a-bebf-4a58-8728-5ac9b260c541	20000000-0000-0000-0000-000000000001	ACCEPT_MATCH	request_matches	61072dc0-7f72-45d9-95f2-aba03391c263	{"request_id": "dc5ef1cf-49f6-41a5-bede-6ed9ee57ca4c", "match_status": "notified", "request_status": "open", "units_fulfilled": 0}	{"request_id": "dc5ef1cf-49f6-41a5-bede-6ed9ee57ca4c", "match_status": "accepted", "request_status": "fulfilled", "units_fulfilled": 1, "closed_remaining_notified_count": 0}	127.0.0.1	2026-12-01 20:05:18.662971+05
c0c5e86b-3332-4842-893b-e6fb74671ea3	20000000-0000-0000-0000-000000000001	REQUEST_FULFILLED	blood_requests	dc5ef1cf-49f6-41a5-bede-6ed9ee57ca4c	{"status": "open", "units_fulfilled": 0}	{"status": "fulfilled", "units_fulfilled": 1, "closed_remaining_notified_count": 0}	127.0.0.1	2026-12-01 20:05:18.662971+05
6b244e57-3952-4652-9640-9da0dfcb9e7b	10000000-0000-0000-0000-000000000001	CONTACT_REVEALED	request_matches	61072dc0-7f72-45d9-95f2-aba03391c263	\N	{"donor_id": "20000000-0000-0000-0000-000000000001", "request_id": "dc5ef1cf-49f6-41a5-bede-6ed9ee57ca4c", "hospital_id": "10000000-0000-0000-0000-000000000001", "revealed_to_hospital": true}	127.0.0.1	2026-12-01 20:05:18.687009+05
18c8da4a-c5f2-42f9-92e9-f93d167b5c6c	00000000-0000-0000-0000-000000000001	LOGIN_SUCCESS	users	00000000-0000-0000-0000-000000000001	\N	\N	203.0.113.101	2026-12-01 20:05:20.653121+05
530d2dba-8387-41c1-99b9-6a99cc93030f	20000000-0000-0000-0000-000000000001	LOGIN_SUCCESS	users	20000000-0000-0000-0000-000000000001	\N	\N	203.0.113.102	2026-12-01 20:05:20.690386+05
a2192932-ae87-424e-8152-cc204186b0ca	10000000-0000-0000-0000-000000000001	LOGIN_SUCCESS	users	10000000-0000-0000-0000-000000000001	\N	\N	203.0.113.103	2026-12-01 20:05:20.734429+05
045a1a77-4f5a-48c1-9b60-9ee2896322e6	20000000-0000-0000-0000-000000000001	LOGIN_SUCCESS	users	20000000-0000-0000-0000-000000000001	\N	\N	203.0.113.105	2026-12-01 20:05:20.997822+05
7bc4ab8e-22ff-48de-ad2f-93c749661f61	10000000-0000-0000-0000-000000000001	LOGIN_SUCCESS	users	10000000-0000-0000-0000-000000000001	\N	\N	198.51.100.11	2026-12-01 20:05:23.065714+05
9a88c6bd-a39a-4259-bdd0-1983a8cc184c	10000000-0000-0000-0000-000000000002	LOGIN_SUCCESS	users	10000000-0000-0000-0000-000000000002	\N	\N	198.51.100.12	2026-12-01 20:05:23.108598+05
7069f174-4ba8-4707-a3f1-a03c39a97d8c	20000000-0000-0000-0000-000000000001	LOGIN_SUCCESS	users	20000000-0000-0000-0000-000000000001	\N	\N	198.51.100.13	2026-12-01 20:05:23.137645+05
9a694325-385b-4977-bb5e-083a7afab547	20000000-0000-0000-0000-000000000005	LOGIN_SUCCESS	users	20000000-0000-0000-0000-000000000005	\N	\N	198.51.100.14	2026-12-01 20:05:23.171619+05
5c7578a2-0c21-4abe-8b36-a4d5f8784ce3	10000000-0000-0000-0000-000000000001	APPEND_ONLY_IMMUTABILITY_TEST	audit_logs	10000000-0000-0000-0000-000000000001	\N	{"verified": true}	198.51.100.99	2026-12-01 20:05:23.186166+05
d91912b6-1855-47a4-a9d6-480a2e6eb9d1	10000000-0000-0000-0000-000000000001	STATUS_CHANGE	blood_requests	539a076f-e4d1-4925-99d7-a63444bed82b	{"status": "open", "units_fulfilled": 0}	{"status": "fulfilled", "units_fulfilled": 1}	\N	2026-12-01 20:05:23.555932+05
8b446e98-cc8b-49f8-90d1-d714595261c7	20000000-0000-0000-0000-000000000001	ACCEPT_MATCH	request_matches	657b3a83-9029-42bb-a5e7-200946a91bb2	{"request_id": "539a076f-e4d1-4925-99d7-a63444bed82b", "match_status": "notified", "request_status": "open", "units_fulfilled": 0}	{"request_id": "539a076f-e4d1-4925-99d7-a63444bed82b", "match_status": "accepted", "request_status": "fulfilled", "units_fulfilled": 1, "closed_remaining_notified_count": 0}	203.0.113.73	2026-12-01 20:05:23.555932+05
691d193a-533e-4fd3-92f0-4a0babbb6783	20000000-0000-0000-0000-000000000001	REQUEST_FULFILLED	blood_requests	539a076f-e4d1-4925-99d7-a63444bed82b	{"status": "open", "units_fulfilled": 0}	{"status": "fulfilled", "units_fulfilled": 1, "closed_remaining_notified_count": 0}	203.0.113.73	2026-12-01 20:05:23.555932+05
8f84133a-7d94-4e02-9a8d-38c4a880d78b	10000000-0000-0000-0000-000000000001	CONTACT_REVEALED	request_matches	657b3a83-9029-42bb-a5e7-200946a91bb2	\N	{"donor_id": "20000000-0000-0000-0000-000000000001", "request_id": "539a076f-e4d1-4925-99d7-a63444bed82b", "hospital_id": "10000000-0000-0000-0000-000000000001", "revealed_to_hospital": true}	203.0.113.77	2026-12-01 20:05:23.58456+05
93c94074-6350-46d2-8912-40f438c078c5	20000000-0000-0000-0000-000000000005	DECLINE_MATCH	request_matches	a4722bcb-331c-4f31-aa7c-3c6ec1de754d	{"status": "notified", "request_id": "fcfd52fd-a3ae-47a1-b31a-26d3ac8c0831"}	{"status": "declined", "request_id": "fcfd52fd-a3ae-47a1-b31a-26d3ac8c0831", "decline_reason": "Out of station"}	198.51.100.55	2026-12-01 20:05:23.602882+05
e9f380af-5d3e-40bc-902a-9578fa817f05	10000000-0000-0000-0000-000000000001	STATUS_CHANGE	blood_requests	3cd6a469-3801-4cb0-943e-0ae63c6a2165	{"status": "open", "units_fulfilled": 1}	{"status": "fulfilled", "units_fulfilled": 1}	\N	2026-12-01 20:05:24.990653+05
99bf28cf-7f40-4dbf-9d03-9e5b65ca2da9	10000000-0000-0000-0000-000000000002	STATUS_CHANGE	blood_requests	b06aaf10-aed8-4c95-ade6-f0e147481e04	{"status": "open", "units_fulfilled": 0}	{"status": "cancelled", "units_fulfilled": 0}	\N	2026-12-01 20:05:25.009743+05
d4e6c89a-9b07-4035-a03c-1fc97e2cb344	\N	LOGIN_FAILURE	users	\N	\N	{"email": "nonexistent.user.999@donornexa.pk", "reason": "user_not_found"}	127.0.0.1	2026-12-01 20:06:19.674278+05
accb47db-dae2-4390-9d8a-61eceefa6ab0	00000000-0000-0000-0000-000000000001	LOGIN_FAILURE	users	\N	\N	{"email": "admin@donornexa.pk", "reason": "bad_password"}	127.0.0.1	2026-12-01 20:06:19.696427+05
bca4ff01-2430-4701-bdf4-bd415458c47c	20000000-0000-0000-0000-000000000031	LOGIN_BLOCKED	users	20000000-0000-0000-0000-000000000031	\N	\N	127.0.0.1	2026-12-01 20:06:19.715072+05
981911f2-247e-40cb-8ddc-3cb456ab7cb1	00000000-0000-0000-0000-000000000001	LOGIN_SUCCESS	users	00000000-0000-0000-0000-000000000001	\N	\N	127.0.0.1	2026-12-01 20:06:19.732213+05
2b4f06ea-64de-47a7-a5bd-0cefbd02c360	00000000-0000-0000-0000-000000000001	LOGOUT	users	00000000-0000-0000-0000-000000000001	\N	\N	127.0.0.1	2026-12-01 20:06:19.780455+05
c36aa124-aa9a-4f89-88f5-1e39a868f625	\N	REGISTER_DONOR	donors	cb9f82b6-e481-41e8-bfa8-f926fa1b2288	\N	{"email": "tc01.donor@example.com", "city_id": 1, "blood_group": "B+"}	127.0.0.1	2026-12-01 20:06:18.781573+05
52303ae3-effe-4a8e-8d4a-87e5ca02edb9	\N	REGISTER_HOSPITAL	hospitals	6dc61845-1eec-4693-90b7-c48d7b31b3d4	\N	{"licence_no": "SHCC-KHI-2026-9999", "hospital_name": "Metropolitan Blood & Trauma Hospital", "verification_status": "pending"}	127.0.0.1	2026-12-01 20:06:19.262795+05
2e999b04-39be-4f2f-bff4-246fe3be7a34	10000000-0000-0000-0000-000000000002	LOGIN_SUCCESS	users	10000000-0000-0000-0000-000000000002	\N	\N	127.0.0.1	2026-12-01 20:06:21.646018+05
8ebf91ab-0bdf-45e0-a423-873d1b3fa3fc	10000000-0000-0000-0000-000000000001	LOGIN_SUCCESS	users	10000000-0000-0000-0000-000000000001	\N	\N	127.0.0.1	2026-12-01 20:06:21.698989+05
24ce4a2d-400c-4e7b-b4eb-78704b271bd0	10000000-0000-0000-0000-000000000005	LOGIN_SUCCESS	users	10000000-0000-0000-0000-000000000005	\N	\N	127.0.0.1	2026-12-01 20:06:21.729512+05
511e6278-1e8e-4d15-a0e4-2141c838a85e	20000000-0000-0000-0000-000000000010	LOGIN_SUCCESS	users	20000000-0000-0000-0000-000000000010	\N	\N	127.0.0.1	2026-12-01 20:06:21.763375+05
6d47b73e-65bb-44b1-9fbf-01c81bbbc20b	10000000-0000-0000-0000-000000000002	CREATE_BLOOD_REQUEST	blood_requests	8a8c8d08-0e4a-44c8-91a9-c1dfa33c8cb3	\N	{"urgency": "urgent", "pool_scope": "local_city", "blood_group": "A+", "required_by": "2026-12-01T23:06:21.883Z", "units_needed": 2, "matched_donors_count": 3}	127.0.0.1	2026-12-01 20:06:21.890325+05
35e47096-44b8-4571-a916-ccf9c9555fb3	10000000-0000-0000-0000-000000000002	CREATE_BLOOD_REQUEST	blood_requests	3b955b85-51c2-45a1-9d90-5fb1f80fefe4	\N	{"urgency": "critical", "pool_scope": "widened_all_cities", "blood_group": "O-", "required_by": "2026-12-01T17:06:21.922Z", "units_needed": 1, "matched_donors_count": 1}	127.0.0.1	2026-12-01 20:06:21.931361+05
581dc0f7-e516-422a-a78b-defb36f65312	10000000-0000-0000-0000-000000000002	CREATE_BLOOD_REQUEST	blood_requests	6d2ed2b5-ae1e-466a-885c-2bfc54a45f69	\N	{"urgency": "critical", "pool_scope": "widened_all_cities", "blood_group": "O-", "required_by": "2026-12-01T17:06:21.941Z", "units_needed": 1, "matched_donors_count": 1}	127.0.0.1	2026-12-01 20:06:21.95014+05
e88e6789-ed61-48d8-bdd1-cda05631bf1e	10000000-0000-0000-0000-000000000002	CREATE_BLOOD_REQUEST	blood_requests	3d5df0de-4a7c-4aa6-9ca6-1531729f51ce	\N	{"urgency": "critical", "pool_scope": "widened_all_cities", "blood_group": "O-", "required_by": "2026-12-01T17:06:21.959Z", "units_needed": 1, "matched_donors_count": 1}	127.0.0.1	2026-12-01 20:06:21.968445+05
26b62b55-b378-4307-9ab3-55c62524a182	10000000-0000-0000-0000-000000000002	CREATE_BLOOD_REQUEST	blood_requests	1d0666e1-5334-4d2e-a9bb-a05dda5fc21f	\N	{"urgency": "normal", "pool_scope": "local_city", "blood_group": "A+", "required_by": "2026-12-02T03:06:22.101Z", "units_needed": 1, "matched_donors_count": 3}	127.0.0.1	2026-12-01 20:06:22.107388+05
88c62443-08b2-47f9-8c7c-c7f2e6a97efd	10000000-0000-0000-0000-000000000002	STATUS_CHANGE	blood_requests	1d0666e1-5334-4d2e-a9bb-a05dda5fc21f	{"status": "open", "units_fulfilled": 0}	{"status": "fulfilled", "units_fulfilled": 1}	\N	2026-12-01 20:06:22.139213+05
49f1f9b4-d491-4f0c-8507-7658c3a80235	20000000-0000-0000-0000-000000000010	ACCEPT_MATCH	request_matches	9f83bc04-6a6d-421a-94ee-932d37a8ff96	{"request_id": "1d0666e1-5334-4d2e-a9bb-a05dda5fc21f", "match_status": "notified", "request_status": "open", "units_fulfilled": 0}	{"request_id": "1d0666e1-5334-4d2e-a9bb-a05dda5fc21f", "match_status": "accepted", "request_status": "fulfilled", "units_fulfilled": 1, "closed_remaining_notified_count": 2}	127.0.0.1	2026-12-01 20:06:22.139213+05
a4a7aa4c-ee75-46e4-9027-1db021e81ed6	20000000-0000-0000-0000-000000000010	REQUEST_FULFILLED	blood_requests	1d0666e1-5334-4d2e-a9bb-a05dda5fc21f	{"status": "open", "units_fulfilled": 0}	{"status": "fulfilled", "units_fulfilled": 1, "closed_remaining_notified_count": 2}	127.0.0.1	2026-12-01 20:06:22.139213+05
a21eff95-b5e8-4606-8b9c-da6188f63554	10000000-0000-0000-0000-000000000002	CONTACT_REVEALED	request_matches	9f83bc04-6a6d-421a-94ee-932d37a8ff96	\N	{"donor_id": "20000000-0000-0000-0000-000000000010", "request_id": "1d0666e1-5334-4d2e-a9bb-a05dda5fc21f", "hospital_id": "10000000-0000-0000-0000-000000000002", "revealed_to_hospital": true}	127.0.0.1	2026-12-01 20:06:22.159665+05
c66c22d4-352f-455b-90a4-ce745f7f9603	10000000-0000-0000-0000-000000000002	CREATE_BLOOD_REQUEST	blood_requests	d44c2819-b582-4689-b99c-a06b121eb4bd	\N	{"urgency": "normal", "pool_scope": "local_city", "blood_group": "B+", "required_by": "2026-12-02T01:06:22.165Z", "units_needed": 1, "matched_donors_count": 2}	127.0.0.1	2026-12-01 20:06:22.17198+05
ea5b2888-6871-407e-8c62-9575970a9b8d	10000000-0000-0000-0000-000000000002	STATUS_CHANGE	blood_requests	d44c2819-b582-4689-b99c-a06b121eb4bd	{"status": "open", "units_fulfilled": 1}	{"status": "fulfilled", "units_fulfilled": 1}	\N	2026-12-01 20:06:22.19992+05
b94effb6-49e8-4bf9-91c5-4dbf514586c1	10000000-0000-0000-0000-000000000002	RECORD_DONATION	donations	96a84a8d-86bb-4da3-9ac0-222d0fffe461	\N	{"units": 1, "donor_id": "20000000-0000-0000-0000-000000000002", "match_id": "996fa4cf-25ae-4549-a594-ba665917ef5d", "request_id": "d44c2819-b582-4689-b99c-a06b121eb4bd", "blood_group": "B+"}	127.0.0.1	2026-12-01 20:06:22.19992+05
6b4289fb-7e2f-4df8-b16d-c63119b9fef2	10000000-0000-0000-0000-000000000002	CREATE_BLOOD_REQUEST	blood_requests	a1556aa4-5f52-40f0-b8ff-dae6173e417e	\N	{"urgency": "normal", "pool_scope": "local_city", "blood_group": "AB+", "required_by": "2026-12-02T01:06:22.214Z", "units_needed": 1, "matched_donors_count": 5}	127.0.0.1	2026-12-01 20:06:22.219436+05
693ac1dd-a32b-48e4-be08-fb15bdcae3c7	10000000-0000-0000-0000-000000000002	STATUS_CHANGE	blood_requests	a1556aa4-5f52-40f0-b8ff-dae6173e417e	{"status": "open", "units_fulfilled": 0}	{"status": "closed", "units_fulfilled": 0}	\N	2026-12-01 20:06:22.255883+05
af8d201e-7973-4f82-bc1d-fcd32825e35c	10000000-0000-0000-0000-000000000002	CLOSE_BLOOD_REQUEST	blood_requests	a1556aa4-5f52-40f0-b8ff-dae6173e417e	{"status": "open"}	{"status": "closed"}	127.0.0.1	2026-12-01 20:06:22.255883+05
43481de9-f307-4173-969b-6775d77a07de	10000000-0000-0000-0000-000000000002	CREATE_BLOOD_REQUEST	blood_requests	8e4be546-67c1-4e00-bef3-b525dac7325b	\N	{"urgency": "normal", "pool_scope": "local_city", "blood_group": "AB+", "required_by": "2026-12-02T01:06:22.261Z", "units_needed": 1, "matched_donors_count": 5}	127.0.0.1	2026-12-01 20:06:22.26869+05
1b267681-1ded-4186-9e06-3c4e42c20aa3	10000000-0000-0000-0000-000000000002	STATUS_CHANGE	blood_requests	8e4be546-67c1-4e00-bef3-b525dac7325b	{"status": "open", "units_fulfilled": 0}	{"status": "cancelled", "units_fulfilled": 0}	\N	2026-12-01 20:06:22.286582+05
be16695a-a6db-45e0-b620-130fb2ec76ff	10000000-0000-0000-0000-000000000002	CANCEL_BLOOD_REQUEST	blood_requests	8e4be546-67c1-4e00-bef3-b525dac7325b	{"status": "open", "trust_score": 99}	{"reason": "Patient discharged prior to transfusion", "status": "cancelled", "trust_score": 94}	127.0.0.1	2026-12-01 20:06:22.286582+05
91b735ad-1401-4e18-bfe4-d5cc4113c26d	10000000-0000-0000-0000-000000000002	UPDATE_INVENTORY	blood_inventory	10000000-0000-0000-0000-000000000002	\N	{"updated_items": [{"blood_group": "B+", "units_available": 17}]}	127.0.0.1	2026-12-01 20:06:22.315365+05
0a7e923f-ddf4-4cce-9e07-d045411cff9b	00000000-0000-0000-0000-000000000001	LOGIN_SUCCESS	users	00000000-0000-0000-0000-000000000001	\N	\N	203.0.113.101	2026-12-01 20:06:24.455733+05
262bb187-5311-4e9c-8a8a-9f6597e2fbfe	20000000-0000-0000-0000-000000000001	LOGIN_SUCCESS	users	20000000-0000-0000-0000-000000000001	\N	\N	203.0.113.102	2026-12-01 20:06:24.503082+05
675f1fe6-78ef-4ade-9949-4722ecb4a23a	10000000-0000-0000-0000-000000000001	LOGIN_SUCCESS	users	10000000-0000-0000-0000-000000000001	\N	\N	203.0.113.103	2026-12-01 20:06:24.554967+05
8d36c888-554e-44cf-8142-cf08bf597370	20000000-0000-0000-0000-000000000001	LOGIN_SUCCESS	users	20000000-0000-0000-0000-000000000001	\N	\N	203.0.113.105	2026-12-01 20:06:24.942473+05
990cf6e9-9ba3-41bb-8533-f791f4e664d2	10000000-0000-0000-0000-000000000001	LOGIN_SUCCESS	users	10000000-0000-0000-0000-000000000001	\N	\N	198.51.100.11	2026-12-01 20:06:27.051631+05
7fdad63c-16a4-4652-8add-5d9a8fa880d5	10000000-0000-0000-0000-000000000002	LOGIN_SUCCESS	users	10000000-0000-0000-0000-000000000002	\N	\N	198.51.100.12	2026-12-01 20:06:27.096899+05
141ec92d-f9f3-49c9-bd39-c459663a6762	20000000-0000-0000-0000-000000000001	LOGIN_SUCCESS	users	20000000-0000-0000-0000-000000000001	\N	\N	198.51.100.13	2026-12-01 20:06:27.125169+05
7600cbb5-f3df-4395-a317-425be93c2ec6	20000000-0000-0000-0000-000000000005	LOGIN_SUCCESS	users	20000000-0000-0000-0000-000000000005	\N	\N	198.51.100.14	2026-12-01 20:06:27.16217+05
84db1187-fc02-484b-b253-171a933a1cd9	10000000-0000-0000-0000-000000000001	APPEND_ONLY_IMMUTABILITY_TEST	audit_logs	10000000-0000-0000-0000-000000000001	\N	{"verified": true}	198.51.100.99	2026-12-01 20:06:27.176096+05
6dbe1eb1-04ad-4da8-8c1b-f2db667110ea	10000000-0000-0000-0000-000000000001	STATUS_CHANGE	blood_requests	5ac98ac4-f20a-4839-953a-a9b6eef700d6	{"status": "open", "units_fulfilled": 0}	{"status": "fulfilled", "units_fulfilled": 1}	\N	2026-12-01 20:06:27.414185+05
2e6e2320-1413-4ff1-8240-7617ab84c4da	20000000-0000-0000-0000-000000000001	ACCEPT_MATCH	request_matches	398ec746-11d8-456d-9865-1e232c5d1924	{"request_id": "5ac98ac4-f20a-4839-953a-a9b6eef700d6", "match_status": "notified", "request_status": "open", "units_fulfilled": 0}	{"request_id": "5ac98ac4-f20a-4839-953a-a9b6eef700d6", "match_status": "accepted", "request_status": "fulfilled", "units_fulfilled": 1, "closed_remaining_notified_count": 0}	203.0.113.73	2026-12-01 20:06:27.414185+05
f479f03a-f204-46ca-a6f0-d005975149fe	20000000-0000-0000-0000-000000000001	REQUEST_FULFILLED	blood_requests	5ac98ac4-f20a-4839-953a-a9b6eef700d6	{"status": "open", "units_fulfilled": 0}	{"status": "fulfilled", "units_fulfilled": 1, "closed_remaining_notified_count": 0}	203.0.113.73	2026-12-01 20:06:27.414185+05
9a356338-4e6e-4d56-897a-f8be4e1e0850	10000000-0000-0000-0000-000000000001	CONTACT_REVEALED	request_matches	398ec746-11d8-456d-9865-1e232c5d1924	\N	{"donor_id": "20000000-0000-0000-0000-000000000001", "request_id": "5ac98ac4-f20a-4839-953a-a9b6eef700d6", "hospital_id": "10000000-0000-0000-0000-000000000001", "revealed_to_hospital": true}	203.0.113.77	2026-12-01 20:06:27.44035+05
f1782202-4a41-4163-9af2-f25e22297b61	20000000-0000-0000-0000-000000000005	DECLINE_MATCH	request_matches	eee34ef8-6ed9-4cd2-9a8f-949dc59beff1	{"status": "notified", "request_id": "95d6993c-9443-46df-b182-008a7cb26b7a"}	{"status": "declined", "request_id": "95d6993c-9443-46df-b182-008a7cb26b7a", "decline_reason": "Out of station"}	198.51.100.55	2026-12-01 20:06:27.458376+05
a5ce0133-b995-4f31-8d03-b1995d62f9ca	10000000-0000-0000-0000-000000000001	STATUS_CHANGE	blood_requests	30000000-0000-0000-0000-000000000003	{"status": "open", "units_fulfilled": 0}	{"status": "expired", "units_fulfilled": 0}	\N	2026-12-01 20:41:00.016896+05
ed3e31b4-69a4-4179-9f77-999d504f03e0	10000000-0000-0000-0000-000000000002	STATUS_CHANGE	blood_requests	30000000-0000-0000-0000-000000000006	{"status": "open", "units_fulfilled": 0}	{"status": "expired", "units_fulfilled": 0}	\N	2026-12-01 20:41:00.016896+05
97bbe707-dcd4-417e-b8d5-155863ca7b8b	10000000-0000-0000-0000-000000000003	STATUS_CHANGE	blood_requests	30000000-0000-0000-0000-000000000009	{"status": "open", "units_fulfilled": 0}	{"status": "expired", "units_fulfilled": 0}	\N	2026-12-01 20:41:00.016896+05
ffd237c1-c1e3-42fc-b395-6ab4a9657fb2	10000000-0000-0000-0000-000000000003	STATUS_CHANGE	blood_requests	30000000-0000-0000-0000-000000000011	{"status": "open", "units_fulfilled": 0}	{"status": "expired", "units_fulfilled": 0}	\N	2026-12-01 20:41:00.016896+05
4d0a2b63-0339-436e-814b-d7d0700f34a9	10000000-0000-0000-0000-000000000004	STATUS_CHANGE	blood_requests	30000000-0000-0000-0000-000000000014	{"status": "open", "units_fulfilled": 0}	{"status": "expired", "units_fulfilled": 0}	\N	2026-12-01 20:41:00.016896+05
d82a3ed5-09d4-4269-89ec-f4188418a442	10000000-0000-0000-0000-000000000004	STATUS_CHANGE	blood_requests	30000000-0000-0000-0000-000000000015	{"status": "open", "units_fulfilled": 0}	{"status": "expired", "units_fulfilled": 0}	\N	2026-12-01 20:41:00.016896+05
ed87b2d7-e438-4d35-a80a-0f473e8ba98e	10000000-0000-0000-0000-000000000005	STATUS_CHANGE	blood_requests	30000000-0000-0000-0000-000000000018	{"status": "open", "units_fulfilled": 0}	{"status": "expired", "units_fulfilled": 0}	\N	2026-12-01 20:41:00.016896+05
3afba634-4d0b-4115-ac03-f9ba2b5c1464	10000000-0000-0000-0000-000000000005	STATUS_CHANGE	blood_requests	30000000-0000-0000-0000-000000000019	{"status": "open", "units_fulfilled": 0}	{"status": "expired", "units_fulfilled": 0}	\N	2026-12-01 20:41:00.016896+05
b7c318bf-0817-4237-b721-95ae103c58c0	\N	REQUEST_EXPIRED	blood_requests	30000000-0000-0000-0000-000000000003	{"status": "open", "required_by": "2026-11-30T21:00:00.000Z", "units_fulfilled": 0}	{"actor": "system", "status": "expired", "no_response_matches_count": 0}	system	2026-12-01 20:41:00.016896+05
83acd7d5-b827-4596-a576-b996b74c298b	\N	REQUEST_EXPIRED	blood_requests	30000000-0000-0000-0000-000000000006	{"status": "open", "required_by": "2026-12-01T07:00:00.000Z", "units_fulfilled": 0}	{"actor": "system", "status": "expired", "no_response_matches_count": 0}	system	2026-12-01 20:41:00.016896+05
3d5c30d7-d74b-4cbd-86de-e01cee86eba2	\N	REQUEST_EXPIRED	blood_requests	30000000-0000-0000-0000-000000000009	{"status": "open", "required_by": "2026-11-30T20:00:00.000Z", "units_fulfilled": 0}	{"actor": "system", "status": "expired", "no_response_matches_count": 0}	system	2026-12-01 20:41:00.016896+05
6df2f40b-fcff-4de6-99d6-e7ed6a6a7959	\N	REQUEST_EXPIRED	blood_requests	30000000-0000-0000-0000-000000000011	{"status": "open", "required_by": "2026-12-01T13:00:00.000Z", "units_fulfilled": 0}	{"actor": "system", "status": "expired", "no_response_matches_count": 0}	system	2026-12-01 20:41:00.016896+05
9c5a6163-4659-4de5-b4d8-9b66bcac849c	\N	REQUEST_EXPIRED	blood_requests	30000000-0000-0000-0000-000000000014	{"status": "open", "required_by": "2026-11-30T22:00:00.000Z", "units_fulfilled": 0}	{"actor": "system", "status": "expired", "no_response_matches_count": 0}	system	2026-12-01 20:41:00.016896+05
f777e390-92a6-4607-be11-4b1bfca9e717	\N	REQUEST_EXPIRED	blood_requests	30000000-0000-0000-0000-000000000015	{"status": "open", "required_by": "2026-12-01T09:00:00.000Z", "units_fulfilled": 0}	{"actor": "system", "status": "expired", "no_response_matches_count": 0}	system	2026-12-01 20:41:00.016896+05
01660a5d-8d61-438d-950c-ca6c1956dc6a	\N	REQUEST_EXPIRED	blood_requests	30000000-0000-0000-0000-000000000018	{"status": "open", "required_by": "2026-12-01T05:00:00.000Z", "units_fulfilled": 0}	{"actor": "system", "status": "expired", "no_response_matches_count": 0}	system	2026-12-01 20:41:00.016896+05
78c34163-a9b9-4f99-bd92-1a8a7fffadfb	\N	REQUEST_EXPIRED	blood_requests	30000000-0000-0000-0000-000000000019	{"status": "open", "required_by": "2026-12-01T11:00:00.000Z", "units_fulfilled": 0}	{"actor": "system", "status": "expired", "no_response_matches_count": 0}	system	2026-12-01 20:41:00.016896+05
1d90f003-b342-40c2-965f-008268b73177	\N	MATCH_RESPONSE_TIMEOUT	blood_requests	30000000-0000-0000-0000-000000000002	\N	{"actor": "system", "window_minutes": 120, "timed_out_matches_count": 3}	system	2026-12-01 20:41:00.016896+05
deac5a03-6a10-41dd-bf75-e6faf1684e0e	\N	NOTIFY_NEXT_BATCH	blood_requests	30000000-0000-0000-0000-000000000002	\N	{"actor": "system", "pool_scope": "local_city", "newly_notified_count": 0, "marked_no_response_count": 0}	system	2026-12-01 20:41:00.016896+05
0807e301-3def-46c0-8598-0e88c2f85675	3375180a-e24d-4d3c-ad96-4cb1833bffe6	REGISTER_DONOR	donors	3375180a-e24d-4d3c-ad96-4cb1833bffe6	\N	{"email": "muhammadacharzardari20@gmail.com", "city_id": 1, "blood_group": "O+"}	::1	2026-12-01 20:41:47.07672+05
0d129271-1973-405f-80ca-7097cb66d797	3375180a-e24d-4d3c-ad96-4cb1833bffe6	LOGIN_SUCCESS	users	3375180a-e24d-4d3c-ad96-4cb1833bffe6	\N	\N	::1	2026-12-01 20:41:54.600151+05
92784e32-27ef-4409-aa3c-23000c9ae503	3375180a-e24d-4d3c-ad96-4cb1833bffe6	LOGOUT	users	3375180a-e24d-4d3c-ad96-4cb1833bffe6	\N	\N	::1	2026-12-01 20:42:11.918881+05
bf649cc8-3bb6-4eb6-a6ba-7d88c3e24861	a7087552-7194-4f61-bc5a-dd3a6ef6ac1e	REGISTER_HOSPITAL	hospitals	a7087552-7194-4f61-bc5a-dd3a6ef6ac1e	\N	{"licence_no": "PHC-commision", "hospital_name": "Shifa", "verification_status": "pending"}	::1	2026-12-01 20:44:50.486379+05
a6e1f1b5-211a-4c7d-a740-1b42af2db6b3	a7087552-7194-4f61-bc5a-dd3a6ef6ac1e	LOGIN_SUCCESS	users	a7087552-7194-4f61-bc5a-dd3a6ef6ac1e	\N	\N	::1	2026-12-01 20:44:59.6095+05
\.


--
-- Data for Name: blood_compatibility; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.blood_compatibility (donor_group, recipient_group) FROM stdin;
O-	O-
O-	O+
O-	A-
O-	A+
O-	B-
O-	B+
O-	AB-
O-	AB+
O+	O+
O+	A+
O+	B+
O+	AB+
A-	A-
A-	A+
A-	AB-
A-	AB+
A+	A+
A+	AB+
B-	B-
B-	B+
B-	AB-
B-	AB+
B+	B+
B+	AB+
AB-	AB-
AB-	AB+
AB+	AB+
\.


--
-- Data for Name: blood_inventory; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.blood_inventory (hospital_id, blood_group, units_available, updated_at) FROM stdin;
10000000-0000-0000-0000-000000000001	A+	15	2026-11-28 10:00:00+05
10000000-0000-0000-0000-000000000001	A-	4	2026-11-28 10:00:00+05
10000000-0000-0000-0000-000000000001	B+	18	2026-11-28 10:00:00+05
10000000-0000-0000-0000-000000000001	B-	2	2026-11-28 10:00:00+05
10000000-0000-0000-0000-000000000001	O+	22	2026-11-28 10:00:00+05
10000000-0000-0000-0000-000000000001	O-	3	2026-11-28 10:00:00+05
10000000-0000-0000-0000-000000000001	AB+	8	2026-11-28 10:00:00+05
10000000-0000-0000-0000-000000000001	AB-	1	2026-11-28 10:00:00+05
10000000-0000-0000-0000-000000000002	A+	12	2026-11-28 11:00:00+05
10000000-0000-0000-0000-000000000002	A-	3	2026-11-28 11:00:00+05
10000000-0000-0000-0000-000000000002	B-	1	2026-11-28 11:00:00+05
10000000-0000-0000-0000-000000000002	O+	20	2026-11-28 11:00:00+05
10000000-0000-0000-0000-000000000002	O-	2	2026-11-28 11:00:00+05
10000000-0000-0000-0000-000000000002	AB+	6	2026-11-28 11:00:00+05
10000000-0000-0000-0000-000000000002	AB-	0	2026-11-28 11:00:00+05
10000000-0000-0000-0000-000000000003	A+	10	2026-11-29 09:00:00+05
10000000-0000-0000-0000-000000000003	A-	2	2026-11-29 09:00:00+05
10000000-0000-0000-0000-000000000003	B+	12	2026-11-29 09:00:00+05
10000000-0000-0000-0000-000000000003	B-	2	2026-11-29 09:00:00+05
10000000-0000-0000-0000-000000000003	O+	16	2026-11-29 09:00:00+05
10000000-0000-0000-0000-000000000003	O-	1	2026-11-29 09:00:00+05
10000000-0000-0000-0000-000000000003	AB+	5	2026-11-29 09:00:00+05
10000000-0000-0000-0000-000000000003	AB-	0	2026-11-29 09:00:00+05
10000000-0000-0000-0000-000000000004	A+	8	2026-11-29 10:00:00+05
10000000-0000-0000-0000-000000000004	A-	1	2026-11-29 10:00:00+05
10000000-0000-0000-0000-000000000004	B+	10	2026-11-29 10:00:00+05
10000000-0000-0000-0000-000000000004	B-	1	2026-11-29 10:00:00+05
10000000-0000-0000-0000-000000000004	O+	14	2026-11-29 10:00:00+05
10000000-0000-0000-0000-000000000004	O-	1	2026-11-29 10:00:00+05
10000000-0000-0000-0000-000000000004	AB+	4	2026-11-29 10:00:00+05
10000000-0000-0000-0000-000000000004	AB-	0	2026-11-29 10:00:00+05
10000000-0000-0000-0000-000000000005	A+	5	2026-11-29 12:00:00+05
10000000-0000-0000-0000-000000000005	A-	0	2026-11-29 12:00:00+05
10000000-0000-0000-0000-000000000005	B+	6	2026-11-29 12:00:00+05
10000000-0000-0000-0000-000000000005	B-	0	2026-11-29 12:00:00+05
10000000-0000-0000-0000-000000000005	O+	8	2026-11-29 12:00:00+05
10000000-0000-0000-0000-000000000005	O-	0	2026-11-29 12:00:00+05
10000000-0000-0000-0000-000000000005	AB+	2	2026-11-29 12:00:00+05
10000000-0000-0000-0000-000000000005	AB-	0	2026-11-29 12:00:00+05
10000000-0000-0000-0000-000000000002	B+	14	2026-12-01 20:06:22.315365+05
\.


--
-- Data for Name: blood_requests; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.blood_requests (id, hospital_id, blood_group, units_needed, units_fulfilled, urgency, required_by, ward_notes, status, created_at) FROM stdin;
30000000-0000-0000-0000-000000000004	10000000-0000-0000-0000-000000000001	AB-	2	0	urgent	2026-11-25 15:00:00+05	Thalassemia routine transfusion	expired	2026-11-24 10:00:00+05
30000000-0000-0000-0000-000000000003	10000000-0000-0000-0000-000000000001	B-	1	0	critical	2026-12-01 02:00:00+05	Maternal haemorrhage Labour Room	expired	2026-11-30 19:30:00+05
30000000-0000-0000-0000-000000000008	10000000-0000-0000-0000-000000000002	AB+	2	0	normal	2026-11-18 20:00:00+05	Elective orthopedic surgery	closed	2026-11-17 11:00:00+05
30000000-0000-0000-0000-000000000006	10000000-0000-0000-0000-000000000002	O+	3	0	urgent	2026-12-01 12:00:00+05	Paediatric oncology OT	expired	2026-11-30 15:00:00+05
30000000-0000-0000-0000-000000000009	10000000-0000-0000-0000-000000000003	O-	2	0	critical	2026-12-01 01:00:00+05	Motorway RTA polytrauma unit	expired	2026-11-30 20:00:00+05
30000000-0000-0000-0000-000000000011	10000000-0000-0000-0000-000000000003	B+	3	0	urgent	2026-12-01 18:00:00+05	Cardiac stenting complication	expired	2026-11-30 17:00:00+05
30000000-0000-0000-0000-000000000012	10000000-0000-0000-0000-000000000003	O+	1	0	normal	2026-11-26 12:00:00+05	Dialysis patient low Hb	cancelled	2026-11-25 09:00:00+05
30000000-0000-0000-0000-000000000014	10000000-0000-0000-0000-000000000004	O-	1	0	critical	2026-12-01 03:00:00+05	Obstetric emergency LRH	expired	2026-11-30 20:30:00+05
30000000-0000-0000-0000-000000000015	10000000-0000-0000-0000-000000000004	B-	2	0	urgent	2026-12-01 14:00:00+05	Orthopedic crush accident	expired	2026-11-30 16:30:00+05
30000000-0000-0000-0000-000000000018	10000000-0000-0000-0000-000000000005	O+	4	0	urgent	2026-12-01 10:00:00+05	Severe burn injury unit	expired	2026-11-30 18:00:00+05
30000000-0000-0000-0000-000000000016	10000000-0000-0000-0000-000000000004	AB-	1	0	normal	2026-11-23 11:00:00+05	Patient shifted to another facility	cancelled	2026-11-22 15:00:00+05
30000000-0000-0000-0000-000000000019	10000000-0000-0000-0000-000000000005	A-	1	0	urgent	2026-12-01 16:00:00+05	Internal bleeding ICU	expired	2026-11-30 19:00:00+05
30000000-0000-0000-0000-000000000020	10000000-0000-0000-0000-000000000005	AB+	2	0	normal	2026-11-27 15:00:00+05	Requirement expired no match	expired	2026-11-26 10:00:00+05
30000000-0000-0000-0000-000000000001	10000000-0000-0000-0000-000000000001	O-	3	3	critical	2026-11-20 18:00:00+05	Major bypass surgery (OT-3)	fulfilled	2026-11-20 12:00:00+05
30000000-0000-0000-0000-000000000005	10000000-0000-0000-0000-000000000002	B+	4	4	critical	2026-11-22 16:00:00+05	Chemotherapy aplasia support	fulfilled	2026-11-22 09:00:00+05
30000000-0000-0000-0000-000000000010	10000000-0000-0000-0000-000000000003	A+	2	2	urgent	2026-11-24 14:00:00+05	Dengue shock syndrome	fulfilled	2026-11-24 08:00:00+05
30000000-0000-0000-0000-000000000013	10000000-0000-0000-0000-000000000004	A+	3	3	critical	2026-11-21 17:00:00+05	Gunshot injury acute shock	fulfilled	2026-11-21 13:00:00+05
30000000-0000-0000-0000-000000000017	10000000-0000-0000-0000-000000000005	B+	2	2	critical	2026-11-19 12:00:00+05	Explosion casualty stabilization	fulfilled	2026-11-19 07:00:00+05
30000000-0000-0000-0000-000000000002	10000000-0000-0000-0000-000000000001	A+	2	0	urgent	2026-12-02 00:05:04.583525+05	Trauma emergency ICU bed 4	open	2026-11-30 14:00:00+05
30000000-0000-0000-0000-000000000007	10000000-0000-0000-0000-000000000002	A-	1	0	normal	2026-12-02 18:00:00+05	Planned tumor resection	open	2026-11-30 16:00:00+05
\.


--
-- Data for Name: cities; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.cities (id, city_name, province) FROM stdin;
1	Karachi	Sindh
2	Lahore	Punjab
3	Islamabad	Federal
4	Rawalpindi	Punjab
5	Peshawar	Khyber Pakhtunkhwa
6	Quetta	Balochistan
7	Faisalabad	Punjab
8	Multan	Punjab
\.


--
-- Data for Name: donations; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.donations (id, match_id, units, donated_on, verified_by) FROM stdin;
50000000-0000-0000-0000-000000000001	40000000-0000-0000-0000-000000000001	1	2026-11-20 15:30:00+05	10000000-0000-0000-0000-000000000001
50000000-0000-0000-0000-000000000002	40000000-0000-0000-0000-000000000003	2	2026-11-20 16:45:00+05	10000000-0000-0000-0000-000000000001
50000000-0000-0000-0000-000000000003	40000000-0000-0000-0000-000000000006	2	2026-11-22 11:30:00+05	10000000-0000-0000-0000-000000000002
50000000-0000-0000-0000-000000000004	40000000-0000-0000-0000-000000000007	2	2026-11-22 13:00:00+05	10000000-0000-0000-0000-000000000002
50000000-0000-0000-0000-000000000005	40000000-0000-0000-0000-000000000008	2	2026-11-24 10:15:00+05	10000000-0000-0000-0000-000000000003
50000000-0000-0000-0000-000000000006	40000000-0000-0000-0000-000000000009	3	2026-11-21 15:00:00+05	10000000-0000-0000-0000-000000000004
50000000-0000-0000-0000-000000000007	40000000-0000-0000-0000-000000000010	2	2026-11-19 10:00:00+05	10000000-0000-0000-0000-000000000005
\.


--
-- Data for Name: donors; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.donors (user_id, cnic, blood_group, dob, weight_kg, city_id, phone, last_donation_date, is_available, photo, response_rate) FROM stdin;
20000000-0000-0000-0000-000000000014	35201-0000014-4	A-	1999-12-14	52.00	2	+923000000014	\N	t	uploads/donors/d14.jpg	97.00
20000000-0000-0000-0000-000000000031	37405-0000031-1	AB-	1991-03-22	71.00	4	+923000000031	2026-05-14	f	uploads/donors/d31.jpg	75.00
20000000-0000-0000-0000-000000000015	61101-0000015-5	A-	1987-09-03	77.00	3	+923000000015	2026-07-05	t	uploads/donors/d15.jpg	88.00
20000000-0000-0000-0000-000000000016	17301-0000016-6	A-	2002-04-16	48.00	5	+923000000016	\N	t	uploads/donors/d16.jpg	80.00
20000000-0000-0000-0000-000000000018	35202-0000018-8	B+	1996-03-29	64.00	2	+923000000018	2026-11-22	f	uploads/donors/d18.jpg	100.00
20000000-0000-0000-0000-000000000032	17301-0000032-2	AB-	1999-09-09	66.00	5	+923000000032	2026-11-25	f	uploads/donors/d32.jpg	88.00
20000000-0000-0000-0000-000000000027	36302-0000027-7	AB+	1985-07-28	86.00	8	+923000000027	2026-04-05	t	uploads/donors/d27.jpg	89.00
20000000-0000-0000-0000-000000000001	42101-0000001-1	O-	1995-04-12	65.50	1	+923000000001	2026-11-20	f	uploads/donors/d1.jpg	96.00
20000000-0000-0000-0000-000000000004	37405-0000004-4	O-	2001-07-18	58.00	4	+923000000004	2026-11-20	f	uploads/donors/d4.jpg	88.00
20000000-0000-0000-0000-000000000019	37405-0000019-9	B+	1990-11-15	73.00	4	+923000000019	2026-02-14	t	uploads/donors/d19.jpg	90.00
20000000-0000-0000-0000-000000000011	33100-0000011-1	A+	1988-10-10	82.00	7	+923000000011	2026-11-24	f	uploads/donors/d11.jpg	91.00
20000000-0000-0000-0000-000000000006	35202-0000006-6	O+	1997-11-30	54.00	2	+923000000006	2026-12-01	f	uploads/donors/d6.jpg	100.00
20000000-0000-0000-0000-000000000021	17301-0000021-1	B-	1992-05-17	76.00	5	+923000000021	2026-11-19	f	uploads/donors/d21.jpg	94.00
20000000-0000-0000-0000-000000000002	35201-0000002-2	O-	1998-09-21	72.00	2	+923000000002	\N	t	uploads/donors/d2.jpg	100.00
20000000-0000-0000-0000-000000000020	33100-0000020-0	B+	1998-08-08	59.00	7	+923000000020	\N	t	uploads/donors/d20.jpg	92.00
20000000-0000-0000-0000-000000000013	42101-0000013-3	A-	1991-07-22	70.00	1	+923000000013	2026-06-30	t	uploads/donors/d13.jpg	0.00
20000000-0000-0000-0000-000000000005	42201-0000005-5	O+	1990-03-14	78.50	1	+923000000005	2026-07-20	t	uploads/donors/d5.jpg	0.00
20000000-0000-0000-0000-000000000010	35203-0000010-0	A+	2000-02-28	56.50	2	+923000000010	\N	t	/uploads/photos/donor-1796137504444-21f7f201e531c54f.png	0.00
3375180a-e24d-4d3c-ad96-4cb1833bffe6	31302-9570923-4	O+	2026-12-02	35.00	1	0329-8942567	\N	t	\N	100.00
20000000-0000-0000-0000-000000000022	35201-0000022-2	B-	1997-10-24	55.00	2	+923000000022	\N	t	uploads/donors/d22.jpg	98.00
20000000-0000-0000-0000-000000000003	61101-0000003-3	O-	1992-12-05	80.00	3	+923000000003	2026-11-20	f	uploads/donors/d3.jpg	90.00
20000000-0000-0000-0000-000000000017	42201-0000017-7	B+	1994-01-11	84.00	1	+923000000017	2026-11-22	f	uploads/donors/d17.jpg	95.00
20000000-0000-0000-0000-000000000023	42101-0000023-3	B-	1989-12-19	79.00	1	+923000000023	2026-08-01	t	uploads/donors/d23.jpg	87.00
20000000-0000-0000-0000-000000000007	17301-0000007-7	O+	1994-06-25	68.00	5	+923000000007	2026-11-21	f	uploads/donors/d7.jpg	92.00
20000000-0000-0000-0000-000000000028	42301-0000028-8	AB+	2000-11-12	57.00	1	+923000000028	\N	t	uploads/donors/d28.jpg	91.00
20000000-0000-0000-0000-000000000029	42201-0000029-9	AB-	1994-08-30	68.00	1	+923000000029	2026-07-25	t	uploads/donors/d29.jpg	95.00
20000000-0000-0000-0000-000000000024	54400-0000024-4	B-	2001-09-05	63.00	6	+923000000024	\N	t	uploads/donors/d24.jpg	84.00
20000000-0000-0000-0000-000000000025	61101-0000025-5	AB+	1993-02-16	74.00	3	+923000000025	2026-06-18	t	uploads/donors/d25.jpg	92.00
20000000-0000-0000-0000-000000000026	35203-0000026-6	AB+	1998-04-03	61.00	2	+923000000026	\N	t	uploads/donors/d26.jpg	96.00
20000000-0000-0000-0000-000000000030	35202-0000030-0	AB-	1997-06-14	58.00	2	+923000000030	\N	t	uploads/donors/d30.jpg	99.00
20000000-0000-0000-0000-000000000008	54400-0000008-8	O+	1999-01-09	62.00	6	+923000000008	\N	t	uploads/donors/d8.jpg	85.00
20000000-0000-0000-0000-000000000009	42301-0000009-9	A+	1993-08-14	75.00	1	+923000000009	2026-04-18	t	uploads/donors/d9.jpg	94.00
20000000-0000-0000-0000-000000000012	36302-0000012-2	A+	1996-05-19	60.00	8	+923000000012	\N	t	uploads/donors/d12.jpg	89.00
\.


--
-- Data for Name: hospitals; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.hospitals (user_id, hospital_name, licence_no, licence_file, city_id, verification_status, trust_score, rejection_reason) FROM stdin;
10000000-0000-0000-0000-000000000001	Aga Khan University Hospital	SHCC-HOSP-2023-0891	uploads/licenses/akuh_licence.pdf	1	verified	98	\N
10000000-0000-0000-0000-000000000003	Pakistan Institute of Medical Sciences (PIMS)	IHRA-FED-2021-0032	uploads/licenses/pims_licence.pdf	3	verified	95	\N
10000000-0000-0000-0000-000000000004	Lady Reading Hospital	KPHCC-PES-2023-4412	uploads/licenses/lrh_licence.pdf	5	verified	92	\N
10000000-0000-0000-0000-000000000002	Shaukat Khanum Memorial Hospital	PHC-LHR-2022-1044	uploads/licenses/skm_licence.pdf	2	verified	99	\N
a7087552-7194-4f61-bc5a-dd3a6ef6ac1e	Shifa	PHC-commision	E:\\Daxora\\DonorNexa\\server\\uploads\\licenses\\licence-1796139889724-22322a6b00c8.pdf	1	pending	100	\N
10000000-0000-0000-0000-000000000005	Sandeman Provincial Hospital	BHCC-QTA-2024-0019	uploads/licenses/sandeman_licence.pdf	6	pending	80	\N
\.


--
-- Data for Name: notifications; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.notifications (id, user_id, message, is_read, created_at) FROM stdin;
72229fe0-a4a1-4e39-8708-cb33b1e8735b	20000000-0000-0000-0000-000000000001	Emergency Alert: O- blood needed at Aga Khan University Hospital for critical OT surgery.	t	2026-11-20 12:05:00+05
af30d19c-ad44-47b9-be83-2297a3150bcf	20000000-0000-0000-0000-000000000009	Urgent Request: A+ blood requisition received from AKUH Trauma ICU.	f	2026-11-30 14:05:00+05
32aa611e-5c94-40eb-b0c7-965b202aadea	10000000-0000-0000-0000-000000000001	Requisition #3000...0001 has been fully fulfilled. 3 units delivered.	t	2026-11-20 17:00:00+05
6fc25537-3d51-4bc5-890e-ebec08ef074d	20000000-0000-0000-0000-000000000002	URGENT Blood Alert: Shaukat Khanum Memorial Hospital urgently requires A+ blood (2 units). Check Matched Requests to respond.	f	2026-12-01 13:00:41.76833+05
e1dd1573-8d57-42bc-835f-958a5b5e9d19	20000000-0000-0000-0000-000000000006	URGENT Blood Alert: Shaukat Khanum Memorial Hospital urgently requires A+ blood (2 units). Check Matched Requests to respond.	f	2026-12-01 13:00:41.76833+05
65e97b8f-8104-479a-b082-754b3f31b3b5	20000000-0000-0000-0000-000000000014	URGENT Blood Alert: Shaukat Khanum Memorial Hospital urgently requires A+ blood (2 units). Check Matched Requests to respond.	f	2026-12-01 13:00:41.76833+05
89f87357-2fba-498e-836b-651bd0760927	20000000-0000-0000-0000-000000000002	CRITICAL Blood Alert: Shaukat Khanum Memorial Hospital urgently requires O- blood (1 unit). Check Matched Requests to respond.	f	2026-12-01 13:00:41.837071+05
8a6df358-b0c3-4ecb-8b46-bd35d9fc1709	20000000-0000-0000-0000-000000000002	CRITICAL Blood Alert: Shaukat Khanum Memorial Hospital urgently requires O- blood (1 unit). Check Matched Requests to respond.	f	2026-12-01 13:00:41.860569+05
edf8a804-7c96-4bf9-9354-a4432af52261	20000000-0000-0000-0000-000000000002	CRITICAL Blood Alert: Shaukat Khanum Memorial Hospital urgently requires O- blood (1 unit). Check Matched Requests to respond.	f	2026-12-01 13:00:41.884921+05
8e3355ac-0a47-4109-97e5-494cef4ae1af	20000000-0000-0000-0000-000000000002	NORMAL Blood Alert: Shaukat Khanum Memorial Hospital urgently requires A+ blood (1 unit). Check Matched Requests to respond.	f	2026-12-01 13:00:42.029339+05
bc2cb829-d0b7-4fbe-9d74-a492ff81eb2d	20000000-0000-0000-0000-000000000006	NORMAL Blood Alert: Shaukat Khanum Memorial Hospital urgently requires A+ blood (1 unit). Check Matched Requests to respond.	f	2026-12-01 13:00:42.029339+05
01675030-16a0-4651-84ca-6f8bfa70e59c	20000000-0000-0000-0000-000000000014	NORMAL Blood Alert: Shaukat Khanum Memorial Hospital urgently requires A+ blood (1 unit). Check Matched Requests to respond.	f	2026-12-01 13:00:42.029339+05
892061d7-b054-451b-8850-695d81e63bf0	20000000-0000-0000-0000-000000000022	NORMAL Blood Alert: Shaukat Khanum Memorial Hospital urgently requires B+ blood (1 unit). Check Matched Requests to respond.	f	2026-12-01 13:00:42.127948+05
9b18314c-3849-4905-8eb6-9093e1d1bd18	20000000-0000-0000-0000-000000000002	NORMAL Blood Alert: Shaukat Khanum Memorial Hospital urgently requires B+ blood (1 unit). Check Matched Requests to respond.	f	2026-12-01 13:00:42.127948+05
95ad4ef8-680e-45b2-b72e-f78c49122e07	20000000-0000-0000-0000-000000000006	NORMAL Blood Alert: Shaukat Khanum Memorial Hospital urgently requires B+ blood (1 unit). Check Matched Requests to respond.	f	2026-12-01 13:00:42.127948+05
115e66ee-9329-49b7-b8fb-0853d6457acf	20000000-0000-0000-0000-000000000022	Thank you for saving a life! Shaukat Khanum Memorial Hospital verified your donation of 1 unit(s) of B+. Your 90-day clinical cooldown is now active.	f	2026-12-01 13:00:42.171274+05
79881c74-1a82-4e9a-8419-081a6b52650d	20000000-0000-0000-0000-000000000026	NORMAL Blood Alert: Shaukat Khanum Memorial Hospital urgently requires AB+ blood (1 unit). Check Matched Requests to respond.	f	2026-12-01 13:00:42.199957+05
7dc08a05-3ce9-4f55-930e-665b74eca48a	20000000-0000-0000-0000-000000000030	NORMAL Blood Alert: Shaukat Khanum Memorial Hospital urgently requires AB+ blood (1 unit). Check Matched Requests to respond.	f	2026-12-01 13:00:42.199957+05
e6b6967c-1f25-421c-b75e-28ffe726ac38	20000000-0000-0000-0000-000000000002	NORMAL Blood Alert: Shaukat Khanum Memorial Hospital urgently requires AB+ blood (1 unit). Check Matched Requests to respond.	f	2026-12-01 13:00:42.199957+05
f293b58f-fc4b-48d5-82ec-3594070d67e2	20000000-0000-0000-0000-000000000006	NORMAL Blood Alert: Shaukat Khanum Memorial Hospital urgently requires AB+ blood (1 unit). Check Matched Requests to respond.	f	2026-12-01 13:00:42.199957+05
a5867a0d-4d35-4185-b717-c39046f87d75	20000000-0000-0000-0000-000000000026	NORMAL Blood Alert: Shaukat Khanum Memorial Hospital urgently requires AB+ blood (1 unit). Check Matched Requests to respond.	f	2026-12-01 13:00:42.241071+05
056cf9ce-a9b9-4ac8-8fba-2ede825e3fce	20000000-0000-0000-0000-000000000002	NORMAL Blood Alert: Shaukat Khanum Memorial Hospital urgently requires AB+ blood (1 unit). Check Matched Requests to respond.	f	2026-12-01 13:00:42.241071+05
7b511c3f-8ceb-4435-8775-298208275eca	20000000-0000-0000-0000-000000000006	NORMAL Blood Alert: Shaukat Khanum Memorial Hospital urgently requires AB+ blood (1 unit). Check Matched Requests to respond.	f	2026-12-01 13:00:42.241071+05
2724d57e-347d-41ad-8d93-b380a8f74b64	20000000-0000-0000-0000-000000000030	NORMAL Blood Alert: Shaukat Khanum Memorial Hospital urgently requires AB+ blood (1 unit). Check Matched Requests to respond.	f	2026-12-01 13:00:42.241071+05
f9b8d7c6-8bac-4261-9fa8-1456b30d452e	20000000-0000-0000-0000-000000000010	Emergency blood match found at Aga Khan Hospital!	t	2026-12-01 13:00:50.528032+05
73870779-ba37-42e5-b904-41314104a9c4	20000000-0000-0000-0000-000000000010	URGENT Blood Alert: Shaukat Khanum Memorial Hospital urgently requires A+ blood (2 units). Check Matched Requests to respond.	t	2026-12-01 13:00:41.76833+05
cca440bd-c3e7-451c-b75f-693115d5b40a	20000000-0000-0000-0000-000000000010	NORMAL Blood Alert: Shaukat Khanum Memorial Hospital urgently requires A+ blood (1 unit). Check Matched Requests to respond.	t	2026-12-01 13:00:42.029339+05
e5cf1fed-238c-4782-a9dd-48ad3d432410	20000000-0000-0000-0000-000000000010	NORMAL Blood Alert: Shaukat Khanum Memorial Hospital urgently requires AB+ blood (1 unit). Check Matched Requests to respond.	t	2026-12-01 13:00:42.199957+05
2dd3c165-98ba-4980-9931-c52415b6f3d0	20000000-0000-0000-0000-000000000010	NORMAL Blood Alert: Shaukat Khanum Memorial Hospital urgently requires AB+ blood (1 unit). Check Matched Requests to respond.	t	2026-12-01 13:00:42.241071+05
e9af8fb8-0975-4ef9-b47c-9f18d91b28a4	10000000-0000-0000-0000-000000000001	Donor Zainab Bibi (O-) accepted your O+ emergency request (1/3 unit(s) allocated). View Request Details to coordinate.	f	2026-12-01 13:28:05.308677+05
0c9090f3-aba9-4198-9920-5616bdabd4f4	10000000-0000-0000-0000-000000000001	Donor Usman Ghani (O+) accepted your O+ emergency request (2/3 unit(s) allocated). View Request Details to coordinate.	f	2026-12-01 13:28:05.455499+05
67a4bbec-fb1f-4385-8125-f88238bde825	10000000-0000-0000-0000-000000000001	Donor Maryam Saeed (O-) accepted your O+ emergency request (3/3 unit(s) allocated). View Request Details to coordinate.	f	2026-12-01 13:28:05.533647+05
abdf551b-e170-46c9-9a1c-c4d1dbf7e168	10000000-0000-0000-0000-000000000001	Donor Zainab Bibi (O-) accepted your O- emergency request (1/1 unit(s) allocated). View Request Details to coordinate.	f	2026-12-01 13:28:06.126222+05
b0be95ad-0b3d-4d84-8770-1c32f440f9fd	10000000-0000-0000-0000-000000000001	Donor Zainab Bibi (O-) accepted your O+ emergency request (1/3 unit(s) allocated). View Request Details to coordinate.	f	2026-12-01 13:28:53.866266+05
89a5d9e0-212f-45dc-b297-855c528b1ade	10000000-0000-0000-0000-000000000001	Donor Hamza Tariq (O-) accepted your O+ emergency request (2/3 unit(s) allocated). View Request Details to coordinate.	f	2026-12-01 13:28:54.032483+05
f60b2bd4-1915-4fd1-94e9-73c0eac61335	10000000-0000-0000-0000-000000000001	Donor Maryam Saeed (O-) accepted your O+ emergency request (3/3 unit(s) allocated). View Request Details to coordinate.	f	2026-12-01 13:28:54.036779+05
459b2dbb-c012-4e62-ab58-d934c128c4a2	10000000-0000-0000-0000-000000000001	Donor Zainab Bibi (O-) accepted your O- emergency request (1/1 unit(s) allocated). View Request Details to coordinate.	f	2026-12-01 13:28:54.688132+05
074be495-e34f-4a3a-a616-1cf398713bb6	20000000-0000-0000-0000-000000000002	URGENT Blood Alert: Shaukat Khanum Memorial Hospital urgently requires A+ blood (2 units). Check Matched Requests to respond.	f	2026-12-01 13:28:58.73318+05
0dd778b9-9ea2-405c-b932-3cf53e484d2e	20000000-0000-0000-0000-000000000014	URGENT Blood Alert: Shaukat Khanum Memorial Hospital urgently requires A+ blood (2 units). Check Matched Requests to respond.	f	2026-12-01 13:28:58.73318+05
0208ceb3-f9c8-4318-821f-7ffa24aefc88	20000000-0000-0000-0000-000000000002	CRITICAL Blood Alert: Shaukat Khanum Memorial Hospital urgently requires O- blood (1 unit). Check Matched Requests to respond.	f	2026-12-01 13:28:58.793313+05
003b60b4-8a95-4fe0-8829-17fd0d1cce41	20000000-0000-0000-0000-000000000002	CRITICAL Blood Alert: Shaukat Khanum Memorial Hospital urgently requires O- blood (1 unit). Check Matched Requests to respond.	f	2026-12-01 13:28:58.816649+05
b5e9d164-f285-429b-85e1-8cbfd9ea0fcb	20000000-0000-0000-0000-000000000002	CRITICAL Blood Alert: Shaukat Khanum Memorial Hospital urgently requires O- blood (1 unit). Check Matched Requests to respond.	f	2026-12-01 13:28:58.841711+05
1efb57d0-15d8-4188-86af-e4b631780fb3	20000000-0000-0000-0000-000000000002	NORMAL Blood Alert: Shaukat Khanum Memorial Hospital urgently requires A+ blood (1 unit). Check Matched Requests to respond.	f	2026-12-01 13:28:59.002732+05
82830405-e040-4b3a-9bb7-afeea84739bb	20000000-0000-0000-0000-000000000014	NORMAL Blood Alert: Shaukat Khanum Memorial Hospital urgently requires A+ blood (1 unit). Check Matched Requests to respond.	f	2026-12-01 13:28:59.002732+05
b0fb6f7c-205b-4d1c-b09c-675635d2730c	10000000-0000-0000-0000-000000000002	Donor Hira Noor (A+) accepted your A+ emergency request (1/1 unit(s) allocated). View Request Details to coordinate.	f	2026-12-01 13:28:59.04869+05
d0133539-ab8d-48a0-b5c7-6077e36d10af	20000000-0000-0000-0000-000000000002	NORMAL Blood Alert: Shaukat Khanum Memorial Hospital urgently requires B+ blood (1 unit). Check Matched Requests to respond.	f	2026-12-01 13:28:59.086096+05
9a6f6949-d4bd-435b-b1e3-98157e6eb0c6	20000000-0000-0000-0000-000000000022	NORMAL Blood Alert: Shaukat Khanum Memorial Hospital urgently requires B+ blood (1 unit). Check Matched Requests to respond.	f	2026-12-01 13:28:59.086096+05
4d8c4497-4c49-413a-b332-380af3989db8	20000000-0000-0000-0000-000000000002	Thank you for saving a life! Shaukat Khanum Memorial Hospital verified your donation of 1 unit(s) of B+. Your 90-day clinical cooldown is now active.	f	2026-12-01 13:28:59.128755+05
1dae3113-5af7-4a95-a348-c46c92f1e574	20000000-0000-0000-0000-000000000026	NORMAL Blood Alert: Shaukat Khanum Memorial Hospital urgently requires AB+ blood (1 unit). Check Matched Requests to respond.	f	2026-12-01 13:28:59.161009+05
02cf059b-9a0e-42b8-993a-34f0efe37f9d	20000000-0000-0000-0000-000000000030	NORMAL Blood Alert: Shaukat Khanum Memorial Hospital urgently requires AB+ blood (1 unit). Check Matched Requests to respond.	f	2026-12-01 13:28:59.161009+05
dd73a584-44cc-4073-960e-fe7b72b0d6eb	20000000-0000-0000-0000-000000000022	NORMAL Blood Alert: Shaukat Khanum Memorial Hospital urgently requires AB+ blood (1 unit). Check Matched Requests to respond.	f	2026-12-01 13:28:59.161009+05
95025e1c-2207-4a7f-a0a3-3984580878c0	20000000-0000-0000-0000-000000000014	NORMAL Blood Alert: Shaukat Khanum Memorial Hospital urgently requires AB+ blood (1 unit). Check Matched Requests to respond.	f	2026-12-01 13:28:59.161009+05
69bb0066-d11d-4c71-a6ea-5a02665372b1	20000000-0000-0000-0000-000000000026	NORMAL Blood Alert: Shaukat Khanum Memorial Hospital urgently requires AB+ blood (1 unit). Check Matched Requests to respond.	f	2026-12-01 13:28:59.219549+05
341d29f1-7715-48b1-ad37-15a2f19c0ce4	20000000-0000-0000-0000-000000000030	NORMAL Blood Alert: Shaukat Khanum Memorial Hospital urgently requires AB+ blood (1 unit). Check Matched Requests to respond.	f	2026-12-01 13:28:59.219549+05
78e34b8e-eb5c-4564-82e7-25552d842b9d	20000000-0000-0000-0000-000000000022	NORMAL Blood Alert: Shaukat Khanum Memorial Hospital urgently requires AB+ blood (1 unit). Check Matched Requests to respond.	f	2026-12-01 13:28:59.219549+05
e940d255-fafa-425d-93f2-83eb82f1e94b	20000000-0000-0000-0000-000000000014	NORMAL Blood Alert: Shaukat Khanum Memorial Hospital urgently requires AB+ blood (1 unit). Check Matched Requests to respond.	f	2026-12-01 13:28:59.219549+05
aed69908-0c5d-43cb-9c14-634c76aebead	10000000-0000-0000-0000-000000000001	Donor Hira Noor Tariq (A+) accepted your A+ emergency request (1/2 unit(s) allocated). View Request Details to coordinate.	f	2026-12-01 13:29:03.179562+05
7c66c7b0-497c-4893-a966-532908a04739	20000000-0000-0000-0000-000000000010	Emergency blood match found at Aga Khan Hospital!	t	2026-12-01 13:29:03.337898+05
9660e50f-0a97-48eb-aec4-845f7a0bacc3	20000000-0000-0000-0000-000000000010	URGENT Blood Alert: Shaukat Khanum Memorial Hospital urgently requires A+ blood (2 units). Check Matched Requests to respond.	t	2026-12-01 13:28:58.73318+05
eebab061-6570-4133-8e76-b95ff8a5fbc5	20000000-0000-0000-0000-000000000010	NORMAL Blood Alert: Shaukat Khanum Memorial Hospital urgently requires A+ blood (1 unit). Check Matched Requests to respond.	t	2026-12-01 13:28:59.002732+05
f6a9757d-9873-4938-b6a5-6ee8be9aa965	20000000-0000-0000-0000-000000000010	NORMAL Blood Alert: Shaukat Khanum Memorial Hospital urgently requires AB+ blood (1 unit). Check Matched Requests to respond.	t	2026-12-01 13:28:59.161009+05
8d99a8bd-1a70-4313-9c1e-e1bc08ffc595	20000000-0000-0000-0000-000000000010	NORMAL Blood Alert: Shaukat Khanum Memorial Hospital urgently requires AB+ blood (1 unit). Check Matched Requests to respond.	t	2026-12-01 13:28:59.219549+05
9f3898ce-fda0-4834-9827-ae69d7fb2e26	10000000-0000-0000-0000-000000000001	Emergency B- blood request expired past its deadline (0/1 unit(s) fulfilled).	f	2026-12-01 13:38:47.45495+05
03dc96b2-3101-4ad8-bcb1-fc674750dab1	10000000-0000-0000-0000-000000000002	Emergency O+ blood request expired past its deadline (0/3 unit(s) fulfilled).	f	2026-12-01 13:38:47.45495+05
4f554bb9-7c14-4ff8-93d2-ce7c1ee37f80	10000000-0000-0000-0000-000000000003	Emergency O- blood request expired past its deadline (0/2 unit(s) fulfilled).	f	2026-12-01 13:38:47.45495+05
865f2456-23a0-4415-9513-6221f8e19f03	10000000-0000-0000-0000-000000000004	Emergency O- blood request expired past its deadline (0/1 unit(s) fulfilled).	f	2026-12-01 13:38:47.45495+05
e02fc7f6-0cc6-4cf4-99db-6c867b3f6e5a	10000000-0000-0000-0000-000000000005	Emergency O+ blood request expired past its deadline (0/4 unit(s) fulfilled).	f	2026-12-01 13:38:47.45495+05
700e4799-0a2c-4bc2-884e-f43bfd79f2ca	10000000-0000-0000-0000-000000000001	Emergency A+ blood request expired past its deadline (0/2 unit(s) fulfilled).	f	2026-12-01 13:38:47.45495+05
39eb6b3b-0597-409a-80f1-9af1680d747a	20000000-0000-0000-0000-000000000012	Emergency blood match has closed because the hospital request expired.	f	2026-12-01 13:38:47.45495+05
f7bdf63a-cecc-40bb-941a-d889263d57e4	20000000-0000-0000-0000-000000000013	URGENT Blood Alert: Aga Khan University Hospital urgently requires A+ blood (2 units). Check Matched Requests to respond.	f	2026-12-01 13:38:47.45495+05
38a96d2c-8f9a-4a00-89ca-e0a8907bc327	20000000-0000-0000-0000-000000000005	URGENT Blood Alert: Aga Khan University Hospital urgently requires A+ blood (2 units). Check Matched Requests to respond.	f	2026-12-01 13:38:47.45495+05
59f613d4-5763-4a53-bb82-7a593683a3aa	10000000-0000-0000-0000-000000000001	Emergency O- blood request expired past its deadline (0/1 unit(s) fulfilled).	f	2026-12-01 13:38:47.600782+05
882b1b41-dafc-4ca9-81c4-22113c075db4	20000000-0000-0000-0000-000000000028	CRITICAL Blood Alert: Aga Khan University Hospital urgently requires AB+ blood (2 units). Check Matched Requests to respond.	f	2026-12-01 13:38:47.728009+05
b45dea37-f430-48c2-8f0e-bff9d50720e4	20000000-0000-0000-0000-000000000025	CRITICAL Blood Alert: Aga Khan University Hospital urgently requires AB+ blood (2 units). Check Matched Requests to respond.	f	2026-12-01 13:38:47.728009+05
4f3139bc-c83e-4fb0-a462-3cb82180527b	20000000-0000-0000-0000-000000000026	CRITICAL Blood Alert: Aga Khan University Hospital urgently requires AB+ blood (2 units). Check Matched Requests to respond.	f	2026-12-01 13:38:47.728009+05
c9d40a61-35ec-4736-9225-a4702f299079	20000000-0000-0000-0000-000000000029	CRITICAL Blood Alert: Aga Khan University Hospital urgently requires AB+ blood (2 units). Check Matched Requests to respond.	f	2026-12-01 13:38:47.728009+05
74524675-6d09-421f-9864-ee1c918014e7	20000000-0000-0000-0000-000000000023	CRITICAL Blood Alert: Aga Khan University Hospital urgently requires AB+ blood (2 units). Check Matched Requests to respond.	f	2026-12-01 13:38:47.728009+05
0f1b4538-951f-45ff-a2ca-edff66069426	20000000-0000-0000-0000-000000000009	CRITICAL Blood Alert: Aga Khan University Hospital urgently requires AB+ blood (2 units). Check Matched Requests to respond.	f	2026-12-01 13:38:47.728009+05
dad036fc-a0e2-4022-b6d8-096afea85d60	20000000-0000-0000-0000-000000000013	CRITICAL Blood Alert: Aga Khan University Hospital urgently requires AB+ blood (2 units). Check Matched Requests to respond.	f	2026-12-01 13:38:47.728009+05
e89f6c90-e43a-49dd-ba6e-cbc0f966f486	20000000-0000-0000-0000-000000000005	CRITICAL Blood Alert: Aga Khan University Hospital urgently requires AB+ blood (2 units). Check Matched Requests to respond.	f	2026-12-01 13:38:47.728009+05
b3f18922-2aa4-431b-88b3-313fdd521209	20000000-0000-0000-0000-000000000020	CRITICAL Blood Alert: Aga Khan University Hospital urgently requires AB+ blood (2 units). Check Matched Requests to respond.	f	2026-12-01 13:38:47.728009+05
677714f6-844e-4b4f-b1c5-52ec5f710d19	20000000-0000-0000-0000-000000000019	CRITICAL Blood Alert: Aga Khan University Hospital urgently requires AB+ blood (2 units). Check Matched Requests to respond.	f	2026-12-01 13:38:47.728009+05
7370dfbc-515e-42a0-906c-beea2008a12f	20000000-0000-0000-0000-000000000026	NORMAL Blood Alert: Shaukat Khanum Memorial Hospital urgently requires AB+ blood (1 unit). Check Matched Requests to respond.	f	2026-12-01 13:41:10.004394+05
4bb695a9-5094-4062-85e7-fba54f8d23fe	10000000-0000-0000-0000-000000000001	Emergency A+ blood request expired past its deadline (0/2 unit(s) fulfilled).	f	2026-12-01 13:40:12.75568+05
81a6927a-2b1e-4830-8f87-c015257d91e9	10000000-0000-0000-0000-000000000001	Emergency B- blood request expired past its deadline (0/1 unit(s) fulfilled).	f	2026-12-01 13:40:12.75568+05
9641091a-3d0c-4216-8f6c-00801cb657ab	10000000-0000-0000-0000-000000000002	Emergency O+ blood request expired past its deadline (0/3 unit(s) fulfilled).	f	2026-12-01 13:40:12.75568+05
7361f89f-4692-4cc7-b28b-b2fba082f667	10000000-0000-0000-0000-000000000003	Emergency O- blood request expired past its deadline (0/2 unit(s) fulfilled).	f	2026-12-01 13:40:12.75568+05
b91d0282-32ef-4ccf-aee2-ee4d5c2f912b	10000000-0000-0000-0000-000000000004	Emergency O- blood request expired past its deadline (0/1 unit(s) fulfilled).	f	2026-12-01 13:40:12.75568+05
08ca276e-8656-42ba-a4a6-fd624ce22ca2	10000000-0000-0000-0000-000000000005	Emergency O+ blood request expired past its deadline (0/4 unit(s) fulfilled).	f	2026-12-01 13:40:12.75568+05
0016e6f7-aed0-479a-8977-b31b90813762	20000000-0000-0000-0000-000000000012	Emergency blood match has closed because the hospital request expired.	f	2026-12-01 13:40:12.75568+05
20b7b21c-a6f1-42a9-9757-67010c2ef661	10000000-0000-0000-0000-000000000001	Emergency O- blood request expired past its deadline (0/1 unit(s) fulfilled).	f	2026-12-01 13:40:12.879481+05
ed4416c0-20d9-4378-98fa-94a2fcd79bc2	20000000-0000-0000-0000-000000000028	CRITICAL Blood Alert: Aga Khan University Hospital urgently requires AB+ blood (2 units). Check Matched Requests to respond.	f	2026-12-01 13:40:13.025569+05
10e7e7f6-6faa-4a41-ba7c-61147ff14277	20000000-0000-0000-0000-000000000026	CRITICAL Blood Alert: Aga Khan University Hospital urgently requires AB+ blood (2 units). Check Matched Requests to respond.	f	2026-12-01 13:40:13.025569+05
f952fd3c-66ac-4889-b818-dfc2fa894385	20000000-0000-0000-0000-000000000025	CRITICAL Blood Alert: Aga Khan University Hospital urgently requires AB+ blood (2 units). Check Matched Requests to respond.	f	2026-12-01 13:40:13.025569+05
5b473a73-24a5-430c-96ff-82774d4f7286	20000000-0000-0000-0000-000000000009	CRITICAL Blood Alert: Aga Khan University Hospital urgently requires AB+ blood (2 units). Check Matched Requests to respond.	f	2026-12-01 13:40:13.025569+05
c1035f7a-acf8-44a8-8f71-203242c20764	20000000-0000-0000-0000-000000000013	CRITICAL Blood Alert: Aga Khan University Hospital urgently requires AB+ blood (2 units). Check Matched Requests to respond.	f	2026-12-01 13:40:13.025569+05
461d7e1f-990b-4013-8c6c-87254bc2ef6c	20000000-0000-0000-0000-000000000005	CRITICAL Blood Alert: Aga Khan University Hospital urgently requires AB+ blood (2 units). Check Matched Requests to respond.	f	2026-12-01 13:40:13.025569+05
acf39e26-a8e6-4455-9533-e401a23fe2a9	20000000-0000-0000-0000-000000000029	CRITICAL Blood Alert: Aga Khan University Hospital urgently requires AB+ blood (2 units). Check Matched Requests to respond.	f	2026-12-01 13:40:13.025569+05
f6e0ccaa-540e-48e0-b0b4-4a4512f613ab	20000000-0000-0000-0000-000000000023	CRITICAL Blood Alert: Aga Khan University Hospital urgently requires AB+ blood (2 units). Check Matched Requests to respond.	f	2026-12-01 13:40:13.025569+05
e7ef9a7c-ccb5-409f-ae54-43a4f1fd8fdc	20000000-0000-0000-0000-000000000008	CRITICAL Blood Alert: Aga Khan University Hospital urgently requires AB+ blood (2 units). Check Matched Requests to respond.	f	2026-12-01 13:40:13.025569+05
a8925139-ee1d-49e2-98dc-f577bc760d08	20000000-0000-0000-0000-000000000024	CRITICAL Blood Alert: Aga Khan University Hospital urgently requires AB+ blood (2 units). Check Matched Requests to respond.	f	2026-12-01 13:40:13.025569+05
7c159cb6-8360-4699-b4c1-e409692dedd5	20000000-0000-0000-0000-000000000030	NORMAL Blood Alert: Shaukat Khanum Memorial Hospital urgently requires AB+ blood (1 unit). Check Matched Requests to respond.	f	2026-12-01 13:41:10.004394+05
c4c5938c-5abc-46b9-945a-54dd17d0caea	20000000-0000-0000-0000-000000000002	URGENT Blood Alert: Shaukat Khanum Memorial Hospital urgently requires A+ blood (2 units). Check Matched Requests to respond.	f	2026-12-01 13:41:09.570594+05
30a95554-cdcd-46de-bd30-5f2c99e0af1e	20000000-0000-0000-0000-000000000014	URGENT Blood Alert: Shaukat Khanum Memorial Hospital urgently requires A+ blood (2 units). Check Matched Requests to respond.	f	2026-12-01 13:41:09.570594+05
40989b10-e29f-4d18-b386-caac99ad0fcc	20000000-0000-0000-0000-000000000002	CRITICAL Blood Alert: Shaukat Khanum Memorial Hospital urgently requires O- blood (1 unit). Check Matched Requests to respond.	f	2026-12-01 13:41:09.614775+05
d7faad4b-ef20-46f8-8585-a9ccb988588c	20000000-0000-0000-0000-000000000002	CRITICAL Blood Alert: Shaukat Khanum Memorial Hospital urgently requires O- blood (1 unit). Check Matched Requests to respond.	f	2026-12-01 13:41:09.63575+05
016a29c9-3026-4c50-8526-fde50b6a23a0	20000000-0000-0000-0000-000000000002	CRITICAL Blood Alert: Shaukat Khanum Memorial Hospital urgently requires O- blood (1 unit). Check Matched Requests to respond.	f	2026-12-01 13:41:09.655222+05
f06edfad-d483-4457-9fb1-e9ef335d27c9	20000000-0000-0000-0000-000000000002	NORMAL Blood Alert: Shaukat Khanum Memorial Hospital urgently requires A+ blood (1 unit). Check Matched Requests to respond.	f	2026-12-01 13:41:09.804619+05
30cf9d64-84b0-4342-8043-03b69044c085	20000000-0000-0000-0000-000000000014	NORMAL Blood Alert: Shaukat Khanum Memorial Hospital urgently requires A+ blood (1 unit). Check Matched Requests to respond.	f	2026-12-01 13:41:09.804619+05
a86d2ab6-fa9f-473f-b00b-c197d124861b	10000000-0000-0000-0000-000000000002	Donor Hira Noor (A+) accepted your A+ emergency request (1/1 unit(s) allocated). View Request Details to coordinate.	f	2026-12-01 13:41:09.855497+05
b4d04711-db20-46f7-b62f-6a6e42cb308d	20000000-0000-0000-0000-000000000002	NORMAL Blood Alert: Shaukat Khanum Memorial Hospital urgently requires B+ blood (1 unit). Check Matched Requests to respond.	f	2026-12-01 13:41:09.891499+05
e5ea64e8-bdb5-4441-83d4-db066b403ec1	20000000-0000-0000-0000-000000000022	NORMAL Blood Alert: Shaukat Khanum Memorial Hospital urgently requires B+ blood (1 unit). Check Matched Requests to respond.	f	2026-12-01 13:41:09.891499+05
5f88a789-c341-4539-8975-355f34f20aef	20000000-0000-0000-0000-000000000002	Thank you for saving a life! Shaukat Khanum Memorial Hospital verified your donation of 1 unit(s) of B+. Your 90-day clinical cooldown is now active.	f	2026-12-01 13:41:09.92446+05
5d08e442-37e6-425d-8ac4-75e4c45e1812	20000000-0000-0000-0000-000000000026	NORMAL Blood Alert: Shaukat Khanum Memorial Hospital urgently requires AB+ blood (1 unit). Check Matched Requests to respond.	f	2026-12-01 13:41:09.950621+05
2369c2da-0545-44e0-beb2-0ba33dd6cce7	20000000-0000-0000-0000-000000000030	NORMAL Blood Alert: Shaukat Khanum Memorial Hospital urgently requires AB+ blood (1 unit). Check Matched Requests to respond.	f	2026-12-01 13:41:09.950621+05
23ab587a-fe85-4c25-94c6-d54a6e51cbc8	20000000-0000-0000-0000-000000000022	NORMAL Blood Alert: Shaukat Khanum Memorial Hospital urgently requires AB+ blood (1 unit). Check Matched Requests to respond.	f	2026-12-01 13:41:09.950621+05
fec31c46-d099-4cda-b65f-c12c65d615ff	20000000-0000-0000-0000-000000000014	NORMAL Blood Alert: Shaukat Khanum Memorial Hospital urgently requires AB+ blood (1 unit). Check Matched Requests to respond.	f	2026-12-01 13:41:09.950621+05
2d7fb75d-1781-4b19-81a2-cf652c05366d	20000000-0000-0000-0000-000000000022	NORMAL Blood Alert: Shaukat Khanum Memorial Hospital urgently requires AB+ blood (1 unit). Check Matched Requests to respond.	f	2026-12-01 13:41:10.004394+05
c6353d8e-7248-4419-a8ae-a2f4c8882e40	20000000-0000-0000-0000-000000000014	NORMAL Blood Alert: Shaukat Khanum Memorial Hospital urgently requires AB+ blood (1 unit). Check Matched Requests to respond.	f	2026-12-01 13:41:10.004394+05
25440d11-2230-4bd9-b0e6-b575ed0fedcd	10000000-0000-0000-0000-000000000001	Donor Zainab Bibi (O-) accepted your O+ emergency request (1/3 unit(s) allocated). View Request Details to coordinate.	f	2026-12-01 13:41:12.877012+05
ddf520f2-a275-459b-97d9-f08a588a8d86	10000000-0000-0000-0000-000000000001	Donor Bilal Ahmed Khan (O-) accepted your O+ emergency request (2/3 unit(s) allocated). View Request Details to coordinate.	f	2026-12-01 13:41:13.066691+05
74baf14e-d8ce-473d-80a4-ade675659cca	10000000-0000-0000-0000-000000000001	Donor Ayesha Malik (O+) accepted your O+ emergency request (3/3 unit(s) allocated). View Request Details to coordinate.	f	2026-12-01 13:41:13.072169+05
5eba8e9a-0ecf-4c0e-aebd-3f867bc6d58d	10000000-0000-0000-0000-000000000001	Donor Zainab Bibi (O-) accepted your O- emergency request (1/1 unit(s) allocated). View Request Details to coordinate.	f	2026-12-01 13:41:13.530408+05
0b9a1b99-f572-4c3c-9802-789b56a4ff67	10000000-0000-0000-0000-000000000001	Emergency B- blood request expired past its deadline (0/1 unit(s) fulfilled).	f	2026-12-01 13:41:16.489757+05
1ee83c2f-2fbe-43af-bf9c-ec4a83fdcbcb	10000000-0000-0000-0000-000000000002	Emergency O+ blood request expired past its deadline (0/3 unit(s) fulfilled).	f	2026-12-01 13:41:16.489757+05
623e42d0-8485-498a-ac7a-04beb9f1c461	10000000-0000-0000-0000-000000000003	Emergency O- blood request expired past its deadline (0/2 unit(s) fulfilled).	f	2026-12-01 13:41:16.489757+05
0d77bbc1-dcc6-40b0-aa04-52733b2c9e83	10000000-0000-0000-0000-000000000004	Emergency O- blood request expired past its deadline (0/1 unit(s) fulfilled).	f	2026-12-01 13:41:16.489757+05
10442bbf-1f0b-406d-aac6-2dcffb93a7c8	10000000-0000-0000-0000-000000000005	Emergency O+ blood request expired past its deadline (0/4 unit(s) fulfilled).	f	2026-12-01 13:41:16.489757+05
128d6c30-41f0-4b03-97ae-253ed3029d5b	10000000-0000-0000-0000-000000000001	Emergency A+ blood request expired past its deadline (0/2 unit(s) fulfilled).	f	2026-12-01 13:41:16.489757+05
71fb4e6e-9ce5-4eeb-80d3-eec821ad0e9b	20000000-0000-0000-0000-000000000012	Emergency blood match has closed because the hospital request expired.	f	2026-12-01 13:41:16.489757+05
74fec9cc-55c0-4b8a-9ce6-ab38c7bcbf14	10000000-0000-0000-0000-000000000001	Emergency O- blood request expired past its deadline (0/1 unit(s) fulfilled).	f	2026-12-01 13:41:16.573993+05
6c644a95-f9f5-47c8-8797-02d00b9519cb	20000000-0000-0000-0000-000000000028	CRITICAL Blood Alert: Aga Khan University Hospital urgently requires AB+ blood (2 units). Check Matched Requests to respond.	f	2026-12-01 13:41:16.702362+05
10dc38ac-d2e2-4c34-81ba-cfe0928ef4a6	20000000-0000-0000-0000-000000000026	CRITICAL Blood Alert: Aga Khan University Hospital urgently requires AB+ blood (2 units). Check Matched Requests to respond.	f	2026-12-01 13:41:16.702362+05
4f1cb2d0-cb9f-417d-b3eb-a0ed7599ee8e	20000000-0000-0000-0000-000000000025	CRITICAL Blood Alert: Aga Khan University Hospital urgently requires AB+ blood (2 units). Check Matched Requests to respond.	f	2026-12-01 13:41:16.702362+05
12d6d414-3975-49eb-88af-c6ff5d7a654e	20000000-0000-0000-0000-000000000009	CRITICAL Blood Alert: Aga Khan University Hospital urgently requires AB+ blood (2 units). Check Matched Requests to respond.	f	2026-12-01 13:41:16.702362+05
6a491aed-a6d2-47b1-939c-492effa2100a	20000000-0000-0000-0000-000000000013	CRITICAL Blood Alert: Aga Khan University Hospital urgently requires AB+ blood (2 units). Check Matched Requests to respond.	f	2026-12-01 13:41:16.702362+05
db018fa1-332e-452a-b820-b35f4e6ab1d7	20000000-0000-0000-0000-000000000005	CRITICAL Blood Alert: Aga Khan University Hospital urgently requires AB+ blood (2 units). Check Matched Requests to respond.	f	2026-12-01 13:41:16.702362+05
50666f97-b1c0-4297-a4de-42e4d0217d4b	20000000-0000-0000-0000-000000000029	CRITICAL Blood Alert: Aga Khan University Hospital urgently requires AB+ blood (2 units). Check Matched Requests to respond.	f	2026-12-01 13:41:16.702362+05
7326c711-cb0e-436b-9a26-fd4b36b64340	20000000-0000-0000-0000-000000000023	CRITICAL Blood Alert: Aga Khan University Hospital urgently requires AB+ blood (2 units). Check Matched Requests to respond.	f	2026-12-01 13:41:16.702362+05
b090dcd6-76bc-4dc9-bb24-99f3afc95049	20000000-0000-0000-0000-000000000015	CRITICAL Blood Alert: Aga Khan University Hospital urgently requires AB+ blood (2 units). Check Matched Requests to respond.	f	2026-12-01 13:41:16.702362+05
bd3d9d4b-7794-4d5b-aec7-1169616884d7	20000000-0000-0000-0000-000000000002	CRITICAL Blood Alert: Aga Khan University Hospital urgently requires AB+ blood (2 units). Check Matched Requests to respond.	f	2026-12-01 13:41:16.702362+05
dba43c73-c8d0-499d-9be1-c27bad65c8ca	20000000-0000-0000-0000-000000000002	CRITICAL Blood Alert: Shaukat Khanum Memorial Hospital urgently requires O- blood (1 unit). Check Matched Requests to respond.	f	2026-12-01 14:55:50.647669+05
0a79d604-4035-40ad-8920-b90856a28d29	10000000-0000-0000-0000-000000000001	Donor Hira Noor Tariq (A+) accepted your A+ emergency request (1/2 unit(s) allocated). View Request Details to coordinate.	f	2026-12-01 13:41:20.438979+05
41151697-0af8-47f7-b839-7827e1ad753f	20000000-0000-0000-0000-000000000010	Emergency blood match found at Aga Khan Hospital!	t	2026-12-01 13:41:20.56593+05
6de6bfdd-512f-4ffa-8aec-8ce9f454fc3e	20000000-0000-0000-0000-000000000010	URGENT Blood Alert: Shaukat Khanum Memorial Hospital urgently requires A+ blood (2 units). Check Matched Requests to respond.	t	2026-12-01 13:41:09.570594+05
67197cd8-a587-4194-9240-22f22b274700	20000000-0000-0000-0000-000000000010	NORMAL Blood Alert: Shaukat Khanum Memorial Hospital urgently requires A+ blood (1 unit). Check Matched Requests to respond.	t	2026-12-01 13:41:09.804619+05
1fc1f9cf-7b8d-4b0a-85a5-ca36c3f15bc9	20000000-0000-0000-0000-000000000010	NORMAL Blood Alert: Shaukat Khanum Memorial Hospital urgently requires AB+ blood (1 unit). Check Matched Requests to respond.	t	2026-12-01 13:41:09.950621+05
5a0245cd-7646-4bd0-a020-59fd1606f4c7	20000000-0000-0000-0000-000000000010	NORMAL Blood Alert: Shaukat Khanum Memorial Hospital urgently requires AB+ blood (1 unit). Check Matched Requests to respond.	t	2026-12-01 13:41:10.004394+05
5b92b030-95aa-4b81-bc76-06cc97e41365	10000000-0000-0000-0000-000000000005	Verification rejected for Sandeman Provincial Hospital. Reason: Submitted PDF certificate scan is blurry and illegible	f	2026-12-01 14:02:41.954058+05
da0fa8bf-25c6-4ffd-9f19-b157cb5ace64	10000000-0000-0000-0000-000000000005	Congratulations! Sandeman Provincial Hospital has been verified by DonorNexa administration. Emergency request broadcasting and blood inventory are now unlocked.	f	2026-12-01 14:02:41.987785+05
f7ff153b-ac4a-4f91-b6b7-4ccf046aa817	10000000-0000-0000-0000-000000000005	Verification rejected for Sandeman Provincial Hospital. Reason: Submitted PDF certificate scan is blurry and illegible	f	2026-12-01 14:54:57.008251+05
9e858dc5-d3be-4ead-bdca-138ec3442961	10000000-0000-0000-0000-000000000005	Congratulations! Sandeman Provincial Hospital has been verified by DonorNexa administration. Emergency request broadcasting and blood inventory are now unlocked.	f	2026-12-01 14:54:57.025058+05
83dbbee3-f9ba-4880-90b5-7d4481d9b84b	10000000-0000-0000-0000-000000000005	Verification rejected for Sandeman Provincial Hospital. Reason: Submitted PDF certificate scan is blurry and illegible	f	2026-12-01 14:55:47.503384+05
1dcfc2b4-46b4-47c8-9042-cf10dc639904	10000000-0000-0000-0000-000000000005	Congratulations! Sandeman Provincial Hospital has been verified by DonorNexa administration. Emergency request broadcasting and blood inventory are now unlocked.	f	2026-12-01 14:55:47.52063+05
79f4426e-9c8a-453e-b45d-09b0e1211c6b	20000000-0000-0000-0000-000000000002	URGENT Blood Alert: Shaukat Khanum Memorial Hospital urgently requires A+ blood (2 units). Check Matched Requests to respond.	f	2026-12-01 14:55:50.539608+05
5bc69c3a-d2c9-438e-b753-dd66741eb5cd	20000000-0000-0000-0000-000000000014	URGENT Blood Alert: Shaukat Khanum Memorial Hospital urgently requires A+ blood (2 units). Check Matched Requests to respond.	f	2026-12-01 14:55:50.539608+05
ce663681-8bbf-4a64-bdfb-3b0e7c6e9e03	20000000-0000-0000-0000-000000000002	CRITICAL Blood Alert: Shaukat Khanum Memorial Hospital urgently requires O- blood (1 unit). Check Matched Requests to respond.	f	2026-12-01 14:55:50.602618+05
db3ffc98-af4f-48bd-a108-4a422447253c	20000000-0000-0000-0000-000000000002	CRITICAL Blood Alert: Shaukat Khanum Memorial Hospital urgently requires O- blood (1 unit). Check Matched Requests to respond.	f	2026-12-01 14:55:50.626436+05
9bf642b9-2b3f-4846-adea-f3472442366f	20000000-0000-0000-0000-000000000002	NORMAL Blood Alert: Shaukat Khanum Memorial Hospital urgently requires A+ blood (1 unit). Check Matched Requests to respond.	f	2026-12-01 14:55:50.803103+05
fa62a619-65ca-416f-ad1c-d6b725409a9a	20000000-0000-0000-0000-000000000014	NORMAL Blood Alert: Shaukat Khanum Memorial Hospital urgently requires A+ blood (1 unit). Check Matched Requests to respond.	f	2026-12-01 14:55:50.803103+05
a9284ed8-e8ee-4725-b085-4ce96df4f79c	10000000-0000-0000-0000-000000000002	Donor Hira Noor (A+) accepted your A+ emergency request (1/1 unit(s) allocated). View Request Details to coordinate.	f	2026-12-01 14:55:50.843803+05
6279307f-bea7-4753-80f6-d6db1edee752	20000000-0000-0000-0000-000000000002	NORMAL Blood Alert: Shaukat Khanum Memorial Hospital urgently requires B+ blood (1 unit). Check Matched Requests to respond.	f	2026-12-01 14:55:50.887315+05
0f61743a-07c8-4faa-a505-c143540e600e	20000000-0000-0000-0000-000000000022	NORMAL Blood Alert: Shaukat Khanum Memorial Hospital urgently requires B+ blood (1 unit). Check Matched Requests to respond.	f	2026-12-01 14:55:50.887315+05
261c4397-1453-4dca-ae47-c646d8882629	20000000-0000-0000-0000-000000000002	Thank you for saving a life! Shaukat Khanum Memorial Hospital verified your donation of 1 unit(s) of B+. Your 90-day clinical cooldown is now active.	f	2026-12-01 14:55:50.92011+05
a2796a4e-69e2-4d4c-8446-8e9e53b78b2f	20000000-0000-0000-0000-000000000026	NORMAL Blood Alert: Shaukat Khanum Memorial Hospital urgently requires AB+ blood (1 unit). Check Matched Requests to respond.	f	2026-12-01 14:55:50.941272+05
7bca672f-3dca-49bd-bec0-8e3a013e8b3f	20000000-0000-0000-0000-000000000030	NORMAL Blood Alert: Shaukat Khanum Memorial Hospital urgently requires AB+ blood (1 unit). Check Matched Requests to respond.	f	2026-12-01 14:55:50.941272+05
04c7a379-bcc1-4c7e-8222-fbbf91ba63c3	20000000-0000-0000-0000-000000000022	NORMAL Blood Alert: Shaukat Khanum Memorial Hospital urgently requires AB+ blood (1 unit). Check Matched Requests to respond.	f	2026-12-01 14:55:50.941272+05
4b1e2921-1e28-4c3d-8865-b5ea02ed331a	20000000-0000-0000-0000-000000000014	NORMAL Blood Alert: Shaukat Khanum Memorial Hospital urgently requires AB+ blood (1 unit). Check Matched Requests to respond.	f	2026-12-01 14:55:50.941272+05
7e862bae-3462-4b98-a568-9156158dfbee	20000000-0000-0000-0000-000000000026	NORMAL Blood Alert: Shaukat Khanum Memorial Hospital urgently requires AB+ blood (1 unit). Check Matched Requests to respond.	f	2026-12-01 14:55:51.002377+05
f06217b4-39c1-4b1d-ad8e-2cc46524e0f9	20000000-0000-0000-0000-000000000030	NORMAL Blood Alert: Shaukat Khanum Memorial Hospital urgently requires AB+ blood (1 unit). Check Matched Requests to respond.	f	2026-12-01 14:55:51.002377+05
fd25c748-9a3f-4eed-9d18-f1982dd6bf13	20000000-0000-0000-0000-000000000022	NORMAL Blood Alert: Shaukat Khanum Memorial Hospital urgently requires AB+ blood (1 unit). Check Matched Requests to respond.	f	2026-12-01 14:55:51.002377+05
0d9dfeed-4259-4643-9f99-1326806d184f	20000000-0000-0000-0000-000000000014	NORMAL Blood Alert: Shaukat Khanum Memorial Hospital urgently requires AB+ blood (1 unit). Check Matched Requests to respond.	f	2026-12-01 14:55:51.002377+05
d176af67-22b7-4e2a-80fb-9c9095ed9044	10000000-0000-0000-0000-000000000001	Donor Hira Noor Tariq (A+) accepted your A+ emergency request (1/2 unit(s) allocated). View Request Details to coordinate.	f	2026-12-01 14:55:54.114331+05
a64712f9-bfc4-402a-8a9f-bb1352d3c7b1	20000000-0000-0000-0000-000000000010	Emergency blood match found at Aga Khan Hospital!	t	2026-12-01 14:55:54.233158+05
4f9792ff-767b-4130-a0a1-68b3ed076c20	20000000-0000-0000-0000-000000000010	URGENT Blood Alert: Shaukat Khanum Memorial Hospital urgently requires A+ blood (2 units). Check Matched Requests to respond.	t	2026-12-01 14:55:50.539608+05
c14130d9-2823-4714-a433-c770346a2dcd	20000000-0000-0000-0000-000000000010	NORMAL Blood Alert: Shaukat Khanum Memorial Hospital urgently requires A+ blood (1 unit). Check Matched Requests to respond.	t	2026-12-01 14:55:50.803103+05
36b7b702-0670-4d3c-a8ed-bd35e0dfdc0a	20000000-0000-0000-0000-000000000010	NORMAL Blood Alert: Shaukat Khanum Memorial Hospital urgently requires AB+ blood (1 unit). Check Matched Requests to respond.	t	2026-12-01 14:55:50.941272+05
2cc11f06-bd3e-4163-8a7d-d06fc728d102	20000000-0000-0000-0000-000000000010	NORMAL Blood Alert: Shaukat Khanum Memorial Hospital urgently requires AB+ blood (1 unit). Check Matched Requests to respond.	t	2026-12-01 14:55:51.002377+05
eb4d4fa2-9c8d-4555-9d76-57142c2420b4	10000000-0000-0000-0000-000000000001	Donor Zainab Bibi (O-) accepted your O+ emergency request (1/3 unit(s) allocated). View Request Details to coordinate.	f	2026-12-01 14:55:57.419724+05
bc7a14cd-73ef-4566-8e62-712d5f208206	10000000-0000-0000-0000-000000000001	Donor Bilal Ahmed Khan (O-) accepted your O+ emergency request (2/3 unit(s) allocated). View Request Details to coordinate.	f	2026-12-01 14:55:57.517587+05
a425564f-a430-49d5-bae1-ca6195794689	10000000-0000-0000-0000-000000000001	Donor Ali Raza Shah (O+) accepted your O+ emergency request (3/3 unit(s) allocated). View Request Details to coordinate.	f	2026-12-01 14:55:57.520694+05
efe7dd4b-5e32-4086-99c0-da5d21a542b4	10000000-0000-0000-0000-000000000001	Donor Zainab Bibi (O-) accepted your O- emergency request (1/1 unit(s) allocated). View Request Details to coordinate.	f	2026-12-01 14:55:58.065089+05
a8b73db6-9147-4ab8-ab80-d9dbb65e2245	10000000-0000-0000-0000-000000000001	Emergency A+ blood request expired past its deadline (0/2 unit(s) fulfilled).	f	2026-12-01 14:56:02.99818+05
60a0583e-8366-4c8e-8acc-9ac44548bd42	10000000-0000-0000-0000-000000000001	Emergency B- blood request expired past its deadline (0/1 unit(s) fulfilled).	f	2026-12-01 14:56:02.99818+05
dfcc70ea-4f9c-4d93-8a1d-76572da0ba98	10000000-0000-0000-0000-000000000002	Emergency O+ blood request expired past its deadline (0/3 unit(s) fulfilled).	f	2026-12-01 14:56:02.99818+05
3ba63434-7a76-4c0a-868e-d30fae2ace94	10000000-0000-0000-0000-000000000003	Emergency O- blood request expired past its deadline (0/2 unit(s) fulfilled).	f	2026-12-01 14:56:02.99818+05
a4720318-400d-44f3-97a6-9e8022b03829	10000000-0000-0000-0000-000000000004	Emergency O- blood request expired past its deadline (0/1 unit(s) fulfilled).	f	2026-12-01 14:56:02.99818+05
986179a6-d2a8-4c4a-9b4a-6b6c7f248c00	10000000-0000-0000-0000-000000000004	Emergency B- blood request expired past its deadline (0/2 unit(s) fulfilled).	f	2026-12-01 14:56:02.99818+05
111824b4-ec70-422b-a1ca-a0ea417cef4f	10000000-0000-0000-0000-000000000005	Emergency O+ blood request expired past its deadline (0/4 unit(s) fulfilled).	f	2026-12-01 14:56:02.99818+05
ae54f1f5-73ba-4bd3-96b1-f1f8880f0a49	20000000-0000-0000-0000-000000000012	Emergency blood match has closed because the hospital request expired.	f	2026-12-01 14:56:02.99818+05
dd08f369-efdc-49e8-9619-1118029456dc	10000000-0000-0000-0000-000000000001	Emergency O- blood request expired past its deadline (0/1 unit(s) fulfilled).	f	2026-12-01 14:56:03.086626+05
69e8147d-65dc-4e5b-b881-18bc8c7207ac	20000000-0000-0000-0000-000000000028	CRITICAL Blood Alert: Aga Khan University Hospital urgently requires AB+ blood (2 units). Check Matched Requests to respond.	f	2026-12-01 14:56:03.212135+05
ac556702-3bfe-45f3-9690-b7310620c791	20000000-0000-0000-0000-000000000026	CRITICAL Blood Alert: Aga Khan University Hospital urgently requires AB+ blood (2 units). Check Matched Requests to respond.	f	2026-12-01 14:56:03.212135+05
6b1c0d75-65e8-47a9-8662-188ac98481c1	20000000-0000-0000-0000-000000000025	CRITICAL Blood Alert: Aga Khan University Hospital urgently requires AB+ blood (2 units). Check Matched Requests to respond.	f	2026-12-01 14:56:03.212135+05
75d30da9-f143-4f7e-a422-ee54f82960f0	20000000-0000-0000-0000-000000000009	CRITICAL Blood Alert: Aga Khan University Hospital urgently requires AB+ blood (2 units). Check Matched Requests to respond.	f	2026-12-01 14:56:03.212135+05
db1a11dd-3539-4dab-bf92-c62e41515906	20000000-0000-0000-0000-000000000013	CRITICAL Blood Alert: Aga Khan University Hospital urgently requires AB+ blood (2 units). Check Matched Requests to respond.	f	2026-12-01 14:56:03.212135+05
0b220034-2833-437e-be99-b4f54aaa5ef6	20000000-0000-0000-0000-000000000005	CRITICAL Blood Alert: Aga Khan University Hospital urgently requires AB+ blood (2 units). Check Matched Requests to respond.	f	2026-12-01 14:56:03.212135+05
8e1724dd-20a2-4314-8c7c-5402381df9c8	20000000-0000-0000-0000-000000000029	CRITICAL Blood Alert: Aga Khan University Hospital urgently requires AB+ blood (2 units). Check Matched Requests to respond.	f	2026-12-01 14:56:03.212135+05
b65f6ef1-5f96-4ee0-b526-09d2aa082637	20000000-0000-0000-0000-000000000023	CRITICAL Blood Alert: Aga Khan University Hospital urgently requires AB+ blood (2 units). Check Matched Requests to respond.	f	2026-12-01 14:56:03.212135+05
deba61f5-612d-42df-8719-e36a39b14df4	20000000-0000-0000-0000-000000000002	CRITICAL Blood Alert: Aga Khan University Hospital urgently requires AB+ blood (2 units). Check Matched Requests to respond.	f	2026-12-01 14:56:03.212135+05
e6db1bc7-4019-4f22-91f0-e3cd9d167685	20000000-0000-0000-0000-000000000030	CRITICAL Blood Alert: Aga Khan University Hospital urgently requires AB+ blood (2 units). Check Matched Requests to respond.	f	2026-12-01 14:56:03.212135+05
5ccdfbc4-7966-43fb-8681-dfa1a82c7666	10000000-0000-0000-0000-000000000001	Donor Zainab Bibi (O-) accepted your O- emergency request (1/1 unit(s) allocated). View Request Details to coordinate.	f	2026-12-01 15:11:08.153154+05
0553fce8-a6f5-4684-a937-e0a45ca5148e	10000000-0000-0000-0000-000000000001	Donor Hira Noor Tariq (A+) accepted your A+ emergency request (1/2 unit(s) allocated). View Request Details to coordinate.	f	2026-12-01 15:11:30.417631+05
46d80c42-f29a-4739-b01a-5e5053b36252	20000000-0000-0000-0000-000000000010	Emergency blood match found at Aga Khan Hospital!	t	2026-12-01 15:11:30.546584+05
379acbc5-90c0-4fe7-b9ac-abc3dec9cc1a	20000000-0000-0000-0000-000000000002	URGENT Blood Alert: Shaukat Khanum Memorial Hospital urgently requires A+ blood (2 units). Check Matched Requests to respond.	f	2026-12-01 15:11:33.696186+05
7c642b60-2360-43bb-a9d0-f43688883ab0	20000000-0000-0000-0000-000000000014	URGENT Blood Alert: Shaukat Khanum Memorial Hospital urgently requires A+ blood (2 units). Check Matched Requests to respond.	f	2026-12-01 15:11:33.696186+05
7cc5a088-abfa-4672-87ab-c34f04197234	20000000-0000-0000-0000-000000000002	CRITICAL Blood Alert: Shaukat Khanum Memorial Hospital urgently requires O- blood (1 unit). Check Matched Requests to respond.	f	2026-12-01 15:11:33.77601+05
fb3a7635-6132-4d13-a988-7118f870c6ec	20000000-0000-0000-0000-000000000002	CRITICAL Blood Alert: Shaukat Khanum Memorial Hospital urgently requires O- blood (1 unit). Check Matched Requests to respond.	f	2026-12-01 15:11:33.80153+05
b892ec10-6814-4121-b8ac-0c919223a940	20000000-0000-0000-0000-000000000002	CRITICAL Blood Alert: Shaukat Khanum Memorial Hospital urgently requires O- blood (1 unit). Check Matched Requests to respond.	f	2026-12-01 15:11:33.824427+05
cc598956-de8c-4baa-bf57-9c183e7eecc8	20000000-0000-0000-0000-000000000002	NORMAL Blood Alert: Shaukat Khanum Memorial Hospital urgently requires A+ blood (1 unit). Check Matched Requests to respond.	f	2026-12-01 15:11:33.995291+05
bfde674a-af4f-43cd-8d01-968fff4e7e4b	20000000-0000-0000-0000-000000000014	NORMAL Blood Alert: Shaukat Khanum Memorial Hospital urgently requires A+ blood (1 unit). Check Matched Requests to respond.	f	2026-12-01 15:11:33.995291+05
4ba5b6c8-47fc-4c55-949a-4c535c05108e	10000000-0000-0000-0000-000000000002	Donor Hira Noor (A+) accepted your A+ emergency request (1/1 unit(s) allocated). View Request Details to coordinate.	f	2026-12-01 15:11:34.041722+05
ec0aca88-9fe6-4ddd-b02f-fec1951fb745	20000000-0000-0000-0000-000000000002	NORMAL Blood Alert: Shaukat Khanum Memorial Hospital urgently requires B+ blood (1 unit). Check Matched Requests to respond.	f	2026-12-01 15:11:34.091552+05
ff60753b-2db2-4a87-8a0a-e7aa9315cfbd	20000000-0000-0000-0000-000000000022	NORMAL Blood Alert: Shaukat Khanum Memorial Hospital urgently requires B+ blood (1 unit). Check Matched Requests to respond.	f	2026-12-01 15:11:34.091552+05
c3c04967-82f0-4cfb-b299-230eb224283f	20000000-0000-0000-0000-000000000002	Thank you for saving a life! Shaukat Khanum Memorial Hospital verified your donation of 1 unit(s) of B+. Your 90-day clinical cooldown is now active.	f	2026-12-01 15:11:34.131956+05
e2e7c581-7828-44cd-9b4f-eb7ac45349c9	20000000-0000-0000-0000-000000000026	NORMAL Blood Alert: Shaukat Khanum Memorial Hospital urgently requires AB+ blood (1 unit). Check Matched Requests to respond.	f	2026-12-01 15:11:34.155066+05
023a883f-ad9a-485d-aff6-912beb6cc812	20000000-0000-0000-0000-000000000030	NORMAL Blood Alert: Shaukat Khanum Memorial Hospital urgently requires AB+ blood (1 unit). Check Matched Requests to respond.	f	2026-12-01 15:11:34.155066+05
7f921470-405e-4aa2-a352-a70b6e9d4758	20000000-0000-0000-0000-000000000022	NORMAL Blood Alert: Shaukat Khanum Memorial Hospital urgently requires AB+ blood (1 unit). Check Matched Requests to respond.	f	2026-12-01 15:11:34.155066+05
6675f98a-e687-484e-8257-a0ca2630b372	20000000-0000-0000-0000-000000000014	NORMAL Blood Alert: Shaukat Khanum Memorial Hospital urgently requires AB+ blood (1 unit). Check Matched Requests to respond.	f	2026-12-01 15:11:34.155066+05
c6c7dc2b-9cbf-4364-b254-da1b99636c6b	20000000-0000-0000-0000-000000000026	NORMAL Blood Alert: Shaukat Khanum Memorial Hospital urgently requires AB+ blood (1 unit). Check Matched Requests to respond.	f	2026-12-01 15:11:34.209516+05
e438d3f7-e615-45e8-a846-e12515189bc0	20000000-0000-0000-0000-000000000030	NORMAL Blood Alert: Shaukat Khanum Memorial Hospital urgently requires AB+ blood (1 unit). Check Matched Requests to respond.	f	2026-12-01 15:11:34.209516+05
67591263-d653-4572-be3e-f14f93eb5868	20000000-0000-0000-0000-000000000022	NORMAL Blood Alert: Shaukat Khanum Memorial Hospital urgently requires AB+ blood (1 unit). Check Matched Requests to respond.	f	2026-12-01 15:11:34.209516+05
209b6f98-702c-4558-9da0-8efd36ea30e2	20000000-0000-0000-0000-000000000014	NORMAL Blood Alert: Shaukat Khanum Memorial Hospital urgently requires AB+ blood (1 unit). Check Matched Requests to respond.	f	2026-12-01 15:11:34.209516+05
2135e551-0a51-41e2-b0ad-08d69c48dd2f	10000000-0000-0000-0000-000000000001	Donor Zainab Bibi (O-) accepted your O+ emergency request (1/3 unit(s) allocated). View Request Details to coordinate.	f	2026-12-01 15:11:36.707406+05
5f45bf91-8087-4d3e-ab23-d77d54442bb7	10000000-0000-0000-0000-000000000001	Donor Hamza Tariq (O-) accepted your O+ emergency request (2/3 unit(s) allocated). View Request Details to coordinate.	f	2026-12-01 15:11:36.821498+05
33e055c9-393b-4aa2-8079-ffcf7cf199e9	10000000-0000-0000-0000-000000000001	Donor Usman Ghani (O+) accepted your O+ emergency request (3/3 unit(s) allocated). View Request Details to coordinate.	f	2026-12-01 15:11:36.921051+05
ffbe245e-83c4-43ab-ad12-1c0baa933e71	10000000-0000-0000-0000-000000000001	Donor Zainab Bibi (O-) accepted your O- emergency request (1/1 unit(s) allocated). View Request Details to coordinate.	f	2026-12-01 15:11:37.447323+05
8290bba4-0033-4b87-9f3f-94659408828a	10000000-0000-0000-0000-000000000005	Verification rejected for Sandeman Provincial Hospital. Reason: Submitted PDF certificate scan is blurry and illegible	f	2026-12-01 15:11:41.845115+05
ae40d792-96cd-4f28-97d1-2df96b957dd1	10000000-0000-0000-0000-000000000005	Congratulations! Sandeman Provincial Hospital has been verified by DonorNexa administration. Emergency request broadcasting and blood inventory are now unlocked.	f	2026-12-01 15:11:41.867043+05
da17c9be-c3af-461e-8320-2ff7b436d214	10000000-0000-0000-0000-000000000001	Donor Zainab Bibi (O-) accepted your O- emergency request (1/1 unit(s) allocated). View Request Details to coordinate.	f	2026-12-01 15:11:46.042179+05
cc7601ee-86bc-48e7-8d11-51ab31b2064e	10000000-0000-0000-0000-000000000001	Emergency A+ blood request expired past its deadline (0/2 unit(s) fulfilled).	f	2026-12-01 15:11:49.182775+05
e07fe06e-cac8-4863-9044-40622f83a579	10000000-0000-0000-0000-000000000001	Emergency B- blood request expired past its deadline (0/1 unit(s) fulfilled).	f	2026-12-01 15:11:49.182775+05
70579f33-297d-4cb0-a145-32ce2726ce63	10000000-0000-0000-0000-000000000002	Emergency O+ blood request expired past its deadline (0/3 unit(s) fulfilled).	f	2026-12-01 15:11:49.182775+05
4265fc9d-f009-4682-a70a-0c959fef652f	10000000-0000-0000-0000-000000000003	Emergency O- blood request expired past its deadline (0/2 unit(s) fulfilled).	f	2026-12-01 15:11:49.182775+05
f5daf11a-6851-4d12-bb02-1ee224f28943	10000000-0000-0000-0000-000000000004	Emergency O- blood request expired past its deadline (0/1 unit(s) fulfilled).	f	2026-12-01 15:11:49.182775+05
c4e4d012-f624-413d-95ca-dcd17f71739b	10000000-0000-0000-0000-000000000004	Emergency B- blood request expired past its deadline (0/2 unit(s) fulfilled).	f	2026-12-01 15:11:49.182775+05
9d8c5db7-e010-45b2-903f-c3ccad8b7fe5	10000000-0000-0000-0000-000000000005	Emergency O+ blood request expired past its deadline (0/4 unit(s) fulfilled).	f	2026-12-01 15:11:49.182775+05
194ccbf7-401a-4e38-8fdb-99eca0ff8063	20000000-0000-0000-0000-000000000012	Emergency blood match has closed because the hospital request expired.	f	2026-12-01 15:11:49.182775+05
7be1c4d5-9059-4ba5-ab5e-89f91bce8e29	10000000-0000-0000-0000-000000000001	Emergency O- blood request expired past its deadline (0/1 unit(s) fulfilled).	f	2026-12-01 15:11:49.254882+05
4b32de84-ac49-490c-9539-7d2bbf609d9d	20000000-0000-0000-0000-000000000028	CRITICAL Blood Alert: Aga Khan University Hospital urgently requires AB+ blood (2 units). Check Matched Requests to respond.	f	2026-12-01 15:11:49.36867+05
0fa175b2-24fb-4e5e-8d52-9307a22f11e5	20000000-0000-0000-0000-000000000026	CRITICAL Blood Alert: Aga Khan University Hospital urgently requires AB+ blood (2 units). Check Matched Requests to respond.	f	2026-12-01 15:11:49.36867+05
91fe04f2-6aa9-4ec7-b25b-d0dbf348ee2d	20000000-0000-0000-0000-000000000025	CRITICAL Blood Alert: Aga Khan University Hospital urgently requires AB+ blood (2 units). Check Matched Requests to respond.	f	2026-12-01 15:11:49.36867+05
1663c2a6-ce16-46fd-97a4-63015519582e	20000000-0000-0000-0000-000000000009	CRITICAL Blood Alert: Aga Khan University Hospital urgently requires AB+ blood (2 units). Check Matched Requests to respond.	f	2026-12-01 15:11:49.36867+05
eb034d2b-3207-438c-bd14-699a24c70477	20000000-0000-0000-0000-000000000010	NORMAL Blood Alert: Shaukat Khanum Memorial Hospital urgently requires A+ blood (1 unit). Check Matched Requests to respond.	t	2026-12-01 15:11:33.995291+05
21400b54-f9d9-43da-b630-13b966b3d381	10000000-0000-0000-0000-000000000003	Emergency O- blood request expired past its deadline (0/2 unit(s) fulfilled).	f	2026-12-01 15:14:39.761114+05
c445b3f3-dcc6-4c38-9650-82502beba113	10000000-0000-0000-0000-000000000004	Emergency O- blood request expired past its deadline (0/1 unit(s) fulfilled).	f	2026-12-01 15:14:39.761114+05
89cc0e0b-31a3-4674-9f36-a8bdb877fd47	10000000-0000-0000-0000-000000000004	Emergency B- blood request expired past its deadline (0/2 unit(s) fulfilled).	f	2026-12-01 15:14:39.761114+05
6f2bd859-8e71-4dcc-af50-9783e8888dd9	10000000-0000-0000-0000-000000000005	Emergency O+ blood request expired past its deadline (0/4 unit(s) fulfilled).	f	2026-12-01 15:14:39.761114+05
ebd8ac19-b747-47fb-983b-566baa77f30f	20000000-0000-0000-0000-000000000013	CRITICAL Blood Alert: Aga Khan University Hospital urgently requires AB+ blood (2 units). Check Matched Requests to respond.	f	2026-12-01 15:11:49.36867+05
1ef2ce23-3d6f-40fc-a6c9-8d890fa5d840	20000000-0000-0000-0000-000000000005	CRITICAL Blood Alert: Aga Khan University Hospital urgently requires AB+ blood (2 units). Check Matched Requests to respond.	f	2026-12-01 15:11:49.36867+05
8ad81790-c0bd-4890-9da1-cee3ad81ba6e	20000000-0000-0000-0000-000000000029	CRITICAL Blood Alert: Aga Khan University Hospital urgently requires AB+ blood (2 units). Check Matched Requests to respond.	f	2026-12-01 15:11:49.36867+05
c462679a-e1d1-4d5c-9990-a5a3c77b3763	20000000-0000-0000-0000-000000000023	CRITICAL Blood Alert: Aga Khan University Hospital urgently requires AB+ blood (2 units). Check Matched Requests to respond.	f	2026-12-01 15:11:49.36867+05
7d053dff-07df-4fcd-b3da-01fa197b7d0e	20000000-0000-0000-0000-000000000002	CRITICAL Blood Alert: Aga Khan University Hospital urgently requires AB+ blood (2 units). Check Matched Requests to respond.	f	2026-12-01 15:11:49.36867+05
d49d7c67-0751-4a6e-9119-86482258ccc6	10000000-0000-0000-0000-000000000001	Donor Zainab Bibi (O-) accepted your O- emergency request (1/1 unit(s) allocated). View Request Details to coordinate.	f	2026-12-01 15:14:36.600136+05
e3845e3f-8347-44ba-8205-a241d40bc783	10000000-0000-0000-0000-000000000001	Donor Hira Noor Tariq (A+) accepted your A+ emergency request (1/2 unit(s) allocated). View Request Details to coordinate.	f	2026-12-01 15:14:05.045398+05
86c855fe-b6b9-4f3c-95cf-9ec4524530f6	20000000-0000-0000-0000-000000000010	Emergency blood match found at Aga Khan Hospital!	t	2026-12-01 15:14:05.216546+05
5ca7bf96-6895-47bb-ae3e-512b73b8d50b	20000000-0000-0000-0000-000000000010	URGENT Blood Alert: Shaukat Khanum Memorial Hospital urgently requires A+ blood (2 units). Check Matched Requests to respond.	t	2026-12-01 15:11:33.696186+05
4194bedf-5b3d-4dcb-9e39-5c1a1d48272b	20000000-0000-0000-0000-000000000010	NORMAL Blood Alert: Shaukat Khanum Memorial Hospital urgently requires AB+ blood (1 unit). Check Matched Requests to respond.	t	2026-12-01 15:11:34.155066+05
0a0ba963-d161-437a-a2e6-2f584bff50a3	20000000-0000-0000-0000-000000000010	NORMAL Blood Alert: Shaukat Khanum Memorial Hospital urgently requires AB+ blood (1 unit). Check Matched Requests to respond.	t	2026-12-01 15:11:34.209516+05
ba8a4807-e5ea-401b-937f-f8060b84e542	20000000-0000-0000-0000-000000000002	URGENT Blood Alert: Shaukat Khanum Memorial Hospital urgently requires A+ blood (2 units). Check Matched Requests to respond.	f	2026-12-01 15:14:13.014292+05
bb24df15-5b0b-47a4-871f-1d0e37c1932b	20000000-0000-0000-0000-000000000014	URGENT Blood Alert: Shaukat Khanum Memorial Hospital urgently requires A+ blood (2 units). Check Matched Requests to respond.	f	2026-12-01 15:14:13.014292+05
fa0107b3-be0c-4c85-84e6-b45ff9e4a7ee	20000000-0000-0000-0000-000000000002	CRITICAL Blood Alert: Shaukat Khanum Memorial Hospital urgently requires O- blood (1 unit). Check Matched Requests to respond.	f	2026-12-01 15:14:13.106466+05
2749661e-7acf-413f-95f4-5cce5b42f567	20000000-0000-0000-0000-000000000002	CRITICAL Blood Alert: Shaukat Khanum Memorial Hospital urgently requires O- blood (1 unit). Check Matched Requests to respond.	f	2026-12-01 15:14:13.126846+05
c9cbd220-6acf-43a8-bdbc-6cdc6a1c92f0	20000000-0000-0000-0000-000000000002	CRITICAL Blood Alert: Shaukat Khanum Memorial Hospital urgently requires O- blood (1 unit). Check Matched Requests to respond.	f	2026-12-01 15:14:13.155113+05
8d5809c3-de88-423d-9527-caa0d75a838a	20000000-0000-0000-0000-000000000002	NORMAL Blood Alert: Shaukat Khanum Memorial Hospital urgently requires A+ blood (1 unit). Check Matched Requests to respond.	f	2026-12-01 15:14:13.337505+05
c06cae73-7528-41cd-b2a4-f18390b3df25	20000000-0000-0000-0000-000000000014	NORMAL Blood Alert: Shaukat Khanum Memorial Hospital urgently requires A+ blood (1 unit). Check Matched Requests to respond.	f	2026-12-01 15:14:13.337505+05
eefaaaee-6da8-40bf-b5c9-994cbf338c39	10000000-0000-0000-0000-000000000002	Donor Hira Noor (A+) accepted your A+ emergency request (1/1 unit(s) allocated). View Request Details to coordinate.	f	2026-12-01 15:14:13.400321+05
4af7296e-909a-47bb-b679-1e84e022dad0	20000000-0000-0000-0000-000000000002	NORMAL Blood Alert: Shaukat Khanum Memorial Hospital urgently requires B+ blood (1 unit). Check Matched Requests to respond.	f	2026-12-01 15:14:13.454647+05
65c608e8-690e-4bfb-8560-4794b0093025	20000000-0000-0000-0000-000000000022	NORMAL Blood Alert: Shaukat Khanum Memorial Hospital urgently requires B+ blood (1 unit). Check Matched Requests to respond.	f	2026-12-01 15:14:13.454647+05
f43ab51d-b295-42b9-935d-8c1438285e2b	20000000-0000-0000-0000-000000000002	Thank you for saving a life! Shaukat Khanum Memorial Hospital verified your donation of 1 unit(s) of B+. Your 90-day clinical cooldown is now active.	f	2026-12-01 15:14:13.517856+05
2eb472ff-b5d3-45e4-8d20-61f1bf334dd9	20000000-0000-0000-0000-000000000026	NORMAL Blood Alert: Shaukat Khanum Memorial Hospital urgently requires AB+ blood (1 unit). Check Matched Requests to respond.	f	2026-12-01 15:14:13.555387+05
c6d40723-d240-45ed-bf7d-071308d0c4a9	20000000-0000-0000-0000-000000000030	NORMAL Blood Alert: Shaukat Khanum Memorial Hospital urgently requires AB+ blood (1 unit). Check Matched Requests to respond.	f	2026-12-01 15:14:13.555387+05
51cebe3e-2ca1-46a9-91bd-f1e48d1bd5b3	20000000-0000-0000-0000-000000000022	NORMAL Blood Alert: Shaukat Khanum Memorial Hospital urgently requires AB+ blood (1 unit). Check Matched Requests to respond.	f	2026-12-01 15:14:13.555387+05
4fd0033d-edb0-4342-aabc-19f1fa800e27	20000000-0000-0000-0000-000000000014	NORMAL Blood Alert: Shaukat Khanum Memorial Hospital urgently requires AB+ blood (1 unit). Check Matched Requests to respond.	f	2026-12-01 15:14:13.555387+05
027f1274-a6b0-43b7-9c08-7e621d19fd4a	20000000-0000-0000-0000-000000000026	NORMAL Blood Alert: Shaukat Khanum Memorial Hospital urgently requires AB+ blood (1 unit). Check Matched Requests to respond.	f	2026-12-01 15:14:13.63573+05
3dc3e995-9a6c-406f-8bd2-b2b9d21d8fb7	20000000-0000-0000-0000-000000000030	NORMAL Blood Alert: Shaukat Khanum Memorial Hospital urgently requires AB+ blood (1 unit). Check Matched Requests to respond.	f	2026-12-01 15:14:13.63573+05
255c94f5-0b55-4bbf-8ea3-b60edf79368a	20000000-0000-0000-0000-000000000022	NORMAL Blood Alert: Shaukat Khanum Memorial Hospital urgently requires AB+ blood (1 unit). Check Matched Requests to respond.	f	2026-12-01 15:14:13.63573+05
00fea680-4cd1-4128-85c9-5318e9880167	20000000-0000-0000-0000-000000000014	NORMAL Blood Alert: Shaukat Khanum Memorial Hospital urgently requires AB+ blood (1 unit). Check Matched Requests to respond.	f	2026-12-01 15:14:13.63573+05
cba7ba54-118b-4005-8df2-806a40aee980	10000000-0000-0000-0000-000000000005	Verification rejected for Sandeman Provincial Hospital. Reason: Submitted PDF certificate scan is blurry and illegible	f	2026-12-01 15:14:27.360788+05
d6bed701-3958-4c2d-872b-7e1ada39cc4f	10000000-0000-0000-0000-000000000005	Congratulations! Sandeman Provincial Hospital has been verified by DonorNexa administration. Emergency request broadcasting and blood inventory are now unlocked.	f	2026-12-01 15:14:27.384642+05
52563f6e-686e-45de-8bdf-524c858150fb	10000000-0000-0000-0000-000000000001	Donor Zainab Bibi (O-) accepted your O- emergency request (1/1 unit(s) allocated). View Request Details to coordinate.	f	2026-12-01 15:14:32.884184+05
4ed6e798-030a-4698-9a58-92da700dd75d	10000000-0000-0000-0000-000000000001	Donor Zainab Bibi (O-) accepted your O+ emergency request (1/3 unit(s) allocated). View Request Details to coordinate.	f	2026-12-01 15:14:35.720716+05
8e2b23da-6842-4656-ae11-6cd7bc7e046a	10000000-0000-0000-0000-000000000001	Donor Bilal Ahmed Khan (O-) accepted your O+ emergency request (2/3 unit(s) allocated). View Request Details to coordinate.	f	2026-12-01 15:14:35.88233+05
510368cf-14ae-4731-bc11-210e509c7225	10000000-0000-0000-0000-000000000001	Donor Ali Raza Shah (O+) accepted your O+ emergency request (3/3 unit(s) allocated). View Request Details to coordinate.	f	2026-12-01 15:14:35.98252+05
d8346a46-09bc-4a77-b5bc-1e582793795c	10000000-0000-0000-0000-000000000001	Emergency B- blood request expired past its deadline (0/1 unit(s) fulfilled).	f	2026-12-01 15:14:39.761114+05
4a0945d7-7767-442c-94ea-95647bd2bd0c	10000000-0000-0000-0000-000000000002	Emergency O+ blood request expired past its deadline (0/3 unit(s) fulfilled).	f	2026-12-01 15:14:39.761114+05
f888b6a4-8074-4a19-8e2d-ae99b0e16e9d	10000000-0000-0000-0000-000000000001	Emergency A+ blood request expired past its deadline (0/2 unit(s) fulfilled).	f	2026-12-01 15:14:39.761114+05
cda21699-2988-49f2-a49e-3a072cbbe6dc	20000000-0000-0000-0000-000000000012	Emergency blood match has closed because the hospital request expired.	f	2026-12-01 15:14:39.761114+05
15474f2b-baf1-4ab7-a93a-6a0d92f1a09d	10000000-0000-0000-0000-000000000001	Emergency O- blood request expired past its deadline (0/1 unit(s) fulfilled).	f	2026-12-01 15:14:39.851417+05
91e985b4-0d17-407a-81e9-8489bef2db11	20000000-0000-0000-0000-000000000028	CRITICAL Blood Alert: Aga Khan University Hospital urgently requires AB+ blood (2 units). Check Matched Requests to respond.	f	2026-12-01 15:14:39.987336+05
beda18f9-bcc5-4a07-9e06-ad8186fa189a	20000000-0000-0000-0000-000000000026	CRITICAL Blood Alert: Aga Khan University Hospital urgently requires AB+ blood (2 units). Check Matched Requests to respond.	f	2026-12-01 15:14:39.987336+05
0a1be10e-69a9-453f-b0a0-7e732a470921	20000000-0000-0000-0000-000000000025	CRITICAL Blood Alert: Aga Khan University Hospital urgently requires AB+ blood (2 units). Check Matched Requests to respond.	f	2026-12-01 15:14:39.987336+05
0f32b2ec-58fb-4304-adcd-075995dbc56f	20000000-0000-0000-0000-000000000009	CRITICAL Blood Alert: Aga Khan University Hospital urgently requires AB+ blood (2 units). Check Matched Requests to respond.	f	2026-12-01 15:14:39.987336+05
01ef3268-978f-44ac-b1cc-d8ec200a0fdb	20000000-0000-0000-0000-000000000013	CRITICAL Blood Alert: Aga Khan University Hospital urgently requires AB+ blood (2 units). Check Matched Requests to respond.	f	2026-12-01 15:14:39.987336+05
a737657e-a0ae-4df0-bb0f-cb6c51d8c986	20000000-0000-0000-0000-000000000005	CRITICAL Blood Alert: Aga Khan University Hospital urgently requires AB+ blood (2 units). Check Matched Requests to respond.	f	2026-12-01 15:14:39.987336+05
e7491142-977f-429f-844a-d9167dadcf5c	20000000-0000-0000-0000-000000000029	CRITICAL Blood Alert: Aga Khan University Hospital urgently requires AB+ blood (2 units). Check Matched Requests to respond.	f	2026-12-01 15:14:39.987336+05
64d43cb4-bd3d-41e7-9997-95908641aabc	20000000-0000-0000-0000-000000000023	CRITICAL Blood Alert: Aga Khan University Hospital urgently requires AB+ blood (2 units). Check Matched Requests to respond.	f	2026-12-01 15:14:39.987336+05
5ccd226a-e313-4768-847f-f169f1203788	20000000-0000-0000-0000-000000000002	CRITICAL Blood Alert: Aga Khan University Hospital urgently requires AB+ blood (2 units). Check Matched Requests to respond.	f	2026-12-01 15:14:39.987336+05
1f9f4bf0-1c7e-4935-91b0-bc8d5b7a48e7	20000000-0000-0000-0000-000000000030	CRITICAL Blood Alert: Aga Khan University Hospital urgently requires AB+ blood (2 units). Check Matched Requests to respond.	f	2026-12-01 15:14:39.987336+05
743de9bd-aa0e-4649-a621-8f032260b6e9	20000000-0000-0000-0000-000000000010	URGENT Blood Alert: Shaukat Khanum Memorial Hospital urgently requires A+ blood (2 units). Check Matched Requests to respond.	t	2026-12-01 20:02:27.619773+05
b3b57ec4-ed96-4d48-8580-cb0d4f95c668	20000000-0000-0000-0000-000000000002	URGENT Blood Alert: Shaukat Khanum Memorial Hospital urgently requires A+ blood (2 units). Check Matched Requests to respond.	f	2026-12-01 20:02:27.619773+05
a40b9365-b580-4914-87d3-90364c3af91f	20000000-0000-0000-0000-000000000014	URGENT Blood Alert: Shaukat Khanum Memorial Hospital urgently requires A+ blood (2 units). Check Matched Requests to respond.	f	2026-12-01 20:02:27.619773+05
53cc653c-d9a6-433e-b76f-316704c5f2a4	20000000-0000-0000-0000-000000000002	CRITICAL Blood Alert: Shaukat Khanum Memorial Hospital urgently requires O- blood (1 unit). Check Matched Requests to respond.	f	2026-12-01 20:02:27.706192+05
c2f99ca9-50ca-44d9-8208-3fb970be680e	20000000-0000-0000-0000-000000000002	CRITICAL Blood Alert: Shaukat Khanum Memorial Hospital urgently requires O- blood (1 unit). Check Matched Requests to respond.	f	2026-12-01 20:02:27.727398+05
f622aea0-facd-4994-80bd-63d71e413144	20000000-0000-0000-0000-000000000002	CRITICAL Blood Alert: Shaukat Khanum Memorial Hospital urgently requires O- blood (1 unit). Check Matched Requests to respond.	f	2026-12-01 20:02:27.743666+05
4be3ab8f-7c09-47f8-afad-03112bb126c3	20000000-0000-0000-0000-000000000002	NORMAL Blood Alert: Shaukat Khanum Memorial Hospital urgently requires A+ blood (1 unit). Check Matched Requests to respond.	f	2026-12-01 20:02:27.89173+05
3a968f35-00d3-4d5b-8c6d-016601c853c9	20000000-0000-0000-0000-000000000014	NORMAL Blood Alert: Shaukat Khanum Memorial Hospital urgently requires A+ blood (1 unit). Check Matched Requests to respond.	f	2026-12-01 20:02:27.89173+05
926371b3-2ea0-4d23-87ea-23b52175506f	10000000-0000-0000-0000-000000000002	Donor Hira Noor (A+) accepted your A+ emergency request (1/1 unit(s) allocated). View Request Details to coordinate.	f	2026-12-01 20:02:27.926781+05
01df6a2f-1091-4de4-b389-b21ed90f2cd4	20000000-0000-0000-0000-000000000002	NORMAL Blood Alert: Shaukat Khanum Memorial Hospital urgently requires B+ blood (1 unit). Check Matched Requests to respond.	f	2026-12-01 20:02:28.020758+05
dc9a8bbd-2582-426a-89e2-cffcdc03df19	20000000-0000-0000-0000-000000000022	NORMAL Blood Alert: Shaukat Khanum Memorial Hospital urgently requires B+ blood (1 unit). Check Matched Requests to respond.	f	2026-12-01 20:02:28.020758+05
7096edfd-97f5-498f-bb1d-2c602942fd1b	20000000-0000-0000-0000-000000000002	Thank you for saving a life! Shaukat Khanum Memorial Hospital verified your donation of 1 unit(s) of B+. Your 90-day clinical cooldown is now active.	f	2026-12-01 20:02:28.049489+05
0259155b-b946-401c-8c6a-4805289be957	20000000-0000-0000-0000-000000000026	NORMAL Blood Alert: Shaukat Khanum Memorial Hospital urgently requires AB+ blood (1 unit). Check Matched Requests to respond.	f	2026-12-01 20:02:28.074419+05
3827141d-f603-424e-a194-f07cc152034c	20000000-0000-0000-0000-000000000030	NORMAL Blood Alert: Shaukat Khanum Memorial Hospital urgently requires AB+ blood (1 unit). Check Matched Requests to respond.	f	2026-12-01 20:02:28.074419+05
9e749528-5426-4544-a067-e6d24cc76ad0	20000000-0000-0000-0000-000000000022	NORMAL Blood Alert: Shaukat Khanum Memorial Hospital urgently requires AB+ blood (1 unit). Check Matched Requests to respond.	f	2026-12-01 20:02:28.074419+05
381915dc-2d2d-48eb-855d-67a4e2eb1d40	20000000-0000-0000-0000-000000000014	NORMAL Blood Alert: Shaukat Khanum Memorial Hospital urgently requires AB+ blood (1 unit). Check Matched Requests to respond.	f	2026-12-01 20:02:28.074419+05
0856633e-fc75-401d-b42e-56fcbe1bb449	20000000-0000-0000-0000-000000000026	NORMAL Blood Alert: Shaukat Khanum Memorial Hospital urgently requires AB+ blood (1 unit). Check Matched Requests to respond.	f	2026-12-01 20:02:28.126586+05
79722a54-6583-4c55-95f6-2a56b79d2462	20000000-0000-0000-0000-000000000030	NORMAL Blood Alert: Shaukat Khanum Memorial Hospital urgently requires AB+ blood (1 unit). Check Matched Requests to respond.	f	2026-12-01 20:02:28.126586+05
fb12ac81-ea61-4627-831d-2e045da54f68	20000000-0000-0000-0000-000000000022	NORMAL Blood Alert: Shaukat Khanum Memorial Hospital urgently requires AB+ blood (1 unit). Check Matched Requests to respond.	f	2026-12-01 20:02:28.126586+05
7cc346d7-bcc0-44db-8063-f6dd11c59d0e	20000000-0000-0000-0000-000000000014	NORMAL Blood Alert: Shaukat Khanum Memorial Hospital urgently requires AB+ blood (1 unit). Check Matched Requests to respond.	f	2026-12-01 20:02:28.126586+05
4195e30f-9dbd-4ebd-8de9-b40bf11d78d4	20000000-0000-0000-0000-000000000010	Emergency blood match found at Aga Khan Hospital!	t	2026-12-01 20:02:31.621054+05
a5818ce2-a683-4315-b6b1-d63adc6bac8c	20000000-0000-0000-0000-000000000010	URGENT Blood Alert: Shaukat Khanum Memorial Hospital urgently requires A+ blood (2 units). Check Matched Requests to respond.	t	2026-12-01 15:14:13.014292+05
81d18aa7-2787-47e3-9d82-d54d925be5f6	20000000-0000-0000-0000-000000000010	NORMAL Blood Alert: Shaukat Khanum Memorial Hospital urgently requires A+ blood (1 unit). Check Matched Requests to respond.	t	2026-12-01 15:14:13.337505+05
1606b992-7a55-4a5f-9224-583b5bea93e1	20000000-0000-0000-0000-000000000010	NORMAL Blood Alert: Shaukat Khanum Memorial Hospital urgently requires AB+ blood (1 unit). Check Matched Requests to respond.	t	2026-12-01 15:14:13.555387+05
948ffbd0-9ace-4555-a2f8-53a27eba04bf	20000000-0000-0000-0000-000000000010	NORMAL Blood Alert: Shaukat Khanum Memorial Hospital urgently requires A+ blood (1 unit). Check Matched Requests to respond.	t	2026-12-01 20:02:27.89173+05
184499d7-c182-4ccc-85fb-8530b0b4a964	20000000-0000-0000-0000-000000000010	NORMAL Blood Alert: Shaukat Khanum Memorial Hospital urgently requires AB+ blood (1 unit). Check Matched Requests to respond.	t	2026-12-01 15:14:13.63573+05
766ef539-4360-4a4f-96ff-77906148d0e7	20000000-0000-0000-0000-000000000010	NORMAL Blood Alert: Shaukat Khanum Memorial Hospital urgently requires AB+ blood (1 unit). Check Matched Requests to respond.	t	2026-12-01 20:02:28.074419+05
8766a33b-5cf0-4d85-9e52-ac5b2e860b8b	20000000-0000-0000-0000-000000000010	NORMAL Blood Alert: Shaukat Khanum Memorial Hospital urgently requires AB+ blood (1 unit). Check Matched Requests to respond.	t	2026-12-01 20:02:28.126586+05
d091d2cb-a26d-4d31-8c0b-50d8dc4329ee	10000000-0000-0000-0000-000000000003	Emergency B+ blood request expired past its deadline (0/3 unit(s) fulfilled).	f	2026-12-01 20:02:40.625598+05
96f58e28-09b4-403f-82bc-eda144bd2b65	10000000-0000-0000-0000-000000000004	Emergency O- blood request expired past its deadline (0/1 unit(s) fulfilled).	f	2026-12-01 20:02:40.625598+05
ec614610-c5d6-47f7-b9f8-121cfb1da1e0	10000000-0000-0000-0000-000000000001	Emergency A+ blood request expired past its deadline (0/2 unit(s) fulfilled).	f	2026-12-01 20:02:40.625598+05
975ba3d8-8ff6-4bde-9f71-9200443a5ce9	10000000-0000-0000-0000-000000000004	Emergency B- blood request expired past its deadline (0/2 unit(s) fulfilled).	f	2026-12-01 20:02:40.625598+05
7fbed486-707a-418f-8dd1-7f4e2e66d574	10000000-0000-0000-0000-000000000005	Emergency O+ blood request expired past its deadline (0/4 unit(s) fulfilled).	f	2026-12-01 20:02:40.625598+05
7f7a61b5-6ae3-4ca2-9a76-e93545b3953b	10000000-0000-0000-0000-000000000001	Emergency B- blood request expired past its deadline (0/1 unit(s) fulfilled).	f	2026-12-01 20:02:40.625598+05
e969b346-9a4d-42ef-94b7-64f3726a2164	10000000-0000-0000-0000-000000000002	Emergency O+ blood request expired past its deadline (0/3 unit(s) fulfilled).	f	2026-12-01 20:02:40.625598+05
4c91d1e2-3aff-4182-bc00-2307efe6ef62	10000000-0000-0000-0000-000000000003	Emergency O- blood request expired past its deadline (0/2 unit(s) fulfilled).	f	2026-12-01 20:02:40.625598+05
5a7be1ff-f8dc-4523-9e3e-9a2d304bd17d	10000000-0000-0000-0000-000000000005	Emergency A- blood request expired past its deadline (0/1 unit(s) fulfilled).	f	2026-12-01 20:02:40.625598+05
ea75f3da-3872-4fdf-882e-352e17714e23	20000000-0000-0000-0000-000000000012	Emergency blood match has closed because the hospital request expired.	f	2026-12-01 20:02:40.625598+05
8dcd0e97-836a-457e-b496-3c31a12c4473	10000000-0000-0000-0000-000000000001	Emergency O- blood request expired past its deadline (0/1 unit(s) fulfilled).	f	2026-12-01 20:02:40.71339+05
f1162fcd-7946-44a0-8e95-be34bb06ae2a	20000000-0000-0000-0000-000000000028	CRITICAL Blood Alert: Aga Khan University Hospital urgently requires AB+ blood (2 units). Check Matched Requests to respond.	f	2026-12-01 20:02:40.839266+05
fd1a4c69-2bab-4ef1-9f21-0ab298549579	20000000-0000-0000-0000-000000000026	CRITICAL Blood Alert: Aga Khan University Hospital urgently requires AB+ blood (2 units). Check Matched Requests to respond.	f	2026-12-01 20:02:40.839266+05
c1091489-3f86-40c2-9b15-b1f558924989	20000000-0000-0000-0000-000000000025	CRITICAL Blood Alert: Aga Khan University Hospital urgently requires AB+ blood (2 units). Check Matched Requests to respond.	f	2026-12-01 20:02:40.839266+05
0cd26780-1754-42e0-b822-9dad14d47579	20000000-0000-0000-0000-000000000009	CRITICAL Blood Alert: Aga Khan University Hospital urgently requires AB+ blood (2 units). Check Matched Requests to respond.	f	2026-12-01 20:02:40.839266+05
0311d59b-12dc-4314-a6a2-2969ce1f43aa	20000000-0000-0000-0000-000000000029	CRITICAL Blood Alert: Aga Khan University Hospital urgently requires AB+ blood (2 units). Check Matched Requests to respond.	f	2026-12-01 20:02:40.839266+05
8d55285c-6b3c-43a8-a870-32236dd66a22	20000000-0000-0000-0000-000000000023	CRITICAL Blood Alert: Aga Khan University Hospital urgently requires AB+ blood (2 units). Check Matched Requests to respond.	f	2026-12-01 20:02:40.839266+05
c1ac44f6-de9f-4e05-9743-e96a400a1b0f	20000000-0000-0000-0000-000000000013	CRITICAL Blood Alert: Aga Khan University Hospital urgently requires AB+ blood (2 units). Check Matched Requests to respond.	f	2026-12-01 20:02:40.839266+05
8edae41a-56ab-4949-a4ca-34caae6c62ba	20000000-0000-0000-0000-000000000005	CRITICAL Blood Alert: Aga Khan University Hospital urgently requires AB+ blood (2 units). Check Matched Requests to respond.	f	2026-12-01 20:02:40.839266+05
be7c490e-1cf1-4202-a6fd-9ae3db32a99e	20000000-0000-0000-0000-000000000002	CRITICAL Blood Alert: Aga Khan University Hospital urgently requires AB+ blood (2 units). Check Matched Requests to respond.	f	2026-12-01 20:02:40.839266+05
25a6f955-96c6-4a89-87e9-476c99049dec	20000000-0000-0000-0000-000000000030	CRITICAL Blood Alert: Aga Khan University Hospital urgently requires AB+ blood (2 units). Check Matched Requests to respond.	f	2026-12-01 20:02:40.839266+05
c408675e-2d6c-48a4-a3b7-8507e8776d86	10000000-0000-0000-0000-000000000001	Donor Zainab Bibi (O-) accepted your O- emergency request (1/1 unit(s) allocated). View Request Details to coordinate.	f	2026-12-01 20:02:43.727615+05
01788ae2-920c-454e-adc1-b47c0060e4e1	10000000-0000-0000-0000-000000000001	Donor Zainab Bibi (O-) accepted your O+ emergency request (1/3 unit(s) allocated). View Request Details to coordinate.	f	2026-12-01 20:02:46.693052+05
500af4f4-1d13-4f31-ae2d-af7caaf23c74	10000000-0000-0000-0000-000000000001	Donor Usman Ghani (O+) accepted your O+ emergency request (2/3 unit(s) allocated). View Request Details to coordinate.	f	2026-12-01 20:02:46.828126+05
9e2884dd-009c-4635-98e0-6870c0a58bd4	10000000-0000-0000-0000-000000000001	Donor Maryam Saeed (O-) accepted your O+ emergency request (3/3 unit(s) allocated). View Request Details to coordinate.	f	2026-12-01 20:02:46.847241+05
c0da654d-500c-4ab3-82d7-da04db1871c4	10000000-0000-0000-0000-000000000001	Donor Zainab Bibi (O-) accepted your O- emergency request (1/1 unit(s) allocated). View Request Details to coordinate.	f	2026-12-01 20:02:47.299323+05
abba94ed-130b-4219-9ddd-ca6fd97fadb6	10000000-0000-0000-0000-000000000001	Donor Hira Noor Tariq (A+) accepted your A+ emergency request (1/2 unit(s) allocated). View Request Details to coordinate.	f	2026-12-01 20:05:04.59226+05
f30d3e3a-fc8c-4d00-9700-d0b90ffe06d3	20000000-0000-0000-0000-000000000010	Emergency blood match found at Aga Khan Hospital!	t	2026-12-01 20:05:04.686796+05
b625d59c-a7ae-426c-9c06-fe0e5960bfc5	10000000-0000-0000-0000-000000000005	Verification rejected for Sandeman Provincial Hospital. Reason: Submitted PDF certificate scan is blurry and illegible	f	2026-12-01 20:05:06.94322+05
3608d315-6777-4a28-ba9d-bb9daf357a11	10000000-0000-0000-0000-000000000005	Congratulations! Sandeman Provincial Hospital has been verified by DonorNexa administration. Emergency request broadcasting and blood inventory are now unlocked.	f	2026-12-01 20:05:06.961057+05
bea16053-1adf-4a20-9723-0162ed4f4b85	10000000-0000-0000-0000-000000000001	Emergency B- blood request expired past its deadline (0/1 unit(s) fulfilled).	f	2026-12-01 20:05:09.459522+05
28be46c3-1ca9-4c2f-8698-b3491d7a3d2c	10000000-0000-0000-0000-000000000001	Emergency A+ blood request expired past its deadline (0/2 unit(s) fulfilled).	f	2026-12-01 20:05:09.459522+05
10a362e7-5fe2-4f25-b9d1-2493135c1480	10000000-0000-0000-0000-000000000002	Emergency O+ blood request expired past its deadline (0/3 unit(s) fulfilled).	f	2026-12-01 20:05:09.459522+05
ace6ff89-0284-477c-8957-58f8af87367e	10000000-0000-0000-0000-000000000003	Emergency O- blood request expired past its deadline (0/2 unit(s) fulfilled).	f	2026-12-01 20:05:09.459522+05
a7b6e400-9834-4e73-9c83-3d47c8f119c4	10000000-0000-0000-0000-000000000003	Emergency B+ blood request expired past its deadline (0/3 unit(s) fulfilled).	f	2026-12-01 20:05:09.459522+05
f396c9a1-4e55-49d2-9cb4-17fe2492cd58	10000000-0000-0000-0000-000000000004	Emergency O- blood request expired past its deadline (0/1 unit(s) fulfilled).	f	2026-12-01 20:05:09.459522+05
b17f330f-21ec-462b-bf74-1d9ae280b871	10000000-0000-0000-0000-000000000004	Emergency B- blood request expired past its deadline (0/2 unit(s) fulfilled).	f	2026-12-01 20:05:09.459522+05
afaa37ae-722b-46f9-97e0-e54da021d38f	10000000-0000-0000-0000-000000000005	Emergency O+ blood request expired past its deadline (0/4 unit(s) fulfilled).	f	2026-12-01 20:05:09.459522+05
512a86dd-f274-42f0-8f9d-80d71c9ca6d0	10000000-0000-0000-0000-000000000005	Emergency A- blood request expired past its deadline (0/1 unit(s) fulfilled).	f	2026-12-01 20:05:09.459522+05
1a46e32d-8a3d-43da-964f-5a1424e24ba1	20000000-0000-0000-0000-000000000012	Emergency blood match has closed because the hospital request expired.	f	2026-12-01 20:05:09.459522+05
ef1c4b26-f5a2-453c-9286-ca24a8bcc46e	10000000-0000-0000-0000-000000000001	Emergency O- blood request expired past its deadline (0/1 unit(s) fulfilled).	f	2026-12-01 20:05:09.533912+05
6cc225b9-95c5-4cb6-9982-f7f0a3b95e70	20000000-0000-0000-0000-000000000028	CRITICAL Blood Alert: Aga Khan University Hospital urgently requires AB+ blood (2 units). Check Matched Requests to respond.	f	2026-12-01 20:05:09.649313+05
3667a885-9237-47e2-81b5-b587d214ecf3	20000000-0000-0000-0000-000000000026	CRITICAL Blood Alert: Aga Khan University Hospital urgently requires AB+ blood (2 units). Check Matched Requests to respond.	f	2026-12-01 20:05:09.649313+05
bb8ce6bc-f0f4-4862-8f81-78e3c0abba13	20000000-0000-0000-0000-000000000025	CRITICAL Blood Alert: Aga Khan University Hospital urgently requires AB+ blood (2 units). Check Matched Requests to respond.	f	2026-12-01 20:05:09.649313+05
516cdc5d-08f9-46ac-b57c-905b628b13f4	20000000-0000-0000-0000-000000000009	CRITICAL Blood Alert: Aga Khan University Hospital urgently requires AB+ blood (2 units). Check Matched Requests to respond.	f	2026-12-01 20:05:09.649313+05
c663c11b-d6e7-4365-8406-4e92cf38c7e4	20000000-0000-0000-0000-000000000029	CRITICAL Blood Alert: Aga Khan University Hospital urgently requires AB+ blood (2 units). Check Matched Requests to respond.	f	2026-12-01 20:05:09.649313+05
d93ce932-d009-4b04-aee8-9a0d2c154cd6	20000000-0000-0000-0000-000000000023	CRITICAL Blood Alert: Aga Khan University Hospital urgently requires AB+ blood (2 units). Check Matched Requests to respond.	f	2026-12-01 20:05:09.649313+05
8e180dcb-5abb-4c54-9b40-393759be2d76	20000000-0000-0000-0000-000000000013	CRITICAL Blood Alert: Aga Khan University Hospital urgently requires AB+ blood (2 units). Check Matched Requests to respond.	f	2026-12-01 20:05:09.649313+05
81fd8c3c-3263-45a0-8c2f-6151131ff3cf	20000000-0000-0000-0000-000000000005	CRITICAL Blood Alert: Aga Khan University Hospital urgently requires AB+ blood (2 units). Check Matched Requests to respond.	f	2026-12-01 20:05:09.649313+05
6466c576-60a7-4beb-93e4-4c963363b767	20000000-0000-0000-0000-000000000002	CRITICAL Blood Alert: Aga Khan University Hospital urgently requires AB+ blood (2 units). Check Matched Requests to respond.	f	2026-12-01 20:05:09.649313+05
d79ff3a8-357d-415d-a775-39325f33cfc8	20000000-0000-0000-0000-000000000030	CRITICAL Blood Alert: Aga Khan University Hospital urgently requires AB+ blood (2 units). Check Matched Requests to respond.	f	2026-12-01 20:05:09.649313+05
eb46210e-57bf-41d0-8648-61f1291876f6	20000000-0000-0000-0000-000000000002	CRITICAL Blood Alert: Shaukat Khanum Memorial Hospital urgently requires O- blood (1 unit). Check Matched Requests to respond.	f	2026-12-01 20:06:21.931361+05
264c0e33-5387-485f-984d-f8575bd9b828	20000000-0000-0000-0000-000000000010	URGENT Blood Alert: Shaukat Khanum Memorial Hospital urgently requires A+ blood (2 units). Check Matched Requests to respond.	f	2026-12-01 20:05:15.86054+05
5f104f7b-b8b0-4293-8330-58c3d24aaf09	20000000-0000-0000-0000-000000000002	URGENT Blood Alert: Shaukat Khanum Memorial Hospital urgently requires A+ blood (2 units). Check Matched Requests to respond.	f	2026-12-01 20:05:15.86054+05
d4652679-196d-4946-a0e6-74c0702ece65	20000000-0000-0000-0000-000000000014	URGENT Blood Alert: Shaukat Khanum Memorial Hospital urgently requires A+ blood (2 units). Check Matched Requests to respond.	f	2026-12-01 20:05:15.86054+05
acff6375-0b2b-4174-b349-78cd21edbbb3	20000000-0000-0000-0000-000000000002	CRITICAL Blood Alert: Shaukat Khanum Memorial Hospital urgently requires O- blood (1 unit). Check Matched Requests to respond.	f	2026-12-01 20:05:15.907154+05
35782dda-5e23-4cb1-84ee-5ae7c911646a	20000000-0000-0000-0000-000000000002	CRITICAL Blood Alert: Shaukat Khanum Memorial Hospital urgently requires O- blood (1 unit). Check Matched Requests to respond.	f	2026-12-01 20:05:15.925179+05
e07ee4b3-fb6c-4240-b2c8-3bac363761ac	20000000-0000-0000-0000-000000000002	CRITICAL Blood Alert: Shaukat Khanum Memorial Hospital urgently requires O- blood (1 unit). Check Matched Requests to respond.	f	2026-12-01 20:05:15.942497+05
1038884f-1f87-41f4-aedb-9aa7f7bc6a02	20000000-0000-0000-0000-000000000010	NORMAL Blood Alert: Shaukat Khanum Memorial Hospital urgently requires A+ blood (1 unit). Check Matched Requests to respond.	f	2026-12-01 20:05:16.072423+05
79cb6c69-7496-44c0-bdc4-9f0579d174fb	20000000-0000-0000-0000-000000000002	NORMAL Blood Alert: Shaukat Khanum Memorial Hospital urgently requires A+ blood (1 unit). Check Matched Requests to respond.	f	2026-12-01 20:05:16.072423+05
7a15ac3f-adfc-461d-b00a-13063384a014	20000000-0000-0000-0000-000000000014	NORMAL Blood Alert: Shaukat Khanum Memorial Hospital urgently requires A+ blood (1 unit). Check Matched Requests to respond.	f	2026-12-01 20:05:16.072423+05
b0479b77-deda-4b79-92d6-fde7b8dac344	10000000-0000-0000-0000-000000000002	Donor Hira Noor (A+) accepted your A+ emergency request (1/1 unit(s) allocated). View Request Details to coordinate.	f	2026-12-01 20:05:16.105702+05
19e9ca08-7668-417c-b894-bed9686c1731	20000000-0000-0000-0000-000000000002	NORMAL Blood Alert: Shaukat Khanum Memorial Hospital urgently requires B+ blood (1 unit). Check Matched Requests to respond.	f	2026-12-01 20:05:16.139581+05
2423203e-9b05-4caa-a850-7c03dc92f20d	20000000-0000-0000-0000-000000000022	NORMAL Blood Alert: Shaukat Khanum Memorial Hospital urgently requires B+ blood (1 unit). Check Matched Requests to respond.	f	2026-12-01 20:05:16.139581+05
034075f1-0a56-4e8b-9bf9-4b4defd4c59d	20000000-0000-0000-0000-000000000002	Thank you for saving a life! Shaukat Khanum Memorial Hospital verified your donation of 1 unit(s) of B+. Your 90-day clinical cooldown is now active.	f	2026-12-01 20:05:16.164904+05
ee06069a-5f96-4756-8682-237d46c4d408	20000000-0000-0000-0000-000000000026	NORMAL Blood Alert: Shaukat Khanum Memorial Hospital urgently requires AB+ blood (1 unit). Check Matched Requests to respond.	f	2026-12-01 20:05:16.18522+05
7b768c40-1195-4891-94ec-01e82eebf318	20000000-0000-0000-0000-000000000030	NORMAL Blood Alert: Shaukat Khanum Memorial Hospital urgently requires AB+ blood (1 unit). Check Matched Requests to respond.	f	2026-12-01 20:05:16.18522+05
3c2ce03d-2276-4bb1-a94e-589bced6096c	20000000-0000-0000-0000-000000000010	NORMAL Blood Alert: Shaukat Khanum Memorial Hospital urgently requires AB+ blood (1 unit). Check Matched Requests to respond.	f	2026-12-01 20:05:16.18522+05
b0c8cfd3-65a9-42fd-8fc2-252e40f81112	20000000-0000-0000-0000-000000000022	NORMAL Blood Alert: Shaukat Khanum Memorial Hospital urgently requires AB+ blood (1 unit). Check Matched Requests to respond.	f	2026-12-01 20:05:16.18522+05
32bd6375-73ce-447f-ad35-558223e5994e	20000000-0000-0000-0000-000000000014	NORMAL Blood Alert: Shaukat Khanum Memorial Hospital urgently requires AB+ blood (1 unit). Check Matched Requests to respond.	f	2026-12-01 20:05:16.18522+05
49740472-e9f1-42d1-9f7e-ddae65bd5843	20000000-0000-0000-0000-000000000026	NORMAL Blood Alert: Shaukat Khanum Memorial Hospital urgently requires AB+ blood (1 unit). Check Matched Requests to respond.	f	2026-12-01 20:05:16.231426+05
f681d47d-47d1-483a-bc8e-788d0644757f	20000000-0000-0000-0000-000000000030	NORMAL Blood Alert: Shaukat Khanum Memorial Hospital urgently requires AB+ blood (1 unit). Check Matched Requests to respond.	f	2026-12-01 20:05:16.231426+05
ef53b29a-db94-45a9-a940-9d8b2cdbf2ae	20000000-0000-0000-0000-000000000010	NORMAL Blood Alert: Shaukat Khanum Memorial Hospital urgently requires AB+ blood (1 unit). Check Matched Requests to respond.	f	2026-12-01 20:05:16.231426+05
3fe3eb97-14ce-43aa-a631-64d088fb1c04	20000000-0000-0000-0000-000000000022	NORMAL Blood Alert: Shaukat Khanum Memorial Hospital urgently requires AB+ blood (1 unit). Check Matched Requests to respond.	f	2026-12-01 20:05:16.231426+05
e54a41f9-b354-47f7-b7a2-90ace07047b5	20000000-0000-0000-0000-000000000014	NORMAL Blood Alert: Shaukat Khanum Memorial Hospital urgently requires AB+ blood (1 unit). Check Matched Requests to respond.	f	2026-12-01 20:05:16.231426+05
8dfdca37-f9aa-4c61-836f-4741fc3b513c	10000000-0000-0000-0000-000000000001	Donor Zainab Bibi (O-) accepted your O+ emergency request (1/3 unit(s) allocated). View Request Details to coordinate.	f	2026-12-01 20:05:18.062754+05
70711ca3-53ec-45cd-9815-f80eea2df1a8	10000000-0000-0000-0000-000000000001	Donor Bilal Ahmed Khan (O-) accepted your O+ emergency request (2/3 unit(s) allocated). View Request Details to coordinate.	f	2026-12-01 20:05:18.207573+05
f2ea38ad-eaf5-4c98-b8cf-8e5183d0862a	10000000-0000-0000-0000-000000000001	Donor Maryam Saeed (O-) accepted your O+ emergency request (3/3 unit(s) allocated). View Request Details to coordinate.	f	2026-12-01 20:05:18.214897+05
4d21edcd-51e5-484c-9ed4-2007783454e0	10000000-0000-0000-0000-000000000001	Donor Zainab Bibi (O-) accepted your O- emergency request (1/1 unit(s) allocated). View Request Details to coordinate.	f	2026-12-01 20:05:18.662971+05
09f5d3ec-ea00-4092-aaa7-dfe55baa63ff	10000000-0000-0000-0000-000000000001	Donor Zainab Bibi (O-) accepted your O- emergency request (1/1 unit(s) allocated). View Request Details to coordinate.	f	2026-12-01 20:05:23.555932+05
bb81daac-1723-4182-97fd-56a75d4eca6e	20000000-0000-0000-0000-000000000010	URGENT Blood Alert: Shaukat Khanum Memorial Hospital urgently requires A+ blood (2 units). Check Matched Requests to respond.	f	2026-12-01 20:06:21.890325+05
1faa9878-e930-48b4-88f4-6a14d3bad926	20000000-0000-0000-0000-000000000002	URGENT Blood Alert: Shaukat Khanum Memorial Hospital urgently requires A+ blood (2 units). Check Matched Requests to respond.	f	2026-12-01 20:06:21.890325+05
77ca34d1-cf8c-46af-af40-e978c12d8de7	20000000-0000-0000-0000-000000000014	URGENT Blood Alert: Shaukat Khanum Memorial Hospital urgently requires A+ blood (2 units). Check Matched Requests to respond.	f	2026-12-01 20:06:21.890325+05
bd821580-cfb4-4951-b473-39039b5d9737	20000000-0000-0000-0000-000000000002	CRITICAL Blood Alert: Shaukat Khanum Memorial Hospital urgently requires O- blood (1 unit). Check Matched Requests to respond.	f	2026-12-01 20:06:21.95014+05
68be76ec-35e1-4be2-83b2-8b3823c85818	20000000-0000-0000-0000-000000000002	CRITICAL Blood Alert: Shaukat Khanum Memorial Hospital urgently requires O- blood (1 unit). Check Matched Requests to respond.	f	2026-12-01 20:06:21.968445+05
c5cfb574-cca8-4ab9-9a04-61ac157eb66c	20000000-0000-0000-0000-000000000010	NORMAL Blood Alert: Shaukat Khanum Memorial Hospital urgently requires A+ blood (1 unit). Check Matched Requests to respond.	f	2026-12-01 20:06:22.107388+05
b1393d5e-9c73-43f0-8b84-5def289e1157	20000000-0000-0000-0000-000000000002	NORMAL Blood Alert: Shaukat Khanum Memorial Hospital urgently requires A+ blood (1 unit). Check Matched Requests to respond.	f	2026-12-01 20:06:22.107388+05
8a5387db-872a-4dae-b482-a148335d839e	20000000-0000-0000-0000-000000000014	NORMAL Blood Alert: Shaukat Khanum Memorial Hospital urgently requires A+ blood (1 unit). Check Matched Requests to respond.	f	2026-12-01 20:06:22.107388+05
307b91c0-714b-4e03-94ee-51a306bcca16	10000000-0000-0000-0000-000000000002	Donor Hira Noor (A+) accepted your A+ emergency request (1/1 unit(s) allocated). View Request Details to coordinate.	f	2026-12-01 20:06:22.139213+05
4aac1f19-1e36-4f2c-8a8e-f549c50fa801	20000000-0000-0000-0000-000000000002	NORMAL Blood Alert: Shaukat Khanum Memorial Hospital urgently requires B+ blood (1 unit). Check Matched Requests to respond.	f	2026-12-01 20:06:22.17198+05
57351230-0881-47c4-853a-abdb93425f48	20000000-0000-0000-0000-000000000022	NORMAL Blood Alert: Shaukat Khanum Memorial Hospital urgently requires B+ blood (1 unit). Check Matched Requests to respond.	f	2026-12-01 20:06:22.17198+05
1fc01a77-387d-4490-8266-d0815d870698	20000000-0000-0000-0000-000000000002	Thank you for saving a life! Shaukat Khanum Memorial Hospital verified your donation of 1 unit(s) of B+. Your 90-day clinical cooldown is now active.	f	2026-12-01 20:06:22.19992+05
630d7e07-0b43-44df-ac81-0b177a9f30f3	20000000-0000-0000-0000-000000000026	NORMAL Blood Alert: Shaukat Khanum Memorial Hospital urgently requires AB+ blood (1 unit). Check Matched Requests to respond.	f	2026-12-01 20:06:22.219436+05
a76ef9d9-6060-4713-9006-2ca4986449a4	20000000-0000-0000-0000-000000000030	NORMAL Blood Alert: Shaukat Khanum Memorial Hospital urgently requires AB+ blood (1 unit). Check Matched Requests to respond.	f	2026-12-01 20:06:22.219436+05
3413a843-e6f2-4a0a-a05d-b80af97f58b4	20000000-0000-0000-0000-000000000010	NORMAL Blood Alert: Shaukat Khanum Memorial Hospital urgently requires AB+ blood (1 unit). Check Matched Requests to respond.	f	2026-12-01 20:06:22.219436+05
c1692583-dc2e-4c12-b7f9-6ba328709fcc	20000000-0000-0000-0000-000000000022	NORMAL Blood Alert: Shaukat Khanum Memorial Hospital urgently requires AB+ blood (1 unit). Check Matched Requests to respond.	f	2026-12-01 20:06:22.219436+05
2ae65c92-e93f-46b0-881b-85371f82ab24	20000000-0000-0000-0000-000000000014	NORMAL Blood Alert: Shaukat Khanum Memorial Hospital urgently requires AB+ blood (1 unit). Check Matched Requests to respond.	f	2026-12-01 20:06:22.219436+05
d823f9a7-427d-4937-87f7-505453728a16	20000000-0000-0000-0000-000000000026	NORMAL Blood Alert: Shaukat Khanum Memorial Hospital urgently requires AB+ blood (1 unit). Check Matched Requests to respond.	f	2026-12-01 20:06:22.26869+05
8d720a8c-576b-4b04-8753-fbb2c496503d	20000000-0000-0000-0000-000000000030	NORMAL Blood Alert: Shaukat Khanum Memorial Hospital urgently requires AB+ blood (1 unit). Check Matched Requests to respond.	f	2026-12-01 20:06:22.26869+05
e3f01790-dd11-4176-8118-9f890195d15a	20000000-0000-0000-0000-000000000010	NORMAL Blood Alert: Shaukat Khanum Memorial Hospital urgently requires AB+ blood (1 unit). Check Matched Requests to respond.	f	2026-12-01 20:06:22.26869+05
9b38dae2-7201-4e09-8503-9eb7a4bf428c	20000000-0000-0000-0000-000000000022	NORMAL Blood Alert: Shaukat Khanum Memorial Hospital urgently requires AB+ blood (1 unit). Check Matched Requests to respond.	f	2026-12-01 20:06:22.26869+05
f9bea54c-343e-4159-aeac-3e70a5a815d7	20000000-0000-0000-0000-000000000014	NORMAL Blood Alert: Shaukat Khanum Memorial Hospital urgently requires AB+ blood (1 unit). Check Matched Requests to respond.	f	2026-12-01 20:06:22.26869+05
b2114323-4956-428b-8095-7d46db2ac166	10000000-0000-0000-0000-000000000001	Donor Zainab Bibi (O-) accepted your O- emergency request (1/1 unit(s) allocated). View Request Details to coordinate.	f	2026-12-01 20:06:27.414185+05
b6a3eeaa-19f5-4ab4-afd2-8eeba0c7d31d	10000000-0000-0000-0000-000000000001	Emergency B- blood request expired past its deadline (0/1 unit(s) fulfilled).	f	2026-12-01 20:41:00.016896+05
5eb16b34-fb5e-4e28-9ac0-7ec830880d20	10000000-0000-0000-0000-000000000002	Emergency O+ blood request expired past its deadline (0/3 unit(s) fulfilled).	f	2026-12-01 20:41:00.016896+05
3ee21752-0215-4dac-a0b8-05059cf2b000	10000000-0000-0000-0000-000000000003	Emergency O- blood request expired past its deadline (0/2 unit(s) fulfilled).	f	2026-12-01 20:41:00.016896+05
7d5e8563-cfc4-4432-b965-1917ee7ac38d	10000000-0000-0000-0000-000000000003	Emergency B+ blood request expired past its deadline (0/3 unit(s) fulfilled).	f	2026-12-01 20:41:00.016896+05
14bd89df-6a0d-4ee4-8e99-51c33c1abbf0	10000000-0000-0000-0000-000000000004	Emergency O- blood request expired past its deadline (0/1 unit(s) fulfilled).	f	2026-12-01 20:41:00.016896+05
fc5cd494-e1df-4e1a-a13a-7f4b0dcfc1e5	10000000-0000-0000-0000-000000000004	Emergency B- blood request expired past its deadline (0/2 unit(s) fulfilled).	f	2026-12-01 20:41:00.016896+05
238d03ac-23a4-401f-9191-931ef871aff3	10000000-0000-0000-0000-000000000005	Emergency O+ blood request expired past its deadline (0/4 unit(s) fulfilled).	f	2026-12-01 20:41:00.016896+05
d8b38a48-bbb0-4295-acde-e30457835e86	10000000-0000-0000-0000-000000000005	Emergency A- blood request expired past its deadline (0/1 unit(s) fulfilled).	f	2026-12-01 20:41:00.016896+05
\.


--
-- Data for Name: remember_tokens; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.remember_tokens (id, user_id, token_hash, expires_at, created_at) FROM stdin;
\.


--
-- Data for Name: request_matches; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.request_matches (id, request_id, donor_id, score, status, decline_reason, notified_at, responded_at) FROM stdin;
40000000-0000-0000-0000-000000000002	30000000-0000-0000-0000-000000000001	20000000-0000-0000-0000-000000000002	91.00	declined	\N	2026-11-20 12:05:00+05	2026-11-20 12:20:00+05
40000000-0000-0000-0000-000000000004	30000000-0000-0000-0000-000000000002	20000000-0000-0000-0000-000000000009	95.00	accepted	\N	2026-11-30 14:05:00+05	2026-11-30 14:20:00+05
40000000-0000-0000-0000-000000000001	30000000-0000-0000-0000-000000000001	20000000-0000-0000-0000-000000000001	98.50	donated	\N	2026-11-20 12:05:00+05	2026-11-20 12:15:00+05
40000000-0000-0000-0000-000000000003	30000000-0000-0000-0000-000000000001	20000000-0000-0000-0000-000000000003	89.20	donated	\N	2026-11-20 12:05:00+05	2026-11-20 12:25:00+05
40000000-0000-0000-0000-000000000006	30000000-0000-0000-0000-000000000005	20000000-0000-0000-0000-000000000017	96.00	donated	\N	2026-11-22 09:05:00+05	2026-11-22 09:12:00+05
40000000-0000-0000-0000-000000000007	30000000-0000-0000-0000-000000000005	20000000-0000-0000-0000-000000000018	94.00	donated	\N	2026-11-22 09:05:00+05	2026-11-22 09:18:00+05
40000000-0000-0000-0000-000000000008	30000000-0000-0000-0000-000000000010	20000000-0000-0000-0000-000000000011	97.00	donated	\N	2026-11-24 08:05:00+05	2026-11-24 08:25:00+05
40000000-0000-0000-0000-000000000009	30000000-0000-0000-0000-000000000013	20000000-0000-0000-0000-000000000007	93.00	donated	\N	2026-11-21 13:05:00+05	2026-11-21 13:30:00+05
40000000-0000-0000-0000-000000000010	30000000-0000-0000-0000-000000000017	20000000-0000-0000-0000-000000000021	92.50	donated	\N	2026-11-19 07:05:00+05	2026-11-19 07:40:00+05
40000000-0000-0000-0000-000000000005	30000000-0000-0000-0000-000000000002	20000000-0000-0000-0000-000000000010	88.00	no_response	\N	2026-11-30 14:05:00+05	\N
c77db18d-dfdc-49d3-b5d9-bee09e97caac	30000000-0000-0000-0000-000000000002	20000000-0000-0000-0000-000000000013	56.06	no_response	\N	2026-12-01 13:38:47.45495+05	\N
0b5597cf-a792-45ae-aa51-e7d21d777d5c	30000000-0000-0000-0000-000000000002	20000000-0000-0000-0000-000000000005	54.14	no_response	\N	2026-12-01 13:38:47.45495+05	\N
\.


--
-- Data for Name: session; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.session (sid, sess, expire) FROM stdin;
fiLK4i1g0TA5z-_KFh22kUKFFVit9efj	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-07T17:35:46.232Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"user":{"id":"20000000-0000-0000-0000-000000000010","name":"Hira Noor","email":"hira.a_pos@gmail.com","role":"donor","status":"active"},"csrfToken":"0a43583956e739e6c2820cdc32ed7f63620ac46e170d046311c96ce40b0b42ea"}	2026-12-07 22:35:47
w-rV5mqZ6W8x5LUVpNqtfK2EK-3ptrKs	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-07T17:34:22.509Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"user":{"id":"20000000-0000-0000-0000-000000000010","name":"Hira Noor","email":"hira.a_pos@gmail.com","role":"donor","status":"active"},"csrfToken":"2a5386489266312044675638e74ce66fc2d53f49e91f31f497c43fe75e4cba59"}	2026-12-07 22:34:23
gUCppuziv-fLDV4JSyZv50XjFf6nmUt3	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-07T17:35:46.269Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"user":{"id":"10000000-0000-0000-0000-000000000001","name":"Aga Khan University Hospital Emergency","email":"emergency@akuh.edu.pk","role":"hospital","status":"active"},"csrfToken":"e8b74a049aee84e661cfef27c88904b6224c271512a6eaa0e7519fc892c66cce"}	2026-12-07 22:35:47
M7cJ8Jp0iN58PzDFlAFFQFc__gEoPuVi	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-07T17:35:46.585Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"user":{"id":"20000000-0000-0000-0000-000000000001","name":"Zainab Bibi","email":"zainab.o_neg@gmail.com","role":"donor","status":"active"},"csrfToken":"4db225f1a24734c1134e5461300cd990d87968be7113fd4bf59f451061d99ce0"}	2026-12-07 22:35:47
DmMQ0101z9xYgUpIK10Itjhc0wI8m6aY	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-07T17:36:48.863Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"user":{"id":"20000000-0000-0000-0000-000000000010","name":"Hira Noor","email":"hira.a_pos@gmail.com","role":"donor","status":"active"},"csrfToken":"5405ef34991a74d13380349cb3f9c28ffc105fbc0ed35759a534b4046dd46d3d"}	2026-12-07 22:36:50
fMj596Tj2bdO72dvB3PMJrMoPAQyz1iy	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-07T17:35:46.623Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"user":{"id":"20000000-0000-0000-0000-000000000001","name":"Zainab Bibi","email":"zainab.o_neg@gmail.com","role":"donor","status":"active"},"csrfToken":"e007a2fd35acdf7730cc1b5c3b914cf47f13f851161eb497d513864391272cf2"}	2026-12-07 22:35:47
6gQxLxYzNMDnzo6AjDO-MYOoMNLx_oA2	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-07T17:36:48.897Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"user":{"id":"10000000-0000-0000-0000-000000000001","name":"Aga Khan University Hospital Emergency","email":"emergency@akuh.edu.pk","role":"hospital","status":"active"},"csrfToken":"91d0abd956e3baedc9814a515e8f505aaa740e8aeb9296287dec190abe1610ad"}	2026-12-07 22:36:49
PB7Yg9O5UmxeEkU4f0zWr8VfoD2Mf4m-	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-07T17:36:49.194Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"user":{"id":"20000000-0000-0000-0000-000000000001","name":"Zainab Bibi","email":"zainab.o_neg@gmail.com","role":"donor","status":"active"},"csrfToken":"eace6bac80c9c47eb9f7f663dc7e5fcd0a68122d73ba573c428a6900f830a1ba"}	2026-12-07 22:36:50
JXrPTjPiv_5FTyK3Arf0Rn5bFM-_W8i4	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-07T17:36:49.229Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"user":{"id":"20000000-0000-0000-0000-000000000001","name":"Zainab Bibi","email":"zainab.o_neg@gmail.com","role":"donor","status":"active"},"csrfToken":"ed89913bf9e0c66e58d745e18b0069ce2b1dcd4230cb339bac4daf7f0ee2a380"}	2026-12-07 22:36:50
X2jJstypg1ffWmU_vQbfmc3HXFRvR5x-	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-08T07:33:54.701Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"user":{"id":"10000000-0000-0000-0000-000000000005","name":"Sandeman Provincial Hospital Quetta","email":"emergency@sandeman.gob.pk","role":"hospital","status":"pending"},"csrfToken":"406eff261dc19128553064f2edfbb3740c1d809dd1f0962370d1f4db6ef80f4e"}	2026-12-08 12:33:55
vfHwZGQRNzP-MMUEiSWDiqVdJ8_pBjJb	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-08T07:33:54.738Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"user":{"id":"20000000-0000-0000-0000-000000000010","name":"Hira Noor","email":"hira.a_pos@gmail.com","role":"donor","status":"active"},"csrfToken":"070cf897abe0f824d625180bc0a2b42160bc5a8eb467107825c8a5202867c63c"}	2026-12-08 12:33:56
Dw43wzSoxDlij-3jBs1O2km1Derx_rG1	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-08T07:33:55.597Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"user":{"id":"10000000-0000-0000-0000-000000000002","name":"Shaukat Khanum Memorial Blood Bank","email":"bloodbank@skm.org.pk","role":"hospital","status":"active","hospital":{"hospital_name":"Shaukat Khanum Memorial Hospital","licence_no":"PHC-LHR-2022-1044","verification_status":"verified","trust_score":94,"city_id":2}},"csrfToken":"0f008b03b52e3cb54b0f16ccc5190c08d5387e6054afa1394e9dcaa98af000a8"}	2026-12-08 12:33:56
CCA5esrf3o8Qebx1J9bttROcaBuY9hBF	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-08T07:33:55.095Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"user":{"id":"10000000-0000-0000-0000-000000000001","name":"Aga Khan University Hospital Emergency","email":"emergency@akuh.edu.pk","role":"hospital","status":"active","hospital":{"hospital_name":"Aga Khan University Hospital","licence_no":"SHCC-HOSP-2023-0891","verification_status":"verified","trust_score":98,"city_id":1}},"csrfToken":"b43bcb0236a4cc7bb6ee9058478c103386e5a9de2b2d6a22b964dc205bbd71de"}	2026-12-08 12:33:56
cZ1j-vQzLzKwxczcWhaZpZY7TYjMe6L4	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-08T07:33:57.826Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"user":{"id":"10000000-0000-0000-0000-000000000001","name":"Aga Khan University Hospital Emergency","email":"emergency@akuh.edu.pk","role":"hospital","status":"active"},"csrfToken":"b124d539f19afe7a8c9470f57cff4627510ab33bf357264db3ea7146139b9b4c"}	2026-12-08 12:33:58
qjQb2FN0OlaGibxYhx4S4WhO1NphAd7C	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-08T07:33:58.278Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"user":{"id":"20000000-0000-0000-0000-000000000001","name":"Zainab Bibi","email":"zainab.o_neg@gmail.com","role":"donor","status":"active"},"csrfToken":"e6d35df8e6b5a45a3e9dfe15fa2dfc1e1573142f61a6171abd806a9c1224af5c"}	2026-12-08 12:33:59
efX4s-izV427il9umboFG6Hb_zNRAe4M	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-08T07:33:57.779Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"user":{"id":"20000000-0000-0000-0000-000000000010","name":"Hira Noor","email":"hira.a_pos@gmail.com","role":"donor","status":"active"},"csrfToken":"280deb0cd4f29c142a92e4983b36a53808797c9cafebbb69d3df728499ed0ab8"}	2026-12-08 12:33:59
D9XAnygweoLf-L4RZ1LwaoJ3q7wt06al	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-08T07:33:58.326Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"user":{"id":"20000000-0000-0000-0000-000000000001","name":"Zainab Bibi","email":"zainab.o_neg@gmail.com","role":"donor","status":"active"},"csrfToken":"377ab68b47f8dfdc142145f809e35d8283e30f75f8ebc4b9cb0a42abc5527ad5"}	2026-12-08 12:33:59
x-7Yu6lXlxAcrEjot8TvbF9o2VJs83F2	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-08T15:02:05.048Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"user":{"id":"00000000-0000-0000-0000-000000000001","name":"DonorNexa Chief Admin","email":"admin@donornexa.pk","role":"admin","status":"active"},"csrfToken":"5b13c6ce95c3c2c44fd080a14e3a205e81a8717220ec6c300f931037c3ad84f8"}	2026-12-08 20:02:06
_l5JmAIi-a6C5OxbfhdavaZNbCH2vUkh	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-08T07:39:08.094Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"user":{"id":"10000000-0000-0000-0000-000000000001","name":"Aga Khan University Hospital Emergency","email":"emergency@akuh.edu.pk","role":"hospital","status":"active","hospital":{"hospital_name":"Aga Khan University Hospital","licence_no":"SHCC-HOSP-2023-0891","verification_status":"verified","trust_score":98,"city_id":1}},"csrfToken":"9a7b48c401ea49c58d12633239e0e58f23b6d6e3d959b38a0311ebe4d1b65eb2"}	2026-12-08 12:39:09
O5skSGLjv9LoDAb3EaoqALj5S4ZTg7vw	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-08T07:39:07.681Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"user":{"id":"10000000-0000-0000-0000-000000000005","name":"Sandeman Provincial Hospital Quetta","email":"emergency@sandeman.gob.pk","role":"hospital","status":"pending"},"csrfToken":"9f915da28c0128e88b07978414a97f5ef33b8635942ad5f09fd6c2989219955c"}	2026-12-08 12:39:08
fjGypDXDJRGSwdPRzK0PN2Mk-LdotZIy	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-08T07:39:07.738Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"user":{"id":"20000000-0000-0000-0000-000000000010","name":"Hira Noor","email":"hira.a_pos@gmail.com","role":"donor","status":"active"},"csrfToken":"f9ec5119bf4570a56760051f9227a12ba9b81d3154fa330c3c25f17e87c9610a"}	2026-12-08 12:39:09
x0L4TvQTQBgRzW54wAZVwIQiPigcpR_O	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-08T07:39:10.691Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"user":{"id":"10000000-0000-0000-0000-000000000001","name":"Aga Khan University Hospital Emergency","email":"emergency@akuh.edu.pk","role":"hospital","status":"active"},"csrfToken":"350432534f9ccd0ccb9892504403133afccf24011adf9185f6f7ad35e89a8a69"}	2026-12-08 12:39:11
9-7R8I6IzFRxogXr4uDO2n3y8eeuk_Dc	{"cookie":{"originalMaxAge":604799999,"expires":"2026-12-08T07:39:08.436Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"user":{"id":"10000000-0000-0000-0000-000000000002","name":"Shaukat Khanum Memorial Blood Bank","email":"bloodbank@skm.org.pk","role":"hospital","status":"active","hospital":{"hospital_name":"Shaukat Khanum Memorial Hospital","licence_no":"PHC-LHR-2022-1044","verification_status":"verified","trust_score":95,"city_id":2}},"csrfToken":"d0c43e3880f92945864efdedcf345b94a51e578710ade28f1316800da46fd01d"}	2026-12-08 12:39:09
SsjnTOuMWjp4Hjkj2_xWysQnh3lqHNdl	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-08T07:39:11.169Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"user":{"id":"20000000-0000-0000-0000-000000000001","name":"Zainab Bibi","email":"zainab.o_neg@gmail.com","role":"donor","status":"active"},"csrfToken":"142468e46dc32102a9970bc70996e6862249d5fd61dacb8847dbd9194b9a1557"}	2026-12-08 12:39:12
VsLsN3ROuIDsnJ2p3yqwG1qN9iqATvVK	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-08T07:39:11.218Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"user":{"id":"20000000-0000-0000-0000-000000000001","name":"Zainab Bibi","email":"zainab.o_neg@gmail.com","role":"donor","status":"active"},"csrfToken":"60fcd0353b29304bbf71904b6c0abea57df08fd4019c3fa0f1efbc8bdafe9dcb"}	2026-12-08 12:39:12
G_WYnz--7u_h2T02x7wmvl_GRMfbW3Zd	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-08T07:39:10.652Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"user":{"id":"20000000-0000-0000-0000-000000000010","name":"Hira Noor","email":"hira.a_pos@gmail.com","role":"donor","status":"active"},"csrfToken":"66214e1cbb4e871ce4fc4454a12eda65f3921d4fd8c58525c97c6f6b26329fd2"}	2026-12-08 12:39:12
HH53OyAMcyN4Fhmgrcm-t44ohKu3mymf	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-08T07:40:51.200Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"user":{"id":"10000000-0000-0000-0000-000000000005","name":"Sandeman Provincial Hospital Quetta","email":"emergency@sandeman.gob.pk","role":"hospital","status":"pending"},"csrfToken":"10b798b72080ddc8e07d28167b5e676595dd6e9e12e6b94239d4d87619dea8b8"}	2026-12-08 12:40:52
MEKo9CZVgA9CE-P_g_vh788aKAQB9kYk	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-08T07:40:51.235Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"user":{"id":"20000000-0000-0000-0000-000000000010","name":"Hira Noor","email":"hira.a_pos@gmail.com","role":"donor","status":"active"},"csrfToken":"ffa7149b56b0088d175a3cbdb6ef6f7f2f8a5d229dd087e7d74e3af1e207fa1e"}	2026-12-08 12:40:52
7yM_zp_I8PVCwwuahMZpLfjNNRAMZ_IK	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-08T07:40:51.818Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"user":{"id":"10000000-0000-0000-0000-000000000002","name":"Shaukat Khanum Memorial Blood Bank","email":"bloodbank@skm.org.pk","role":"hospital","status":"active","hospital":{"hospital_name":"Shaukat Khanum Memorial Hospital","licence_no":"PHC-LHR-2022-1044","verification_status":"verified","trust_score":95,"city_id":2}},"csrfToken":"84c07016ca7282a13ccd9cbcd208364a862a9eaa8e5f3cab18ecee3f0618eadd"}	2026-12-08 12:40:52
oJcIizLevGsejXyhSRXlyH2SJ6yT1c79	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-08T07:40:51.548Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"user":{"id":"10000000-0000-0000-0000-000000000001","name":"Aga Khan University Hospital Emergency","email":"emergency@akuh.edu.pk","role":"hospital","status":"active","hospital":{"hospital_name":"Aga Khan University Hospital","licence_no":"SHCC-HOSP-2023-0891","verification_status":"verified","trust_score":98,"city_id":1}},"csrfToken":"edec5fe0e201ca9ad2acd1c0e8958a9ba1ccb8f50e5f0db4a86d5a29e357adff"}	2026-12-08 12:40:52
ECPAXOCdijoageaRZFrn8mWRFmK6bbDQ	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-08T07:51:39.743Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"user":{"id":"10000000-0000-0000-0000-000000000001","name":"Aga Khan University Hospital Emergency","email":"emergency@akuh.edu.pk","role":"hospital","status":"active","hospital":{"hospital_name":"Aga Khan University Hospital","licence_no":"SHCC-HOSP-2023-0891","verification_status":"verified","trust_score":98,"city_id":1}},"csrfToken":"4ab6192f2c2b57b0417a0036204798c2d4d40f9a21b9034407152a3cd7fb2ba9"}	2026-12-08 12:51:40
gQq6yOzrxkidYzU_K-KyCly1KjHYr3qJ	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-08T08:28:06.079Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"user":{"id":"20000000-0000-0000-0000-000000000001","name":"Zainab Bibi","email":"zainab.o_neg@gmail.com","role":"donor","status":"active"},"csrfToken":"3b4cd7fd3fe297ee22940c223bdf90fa3d4a19795622007625576674834bd609"}	2026-12-08 13:28:07
4MEWtEy1UCYzR9Tu4M9XBvn709CyIa6A	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-08T08:28:06.109Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"user":{"id":"10000000-0000-0000-0000-000000000001","name":"Aga Khan University Hospital Emergency","email":"emergency@akuh.edu.pk","role":"hospital","status":"active","hospital":{"hospital_name":"Aga Khan University Hospital","licence_no":"SHCC-HOSP-2023-0891","verification_status":"verified","trust_score":98,"city_id":1}},"csrfToken":"6e9e95c31b7e9be309a53a64957b46a9a80eb91d0ddc3aadafb2b5120f3f5686"}	2026-12-08 13:28:07
Cy0GbRmo8Bm4QXSmAKk_D80venVImVBQ	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-08T07:51:39.326Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"user":{"id":"10000000-0000-0000-0000-000000000001","name":"Aga Khan University Hospital Emergency","email":"emergency@akuh.edu.pk","role":"hospital","status":"active"},"csrfToken":"3b6ea5620817bf6a3084e2a2a526131cc5dde5613ee71f3550357a6dc867c95d"}	2026-12-08 12:51:40
EyA7RZPR_v8xPIpWFfN8uHOmJZgEqmSu	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-08T10:10:18.598Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"user":{"id":"10000000-0000-0000-0000-000000000002","name":"Shaukat Khanum Memorial Blood Bank","email":"bloodbank@skm.org.pk","role":"hospital","status":"active"},"csrfToken":"62448d222e5cbb328051121f045cfdaf17dac1a0dd0740521a5b5c1d91d59d5f"}	2026-12-08 15:10:19
UGFM2gsHAe1Ul4PMiwO_oqemIGca8XKm	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-08T07:51:39.741Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"user":{"id":"20000000-0000-0000-0000-000000000001","name":"Zainab Bibi","email":"zainab.o_neg@gmail.com","role":"donor","status":"active"},"csrfToken":"84fd5b59ac8b9f0623a0c59f131c8907647a4f4b216c4f1ef8c2882244e968a2"}	2026-12-08 12:51:40
DSXnGzBL3gOhMhJnEuSkqjTvP5yaaw4h	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-08T07:51:39.796Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"user":{"id":"20000000-0000-0000-0000-000000000001","name":"Zainab Bibi","email":"zainab.o_neg@gmail.com","role":"donor","status":"active"},"csrfToken":"eddec37a63c045f46ac6bf036e8ddb20a5a2eb363535c6071b046797035e4969"}	2026-12-08 12:51:40
FgbWKg9u9nHEpmFjUIMF7Rgi_yFtl6LU	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-08T07:51:39.280Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"user":{"id":"20000000-0000-0000-0000-000000000010","name":"Hira Noor","email":"hira.a_pos@gmail.com","role":"donor","status":"active"},"csrfToken":"b30f48d405c015a445d1ba6706d2f0e088ad16ab33d609c6a7a7685a6d456082"}	2026-12-08 12:51:40
N-CxNUiWNvv4r7TRzpHf7OA2-PkTVUxP	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-08T08:28:54.646Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"user":{"id":"20000000-0000-0000-0000-000000000001","name":"Zainab Bibi","email":"zainab.o_neg@gmail.com","role":"donor","status":"active"},"csrfToken":"92969ec1014b5019b798c9d43b25a8618cff4b65d805911aae2c3dc991ce3427"}	2026-12-08 13:28:55
ua0zG0Ic3xEBLEO0D4gyE2gMonuCsseW	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-08T08:28:54.671Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"user":{"id":"10000000-0000-0000-0000-000000000001","name":"Aga Khan University Hospital Emergency","email":"emergency@akuh.edu.pk","role":"hospital","status":"active","hospital":{"hospital_name":"Aga Khan University Hospital","licence_no":"SHCC-HOSP-2023-0891","verification_status":"verified","trust_score":98,"city_id":1}},"csrfToken":"58991104a0160368d888ae84a22358a834bc389f1a3f92c9a19e781ca73bcc1d"}	2026-12-08 13:28:55
rkFEkwm8PD-JNp2uxIlrfXSgyr_qCB6J	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-08T08:28:59.269Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"user":{"id":"10000000-0000-0000-0000-000000000002","name":"Shaukat Khanum Memorial Blood Bank","email":"bloodbank@skm.org.pk","role":"hospital","status":"active","hospital":{"hospital_name":"Shaukat Khanum Memorial Hospital","licence_no":"PHC-LHR-2022-1044","verification_status":"verified","trust_score":94,"city_id":2}},"csrfToken":"7f4a987d949266cbce95fe506bd789a53f64da009e25c62981cc8383a14d570b"}	2026-12-08 13:29:00
AU7jW3qoohyobdYBg1u6r2dOQ__lszzk	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-08T08:28:58.535Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"user":{"id":"10000000-0000-0000-0000-000000000005","name":"Sandeman Provincial Hospital Quetta","email":"emergency@sandeman.gob.pk","role":"hospital","status":"pending"},"csrfToken":"8f6fa7b799c055813a781b7ca541ec781b40b7bc70a1ccd7314f36e91b66f456"}	2026-12-08 13:28:59
2FjdSEp2NF0eie13VBU2yXOz-bWrkpG_	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-08T08:28:58.583Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"user":{"id":"20000000-0000-0000-0000-000000000010","name":"Hira Noor","email":"hira.a_pos@gmail.com","role":"donor","status":"active"},"csrfToken":"10ec457b390e71de11fa1973a9598f04330963e3f7dd2d5df47a21e7dccb7b28"}	2026-12-08 13:29:00
WAglmcjACdfzI5oa9duk00GNLkvo-Vjr	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-08T08:28:58.931Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"user":{"id":"10000000-0000-0000-0000-000000000001","name":"Aga Khan University Hospital Emergency","email":"emergency@akuh.edu.pk","role":"hospital","status":"active","hospital":{"hospital_name":"Aga Khan University Hospital","licence_no":"SHCC-HOSP-2023-0891","verification_status":"verified","trust_score":98,"city_id":1}},"csrfToken":"a7c15ff1264ec0667e5dc62bb3cf96b6fa273da1c855f9bbec888277fe213d0c"}	2026-12-08 13:28:59
gF4ZTdPgrV4u7mlbN5NxbpjEEUFJngJk	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-08T08:29:02.773Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"user":{"id":"10000000-0000-0000-0000-000000000001","name":"Aga Khan University Hospital Emergency","email":"emergency@akuh.edu.pk","role":"hospital","status":"active"},"csrfToken":"8889461f4a605db958a72de9ca06e6a1d3fe5013bde77b5db33126c5134e6305"}	2026-12-08 13:29:03
GyN-ZSYbfpnt2eAGuSFSPIHVuKxLOlNT	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-08T08:29:03.268Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"user":{"id":"20000000-0000-0000-0000-000000000001","name":"Zainab Bibi","email":"zainab.o_neg@gmail.com","role":"donor","status":"active"},"csrfToken":"dae253906e9de61a696d5fd5f8bbaedff07c19ce5aac40029aeccd3a25e9394a"}	2026-12-08 13:29:04
e95liIE7FSuImKlVtEdjd3jTnRFYgj8b	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-08T08:29:02.723Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"user":{"id":"20000000-0000-0000-0000-000000000010","name":"Hira Noor","email":"hira.a_pos@gmail.com","role":"donor","status":"active"},"csrfToken":"f232b7ef9bca38513d0a057b17aa94d1985e61d4c43f4c6361af7bc61ea43762"}	2026-12-08 13:29:04
g_g1rlFWZwXXvdyo7IbRb0KoSynJZaJb	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-08T07:54:16.403Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"user":{"id":"10000000-0000-0000-0000-000000000002","name":"Shaukat Khanum Memorial Blood Bank","email":"bloodbank@skm.org.pk","role":"hospital","status":"active","hospital":{"hospital_name":"Shaukat Khanum Memorial Hospital","licence_no":"PHC-LHR-2022-1044","verification_status":"verified","trust_score":95,"city_id":2}},"csrfToken":"39980db2a05cc904535576c5f31e68671d5d072c21a1488901627e3e2fc52c27"}	2026-12-08 12:54:17
lz6cT2gBU2d8Jl0KlAr2Bn38MPO9zaxV	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-08T07:51:39.389Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"user":{"id":"10000000-0000-0000-0000-000000000005","name":"Sandeman Provincial Hospital Quetta","email":"emergency@sandeman.gob.pk","role":"hospital","status":"pending"},"csrfToken":"721079bbc3433d8232def84c40826171b2d36db156343fb2b9262b5c559857f1"}	2026-12-08 12:51:40
8hqBpyMSu1nhNwj6wfPkYrGjoSf4WPOy	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-08T07:51:40.026Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"user":{"id":"10000000-0000-0000-0000-000000000002","name":"Shaukat Khanum Memorial Blood Bank","email":"bloodbank@skm.org.pk","role":"hospital","status":"active","hospital":{"hospital_name":"Shaukat Khanum Memorial Hospital","licence_no":"PHC-LHR-2022-1044","verification_status":"verified","trust_score":95,"city_id":2}},"csrfToken":"840a842d8c406fb1626a976d5c49a44147ad191247988bb6c77ed16cc920ef72"}	2026-12-08 12:51:41
Awu2d1U1zae-HBvtePcDiqNMOWxiaVMe	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-08T07:51:39.434Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"user":{"id":"20000000-0000-0000-0000-000000000010","name":"Hira Noor Tariq","email":"hira.a_pos@gmail.com","role":"donor","status":"active"},"csrfToken":"afc2af95b6b419582f2dec69a3f2399f39d067999d271229867aede9ee57877d"}	2026-12-08 12:51:40
TH5idHiiVtnOmwFXFU_RJXCfCPm4qNM1	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-08T07:54:15.809Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"user":{"id":"10000000-0000-0000-0000-000000000005","name":"Sandeman Provincial Hospital Quetta","email":"emergency@sandeman.gob.pk","role":"hospital","status":"pending"},"csrfToken":"375f1bc4bb1c91a8493757a4667ab9bf91fad404cde8deb6bcc2e5599c8af58a"}	2026-12-08 12:54:16
XKDpGNT0Q-fPbd1WR1ellTpi1a3zOE-n	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-08T07:54:16.120Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"user":{"id":"10000000-0000-0000-0000-000000000001","name":"Aga Khan University Hospital Emergency","email":"emergency@akuh.edu.pk","role":"hospital","status":"active","hospital":{"hospital_name":"Aga Khan University Hospital","licence_no":"SHCC-HOSP-2023-0891","verification_status":"verified","trust_score":98,"city_id":1}},"csrfToken":"f4807dbadca055e41cf86497174e87837607a7c94c2dbab4a121ca0362a6777b"}	2026-12-08 12:54:17
rmRXDIwMnaMSXHAsftDXdz34_birJN08	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-08T08:00:42.310Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"user":{"id":"10000000-0000-0000-0000-000000000002","name":"Shaukat Khanum Memorial Blood Bank","email":"bloodbank@skm.org.pk","role":"hospital","status":"active","hospital":{"hospital_name":"Shaukat Khanum Memorial Hospital","licence_no":"PHC-LHR-2022-1044","verification_status":"verified","trust_score":94,"city_id":2}},"csrfToken":"29461e3633b42d224a31062006f2619c962a9ffb32f77ce3aa790cf5c1782f7c"}	2026-12-08 13:00:43
dS9UfwaWBak6QLqV7Q7OzkRO5H5JgbyG	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-08T07:54:15.849Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"user":{"id":"20000000-0000-0000-0000-000000000010","name":"Hira Noor","email":"hira.a_pos@gmail.com","role":"donor","status":"active"},"csrfToken":"f803d80708cad816191b6fa616bb23dd295adcd07fbfbe1a94c4b2191c18efe7"}	2026-12-08 12:54:17
Gz5Pu70dyj1stPmueDDtfHiauTZEnCk2	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-08T08:00:41.583Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"user":{"id":"10000000-0000-0000-0000-000000000005","name":"Sandeman Provincial Hospital Quetta","email":"emergency@sandeman.gob.pk","role":"hospital","status":"pending"},"csrfToken":"46ab19d376682e4d765ea75a61aa1931b6eb7d2788a4b35c28433d4117b749fd"}	2026-12-08 13:00:42
PaUKqpSHjvS_y4raZbpbdaJcZq4GnqJ_	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-08T08:00:41.624Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"user":{"id":"20000000-0000-0000-0000-000000000010","name":"Hira Noor","email":"hira.a_pos@gmail.com","role":"donor","status":"active"},"csrfToken":"9c3d1af5fd00bc260f8cd617e930cd1d7805bf5a9f1444230ed03b0a4e8c5e9d"}	2026-12-08 13:00:43
lASIZosNZeeh5qFDGQTrK2HISRz6nHxE	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-08T08:00:41.961Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"user":{"id":"10000000-0000-0000-0000-000000000001","name":"Aga Khan University Hospital Emergency","email":"emergency@akuh.edu.pk","role":"hospital","status":"active","hospital":{"hospital_name":"Aga Khan University Hospital","licence_no":"SHCC-HOSP-2023-0891","verification_status":"verified","trust_score":98,"city_id":1}},"csrfToken":"4b6d59efec675782ae4f3af2765f8a69650748367823f608fa2cfdd635786e2f"}	2026-12-08 13:00:43
VXe3nBnDj_gp7mMwI8bigYttU0JDujHN	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-08T08:00:50.066Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"user":{"id":"10000000-0000-0000-0000-000000000001","name":"Aga Khan University Hospital Emergency","email":"emergency@akuh.edu.pk","role":"hospital","status":"active"},"csrfToken":"6575d6e59b8d6712c196d3d0712fb76dee5c980b8bfe81bb3ab7252b25207933"}	2026-12-08 13:00:51
FsG0qI_LizGzNGMY_2wdATdz20wlGTWZ	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-08T08:00:50.468Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"user":{"id":"20000000-0000-0000-0000-000000000001","name":"Zainab Bibi","email":"zainab.o_neg@gmail.com","role":"donor","status":"active"},"csrfToken":"ea043aa31a4caf9bfba506ce4c176585b6555bff9442f3852b79f19b42c8ba40"}	2026-12-08 13:00:51
A3L62COqoD-Nyq78stDZ2ceT8u3nA6jV	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-08T08:00:50.512Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"user":{"id":"20000000-0000-0000-0000-000000000001","name":"Zainab Bibi","email":"zainab.o_neg@gmail.com","role":"donor","status":"active"},"csrfToken":"cb00786e44db710e379d051155239940b1bfc3062889b2b4e4a2c1d49b1da51f"}	2026-12-08 13:00:51
ROPI05FaMvGW_hyFpTWiGA4BbwUrctRN	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-08T08:00:50.022Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"user":{"id":"20000000-0000-0000-0000-000000000010","name":"Hira Noor","email":"hira.a_pos@gmail.com","role":"donor","status":"active"},"csrfToken":"0bf0c14f4bff0ff5964558d4499b6a99ecf823e4710f7a7ff427475a8d87a309"}	2026-12-08 13:00:51
OCTtUdfKY38txTj6GF0Z9BGlzzOwWg3j	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-08T10:10:18.648Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"user":{"id":"20000000-0000-0000-0000-000000000001","name":"Zainab Bibi","email":"zainab.o_neg@gmail.com","role":"donor","status":"active"},"csrfToken":"a58aa58d3e72f23dcaafe7baa4c9dc4a6786d3acd5c125651e4b7d51b5f435fb"}	2026-12-08 15:10:19
wcozbuuPI8AYAr8H51Zt45HrTsUIDFlF	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-08T08:29:03.315Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"user":{"id":"20000000-0000-0000-0000-000000000001","name":"Zainab Bibi","email":"zainab.o_neg@gmail.com","role":"donor","status":"active"},"csrfToken":"d013ca611f48a077a8ad337de4bc93809ce301d9db3fb5417535e8f8e0c42f4d"}	2026-12-08 13:29:04
WVsGhBic3_OrjhgfgUrsqdSmk6uNGsin	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-08T08:41:13.490Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"user":{"id":"20000000-0000-0000-0000-000000000001","name":"Zainab Bibi","email":"zainab.o_neg@gmail.com","role":"donor","status":"active"},"csrfToken":"bd8248b43144f4f3679a8988dcb9ca1598e2b586f655dbebef1d12125dff7a22"}	2026-12-08 13:41:14
6Fs5oUPqJgWZchRsrFjwLKILBhW_mzq_	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-08T08:38:47.985Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"user":{"id":"20000000-0000-0000-0000-000000000010","name":"Hira Noor","email":"hira.a_pos@gmail.com","role":"donor","status":"active"},"csrfToken":"92982d7c15330667ff63f0da854b61763ef4316b34e4e71c228389fad2ea85ba"}	2026-12-08 13:38:49
OHuqD7peFXQq36cw4hIUzV9cW45_bLFI	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-08T08:41:13.516Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"user":{"id":"10000000-0000-0000-0000-000000000001","name":"Aga Khan University Hospital Emergency","email":"emergency@akuh.edu.pk","role":"hospital","status":"active","hospital":{"hospital_name":"Aga Khan University Hospital","licence_no":"SHCC-HOSP-2023-0891","verification_status":"verified","trust_score":98,"city_id":1}},"csrfToken":"d8e3883e82a27c9120dba1acf5b5ddeac5e3d014a6305c55a52d71431397d821"}	2026-12-08 13:41:14
hUxZJLYJcw2UC5V0DmFxuCz1yEmdn_gd	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-08T08:40:13.261Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"user":{"id":"20000000-0000-0000-0000-000000000010","name":"Hira Noor","email":"hira.a_pos@gmail.com","role":"donor","status":"active"},"csrfToken":"eab0c28f92be596c855a7364da57b8e09c9d5d49cdc0bfb962d1acf2d335b1e2"}	2026-12-08 13:40:14
BRYXZeKlOPvC0dVFkxGfC_u2gMwmz1GI	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-08T08:41:09.378Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"user":{"id":"10000000-0000-0000-0000-000000000005","name":"Sandeman Provincial Hospital Quetta","email":"emergency@sandeman.gob.pk","role":"hospital","status":"pending"},"csrfToken":"289e963ad72c3e5b06313f0a87bfc7d95ce46b399dbce3d2fc6075244a4f1acb"}	2026-12-08 13:41:10
sCSLOHrvJB62SUbCN3qgRAwUFXnLXbTj	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-08T08:41:10.055Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"user":{"id":"10000000-0000-0000-0000-000000000002","name":"Shaukat Khanum Memorial Blood Bank","email":"bloodbank@skm.org.pk","role":"hospital","status":"active","hospital":{"hospital_name":"Shaukat Khanum Memorial Hospital","licence_no":"PHC-LHR-2022-1044","verification_status":"verified","trust_score":94,"city_id":2}},"csrfToken":"b91f4b478e9833ecae4e549f594a9a2b531a9252a93337104567be82346eaf23"}	2026-12-08 13:41:11
F8tpexqQ8wPVhkTQi0TfFMJ2k3O6y7JO	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-08T08:41:09.735Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"user":{"id":"10000000-0000-0000-0000-000000000001","name":"Aga Khan University Hospital Emergency","email":"emergency@akuh.edu.pk","role":"hospital","status":"active","hospital":{"hospital_name":"Aga Khan University Hospital","licence_no":"SHCC-HOSP-2023-0891","verification_status":"verified","trust_score":98,"city_id":1}},"csrfToken":"0de9e135c43b418c6ee27692e7f3f6207b9a49cca9f16ccd9ed77a511103f274"}	2026-12-08 13:41:10
yaXmqr7pfFnBSWVACn1V8Rb583B0hHSq	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-08T08:41:09.424Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"user":{"id":"20000000-0000-0000-0000-000000000010","name":"Hira Noor","email":"hira.a_pos@gmail.com","role":"donor","status":"active"},"csrfToken":"8ae92ce7e616895df96314c92671eddd86544cd68513f7b2ad76e63656a75d0b"}	2026-12-08 13:41:10
AuYNcwOwKlUoLL1VyoTa3yOQOazEdGj1	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-08T08:41:16.910Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"user":{"id":"20000000-0000-0000-0000-000000000010","name":"Hira Noor","email":"hira.a_pos@gmail.com","role":"donor","status":"active"},"csrfToken":"149e39865fc6a5e56e922f579240dc11b8fff315119f0c9fddb52fcb1de627be"}	2026-12-08 13:41:17
HTi26ZCHkRQiqqeZcluctvZwBy3weOUZ	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-08T08:41:20.097Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"user":{"id":"10000000-0000-0000-0000-000000000001","name":"Aga Khan University Hospital Emergency","email":"emergency@akuh.edu.pk","role":"hospital","status":"active"},"csrfToken":"4d39fdabe7180c31519a1e959c1de4aee1b8469cdcb719fddaac66f2159b2401"}	2026-12-08 13:41:21
kbi-ou6tIolYZfc5E93OzqzP1NOpVmoh	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-08T08:41:20.497Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"user":{"id":"20000000-0000-0000-0000-000000000001","name":"Zainab Bibi","email":"zainab.o_neg@gmail.com","role":"donor","status":"active"},"csrfToken":"ab710b7968b81feb339a265d0e387214ec6aace89823d22ecc06704cca45a1aa"}	2026-12-08 13:41:21
fCIA4er9OR5Tx_xC6nu2TL_e1i09HD1s	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-08T08:41:20.056Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"user":{"id":"20000000-0000-0000-0000-000000000010","name":"Hira Noor","email":"hira.a_pos@gmail.com","role":"donor","status":"active"},"csrfToken":"b15261bd52de96e30461de7f3e1df00520d3cc17a3e6da1022569d01bbe6df11"}	2026-12-08 13:41:21
5Lc5eMvLF5ac39PNxSUmelQDHAi_7NmF	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-08T08:41:20.543Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"user":{"id":"20000000-0000-0000-0000-000000000001","name":"Zainab Bibi","email":"zainab.o_neg@gmail.com","role":"donor","status":"active"},"csrfToken":"5e6e8ae9311429250891be84ecead0731faaa25522ea8355ae42912186971d69"}	2026-12-08 13:41:21
qtYyTs5NoJP45yY4EwJNmCENcR5zEdA7	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-08T09:02:41.568Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"user":{"id":"00000000-0000-0000-0000-000000000001","name":"DonorNexa Chief Admin","email":"admin@donornexa.pk","role":"admin","status":"active"},"csrfToken":"acf7bba17eb21753fb8b83d9723ca6254360dd3f138a79dfe9fa1d7a2f8687a1"}	2026-12-08 14:02:43
0P9ziWDRSTZjMZ0AL5FzImUJwicFKJ5g	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-08T09:54:56.761Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"user":{"id":"00000000-0000-0000-0000-000000000001","name":"DonorNexa Chief Admin","email":"admin@donornexa.pk","role":"admin","status":"active"},"csrfToken":"f5471cec87181b6d4f7575f872407aa969195df4b26a54e344da2e9522a78e3a"}	2026-12-08 14:54:58
HYYjK_yD7Ftn_xBeQ6mDPCt7YPBIy5Hv	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-08T10:10:18.794Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"user":{"id":"10000000-0000-0000-0000-000000000001","name":"Aga Khan University Hospital Emergency","email":"emergency@akuh.edu.pk","role":"hospital","status":"active","hospital":{"hospital_name":"Aga Khan University Hospital","licence_no":"SHCC-HOSP-2023-0891","verification_status":"verified","trust_score":98,"city_id":1}},"csrfToken":"8a3bfd72a60e3d3f759963a2610f08dda70468577fbcb7a2f4079199bb23d2f7"}	2026-12-08 15:10:19
hLFxeCzUZhV3s3-HrnUFOmNz3_8yXpCK	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-08T09:54:57.091Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"csrfToken":"e883a52f4c8e57ae8875164009c8cb7043550d6218d4a261096c44084e0d24c8"}	2026-12-08 14:54:58
n2vFaf80NV1F641ltRr9q1mIb5PN0W6C	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-08T09:55:50.404Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"user":{"id":"20000000-0000-0000-0000-000000000010","name":"Hira Noor","email":"hira.a_pos@gmail.com","role":"donor","status":"active"},"csrfToken":"465237edac162e0a6e2051f0b48c7d4379ea9438839a0e8b302b21068d9a76c3"}	2026-12-08 14:55:51
icDdfasCrnck9NrZyZH264oTokR6lCp-	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-08T09:55:50.366Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"user":{"id":"10000000-0000-0000-0000-000000000005","name":"Sandeman Provincial Hospital Quetta","email":"emergency@sandeman.gob.pk","role":"hospital","status":"pending"},"csrfToken":"76e54581782e63ceecda0325c4afac2369e23915f06afab42e67f9df90752002"}	2026-12-08 14:55:51
P54D1gtBJFy1J3ZHz_KuYu2g4TN0SMxR	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-08T15:02:05.142Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"user":{"id":"10000000-0000-0000-0000-000000000001","name":"Aga Khan University Hospital Emergency","email":"emergency@akuh.edu.pk","role":"hospital","status":"active"},"csrfToken":"02fb703bf8ee92f1cb1e140574df6f8ce84c1843d3f92b70e1facb5fa8c908cb"}	2026-12-08 20:02:06
CMU1M5oXIVWryi-GeT1e3kKRh-y52h71	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-08T09:55:50.732Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"user":{"id":"10000000-0000-0000-0000-000000000001","name":"Aga Khan University Hospital Emergency","email":"emergency@akuh.edu.pk","role":"hospital","status":"active","hospital":{"hospital_name":"Aga Khan University Hospital","licence_no":"SHCC-HOSP-2023-0891","verification_status":"verified","trust_score":98,"city_id":1}},"csrfToken":"e4dcc73ed1b4a3fe4158cfc90f160a76ad519dba071ca93b077c7418263d4ddf"}	2026-12-08 14:55:51
JcDYntfzezRmHEPosM4aryoVdm7eiuQE	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-08T09:55:51.046Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"user":{"id":"10000000-0000-0000-0000-000000000002","name":"Shaukat Khanum Memorial Blood Bank","email":"bloodbank@skm.org.pk","role":"hospital","status":"active","hospital":{"hospital_name":"Shaukat Khanum Memorial Hospital","licence_no":"PHC-LHR-2022-1044","verification_status":"verified","trust_score":94,"city_id":2}},"csrfToken":"9c13668d33febf485ab975cf4203ca7f620d00f1a2b6d35bbc3f49612adc67f8"}	2026-12-08 14:55:52
sVR0o5jJEDNDreJ5hEHasfGaU1XbYzEk	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-08T09:55:47.207Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"user":{"id":"00000000-0000-0000-0000-000000000001","name":"DonorNexa Chief Admin","email":"admin@donornexa.pk","role":"admin","status":"active"},"csrfToken":"3c6ee0d0a5eaddfa4030e3486c5d5809724db74268ecac2efa858ae590432a66"}	2026-12-08 14:55:48
rtFmXwMW6_paIO7LQH8Z21nHxifaM4Z-	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-08T09:55:47.593Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"csrfToken":"fdb5f947e4e2f684153de9f99aa3edf4f249dee15af1b5678f74dc4512f93a90"}	2026-12-08 14:55:48
gQLop77BbAkYtObNZjB16inO42G2gWDp	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-08T09:55:53.732Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"user":{"id":"20000000-0000-0000-0000-000000000010","name":"Hira Noor","email":"hira.a_pos@gmail.com","role":"donor","status":"active"},"csrfToken":"2b1f9ba4729cffd1886079eb65aed4b52537f745098b85deb0b8e30b5e3a2b64"}	2026-12-08 14:55:55
oWfFS6LF5UcpKcwkT446EexdhmpdvRDj	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-08T09:55:53.768Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"user":{"id":"10000000-0000-0000-0000-000000000001","name":"Aga Khan University Hospital Emergency","email":"emergency@akuh.edu.pk","role":"hospital","status":"active"},"csrfToken":"dd2fdb6e171ec080ed362ba7771ecd729bbbad184755d00f5f218d07c070b9f8"}	2026-12-08 14:55:54
V_6dvyPYePKJrdkHZSqO5-t8UMZKjn51	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-08T09:55:54.179Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"user":{"id":"20000000-0000-0000-0000-000000000001","name":"Zainab Bibi","email":"zainab.o_neg@gmail.com","role":"donor","status":"active"},"csrfToken":"eb84b04c6706ae845a30e10e485de1126cac6fdccdf2a1ac66ec847580e5700b"}	2026-12-08 14:55:55
xdHYsA8Cpg_DQdqbnHXryJ8EtZ5g_vqO	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-08T09:55:54.218Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"user":{"id":"20000000-0000-0000-0000-000000000001","name":"Zainab Bibi","email":"zainab.o_neg@gmail.com","role":"donor","status":"active"},"csrfToken":"313ec639cb23445bd494fd83c01ee9771e492804f2339a18c0028f105e249ff7"}	2026-12-08 14:55:55
XoCRASRKk3d81mlE51RYxoh_nogAcPG-	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-08T09:55:58.028Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"user":{"id":"20000000-0000-0000-0000-000000000001","name":"Zainab Bibi","email":"zainab.o_neg@gmail.com","role":"donor","status":"active"},"csrfToken":"1101768474360f56b28627f9d93c0addd0912f87f6464295305359b5b95c8ee3"}	2026-12-08 14:55:59
tQL534bn5V-4w9qa-298lwFcKSinjWSi	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-08T09:55:58.050Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"user":{"id":"10000000-0000-0000-0000-000000000001","name":"Aga Khan University Hospital Emergency","email":"emergency@akuh.edu.pk","role":"hospital","status":"active","hospital":{"hospital_name":"Aga Khan University Hospital","licence_no":"SHCC-HOSP-2023-0891","verification_status":"verified","trust_score":98,"city_id":1}},"csrfToken":"06373a1a836840c56c6dbdd27427bc5e1a65b94b5e85cef07f5449856b7f77c9"}	2026-12-08 14:55:59
UWV4m8yd3L8_lm4-KtN_nCQXJSz6iwIv	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-08T09:56:03.399Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"user":{"id":"20000000-0000-0000-0000-000000000010","name":"Hira Noor","email":"hira.a_pos@gmail.com","role":"donor","status":"active"},"csrfToken":"8b5efe997ae7c7438beec98aa2137ca67cd6082cf9925fe64e031d69c1b6ce63"}	2026-12-08 14:56:04
ciUgmXsKRKnQKxE4NhlUKj90eHQLkLaA	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-08T15:02:05.154Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"csrfToken":"6565ee6405036fa29c77a7b9ca0fa7f89633c249c25bc780383f441b0f0fbf90"}	2026-12-08 20:02:06
pTI08zh_If0zC71piLIXAUpMZdtdFP_6	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-08T10:11:08.121Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"user":{"id":"10000000-0000-0000-0000-000000000002","name":"Shaukat Khanum Memorial Blood Bank","email":"bloodbank@skm.org.pk","role":"hospital","status":"active","hospital":{"hospital_name":"Shaukat Khanum Memorial Hospital","licence_no":"PHC-LHR-2022-1044","verification_status":"verified","trust_score":99,"city_id":2}},"csrfToken":"38fc6240ec867a77f7259e2e7b82e46613d8c85ef85dd15c2f753b983fa82662"}	2026-12-08 15:11:09
tUkgIOKGxBeImKQbM1hcQ1LQOck-D6Ab	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-08T10:11:07.832Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"user":{"id":"20000000-0000-0000-0000-000000000001","name":"Zainab Bibi","email":"zainab.o_neg@gmail.com","role":"donor","status":"active"},"csrfToken":"f8a56dbe8c3e6db5013b004e83b194e85417ad85a3c4cdcbd8375516437505ff"}	2026-12-08 15:11:09
9jK7H65DyZLqGruRKZOGy8LNMW9i58qN	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-08T10:11:08.085Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"user":{"id":"10000000-0000-0000-0000-000000000001","name":"Aga Khan University Hospital Emergency","email":"emergency@akuh.edu.pk","role":"hospital","status":"active","hospital":{"hospital_name":"Aga Khan University Hospital","licence_no":"SHCC-HOSP-2023-0891","verification_status":"verified","trust_score":98,"city_id":1}},"csrfToken":"277c56fa8aba8827c0f4e759e299268f4294f9d355a0b5ca58ebfe8b7478244a"}	2026-12-08 15:11:09
UCne8c-yZjE3yGpHu1QxezoSjEC73eBS	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-08T15:05:07.072Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"csrfToken":"51aecd67273d3cbd0d1db40632465f7d70f7c97e2ff4cd31652796e25633c700"}	2026-12-08 20:05:08
6iFueLoHMa1Bae7fnYW5etUlt-m2ft59	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-08T10:11:30.475Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"user":{"id":"20000000-0000-0000-0000-000000000001","name":"Zainab Bibi","email":"zainab.o_neg@gmail.com","role":"donor","status":"active"},"csrfToken":"c2ca06da07e205d0c37c84cdab6b52691d38167464b7ef6bb276c2a728ecda38"}	2026-12-08 15:11:31
pSnu2n7RjyrXUZEnGOzlXO-mMRKCa9-H	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-08T10:11:30.048Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"user":{"id":"10000000-0000-0000-0000-000000000001","name":"Aga Khan University Hospital Emergency","email":"emergency@akuh.edu.pk","role":"hospital","status":"active"},"csrfToken":"ee716f8918e281d8b2bd63e2669b7472b5ffe961accd5f16d28a742ac083d1e8"}	2026-12-08 15:11:31
y9dsmdAPXOT0OgXwvsuJcro0ZoTAfdc1	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-08T10:11:30.522Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"user":{"id":"20000000-0000-0000-0000-000000000001","name":"Zainab Bibi","email":"zainab.o_neg@gmail.com","role":"donor","status":"active"},"csrfToken":"a9ec90a97fbe2fca92af5e7bf48bed64d21991063a724be217477a202de6fcdc"}	2026-12-08 15:11:31
doQRBAX8oHccgLwBPFJ_Zt8y_y2PdJwE	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-08T10:11:29.998Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"user":{"id":"20000000-0000-0000-0000-000000000010","name":"Hira Noor","email":"hira.a_pos@gmail.com","role":"donor","status":"active"},"csrfToken":"f066570e6b756720359b93684edf5b4dcc6e923f61bc5faa754bb3ed94e345be"}	2026-12-08 15:11:31
mmDyOj41prhrHYWiNtzjYYl1QMCq3Ypt	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-08T10:11:34.252Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"user":{"id":"10000000-0000-0000-0000-000000000002","name":"Shaukat Khanum Memorial Blood Bank","email":"bloodbank@skm.org.pk","role":"hospital","status":"active","hospital":{"hospital_name":"Shaukat Khanum Memorial Hospital","licence_no":"PHC-LHR-2022-1044","verification_status":"verified","trust_score":94,"city_id":2}},"csrfToken":"61ac16fa49d5bdb7c17dfca96f9021d8c9ca4d04bf1d0a9f6e05264fabcd0013"}	2026-12-08 15:11:35
cYFoyuwQuA_Uk8Sy34PhOasRl9Vf_CS7	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-08T10:11:33.918Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"user":{"id":"10000000-0000-0000-0000-000000000001","name":"Aga Khan University Hospital Emergency","email":"emergency@akuh.edu.pk","role":"hospital","status":"active","hospital":{"hospital_name":"Aga Khan University Hospital","licence_no":"SHCC-HOSP-2023-0891","verification_status":"verified","trust_score":98,"city_id":1}},"csrfToken":"e33a9a6dd446f720040f6b246faa3df2c23d30525217b3937aaf32c13d90dff4"}	2026-12-08 15:11:34
N06msdi2OfqJy2SG9hOjtDV-e-gW8Py0	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-08T10:11:33.510Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"user":{"id":"10000000-0000-0000-0000-000000000005","name":"Sandeman Provincial Hospital Quetta","email":"emergency@sandeman.gob.pk","role":"hospital","status":"pending"},"csrfToken":"3e4ac758a556955b3c73d08dbc58d96a520f78cb7ed7b43a24c55bef65155e6f"}	2026-12-08 15:11:34
JAeP_IzDrdxvAdGpXK_yJJgoWY6NSBeD	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-08T10:11:33.553Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"user":{"id":"20000000-0000-0000-0000-000000000010","name":"Hira Noor","email":"hira.a_pos@gmail.com","role":"donor","status":"active"},"csrfToken":"2b17d304bd0238976496390717f3c6b21107f59dea9b84b72a640bedebc68a96"}	2026-12-08 15:11:35
UlIlqxqie-ew_vAcZaxTCgHPALjd8Zkl	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-08T10:11:37.415Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"user":{"id":"20000000-0000-0000-0000-000000000001","name":"Zainab Bibi","email":"zainab.o_neg@gmail.com","role":"donor","status":"active"},"csrfToken":"12c318fef95493178183a5034e97b1b9b3025abaaa8bd8500b08169c1c8396e7"}	2026-12-08 15:11:38
Ysn4tJCcciJi9SgJW4kAgZ0Q9mqMZ5bE	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-08T10:11:37.435Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"user":{"id":"10000000-0000-0000-0000-000000000001","name":"Aga Khan University Hospital Emergency","email":"emergency@akuh.edu.pk","role":"hospital","status":"active","hospital":{"hospital_name":"Aga Khan University Hospital","licence_no":"SHCC-HOSP-2023-0891","verification_status":"verified","trust_score":98,"city_id":1}},"csrfToken":"968042b6c46ffbf229921af7209efec62dae2c0002e112ed1eb88f5557c00143"}	2026-12-08 15:11:38
yCLhllRyGfEmDJDm4Aclw3SzQM3sHP38	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-08T10:11:41.471Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"user":{"id":"00000000-0000-0000-0000-000000000001","name":"DonorNexa Chief Admin","email":"admin@donornexa.pk","role":"admin","status":"active"},"csrfToken":"7b6b2c28fd8fa361f214954c040a20a4c885745fd742068859049b903d080d17"}	2026-12-08 15:11:43
zGf2k4qXK1YisX89IbFbVLQp_eCcg2AB	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-08T15:02:05.107Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"user":{"id":"20000000-0000-0000-0000-000000000001","name":"Zainab Bibi","email":"zainab.o_neg@gmail.com","role":"donor","status":"active"},"csrfToken":"8320d4bbf593b8c7f9b25288775d9cbc13ae9a0cfb0293bf098b596ded0d4e17"}	2026-12-08 20:02:06
F8hvymbxxU88u4Hknrl5NS3uhpQQhpem	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-08T10:11:45.966Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"user":{"id":"10000000-0000-0000-0000-000000000001","name":"Aga Khan University Hospital Emergency","email":"emergency@akuh.edu.pk","role":"hospital","status":"active","hospital":{"hospital_name":"Aga Khan University Hospital","licence_no":"SHCC-HOSP-2023-0891","verification_status":"verified","trust_score":98,"city_id":1}},"csrfToken":"fba674b390f1d2975f06e4b95872f84fd729b99c49ea766865f959e40b405fa2"}	2026-12-08 15:11:47
fQLtQsmYf1cQ1gXEj4E8tiRniP7uL2vH	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-08T10:11:41.969Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"csrfToken":"b93113ca465c5c632f9d0e59e29fc761f33595cca7268b37f4b312215d1dfd90"}	2026-12-08 15:11:42
0XZoWBSSWI-nChcMxYBmHP4K5_Z03vvl	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-08T10:14:04.518Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"user":{"id":"20000000-0000-0000-0000-000000000010","name":"Hira Noor","email":"hira.a_pos@gmail.com","role":"donor","status":"active"},"csrfToken":"c91074c1fec310edfdc5719927da0b137bdd7ffe0668ec5b4fde6c2508044f5a"}	2026-12-08 15:14:06
nEXoCTmC6ftjuyJ88bCEPi7OKg-0w1YJ	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-08T10:11:46.014Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"user":{"id":"10000000-0000-0000-0000-000000000002","name":"Shaukat Khanum Memorial Blood Bank","email":"bloodbank@skm.org.pk","role":"hospital","status":"active","hospital":{"hospital_name":"Shaukat Khanum Memorial Hospital","licence_no":"PHC-LHR-2022-1044","verification_status":"verified","trust_score":99,"city_id":2}},"csrfToken":"f2a91c9ed8620d075e2a6c04e75d330279dfb22e88d9e5ec848a24397fff2ced"}	2026-12-08 15:11:47
N2FisC5y01weQkxdY-H3GeZb66Eeqa9Y	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-08T10:11:45.590Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"user":{"id":"20000000-0000-0000-0000-000000000001","name":"Zainab Bibi","email":"zainab.o_neg@gmail.com","role":"donor","status":"active"},"csrfToken":"c920272575b8638761d7072260a9c6f91a44c9c3ad2fba5cb80e1e5c59940d08"}	2026-12-08 15:11:47
i3qaMnh7UuviJJ8a25KO-X56VGb9b09k	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-08T10:11:49.529Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"user":{"id":"20000000-0000-0000-0000-000000000010","name":"Hira Noor","email":"hira.a_pos@gmail.com","role":"donor","status":"active"},"csrfToken":"98e5e82aeee79029f207be0287f7de126ede857528364c4eef187886b90dea52"}	2026-12-08 15:11:50
K4wgx6o3V4fVWc3mq_44jPh7Sy3sF8_x	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-08T10:14:05.134Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"user":{"id":"20000000-0000-0000-0000-000000000001","name":"Zainab Bibi","email":"zainab.o_neg@gmail.com","role":"donor","status":"active"},"csrfToken":"8888ac2c22166577e984064f280a8bf4ce2ea262147ee9095d86b9f6c4062baa"}	2026-12-08 15:14:06
tDZSg1X0Njd3vRN8cOWoUX49u7vuwYUR	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-08T10:14:04.560Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"user":{"id":"10000000-0000-0000-0000-000000000001","name":"Aga Khan University Hospital Emergency","email":"emergency@akuh.edu.pk","role":"hospital","status":"active"},"csrfToken":"fd8fc410cdbd9fe2d5118d77f2b396f0ac06037e587b085ed19f3389e449cee1"}	2026-12-08 15:14:05
OVEdRkfDP-N9j1Zf6VHJQfbQ3gFLf-Oe	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-08T10:14:05.190Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"user":{"id":"20000000-0000-0000-0000-000000000001","name":"Zainab Bibi","email":"zainab.o_neg@gmail.com","role":"donor","status":"active"},"csrfToken":"6c4f31d398c905369c4334ae71a33657a35c5b71f4255413cd0467043353daf2"}	2026-12-08 15:14:06
NCusOgbn9pN5QxCk96Nuk7q0BHq4qWio	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-08T10:14:13.727Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"user":{"id":"10000000-0000-0000-0000-000000000002","name":"Shaukat Khanum Memorial Blood Bank","email":"bloodbank@skm.org.pk","role":"hospital","status":"active","hospital":{"hospital_name":"Shaukat Khanum Memorial Hospital","licence_no":"PHC-LHR-2022-1044","verification_status":"verified","trust_score":94,"city_id":2}},"csrfToken":"4e3fc651e900d719ec873e6b113a92b75b15896a8e7fb4fe91bbfedbf0aa390d"}	2026-12-08 15:14:14
WKCTUhUJ9Y96cOPQciobUZn1uU15rp25	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-08T10:14:12.789Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"user":{"id":"10000000-0000-0000-0000-000000000005","name":"Sandeman Provincial Hospital Quetta","email":"emergency@sandeman.gob.pk","role":"hospital","status":"pending"},"csrfToken":"cdb20d27e63cca00aae673c75f31bd939a9953f9c88d6628804e7ac7fca5f0b0"}	2026-12-08 15:14:13
iQ1_tVWn7bdFk0Q0B2hmyJaZFsbgexGG	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-08T10:14:12.840Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"user":{"id":"20000000-0000-0000-0000-000000000010","name":"Hira Noor","email":"hira.a_pos@gmail.com","role":"donor","status":"active"},"csrfToken":"a392f506cae881baf10a6c94052c824b4f59b9799b29456fffdad32803c22432"}	2026-12-08 15:14:14
rqD-zSPL_KjmWNENRHsALun4f7MXsSqc	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-08T10:14:13.238Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"user":{"id":"10000000-0000-0000-0000-000000000001","name":"Aga Khan University Hospital Emergency","email":"emergency@akuh.edu.pk","role":"hospital","status":"active","hospital":{"hospital_name":"Aga Khan University Hospital","licence_no":"SHCC-HOSP-2023-0891","verification_status":"verified","trust_score":98,"city_id":1}},"csrfToken":"a42a727a07b11dd8314f8d359796dec9c695120ee47438666bcc1c55676aebb9"}	2026-12-08 15:14:14
O6GE_pivyS0Wjxjf0QvR0Tg5--VTThHT	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-08T10:14:26.872Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"user":{"id":"00000000-0000-0000-0000-000000000001","name":"DonorNexa Chief Admin","email":"admin@donornexa.pk","role":"admin","status":"active"},"csrfToken":"fdab1019f763335faa8fa53e21753e459a15f34f07ad2d67b624d46c8ec08071"}	2026-12-08 15:14:28
kekknmoBJ132Ss-2-ocGlJbd84w4OrB8	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-08T10:14:27.485Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"csrfToken":"ea09d73e3bcd5a37a755efd0406948fe7d5d3b2bf94417d39fcc4370d7a11159"}	2026-12-08 15:14:28
7W_x9mZflLkouo1mgJUqVEH-IVD4PGUp	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-08T15:02:05.469Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"user":{"id":"20000000-0000-0000-0000-000000000001","name":"Zainab Bibi","email":"zainab.o_neg@gmail.com","role":"donor","status":"active"},"csrfToken":"fa9e96eb2f6b8c6c38f15ae0d7a2a241053eeeb4b50a3385572f4fd15e9bd879"}	2026-12-08 20:02:06
eHU0TyXjL9s34uAjU42jIKtbwJv8ZAqf	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-08T10:14:32.856Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"user":{"id":"10000000-0000-0000-0000-000000000002","name":"Shaukat Khanum Memorial Blood Bank","email":"bloodbank@skm.org.pk","role":"hospital","status":"active","hospital":{"hospital_name":"Shaukat Khanum Memorial Hospital","licence_no":"PHC-LHR-2022-1044","verification_status":"verified","trust_score":99,"city_id":2}},"csrfToken":"6ef2bc17e1dbd6ad5ca60b6052f73074f97f71fad908bfbcf9d911caa3ae1c3a"}	2026-12-08 15:14:33
i8339m4Fk4DiP9ucWk57g1nmj0wPzY5U	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-08T10:14:32.472Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"user":{"id":"20000000-0000-0000-0000-000000000001","name":"Zainab Bibi","email":"zainab.o_neg@gmail.com","role":"donor","status":"active"},"csrfToken":"cc12e7cd2715243e9898e8383b92a568c3cfea3bd406f7512fabd2e6265d4012"}	2026-12-08 15:14:33
jQrfqv4VHlpLIMLW6dJrj_16KnxaBfD9	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-08T10:14:32.809Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"user":{"id":"10000000-0000-0000-0000-000000000001","name":"Aga Khan University Hospital Emergency","email":"emergency@akuh.edu.pk","role":"hospital","status":"active","hospital":{"hospital_name":"Aga Khan University Hospital","licence_no":"SHCC-HOSP-2023-0891","verification_status":"verified","trust_score":98,"city_id":1}},"csrfToken":"364827576065d71a0fa36127f5a02ede18ef851b1748b239bd4cc6f7698bc32f"}	2026-12-08 15:14:33
1PFZYGJcfbLPX-0pot3Q7QJcH1ZkA_eg	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-08T10:14:40.167Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"user":{"id":"20000000-0000-0000-0000-000000000010","name":"Hira Noor","email":"hira.a_pos@gmail.com","role":"donor","status":"active"},"csrfToken":"10aeff124ff414a760496106214a6578a892ff639d8124f1fe99e79370a5ebae"}	2026-12-08 15:14:41
CxJ3jz2kbXq7Mj8WvCplVALo5ZYCNEqT	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-08T10:14:36.553Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"user":{"id":"20000000-0000-0000-0000-000000000001","name":"Zainab Bibi","email":"zainab.o_neg@gmail.com","role":"donor","status":"active"},"csrfToken":"031ae97373e8b511ae81dbe05d57788bd1e8d415642107776bb0edd5b1e1bab0"}	2026-12-08 15:14:37
wUH4RNsiV47rwZkmxJjSg7t0OPuBQ1fc	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-08T10:14:36.577Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"user":{"id":"10000000-0000-0000-0000-000000000001","name":"Aga Khan University Hospital Emergency","email":"emergency@akuh.edu.pk","role":"hospital","status":"active","hospital":{"hospital_name":"Aga Khan University Hospital","licence_no":"SHCC-HOSP-2023-0891","verification_status":"verified","trust_score":98,"city_id":1}},"csrfToken":"68b951f5ef3c6e6c68ea31ff25d896598fd4a048283fdf6909f6b691ed863a3d"}	2026-12-08 15:14:37
ZTqB1MXQ5FAZtjSuytS4lQgjx-v4Qizm	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-08T15:02:27.492Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"user":{"id":"20000000-0000-0000-0000-000000000010","name":"Hira Noor","email":"hira.a_pos@gmail.com","role":"donor","status":"active"},"csrfToken":"5a804d0d543783d30f5d121547b9d8b8493bcf4cd0e96d4beb50a311c7941d22"}	2026-12-08 20:02:28
m3aSOw-0he0iRtNPlgQQ6vKwKaP4M8sl	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-08T15:02:27.452Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"user":{"id":"10000000-0000-0000-0000-000000000005","name":"Sandeman Provincial Hospital Quetta","email":"emergency@sandeman.gob.pk","role":"hospital","status":"pending"},"csrfToken":"36942e880b07733e767ce40b5a7f420a3d133287089b91a75b7832dbb901ea19"}	2026-12-08 20:02:28
SVX2BwH233tVi1ii_ThmX2L2g-Y960ew	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-08T15:02:27.839Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"user":{"id":"10000000-0000-0000-0000-000000000001","name":"Aga Khan University Hospital Emergency","email":"emergency@akuh.edu.pk","role":"hospital","status":"active","hospital":{"hospital_name":"Aga Khan University Hospital","licence_no":"SHCC-HOSP-2023-0891","verification_status":"verified","trust_score":98,"city_id":1}},"csrfToken":"4f3357738fe2e09badad60830547e3e0a4a3696d2bb6d9de9c183fe8037d3a64"}	2026-12-08 20:02:28
G6qdL7Vuqy6MWOmWhoCBwM8bY4danb_r	{"cookie":{"originalMaxAge":604799999,"expires":"2026-12-08T15:02:28.166Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"user":{"id":"10000000-0000-0000-0000-000000000002","name":"Shaukat Khanum Memorial Blood Bank","email":"bloodbank@skm.org.pk","role":"hospital","status":"active","hospital":{"hospital_name":"Shaukat Khanum Memorial Hospital","licence_no":"PHC-LHR-2022-1044","verification_status":"verified","trust_score":94,"city_id":2}},"csrfToken":"cec480d210c36eb5bf594545052aef968b252990a09e2ccd09d4a3462abe3858"}	2026-12-08 20:02:29
VDuUlJ_bcgp8ToOieuKYVb0QvofRH0vA	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-08T16:01:34.284Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"csrfToken":"6a1b4e8dfa831e9fdbaa5a4d5bfaf0bad42af0115d9eed68cff4c8dc1762ebe3"}	2026-12-08 21:01:46
dtpTnRlktSE0vyY6FRl4GKHBGWwTZkXR	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-08T15:02:31.209Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"user":{"id":"10000000-0000-0000-0000-000000000001","name":"Aga Khan University Hospital Emergency","email":"emergency@akuh.edu.pk","role":"hospital","status":"active"},"csrfToken":"cd0f7df5e5d7110db0f2f6c2e28704fcf5eeeeb051f8e4319c343737ef08ff08"}	2026-12-08 20:02:32
erzn5cxFxuOWKJ2I5FQD5om66yO86NfY	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-08T15:02:31.171Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"user":{"id":"20000000-0000-0000-0000-000000000010","name":"Hira Noor","email":"hira.a_pos@gmail.com","role":"donor","status":"active"},"csrfToken":"9f2803d77226cb8c5f2b74d5562c316e34ea5fa9a6f724741cd2bb0b8cfcb057"}	2026-12-08 20:02:32
LX7xV6hoD5TrUG6WP7YAqYr7vFW1DwYM	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-08T15:05:09.814Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"user":{"id":"20000000-0000-0000-0000-000000000010","name":"Hira Noor","email":"hira.a_pos@gmail.com","role":"donor","status":"active"},"csrfToken":"464ced9dcd19bac4326d1c384544c19c5336084e4f978f9ee8a2203a23eb72d6"}	2026-12-08 20:05:10
gATRwdInkljEVitRqrvIRENzyzqahiWe	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-08T15:02:31.568Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"user":{"id":"20000000-0000-0000-0000-000000000001","name":"Zainab Bibi","email":"zainab.o_neg@gmail.com","role":"donor","status":"active"},"csrfToken":"378ce30d5acca943b3521f41e675bba573621c5d5c97516f5b2ceab2cdf28b23"}	2026-12-08 20:02:32
-rHhWCfHfqE7p3zUeFdexuunVr5Jy0k7	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-08T15:02:31.605Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"user":{"id":"20000000-0000-0000-0000-000000000001","name":"Zainab Bibi","email":"zainab.o_neg@gmail.com","role":"donor","status":"active"},"csrfToken":"ae9a3dd4a44b044636232b6ff437df4fdda804575d9ae97c9e08ce39b506a364"}	2026-12-08 20:02:32
b3MdAR0NMGfOvov_6cKTu9_QHDM5rA6I	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-08T16:01:51.856Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"csrfToken":"07d66c0bcad0eb5a753e5c1cb113c66465fb845ce295f87462a8b85f12a686cb"}	2026-12-08 21:02:01
prS_-j_B7OZh_qRJoMp7fjWQg5UrcQ88	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-08T15:02:33.904Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"user":{"id":"00000000-0000-0000-0000-000000000001","name":"DonorNexa Chief Admin","email":"admin@donornexa.pk","role":"admin","status":"active"},"csrfToken":"24fe91364f1d5393c9bc7c0c6416e431cee7905446dacd973627f4054c036085"}	2026-12-08 20:02:35
QSeqocv7GoSxri_suj3QRiFoB_C1ASJc	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-08T15:06:22.303Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"user":{"id":"10000000-0000-0000-0000-000000000002","name":"Shaukat Khanum Memorial Blood Bank","email":"bloodbank@skm.org.pk","role":"hospital","status":"active","hospital":{"hospital_name":"Shaukat Khanum Memorial Hospital","licence_no":"PHC-LHR-2022-1044","verification_status":"verified","trust_score":94,"city_id":2}},"csrfToken":"a35cd685cb7ff293cb4548a2dfc6217eb300de3a9c21912cf3bb3b86ef883032"}	2026-12-08 20:06:23
8fGRIiQiv80ITQ0MXMg-iLNw3RVAAhkP	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-08T15:06:21.733Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"user":{"id":"10000000-0000-0000-0000-000000000005","name":"Sandeman Provincial Hospital Quetta","email":"emergency@sandeman.gob.pk","role":"hospital","status":"pending"},"csrfToken":"d00bc2ea59fa0da6bafb66426f76e06272ffdedb398d1d0ec8954a938fa050b9"}	2026-12-08 20:06:22
dM9A0g2627Yt-_J0cHRyRc14Gq05rlwt	{"cookie":{"originalMaxAge":604799999,"expires":"2026-12-08T15:06:22.035Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"user":{"id":"10000000-0000-0000-0000-000000000001","name":"Aga Khan University Hospital Emergency","email":"emergency@akuh.edu.pk","role":"hospital","status":"active","hospital":{"hospital_name":"Aga Khan University Hospital","licence_no":"SHCC-HOSP-2023-0891","verification_status":"verified","trust_score":98,"city_id":1}},"csrfToken":"c5f281692ac8a2ca8a317c7957f834935fbcba9097f18081d2ab03a22a98654f"}	2026-12-08 20:06:23
lF9US3HVscj5jsRsNRrNEDPXr4R8xSTJ	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-08T15:06:21.773Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"user":{"id":"20000000-0000-0000-0000-000000000010","name":"Hira Noor","email":"hira.a_pos@gmail.com","role":"donor","status":"active"},"csrfToken":"7cda7535f8126fe8f77a35b5a1e7f4a86c80484a7ff60b4036fcbc00bd57ebcc"}	2026-12-08 20:06:23
SfM0o8w2GOLf9tRjo4npN9ThYg_8ZOWy	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-08T15:02:41.018Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"user":{"id":"20000000-0000-0000-0000-000000000010","name":"Hira Noor","email":"hira.a_pos@gmail.com","role":"donor","status":"active"},"csrfToken":"00159d7ebc23550fcc4cf7544d40bc19f11c61070f83f7a40ece309ddcb6447f"}	2026-12-08 20:02:42
5zXfuqUEzNcqrRB11f6F5FP-IcG_toeX	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-08T15:06:24.583Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"csrfToken":"4f6c975c21ddbd3f150624e9405a426623a12e64d2fdb345c723b57accea03fb"}	2026-12-08 20:06:25
aKym1nxb4MKlqoszqW9mdf_M7MbgqmhT	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-08T15:06:24.468Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"user":{"id":"00000000-0000-0000-0000-000000000001","name":"DonorNexa Chief Admin","email":"admin@donornexa.pk","role":"admin","status":"active"},"csrfToken":"bfd7dd279b5dd42d21a57d785d10b8d820c59f141a412b109137950c423a0997"}	2026-12-08 20:06:25
zs0C3Ncb1OJol2cHQlpzm2zoAnzWre8j	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-08T15:06:24.946Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"user":{"id":"20000000-0000-0000-0000-000000000001","name":"Zainab Bibi","email":"zainab.o_neg@gmail.com","role":"donor","status":"active"},"csrfToken":"47968809e233b7db94b451d41dc57bb60e19fecb58eb1a1bded2f162f510bec4"}	2026-12-08 20:06:26
fxSg3D8j45UO6S3ZncjtGtylxkR7W8kn	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-08T15:06:24.519Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"user":{"id":"20000000-0000-0000-0000-000000000001","name":"Zainab Bibi","email":"zainab.o_neg@gmail.com","role":"donor","status":"active"},"csrfToken":"ca97eb5b5e6730c3fda0046f9356ccc56ff25db567309dd0b90107829a3e40fb"}	2026-12-08 20:06:25
_oLvP4tOglndQDMYCVDKi-SZRWVPGv1H	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-08T15:06:24.568Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"user":{"id":"10000000-0000-0000-0000-000000000001","name":"Aga Khan University Hospital Emergency","email":"emergency@akuh.edu.pk","role":"hospital","status":"active"},"csrfToken":"90c5c4ba670ea24ea3629b35293e26564d759cbb5852fd94c0bc7d88f560946b"}	2026-12-08 20:06:25
dSRzYz9moh12vLM5erKZX_2FmcHnc9n9	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-08T15:02:43.701Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"user":{"id":"10000000-0000-0000-0000-000000000002","name":"Shaukat Khanum Memorial Blood Bank","email":"bloodbank@skm.org.pk","role":"hospital","status":"active","hospital":{"hospital_name":"Shaukat Khanum Memorial Hospital","licence_no":"PHC-LHR-2022-1044","verification_status":"verified","trust_score":99,"city_id":2}},"csrfToken":"99886a44289a25d434b415a59514636073684064f842b14a3f144345b374d127"}	2026-12-08 20:02:44
Qx2nhefUAvZf9zl32zkWHZcButkfb-k8	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-08T15:02:43.392Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"user":{"id":"20000000-0000-0000-0000-000000000001","name":"Zainab Bibi","email":"zainab.o_neg@gmail.com","role":"donor","status":"active"},"csrfToken":"438962f0be0fb829b6f6d9aa3ed3a869698bd2cac46ff2a17b611ff510a69a52"}	2026-12-08 20:02:44
RMzbNF3UjlW4C_Wb9nXiSeXi6pva-AyW	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-08T15:02:43.662Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"user":{"id":"10000000-0000-0000-0000-000000000001","name":"Aga Khan University Hospital Emergency","email":"emergency@akuh.edu.pk","role":"hospital","status":"active","hospital":{"hospital_name":"Aga Khan University Hospital","licence_no":"SHCC-HOSP-2023-0891","verification_status":"verified","trust_score":98,"city_id":1}},"csrfToken":"f51fb4c2dd7546ef2e92f0ec07af6cd3673c45419a9f09d3c027f11f05c579eb"}	2026-12-08 20:02:44
N6h2Jx1jzV7m1WOQRo2UPslWHtB7wAOQ	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-08T15:06:27.357Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"user":{"id":"10000000-0000-0000-0000-000000000001","name":"Aga Khan University Hospital Emergency","email":"emergency@akuh.edu.pk","role":"hospital","status":"active","hospital":{"hospital_name":"Aga Khan University Hospital","licence_no":"SHCC-HOSP-2023-0891","verification_status":"verified","trust_score":98,"city_id":1}},"csrfToken":"fb7bfea25a5a3cd75fb78fc335c8d29fccb7040567551613c0f7e91de32efeb4"}	2026-12-08 20:06:28
as44sW2mf6LaL8-nJYL6rz_PWpRSbn6l	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-08T15:06:27.166Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"user":{"id":"20000000-0000-0000-0000-000000000005","name":"Ali Raza Shah","email":"ali.o_pos@gmail.com","role":"donor","status":"active"},"csrfToken":"73b3caea779ffc93e31228117b4011987b1c15187bde3c1e14064384f1229649"}	2026-12-08 20:06:28
eVgTbpwEThw0mGnSgYYeeLnCweSx8LKe	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-08T15:06:27.389Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"user":{"id":"10000000-0000-0000-0000-000000000002","name":"Shaukat Khanum Memorial Blood Bank","email":"bloodbank@skm.org.pk","role":"hospital","status":"active","hospital":{"hospital_name":"Shaukat Khanum Memorial Hospital","licence_no":"PHC-LHR-2022-1044","verification_status":"verified","trust_score":99,"city_id":2}},"csrfToken":"1ed99f45838651e72174bc91de1da97dffa54cbd34979f642874caa8a390a131"}	2026-12-08 20:06:28
fb74cC4DBdf6xxT4CCelkchBPMxhHIaa	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-08T15:06:27.136Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"user":{"id":"20000000-0000-0000-0000-000000000001","name":"Zainab Bibi","email":"zainab.o_neg@gmail.com","role":"donor","status":"active"},"csrfToken":"9da33c26384cc704544ab0678728a7174e27079d6c4be8816681f53b8a144baa"}	2026-12-08 20:06:28
WSN8xzC3NBdGyxK0fJ4qvaE2kCe--KbF	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-08T15:40:22.851Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"csrfToken":"af2ea422a93133b38f709dfa69de98f4d2cb9f00032d3b2e299a07da6e05dc9b"}	2026-12-08 20:40:23
toDtkETw6jd_zWnXZnX8NK7guEScCADr	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-08T15:02:47.257Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"user":{"id":"20000000-0000-0000-0000-000000000001","name":"Zainab Bibi","email":"zainab.o_neg@gmail.com","role":"donor","status":"active"},"csrfToken":"942b6c03c424679494704d7d83fd950b1690ac51a17f424f20120ef1da45be6e"}	2026-12-08 20:02:48
uohVQ53mRoq96e67VPqX7ml5Cx8TCMkb	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-08T15:02:47.283Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"user":{"id":"10000000-0000-0000-0000-000000000001","name":"Aga Khan University Hospital Emergency","email":"emergency@akuh.edu.pk","role":"hospital","status":"active","hospital":{"hospital_name":"Aga Khan University Hospital","licence_no":"SHCC-HOSP-2023-0891","verification_status":"verified","trust_score":98,"city_id":1}},"csrfToken":"261e97917f9ce6856a7a24cae466b30f43ddf9f6cd2a6ea3371a99654a76fb34"}	2026-12-08 20:02:48
8MAurJfY9-B9z4ZY9ssmTA-pYz74Ipv3	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-08T15:02:49.835Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"csrfToken":"d9fcb38b9602cac4f4ecf8aa1321283da381cabf541bb43657e733bb4e86f17c"}	2026-12-08 20:02:50
o2_5f-f_MhA6mZTVVIxsB2yBdlhyKFIY	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-08T15:02:50.135Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"user":{"id":"20000000-0000-0000-0000-000000000001","name":"Zainab Bibi","email":"zainab.o_neg@gmail.com","role":"donor","status":"active"},"csrfToken":"0f2109196e58abdfd3004dc92b23ef5d2206d15969804868050ce2c75fa6b3e0"}	2026-12-08 20:02:51
-yRQg7cRKRr7vzLfRWm6Na4T2ZCnicUd	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-08T15:02:49.738Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"user":{"id":"00000000-0000-0000-0000-000000000001","name":"DonorNexa Chief Admin","email":"admin@donornexa.pk","role":"admin","status":"active"},"csrfToken":"67f80a6e767161834b8687ae195552b69d51d5c041f8b6229ad517c6c917fbec"}	2026-12-08 20:02:50
WsuSxzksQiDCA8QjIY_xnx4QinUobvGm	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-08T15:02:49.789Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"user":{"id":"20000000-0000-0000-0000-000000000001","name":"Zainab Bibi","email":"zainab.o_neg@gmail.com","role":"donor","status":"active"},"csrfToken":"90c07e33799b23813dbaa41614352a67ca5894ae88cce19e1389e24c7553bf2c"}	2026-12-08 20:02:51
94e-tlJTOWE3L_DubMU1CgIPlnL3hu9G	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-08T15:02:49.823Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"user":{"id":"10000000-0000-0000-0000-000000000001","name":"Aga Khan University Hospital Emergency","email":"emergency@akuh.edu.pk","role":"hospital","status":"active"},"csrfToken":"e5df90253fe01fac48557e5d572e782d4b0064d34142a248c22eea37a54d15d3"}	2026-12-08 20:02:51
RMNFkM1q_VIMtf1RFzXQYO2OySfSM9RR	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-08T15:05:04.294Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"user":{"id":"10000000-0000-0000-0000-000000000001","name":"Aga Khan University Hospital Emergency","email":"emergency@akuh.edu.pk","role":"hospital","status":"active"},"csrfToken":"12f09808fb6e7c6c0f8c3bcda648fa83ca6bcee8a88fa84aa2f55184720cd2fc"}	2026-12-08 20:05:05
J3CpsH2id3r2qQHqIkESAOFWJQDuf-sS	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-08T15:05:04.631Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"user":{"id":"20000000-0000-0000-0000-000000000001","name":"Zainab Bibi","email":"zainab.o_neg@gmail.com","role":"donor","status":"active"},"csrfToken":"1967792e360370061558ffd83194ca89eb4b0832ae1bbc1241fa420976ddd3c3"}	2026-12-08 20:05:05
rng5efNXI2Hh_FYlDKUncP4otYgv7Qs1	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-08T15:05:04.670Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"user":{"id":"20000000-0000-0000-0000-000000000001","name":"Zainab Bibi","email":"zainab.o_neg@gmail.com","role":"donor","status":"active"},"csrfToken":"ee495a43e4d93729f55083421e073f9725dad8c0c8ba20720f246de1878077e8"}	2026-12-08 20:05:05
GbyFlfdMCcPMUyvMEC2Xz557zxmIb8AW	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-08T15:05:04.263Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"user":{"id":"20000000-0000-0000-0000-000000000010","name":"Hira Noor","email":"hira.a_pos@gmail.com","role":"donor","status":"active"},"csrfToken":"b00b52b36251dbb3d4637bc578c8e1ad2ceb3d4c112a20a96671dee84acdf1ee"}	2026-12-08 20:05:05
OjQwYnoRZiiN9yYY0HaPojV8JyBg8PdU	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-08T15:05:06.622Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"user":{"id":"00000000-0000-0000-0000-000000000001","name":"DonorNexa Chief Admin","email":"admin@donornexa.pk","role":"admin","status":"active"},"csrfToken":"87e5267b9b894f718542c471ab56769b720a21fa58a231805b38a70013839244"}	2026-12-08 20:05:08
5b49EA_0qCPHgwYCHk0VRpJNzTi5tWoV	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-08T15:44:59.621Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"user":{"id":"a7087552-7194-4f61-bc5a-dd3a6ef6ac1e","name":"DR.Tariq","email":"muhammadacharzardari12@gmail.com","role":"hospital","status":"pending"},"csrfToken":"dd7441cb73a9614dadc34b9f4ddddd20fcfe818d27a27d56d5f9cf1cc3aa4eba"}	2026-12-08 20:48:58
gEOB_t_2dZY8Ke1Kt2-VPzeTq1jv6Yxy	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-08T15:05:16.007Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"user":{"id":"10000000-0000-0000-0000-000000000001","name":"Aga Khan University Hospital Emergency","email":"emergency@akuh.edu.pk","role":"hospital","status":"active","hospital":{"hospital_name":"Aga Khan University Hospital","licence_no":"SHCC-HOSP-2023-0891","verification_status":"verified","trust_score":98,"city_id":1}},"csrfToken":"56062adef788f9565f6e96bbbf165bfcd5184ad3df30a09b1010d6ef5c282a4a"}	2026-12-08 20:05:17
QaYnZDrbFR8pxKh3ux9hZfB8C41INPhx	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-08T15:05:18.631Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"user":{"id":"20000000-0000-0000-0000-000000000001","name":"Zainab Bibi","email":"zainab.o_neg@gmail.com","role":"donor","status":"active"},"csrfToken":"b2cd6ee9154987f44b45841a8f9c67ad8aa382dd51e36425b99e48d11fb4b5af"}	2026-12-08 20:05:19
kD3Hj8U6qUgXHGBOVXrX0uAX2Ey6s4qw	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-08T15:05:15.680Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"user":{"id":"10000000-0000-0000-0000-000000000005","name":"Sandeman Provincial Hospital Quetta","email":"emergency@sandeman.gob.pk","role":"hospital","status":"pending"},"csrfToken":"9a05dbce85f077c2f5212a3587e95444ef8ba5d25aaab6cbd04631e2687b33be"}	2026-12-08 20:05:16
CNt1Sh9zwktyAnO1_qG_WwF_a_QHYRAw	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-08T15:05:15.718Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"user":{"id":"20000000-0000-0000-0000-000000000010","name":"Hira Noor","email":"hira.a_pos@gmail.com","role":"donor","status":"active"},"csrfToken":"6ca410499b88f6df1297626f6d1b7a9798656ed3d798783ae114d5c3d3cebb0e"}	2026-12-08 20:05:17
AAnIrxMcb_GN21jswGql8_0dEMsHUXot	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-08T15:05:18.652Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"user":{"id":"10000000-0000-0000-0000-000000000001","name":"Aga Khan University Hospital Emergency","email":"emergency@akuh.edu.pk","role":"hospital","status":"active","hospital":{"hospital_name":"Aga Khan University Hospital","licence_no":"SHCC-HOSP-2023-0891","verification_status":"verified","trust_score":98,"city_id":1}},"csrfToken":"8b745bd9f0ab6a184675f15236f1347999d9a06185fd611ec3a74d63185ad786"}	2026-12-08 20:05:19
gqOFM3f5v095ym5yiVaL_8GpB62X6az-	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-08T15:05:16.265Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"user":{"id":"10000000-0000-0000-0000-000000000002","name":"Shaukat Khanum Memorial Blood Bank","email":"bloodbank@skm.org.pk","role":"hospital","status":"active","hospital":{"hospital_name":"Shaukat Khanum Memorial Hospital","licence_no":"PHC-LHR-2022-1044","verification_status":"verified","trust_score":94,"city_id":2}},"csrfToken":"81cde3558444f06bef1fc94e779a49e594228b194d0835c813275f5822e4e7c0"}	2026-12-08 20:05:17
Hi7HGoQwnYLvgukTJvqxaHoKIXZ-j4dP	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-08T15:05:21.002Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"user":{"id":"20000000-0000-0000-0000-000000000001","name":"Zainab Bibi","email":"zainab.o_neg@gmail.com","role":"donor","status":"active"},"csrfToken":"78c9570b53529e08a709633a309796a87e25192e26c3bc594b4633a7e36d3de9"}	2026-12-08 20:05:22
MNwkegUqPMZgY3z3AiAuE_8-Yfdy3cJU	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-08T15:05:20.753Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"csrfToken":"f539c1dcae76777d8305bab529584894d33532023a0de018e880aedce053deb7"}	2026-12-08 20:05:21
e2mEjUoSxXc-4igCMlSeIq4hF1TK_CzM	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-08T15:05:20.711Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"user":{"id":"20000000-0000-0000-0000-000000000001","name":"Zainab Bibi","email":"zainab.o_neg@gmail.com","role":"donor","status":"active"},"csrfToken":"92f5ca44c1eae0e732f061f7b19a8bf24bdb879449dc207b86a46e519e48a1f0"}	2026-12-08 20:05:21
IwR8cMqYofXD6Culf32QFnbYJbNkXKWH	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-08T15:05:20.661Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"user":{"id":"00000000-0000-0000-0000-000000000001","name":"DonorNexa Chief Admin","email":"admin@donornexa.pk","role":"admin","status":"active"},"csrfToken":"c2a8225f3cc9062f0992ac34a9c18b44b8d9fe7748a88bd1854cc03cab64c472"}	2026-12-08 20:05:21
emrwzMRwNrxDmbztBrz6DUnLOt70GIc1	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-08T15:05:20.741Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"user":{"id":"10000000-0000-0000-0000-000000000001","name":"Aga Khan University Hospital Emergency","email":"emergency@akuh.edu.pk","role":"hospital","status":"active"},"csrfToken":"4bf96ed426139a6b65c290def51c2f1aacf3cdb1ed317809379ba77de816760e"}	2026-12-08 20:05:21
4dFjz9IZSi9m9qbWm1250SAwg_fTYNAX	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-08T15:05:23.147Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"user":{"id":"20000000-0000-0000-0000-000000000001","name":"Zainab Bibi","email":"zainab.o_neg@gmail.com","role":"donor","status":"active"},"csrfToken":"1f8c78cdb5d9374c03d7101429403643dd2224a412571cf368c182e99337dc9e"}	2026-12-08 20:05:24
Y34I5jB5glbJckFNbak0kUiPrOZI8wsQ	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-08T15:05:23.175Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"user":{"id":"20000000-0000-0000-0000-000000000005","name":"Ali Raza Shah","email":"ali.o_pos@gmail.com","role":"donor","status":"active"},"csrfToken":"1a8e4d0716a636d085d1673fb05114c772aab884b85a204f6f2b0c216629c2b9"}	2026-12-08 20:05:24
3CA6rv9xl9T_o2JzSTlIHNzD1Z5Zyn4l	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-08T15:05:23.530Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"user":{"id":"10000000-0000-0000-0000-000000000002","name":"Shaukat Khanum Memorial Blood Bank","email":"bloodbank@skm.org.pk","role":"hospital","status":"active","hospital":{"hospital_name":"Shaukat Khanum Memorial Hospital","licence_no":"PHC-LHR-2022-1044","verification_status":"verified","trust_score":99,"city_id":2}},"csrfToken":"2c9ba6948d0ce190cb9935461dbf46ac2a8174dc95353211828c557d16330464"}	2026-12-08 20:05:24
STfR6OTiD91AUM3j6DuF6tEnegAomvxl	{"cookie":{"originalMaxAge":604800000,"expires":"2026-12-08T15:05:23.495Z","secure":false,"httpOnly":true,"path":"/","sameSite":"lax"},"user":{"id":"10000000-0000-0000-0000-000000000001","name":"Aga Khan University Hospital Emergency","email":"emergency@akuh.edu.pk","role":"hospital","status":"active","hospital":{"hospital_name":"Aga Khan University Hospital","licence_no":"SHCC-HOSP-2023-0891","verification_status":"verified","trust_score":98,"city_id":1}},"csrfToken":"f87406f9f33b005a015d8ca76e1e0c9301cb812ae8ac71916e79ad4895b80faf"}	2026-12-08 20:05:24
\.


--
-- Data for Name: settings; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.settings (key, value) FROM stdin;
cool_down_days	90
top_n	5
max_broadcast_radius_km	25
urgent_expiry_hours	6
critical_expiry_hours	2
platform_phone	+92-21-111-366-676
emergency_hotline	1122
critical_top_n	10
match_weight_exact_group	40
match_weight_same_city	25
match_weight_nearby_city	10
match_weight_recency	20
match_weight_response_rate	15
match_penalty_recent_notification_24h	15
match_penalty_recent_decline	10
critical_match_response_window_minutes	30
match_response_window_minutes	120
\.


--
-- Data for Name: users; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.users (id, name, email, password_hash, role, status, created_at) FROM stdin;
00000000-0000-0000-0000-000000000001	DonorNexa Chief Admin	admin@donornexa.pk	$2a$06$w8jeRNc1Tjosk35R/0IgI./FkqneWqHDa89y1e2kZFKuBH14hDat.	admin	active	2026-01-01 00:00:00+05
10000000-0000-0000-0000-000000000001	Aga Khan University Hospital Emergency	emergency@akuh.edu.pk	$2a$06$sBHgZkqpsEh1CLdlKjHGhueF14XDhA0/0EiCfbVo74K0bs41VaVhy	hospital	active	2026-01-10 10:00:00+05
10000000-0000-0000-0000-000000000002	Shaukat Khanum Memorial Blood Bank	bloodbank@skm.org.pk	$2a$06$4v1GKCh.RnvCy5lVVOGPH.8Hzj9RI3coGQZF3/i/Py8vDIrvlqhL6	hospital	active	2026-01-12 11:30:00+05
10000000-0000-0000-0000-000000000003	PIMS Trauma Centre Islamabad	blood@pims.gov.pk	$2a$06$TibfA73xp/0BQmsNPyoFLewBpu31tOMjra1G4iFLv08qSChrZ2Olm	hospital	active	2026-01-15 09:15:00+05
10000000-0000-0000-0000-000000000004	Lady Reading Hospital Peshawar Blood Unit	trauma@lrh.edu.pk	$2a$06$zepevT4BVJBJFAOZEHoyiuCKyhQfXCTxIlzYwhR.tcgYYz3UeK9qK	hospital	active	2026-01-20 14:00:00+05
20000000-0000-0000-0000-000000000001	Zainab Bibi	zainab.o_neg@gmail.com	$2a$06$r9OSSgfpdk.hXJUL/wjH8uOibmk9seLqWSbNXE4v8uDIw9f1ZPsMm	donor	active	2026-02-01 10:00:00+05
20000000-0000-0000-0000-000000000002	Hamza Tariq	hamza.o_neg@gmail.com	$2a$06$VSm32bKDfGxKTh.V/RfRxOnvyC5QE/jLMEXPVEtlUdpiYYXZGHSIK	donor	active	2026-02-02 11:00:00+05
20000000-0000-0000-0000-000000000003	Bilal Ahmed Khan	bilal.o_neg@gmail.com	$2a$06$A0W3IHv39i4zG1wF24kmM.314iJMozir65orAL30cr2kd3FRo5uOC	donor	active	2026-02-03 12:00:00+05
20000000-0000-0000-0000-000000000004	Maryam Saeed	maryam.o_neg@gmail.com	$2a$06$LLpKfcpqDZ7YVPgzmgym1.BJMDzXBdjoLfMOvM41aayCkIpThqpwO	donor	active	2026-02-04 13:00:00+05
20000000-0000-0000-0000-000000000006	Fatima Zahra	fatima.o_pos@gmail.com	$2a$06$to9MYRho.fINUioT8gX0guX/OdnXEAwbwgoG1bIXsnCWL7VEmzpo.	donor	active	2026-02-06 11:00:00+05
20000000-0000-0000-0000-000000000007	Usman Ghani	usman.o_pos@gmail.com	$2a$06$Ssde5.xDHOAEQS1MZ00sUOoHEIaIYb2buSTpz6Ub31rmlB/MTwSuK	donor	active	2026-02-07 12:00:00+05
20000000-0000-0000-0000-000000000008	Ayesha Malik	ayesha.o_pos@gmail.com	$2a$06$eUgjlggyHyv0BjPJUU3XO.1vqpvFZNcyRJx.rGZlPDK.jNKLpSGN2	donor	active	2026-02-08 13:00:00+05
20000000-0000-0000-0000-000000000009	Muhammad Saad	saad.a_pos@gmail.com	$2a$06$U6EMij1w7Ikl7Xj0YfYsQOie4uAGT8.lnY4COaHYpY0hQC9ZUMXe.	donor	active	2026-02-09 10:00:00+05
20000000-0000-0000-0000-000000000011	Tariq Mehmood	tariq.a_pos@gmail.com	$2a$06$E5me/MqmhEmk42vlNuRJ7.vEQgNEMwRdP1Uv67H498Kr48KBg8DsK	donor	active	2026-02-11 12:00:00+05
20000000-0000-0000-0000-000000000012	Sana Hashmi	sana.a_pos@gmail.com	$2a$06$.ZpT.dFIW7QOZ3t8JUJSU.DmQcnK3zF6m28PtE8daIktbNI5cDuxC	donor	active	2026-02-12 13:00:00+05
20000000-0000-0000-0000-000000000013	Farhan Qureshi	farhan.a_neg@gmail.com	$2a$06$YZ9gjqTPzh08fyWgEM0YIOnF39aNCQuDuong/maGTJIPB9xIQaE5a	donor	active	2026-02-13 10:00:00+05
20000000-0000-0000-0000-000000000014	Nida Parveen	nida.a_neg@gmail.com	$2a$06$.qyfWjQmR7gF.PhpmnFPHu84uOv3V1Cph6i2gRK/2wTQBQz27af/C	donor	active	2026-02-14 11:00:00+05
20000000-0000-0000-0000-000000000015	Kashif Abbasi	kashif.a_neg@gmail.com	$2a$06$FWqefMOiEcNc52bOag0s8e7XREKcgCEltEVrBW57G0Zb.m8ZaPVT.	donor	active	2026-02-15 12:00:00+05
20000000-0000-0000-0000-000000000016	Rabia Siddiqui	rabia.a_neg@gmail.com	$2a$06$67CLNtNmixsKe8aDVfnVyeT5capEJ0Yfa6KL8RyMyFOLgs/L.H8c6	donor	active	2026-02-16 13:00:00+05
20000000-0000-0000-0000-000000000017	Omer Farooq	omer.b_pos@gmail.com	$2a$06$oExNXUnp5vaOZWYP5Cg5L.RtpoRMMYrflE.HJZl3tYnVBG1Gn2hbS	donor	active	2026-02-17 10:00:00+05
20000000-0000-0000-0000-000000000018	Mahnoor Aslam	mahnoor.b_pos@gmail.com	$2a$06$GBzGvFR4rsBa2Ky6tmepjeYLMcvau6kEmy3AzLd7d0dZ4gzmKXgva	donor	active	2026-02-18 11:00:00+05
20000000-0000-0000-0000-000000000019	Zubair Chaudhry	zubair.b_pos@gmail.com	$2a$06$91B7pOzorZ5TGsqh1ERMFOOD6N27HUtI9tqY4VwZHaAsJVJABxQNK	donor	active	2026-02-19 12:00:00+05
20000000-0000-0000-0000-000000000020	Khadija Rehman	khadija.b_pos@gmail.com	$2a$06$V9SC3kiQI4DOjcN6qEV9kuZhFACZPPB3mdM4wU9m3yqcARix32WrK	donor	active	2026-02-20 13:00:00+05
20000000-0000-0000-0000-000000000021	Shahid Afridi Khan	shahid.b_neg@gmail.com	$2a$06$2kYGNceRjYjZKiBGxnlRH.zAQE80SqjShOSOy9/5C2Ff0hOqMOdMK	donor	active	2026-02-21 10:00:00+05
20000000-0000-0000-0000-000000000022	Bushra Bibi	bushra.b_neg@gmail.com	$2a$06$vg.N.UmiRLJ.UPBPWRuRCOUWLvhfvan2XheaqXXF5d8.1TfGN7zgu	donor	active	2026-02-22 11:00:00+05
20000000-0000-0000-0000-000000000023	Waqas Javed	waqas.b_neg@gmail.com	$2a$06$A2XAUTZ1bdOBZWtEZaMXgeorAsxHSoYrKbSEA4mqioyXHD7/ujdSG	donor	active	2026-02-23 12:00:00+05
20000000-0000-0000-0000-000000000024	Sadia Batool	sadia.b_neg@gmail.com	$2a$06$UtwprKbZ0wlCoslte88hqOY7RCmFECA6Pm0x5VYCbx0yoj4SKn0zK	donor	active	2026-02-24 13:00:00+05
20000000-0000-0000-0000-000000000025	Junaid Jamshaid	junaid.ab_pos@gmail.com	$2a$06$CqmLFnUtzL46fqaE19flieadkdiikNtRHfFLJ47Qs4.oj/xJUOwTG	donor	active	2026-02-25 10:00:00+05
20000000-0000-0000-0000-000000000026	Mehwish Hayat	mehwish.ab_pos@gmail.com	$2a$06$cHhXMeojllISPuhldQP.fOTEejxGTpTrZQem96BKC3zkQxAVbqM8G	donor	active	2026-02-26 11:00:00+05
20000000-0000-0000-0000-000000000027	Asim Munir	asim.ab_pos@gmail.com	$2a$06$nxFTbaOkv79iahEcgZ5qKeDzlv9V7VGZ6IPRP8YY3cTKIXnSUgmCe	donor	active	2026-02-27 12:00:00+05
20000000-0000-0000-0000-000000000028	Anum Fayyaz	anum.ab_pos@gmail.com	$2a$06$SYvYlFdIBlFnCnB9QJCBjuAF2ee/2VoLk0QPj3Ti49KT2amANjSRi	donor	active	2026-02-28 13:00:00+05
20000000-0000-0000-0000-000000000029	Salman Iqbal	salman.ab_neg@gmail.com	$2a$06$ES9R1cKHFJFMseusAeaIluxC.TkGgbq4jAw7pRXi0GWsKYg.RIZIm	donor	active	2026-03-01 10:00:00+05
20000000-0000-0000-0000-000000000030	Zara Noor Abbas	zara.ab_neg@gmail.com	$2a$06$6zzpdRkIaXMQ4FbQEkcgd.VE.lLa9WEWAOR2zQepQ0ZyMjiOCR8SS	donor	active	2026-03-02 11:00:00+05
20000000-0000-0000-0000-000000000031	Adeel Hussain	adeel.ab_neg@gmail.com	$2a$06$Y39x/hQEBJKKPy/8aumJVunYqlUdxeRozDz2kDsRpDAZ2/3KOtj4G	donor	blocked	2026-03-03 12:00:00+05
20000000-0000-0000-0000-000000000032	Iqra Aziz	iqra.ab_neg@gmail.com	$2a$06$Ho1MSxce.0.LIrS1uASEmOz5ltIimt4o3ZaAS7mqdqHo0GRGWMKh.	donor	active	2026-03-04 13:00:00+05
3375180a-e24d-4d3c-ad96-4cb1833bffe6	John	muhammadacharzardari20@gmail.com	$2b$12$0/IF/LRGHX1gL0zGbW3lyeMHM9jlTJIJBWqjYwpi3H1hkSXpfngFC	donor	active	2026-12-01 20:41:47.07672+05
20000000-0000-0000-0000-000000000010	Hira Noor	hira.a_pos@gmail.com	$2a$06$E3KUgReQm1e.42K4SjwzqOTGv1EmRelOmM55obM6iK8EsQn9Yy4WS	donor	active	2026-02-10 11:00:00+05
a7087552-7194-4f61-bc5a-dd3a6ef6ac1e	DR.Tariq	muhammadacharzardari12@gmail.com	$2b$12$/WXrRM0n4lA4KyKp/8cGC.qjwtexTtL5P.Q5nI0bwqpsvfXGUE9RG	hospital	pending	2026-12-01 20:44:50.486379+05
10000000-0000-0000-0000-000000000005	Sandeman Provincial Hospital Quetta	emergency@sandeman.gob.pk	$2a$06$xhAOhXHMu.wQFqUBjFVFAubUzAlbgWRif5EuIHSjZOCtlRXjfB8Qi	hospital	pending	2026-02-01 16:45:00+05
20000000-0000-0000-0000-000000000005	Ali Raza Shah	ali.o_pos@gmail.com	$2a$06$f.EqVk4ST0gwOuF6hQrV/Oc1chGvVX04vkheoQ1ZOLio9I1CM84hq	donor	active	2026-02-05 10:00:00+05
\.


--
-- Name: cities_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.cities_id_seq', 15, true);


--
-- Name: audit_logs audit_logs_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.audit_logs
    ADD CONSTRAINT audit_logs_pkey PRIMARY KEY (id);


--
-- Name: blood_compatibility blood_compatibility_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.blood_compatibility
    ADD CONSTRAINT blood_compatibility_pkey PRIMARY KEY (donor_group, recipient_group);


--
-- Name: blood_inventory blood_inventory_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.blood_inventory
    ADD CONSTRAINT blood_inventory_pkey PRIMARY KEY (hospital_id, blood_group);


--
-- Name: blood_requests blood_requests_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.blood_requests
    ADD CONSTRAINT blood_requests_pkey PRIMARY KEY (id);


--
-- Name: cities cities_city_name_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.cities
    ADD CONSTRAINT cities_city_name_key UNIQUE (city_name);


--
-- Name: cities cities_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.cities
    ADD CONSTRAINT cities_pkey PRIMARY KEY (id);


--
-- Name: donations donations_match_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.donations
    ADD CONSTRAINT donations_match_id_key UNIQUE (match_id);


--
-- Name: donations donations_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.donations
    ADD CONSTRAINT donations_pkey PRIMARY KEY (id);


--
-- Name: donors donors_cnic_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.donors
    ADD CONSTRAINT donors_cnic_key UNIQUE (cnic);


--
-- Name: donors donors_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.donors
    ADD CONSTRAINT donors_pkey PRIMARY KEY (user_id);


--
-- Name: hospitals hospitals_licence_no_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.hospitals
    ADD CONSTRAINT hospitals_licence_no_key UNIQUE (licence_no);


--
-- Name: hospitals hospitals_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.hospitals
    ADD CONSTRAINT hospitals_pkey PRIMARY KEY (user_id);


--
-- Name: notifications notifications_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.notifications
    ADD CONSTRAINT notifications_pkey PRIMARY KEY (id);


--
-- Name: remember_tokens remember_tokens_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.remember_tokens
    ADD CONSTRAINT remember_tokens_pkey PRIMARY KEY (id);


--
-- Name: request_matches request_matches_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.request_matches
    ADD CONSTRAINT request_matches_pkey PRIMARY KEY (id);


--
-- Name: session session_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.session
    ADD CONSTRAINT session_pkey PRIMARY KEY (sid);


--
-- Name: settings settings_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.settings
    ADD CONSTRAINT settings_pkey PRIMARY KEY (key);


--
-- Name: request_matches uq_request_donor; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.request_matches
    ADD CONSTRAINT uq_request_donor UNIQUE (request_id, donor_id);


--
-- Name: users users_email_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_email_key UNIQUE (email);


--
-- Name: users users_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_pkey PRIMARY KEY (id);


--
-- Name: IDX_session_expire; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_session_expire" ON public.session USING btree (expire);


--
-- Name: idx_audit_logs_created_at; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_audit_logs_created_at ON public.audit_logs USING btree (created_at DESC);


--
-- Name: idx_blood_requests_blood_group; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_blood_requests_blood_group ON public.blood_requests USING btree (blood_group);


--
-- Name: idx_blood_requests_required_by; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_blood_requests_required_by ON public.blood_requests USING btree (required_by);


--
-- Name: idx_blood_requests_status; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_blood_requests_status ON public.blood_requests USING btree (status);


--
-- Name: idx_donors_blood_group; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_donors_blood_group ON public.donors USING btree (blood_group);


--
-- Name: idx_donors_city_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_donors_city_id ON public.donors USING btree (city_id);


--
-- Name: idx_donors_matching; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_donors_matching ON public.donors USING btree (blood_group, city_id, is_available);


--
-- Name: idx_remember_tokens_user; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_remember_tokens_user ON public.remember_tokens USING btree (user_id);


--
-- Name: idx_session_expire; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_session_expire ON public.session USING btree (expire);


--
-- Name: idx_users_email; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_users_email ON public.users USING btree (email);


--
-- Name: blood_requests trg_audit_blood_request_status; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER trg_audit_blood_request_status AFTER UPDATE OF status ON public.blood_requests FOR EACH ROW EXECUTE FUNCTION public.fn_audit_blood_request_status_change();


--
-- Name: audit_logs trg_prevent_audit_log_mutation; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER trg_prevent_audit_log_mutation BEFORE DELETE OR UPDATE ON public.audit_logs FOR EACH ROW EXECUTE FUNCTION public.fn_prevent_audit_log_mutation();


--
-- Name: donations trg_update_last_donation; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER trg_update_last_donation AFTER INSERT ON public.donations FOR EACH ROW EXECUTE FUNCTION public.fn_update_donor_last_donation();


--
-- Name: audit_logs fk_audit_user; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.audit_logs
    ADD CONSTRAINT fk_audit_user FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: donations fk_donations_match; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.donations
    ADD CONSTRAINT fk_donations_match FOREIGN KEY (match_id) REFERENCES public.request_matches(id) ON DELETE RESTRICT;


--
-- Name: donations fk_donations_verifier; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.donations
    ADD CONSTRAINT fk_donations_verifier FOREIGN KEY (verified_by) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: donors fk_donors_city; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.donors
    ADD CONSTRAINT fk_donors_city FOREIGN KEY (city_id) REFERENCES public.cities(id) ON DELETE RESTRICT;


--
-- Name: donors fk_donors_user; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.donors
    ADD CONSTRAINT fk_donors_user FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: hospitals fk_hospitals_city; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.hospitals
    ADD CONSTRAINT fk_hospitals_city FOREIGN KEY (city_id) REFERENCES public.cities(id) ON DELETE RESTRICT;


--
-- Name: hospitals fk_hospitals_user; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.hospitals
    ADD CONSTRAINT fk_hospitals_user FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: blood_inventory fk_inventory_hospital; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.blood_inventory
    ADD CONSTRAINT fk_inventory_hospital FOREIGN KEY (hospital_id) REFERENCES public.hospitals(user_id) ON DELETE CASCADE;


--
-- Name: request_matches fk_matches_donor; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.request_matches
    ADD CONSTRAINT fk_matches_donor FOREIGN KEY (donor_id) REFERENCES public.donors(user_id) ON DELETE CASCADE;


--
-- Name: request_matches fk_matches_request; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.request_matches
    ADD CONSTRAINT fk_matches_request FOREIGN KEY (request_id) REFERENCES public.blood_requests(id) ON DELETE CASCADE;


--
-- Name: notifications fk_notifications_user; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.notifications
    ADD CONSTRAINT fk_notifications_user FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: blood_requests fk_requests_hospital; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.blood_requests
    ADD CONSTRAINT fk_requests_hospital FOREIGN KEY (hospital_id) REFERENCES public.hospitals(user_id) ON DELETE RESTRICT;


--
-- Name: remember_tokens remember_tokens_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.remember_tokens
    ADD CONSTRAINT remember_tokens_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- PostgreSQL database dump complete
--

\unrestrict wqvTwcKlbdPawCVh3znIeJ3b6SezKFV2gcOfhgSSnYcZV0wJW6x1HzQj0q41chr

