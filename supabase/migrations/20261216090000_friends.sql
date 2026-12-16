-- Private data. Only the single capability-checked RPC is exposed via PostgREST.
create schema ss9;
revoke all on schema ss9 from public, anon, authenticated;
set search_path = pg_catalog, ss9;

create table ss9.players (
 id uuid primary key default gen_random_uuid(), device bytea unique not null, recovery bytea unique not null,
 card jsonb not null, seen timestamptz, running boolean not null default false,
 total bigint not null default 0, stock int[] not null default '{2,2,2}',
 claimed date, receipt jsonb, check (0 <= all(stock))
);
create table ss9.passes (
 digest bytea primary key, owner_id uuid unique references players on delete cascade, expires timestamptz not null
);
create table ss9.links (
 a uuid references players on delete cascade, b uuid references players on delete cascade,
 baseline bigint not null, primary key(a,b), check(a<b)
);
-- Only aggregate scores and random deduplication IDs persist. Distances are in centimetres.
create table ss9.weeks (
 who uuid references players on delete cascade, monday date, cm bigint not null, primary key(who,monday)
);
create table ss9.events (who uuid references players on delete cascade, nonce uuid, primary key(who,nonce));
create table ss9.letters (
 id uuid primary key, sender uuid not null references players on delete cascade,
 recipient uuid not null references players on delete cascade,
 give int not null check(give between 1 and 3), want int not null check(want between 0 and 3),
 state text not null, sent timestamptz default now(), check(give<>want)
);
create table ss9.races (
 id uuid primary key default gen_random_uuid(), host uuid not null references players on delete cascade,
 guest uuid not null references players on delete cascade, created timestamptz default now(),
 starts timestamptz, state text default 'asked', x int default 0, y int default 0,
 dx boolean default false, dy boolean default false
);
revoke all on all tables in schema ss9 from public, anon, authenticated;
create function ss9.hash(v text) returns bytea language sql immutable strict set search_path=''
 as $$select sha256(convert_to(v,'UTF8'))$$;
create function ss9.pass(owner uuid) returns text language plpgsql set search_path=pg_catalog,ss9 as $$
declare code text := upper(left(replace(gen_random_uuid()::text,'-',''),16));
begin
 delete from passes where expires<now() or owner_id is not distinct from owner;
 insert into passes values (hash(code),owner,now()+case when owner is null then interval '30 days' else interval '48 hours' end);
 return code;
end$$;
create function ss9.snapshot(me uuid) returns jsonb language sql stable set search_path=pg_catalog,ss9 as $$
 with w as (select date_trunc('week',now() at time zone 'Europe/Berlin')::date as monday),
 friends as (select p.*,p.total+u.total-l.baseline as bridge from players u join links l on u.id in (l.a,l.b)
 join players p on p.id in (l.a,l.b) and p.id<>u.id where u.id=me)
 select jsonb_build_object('id',me,'now',floor(extract(epoch from clock_timestamp())*1000),
 'week',w.monday,'score',coalesce((select cm from weeks where who=me and monday=w.monday),0),
 'total',u.total,'stock',u.stock,'receipt',u.receipt,'claimed',coalesce(u.claimed=w.monday,false),
 'friends',coalesce((select jsonb_agg(jsonb_build_object('id',p.id,'card',p.card,
 'status',case when p.seen>now()-interval '45 seconds' then case when p.running then 'run' else 'here' end else 'away' end,
 'score',coalesce((select cm from weeks where who=p.id and monday=w.monday),0),'total',p.total,'bridge',p.bridge,
 'record',(select jsonb_build_array(count(*) filter(where d>0),count(*) filter(where d=0),count(*) filter(where d<0))
 from (select case when host=me then x-y else y-x end d from races where state='done'
 and me in(host,guest) and p.id in(host,guest)) r)) order by p.id) from friends p),'[]'),
 'mail',coalesce((select jsonb_agg(to_jsonb(t)) from (select id,sender,recipient,give,want,state from letters
 where me in(sender,recipient) order by (state='open') desc,sent desc limit 40)t),'[]'),
 'race',(select jsonb_build_object('id',id,'host',host,'guest',guest,'x',x,'y',y,'state',state,
 'starts',floor(extract(epoch from starts)*1000)) from races where me in(host,guest)
 and (state in('asked','live') or (state='done' and starts>now()-interval '90 seconds')) order by created desc limit 1))
 from players u cross join w where u.id=me
$$;

create function ss9.dispatch(token text,cmd text,args jsonb) returns jsonb
language plpgsql security definer set search_path=pg_catalog,ss9 as $$
declare
 me uuid; peer uuid; k uuid; rec text:=args->>'recovery'; card_in jsonb:=args->'card';
 passkey text:=args->>'code'; invite text; e jsonb; cm int; wk date;
 this_week date:=date_trunc('week',now() at time zone 'Europe/Berlin')::date;
 oldtotal bigint; n int; g int; h int; l letters%rowtype; r races%rowtype;
