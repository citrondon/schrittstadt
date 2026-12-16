-- Only the owner executing the checked dispatch function needs row access.
-- Default-deny even if a future change accidentally grants table privileges.
alter table ss9.players enable row level security;
alter table ss9.passes enable row level security;
alter table ss9.links enable row level security;
alter table ss9.weeks enable row level security;
alter table ss9.events enable row level security;
alter table ss9.letters enable row level security;
alter table ss9.races enable row level security;

create index links_by_second on ss9.links(b);
create index received_mail on ss9.letters(recipient,sent desc);
create index sent_mail on ss9.letters(sender,sent desc);
create index hosted_races on ss9.races(host,created desc);
create index invited_races on ss9.races(guest,created desc);
