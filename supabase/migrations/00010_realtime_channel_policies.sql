create policy ff_realtime_select_own_channel on realtime.messages
for select to authenticated
using (realtime.topic() = 'ff-user-' || (select auth.uid())::text);
create policy ff_realtime_insert_own_channel on realtime.messages
for insert to authenticated
with check (realtime.topic() = 'ff-user-' || (select auth.uid())::text);