// Samo za prazno, začasno lokalno gručo PostgreSQL. Potrebuje gonilnik pg.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { Client } = require('pg');
const port = Number(process.argv[2]);
assert(Number.isInteger(port) && port > 1024 && port !== 5432);
(async () => {
  let cs = [1, 2].map(() => new Client({ host: '127.0.0.1', port, user: 'postgres' }));
  await Promise.all(cs.map((c) => c.connect()));
  try {
    const db = { exec: (s) => cs[0].query(s) };
    assert.equal(
      (await db.exec("select count(*)::int as n from pg_roles where rolname not like 'pg_%'"))
        .rows[0].n,
      1,
    );
    await db.exec(
      `create role authenticated; create role anon; create role service_role; create schema auth; grant usage on schema auth to authenticated; create function auth.uid() returns uuid language sql as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$; create table auth.users(id uuid primary key,raw_user_meta_data jsonb);create schema storage;create table storage.buckets(id text,name text,public boolean,allowed_mime_types text[]);create table storage.objects(bucket_id text,name text);create publication supabase_realtime;`,
    );
    for (const f of [
      ...fs.readdirSync('supabase/migrations').map((x) => 'migrations/' + x),
      'a01_objekti.sql',
      'a02_test.sql',
      'a03_test.sql',
      'a04_test.sql',
      'a05_test.sql',
      'a07_test.sql',
    ]) {
      console.log(f);
      await db.exec(fs.readFileSync('supabase/' + f, 'utf8'));
    }
    await db.exec(
      fs.readFileSync('supabase/a07_test.sql', 'utf8').split('-- Pretekli')[0] +
        "insert into public.organizirani_termini(objekt_id,datum,trener_id,vrsta,zacetek,konec,ekskluzivno,stevilo_udelezencev) select id,current_date+3,'77000000-0000-0000-0000-000000000001','jahalna_sola','06:00','07:00',true,1 from public.objekti where oznaka='mala';commit",
    );
    const id = (await db.exec('select id from public.organizirani_termini')).rows[0].id;
    await Promise.all(
      cs.map((c, i) =>
        c.query(
          "set role authenticated;set request.jwt.claim.sub='77000000-0000-0000-0000-00000000000" +
            (i + 5) +
            "'",
        ),
      ),
    );
    const q = 'select public.sola_vpis(' + id + ",'prijava',null,null,null,false)";
    async function compete(first, second, code) {
      await cs[0].query('begin');
      await cs[0].query(first);
      const rival = cs[1].query(second).then(
        () => 'unexpected',
        (e) => e.code,
      );
      let waiting = false;
      for (let attempt = 0; attempt < 50 && !waiting; attempt++) {
        await new Promise((r) => setTimeout(r, 20));
        waiting = (
          await cs[0].query('select pg_backend_pid()=any(pg_blocking_pids($1)) as waiting', [
            cs[1].processID,
          ])
        ).rows[0].waiting;
      }
      assert(waiting, 'Druga povezava mora počakati na zaklep termina');
      await cs[0].query('commit');
      console.log('race', await rival);
      assert.equal(await rival, code);
    }
    await compete(q, q, 'P0707');
    await db.exec('reset role; reset request.jwt.claim.sub');
    await db.exec(fs.readFileSync('supabase/a08_test.sql', 'utf8'));
    for (const [i, c] of cs.entries()) {
      await c.query(
        "set role authenticated;set request.jwt.claim.sub='77000000-0000-0000-0000-00000000000" +
          (i + 1) +
          "'",
      );
    }
    const assign =
      "select public.sola_dodeli((select vpis from public.sola_seznam(current_date+3) limit 1),(select id from public.sola_konji() where ime='A07'),null)";
    await compete(assign, assign, '23P01');
  } finally {
    await Promise.all(cs.map((c) => c.end()));
  }
})();
