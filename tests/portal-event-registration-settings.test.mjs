import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {eventDb,register,eventId} from './helpers/event-portal-db.mjs';
test('main event registration settings preserve existing pages and synchronize updates',async()=>{
 const db=await eventDb();try{
  await db.exec("RESET ROLE; ALTER TABLE events ADD COLUMN start_date timestamptz DEFAULT now()+interval '1 day', ADD COLUMN end_date timestamptz DEFAULT now()+interval '2 days'");
  await db.exec(await readFile(new URL('../supabase/proposals/328_event_registration_settings.sql',import.meta.url),'utf8'));
  const row=(await db.query('SELECT registration_capacity,registration_open FROM events WHERE id=$1',[eventId])).rows[0];
  assert.equal(row.registration_capacity,1);assert.equal(row.registration_open,true);
  await db.query('UPDATE events SET registration_capacity=NULL, title=$2 WHERE id=$1',[eventId,'Updated event']);
  let page=(await db.query('SELECT title,capacity,state FROM public_event_pages WHERE event_id=$1',[eventId])).rows[0];
  assert.equal(page.capacity,null);assert.equal(page.title,'Updated event');
  assert.equal((await register(db,'outsider')).status,'registered');
  assert.equal((await register(db,'a')).status,'registered');
  await db.exec('RESET ROLE');
  await assert.rejects(db.query('UPDATE events SET registration_capacity=1 WHERE id=$1',[eventId]),/Capacity cannot be below confirmed registrations/);
  await db.query('UPDATE events SET registration_open=false WHERE id=$1',[eventId]);
  page=(await db.query('SELECT state FROM public_event_pages WHERE event_id=$1',[eventId])).rows[0];assert.equal(page.state,'closed');
 }finally{await db.close()}
});