begin
 if token is null or token !~ '^[0-9a-f]{64}$' or args is null or jsonb_typeof(args)<>'object'
 or octet_length(args::text)>196608 then raise exception 'invalid'; end if;
 select id into me from players where device=hash(token);
 if me is null and cmd not in ('join','recover') then raise exception 'device'; end if;
 -- Small private groups. Serialize short mutations, including cross-account transfers.
 perform pg_advisory_xact_lock(917321521);
 select id into me from players where device=hash(token);
 if card_in is not null and (jsonb_typeof(card_in)<>'object' or
 card_in->>'format' is distinct from 'Schrittstadt-Freund-2' or card_in->'ghost' is distinct from 'null'::jsonb
 or not(card_in ?& string_to_array('format id player town region land people level plots tracks pets buddy dragon ghost style design',' '))
 or card_in - string_to_array('format id player town region land people level plots tracks pets buddy dragon ghost style design',' ') <> '{}'::jsonb
 or length(card_in->>'player') not between 1 and 24 or length(card_in->>'town') not between 1 and 24)
 then raise exception 'card'; end if;
 if me is null and cmd in ('join','recover') then
   if rec is null or rec !~ '^[0-9a-f]{64}$' or rec=token or card_in is null then raise exception 'invalid'; end if;
   if cmd='recover' then
     update players set device=hash(token),card=card_in,seen=null,running=false where recovery=hash(rec) returning id into me;
     if not found then raise exception 'key'; end if;
     delete from passes where owner_id=me;
     update races set state='cancel' where me in(host,guest) and state in ('asked','live');
   else
     insert into players(device,recovery,card) values(hash(token),hash(rec),card_in) returning id into me;
   end if;
 elsif me is null then raise exception 'device';
 elsif cmd in ('join','recover') then
   if not exists(select from players where id=me and recovery=hash(rec)) then raise exception 'device'; end if;
   return snapshot(me);
 end if;
 update races set state='cancel' where state='asked' and created < now()-interval '90 seconds'
 or state='live' and starts < now()-interval '80 seconds';
 if cmd in ('join','link') then
   delete from passes where digest=hash(passkey) and expires>now() returning owner_id into peer;
   if not found or peer=me or (peer is null and cmd='link') then raise exception 'code'; end if;
   if peer is not null then
     insert into links select least(me,peer),greatest(me,peer),sum(total) from players where id in(me,peer)
     on conflict do nothing;
   end if;
 elsif cmd='invite' then invite:=pass(me);
 elsif cmd='sync' then
   update players set card=coalesce(card_in,card),seen=case when args->>'visible'='true' then now() end,
   running=coalesce(args->>'visible'='true' and args->>'running'='true',false) where id=me;
   if args ? 'ack' then update players set receipt=null where id=me and receipt->>'id'=args->>'ack'; end if;
   for e in select value from jsonb_array_elements(args->'events') loop
     cm:=(e->>'cm')::int; wk:=(e->>'week')::date;
     if cm is null or cm not between 1 and 100000000 or wk is null or extract(isodow from wk)<>1 then raise exception 'event'; end if;
     insert into events values(me,(e->>'id')::uuid) on conflict do nothing;
     if found then
       select total into oldtotal from players where id=me;
       update players set total=total+cm where id=me;
       for n in (oldtotal/50000+1)..((oldtotal+cm)/50000) loop
         g:=1+(n-1)%3;
         update players set stock[g]=stock[g]+1 where id=me;
       end loop;
       if wk=this_week then
         insert into weeks values(me,this_week,cm) on conflict(who,monday) do update set cm=weeks.cm+excluded.cm;
       end if;
     end if;
   end loop;
   delete from weeks where weeks.monday < date_trunc('week',now() at time zone 'Europe/Berlin')::date;
   if args ? 'race' then
     select * into r from races where id=(args->>'race')::uuid and me in(host,guest) and state='live';
     if found and args->>'stop'='true' then update races set state='cancel' where id=r.id;
     elsif found and now()>=r.starts then
       cm:=(args->>'cm')::int;
       if cm is null or cm not between 0 and 100000 then raise exception 'distance'; end if;
       if r.host=me and not r.dx then
         update races set x=greatest(x,cm),dx=coalesce(args->>'done'='true' and now()>=starts+interval '60 seconds',false) where id=r.id;
       elsif r.guest=me and not r.dy then
         update races set y=greatest(y,cm),dy=coalesce(args->>'done'='true' and now()>=starts+interval '60 seconds',false) where id=r.id;
       end if;
       update races set state='done' where id=r.id and dx and dy;
     end if;
   end if;
 elsif cmd='claim' then
   if (select coalesce(sum(w.cm),0) from weeks w where w.monday=this_week and (who=me or exists
     (select from links where me in(a,b) and who in(a,b))))<2500000 then raise exception 'goal'; end if;
   update players set claimed=this_week,stock=array[stock[1]+1,stock[2]+1,stock[3]+1] where id=me and claimed is distinct from this_week;
 elsif cmd='take' then
   g:=(args->>'give')::int;
   update players set stock[g]=stock[g]-1,receipt=jsonb_build_object('id',gen_random_uuid(),'give',g)
   where id=me and receipt is null and stock[g]>0;
   if not found then raise exception 'stock'; end if;
 elsif cmd='reply' then
   select * into l from letters where id=(args->>'id')::uuid and state='open' and me in(sender,recipient);
   if not found then raise exception 'letter'; end if;
   if args->>'answer'='yes' and me=l.recipient then
     update players set stock[l.want]=stock[l.want]-1 where id=me and stock[l.want]>0;
     if not found then raise exception 'stock'; end if;
     update players set stock[l.give]=stock[l.give]+1 where id=me;
     update players set stock[l.want]=stock[l.want]+1 where id=l.sender;
     update letters set state='accepted' where id=l.id;
   elsif args->>'answer'='no' then
     update players set stock[l.give]=stock[l.give]+1 where id=l.sender;
     update letters set state='returned' where id=l.id;
   else raise exception 'letter'; end if;
 elsif cmd in ('send','challenge','unlink') then
   peer:=(args->>'peer')::uuid;
   if not exists(select from links where a=least(me,peer) and b=greatest(me,peer)) then raise exception 'friend'; end if;
   if cmd='unlink' then
     for l in select * from letters where me in(sender,recipient) and peer in(sender,recipient) and state='open' loop
       update players set stock[l.give]=stock[l.give]+1 where id=l.sender;
     end loop;
     delete from letters where me in(sender,recipient) and peer in(sender,recipient);
     delete from races where me in(host,guest) and peer in(host,guest);
     delete from links where a=least(me,peer) and b=greatest(me,peer);
   elsif cmd='send' then
     k:=(args->>'id')::uuid; g:=(args->>'give')::int; h:=(args->>'want')::int;
     if (select count(*) from letters where state='open' and (me in(sender,recipient) or peer in(sender,recipient)))>=20 then raise exception 'full'; end if;
     insert into letters(id,sender,recipient,give,want,state) values(k,me,peer,g,h,case when h=0 then 'gift' else 'open' end);
     update players set stock[g]=stock[g]-1 where id=me and stock[g]>0;
     if not found then raise exception 'stock'; end if;
     if h=0 then update players set stock[g]=stock[g]+1 where id=peer; end if;
   else
     if (select count(*) from players where id in(me,peer) and running and seen>now()-interval '45 seconds')<>2
       or exists(select from races where state in('asked','live') and (me in(host,guest) or peer in(host,guest))) then raise exception 'busy'; end if;
     insert into races(host,guest) values(me,peer);
   end if;
 elsif cmd in ('accept','cancel') then
   select * into r from races where id=(args->>'id')::uuid and me in(host,guest) and state in('asked','live');
   if not found then raise exception 'expired'; end if;
   if cmd='cancel' then update races set state='cancel' where id=r.id;
   elsif r.guest=me and r.state='asked' and (select count(*) from players where id in(r.host,r.guest) and running and seen>now()-interval '45 seconds')=2 then
     update races set state='live',starts=now()+interval '7 seconds' where id=r.id;
   else raise exception 'busy'; end if;
 elsif cmd='delete' then
   for l in select * from letters where recipient=me and state='open' loop
     update players set stock[l.give]=stock[l.give]+1 where id=l.sender;
   end loop;
   delete from players where id=me;
   return '{}'::jsonb;
 elsif cmd<>'recover' then raise exception 'command';
 end if;
 return snapshot(me)||jsonb_build_object('invite',invite);
end$$;
revoke all on all functions in schema ss9 from public, anon, authenticated;
grant usage on schema ss9 to anon;
grant execute on function ss9.dispatch(text,text,jsonb) to anon;
create function public.schrittstadt(token text,cmd text,args jsonb) returns jsonb
 language sql security invoker set search_path='' as $$select ss9.dispatch(token,cmd,args)$$;
revoke all on function public.schrittstadt(text,text,jsonb) from public, authenticated;
grant execute on function public.schrittstadt(text,text,jsonb) to anon;
reset search_path;
