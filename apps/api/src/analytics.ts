import { holds } from "./pack-holds";
import { sql, refuse, requireUser, local, type C } from "./core";
import { model } from "./generation";
import { digest } from "./security";
import { policy } from "./policy";
export const cases = `SELECT r.id,'Question' kind,r.release resource,r.actor,r.reason,r.created,r.item+1 item,r.resolution,r.reviewer FROM reports r
UNION ALL SELECT id,kind,resource,actor,reason,created,NULL,NULL,NULL FROM flags`;
const reports = `SELECT f.id,f.kind,f.resource,f.item,f.actor reporter,f.reason,f.created,CASE WHEN resolution IS NOT NULL AND ifnull(t.status,'')!='Rejected' THEN 'Resolved' ELSE coalesce(t.status,'Open') END status,resolution, t.notes,coalesce(f.reviewer,t.reviewer) moderator,coalesce(t.updated,(SELECT at FROM audit WHERE action='report_closed' AND substr(detail,1,36)=f.id ORDER BY id DESC LIMIT 1)) updated,coalesce(t.version,0) version FROM (${cases}) f LEFT JOIN triage t ON t.id=f.id`;
const review = `SELECT r.id,'Publication' kind,json_extract(v.doc,'$.title') title,r.version,r.created,'Pending' status FROM releases r JOIN revisions v ON v.work=r.work AND v.version=r.version WHERE access='public' AND state='pending'
UNION ALL SELECT id,'Custom game',json_extract(doc,'$.title'),version,updated,'Pending' FROM blueprints WHERE status='Pending'
UNION ALL SELECT id,kind,reason,version,created,status FROM (${reports}) WHERE status IN ('Open','Under review')`;
// Only project operational fields. Draft titles, credentials, keys and answers stay private.
const listings = {
  reports: [
    reports,
    "id,kind,resource,reporter,reason,moderator",
    "status",
    "created DESC,id",
  ],
  moderation: [review, "id,title,kind", "kind", "created,id"],
  quizzes: [
    `SELECT w.id,w.owner,w.version,w.updated,EXISTS(SELECT 1 FROM releases past WHERE past.work=w.id AND past.version=w.version AND past.access='public') eligible,r.id release,r.version published,
 CASE WHEN r.access='public' THEN json_extract(v.doc,'$.title') END title,coalesce(r.access,json_extract(w.doc,'$.access')) access,
 CASE WHEN w.archived THEN 'Archived' WHEN r.state='pending' THEN 'Pending' WHEN r.state='live' THEN 'Published' ELSE 'Draft' END status,
 (SELECT count(*) FROM reports WHERE release=r.id AND resolution IS NULL) reported,
 json_object('minutes',json_extract(coalesce(v.doc,w.doc),'$.duration'),'attempts',json_extract(coalesce(v.doc,w.doc),'$.attempts'),'pass',json_extract(coalesce(v.doc,w.doc),'$.pass'),'penalty',json_extract(coalesce(v.doc,w.doc),'$.penalty'),'timer',json_extract(coalesce(v.doc,w.doc),'$.timer'),'opens',json_extract(coalesce(v.doc,w.doc),'$.opens'),'closes',json_extract(coalesce(v.doc,w.doc),'$.closes'),'feedback',json_extract(coalesce(v.doc,w.doc),'$.feedback')) rules
 FROM works w LEFT JOIN releases r ON r.work=w.id AND r.state IN ('live','pending') LEFT JOIN revisions v ON v.work=r.work AND v.version=r.version WHERE w.kind='quiz' AND w.deleted=0`,
    "id,owner,title,release",
    "status",
    "updated DESC,id",
  ],
  exams: [
    `SELECT a.id,a.release,a.student,a.ordinal,a.started,a.finished,CASE WHEN finished IS NULL THEN 'Incomplete' ELSE 'Completed' END status,a.summary,json_extract(a.responses,'$.integrity') integrity,i.reason,i.decision FROM attempts a LEFT JOIN integrity_reviews i ON i.attempt=a.id`,
    "id,release,student",
    "status",
    "started DESC,id",
  ],
  live: [
    `SELECT l.id,host,release,created,phase status,published,(SELECT count(*) FROM live_seats WHERE room=l.id) seats FROM live_rooms l`,
    "id,host,release",
    "status",
    "created DESC,id",
  ],
  seats: [
    `SELECT s.id,s.room,s.account,s.created,CASE WHEN summary IS NULL THEN 'Incomplete' ELSE 'Completed' END status,summary,json_extract(responses,'$.integrity') integrity,i.reason,i.decision FROM live_seats s LEFT JOIN integrity_reviews i ON i.seat=s.id`,
    "id,room,account",
    "status",
    "created DESC,id",
  ],
  games: [
    `SELECT code id,phase status,coalesce(json_extract(config,'$.spec.mode'),CASE WHEN json_extract(config,'$.capacity')=1 THEN 'Daily' ELSE 'Quiz Battle' END) mode,public,seats,wake,coalesce(json_extract(config,'$.spec.custom'),0) custom FROM games`,
    "id,mode",
    "status",
    "wake DESC,id",
  ],
  designs: [
    `SELECT id,owner,version,updated,status,CASE WHEN status IN ('Approved','Rejected','Pending') THEN json_extract(doc,'$.title') END title,json_extract(doc,'$.settings.mode') mode FROM blueprints`,
    "id,owner,title,mode",
    "status",
    "updated DESC,id",
  ],
  rewards: [
    `SELECT a.owner,p.alias,a.event,a.kind,a.day,a.at,a.hits,a.attempts,a.outcome,a.xp,r.score,CASE WHEN e.owner IS NOT NULL THEN 'Excluded' WHEN r.custom=1 THEN 'Custom' ELSE 'Official' END status,e.reason FROM activity a LEFT JOIN players p USING(owner) LEFT JOIN records r USING(owner,event) LEFT JOIN exclusions e USING(owner,event)`,
    "owner,alias,event,kind",
    "status",
    "at DESC,owner,event",
  ],
  audit: [
    `SELECT a.id,a.actor,coalesce(p.name,a.actor) actor_name,a.target,a.action,a.detail,a.reason,a.at FROM audit a LEFT JOIN profiles p ON p.user_id=a.actor`,
    "actor,actor_name,target,action,detail,reason",
    "action",
    "id DESC",
  ],
  categories: [
    `WITH totals AS (SELECT category,total(personal) personal,total(official) official,total(drafts) drafts FROM (
 SELECT json_extract(doc,'$.category') category,1 personal,0 official,0 drafts FROM works WHERE deleted=0
 UNION ALL SELECT json_extract(doc,'$.category'),0,1,0 FROM official_bank
 UNION ALL SELECT json_extract(settings,'$.category'),0,0,1 FROM ai_drafts
 ) GROUP BY category)
 SELECT t.id,t.parent,t.name,t.description,t.position,CASE WHEN t.retired THEN 'Inactive' ELSE 'Active' END status,coalesce(personal,0) personal,coalesce(official,0) official,coalesce(drafts,0) drafts FROM taxonomy t LEFT JOIN totals ON totals.category=t.id`,
    "id,name,description",
    "status",
    "position,name,id",
  ],
  announcements: [
    `SELECT *,CASE WHEN published=0 THEN 'Draft' WHEN starts>unixepoch() THEN 'Scheduled' WHEN expires<=unixepoch() THEN 'Expired' ELSE 'Live' END status FROM notices`,
    "title,message",
    "status",
    "starts DESC,id",
  ],
  ai: [
    `SELECT date(day*86400,'unixepoch') date,outcome,count(*) requests FROM ai_usage GROUP BY day,outcome`,
    "date,outcome",
    "outcome",
    "date DESC,outcome",
  ],
  practice: [
    `SELECT json_extract(j.value,'$.name') topic,count(distinct p.owner) learners,sum(json_extract(j.value,'$.correct')) correct,sum(json_extract(j.value,'$.total')) total,CASE WHEN 2*sum(json_extract(j.value,'$.correct'))<sum(json_extract(j.value,'$.total')) THEN 'Weak' ELSE 'Other' END status FROM practice p,json_each(p.summary,'$.topics') j WHERE finished>0 GROUP BY topic HAVING count(distinct p.owner)>=3`,
    "topic",
    "status",
    "total DESC,topic",
  ],
};
export async function table(c: C) {
  const { q = "", filter = "", page = "1", section = "" } = c.req.query();
  requireUser(
    c,
    section === "audit"
      ? "audit.read"
      : ["moderation", "reports"].includes(section)
        ? "content.review"
        : "operations.read",
  );
  if (
    !Object.hasOwn(listings, section) ||
    !Number.isSafeInteger(+page) ||
    +page < 1 ||
    +page > 100000 ||
    q.length > 120 ||
    filter.length > 80
  )
    return refuse(400, "Check filters.");
  const [query, keys, status, order] = listings[
    section as keyof typeof listings
  ] as [string, string, string, string];
  const where =
    filter === "Reported" && section === "quizzes"
      ? "reported>0"
      : section === "quizzes" &&
          ["private", "unlisted", "public"].includes(filter)
        ? "access=?"
        : "(" + status + "=? OR ?='')";
  const binds =
    where === "reported>0"
      ? []
      : where === "access=?"
        ? [filter]
        : [filter, filter];
  const search = keys
    .split(",")
    .map((k) => "coalesce(" + k + ",'')")
    .join("||' '||");
  const r = await sql(
    c,
    "SELECT * FROM (" +
      query +
      ") WHERE " +
      where +
      " AND (?='' OR instr(lower(" +
      search +
      "),?)) ORDER BY " +
      order +
      " LIMIT 11 OFFSET ?",
    ...binds,
    q,
    q.toLowerCase(),
    (+page - 1) * 10,
  ).all();
  return { rows: r.results.slice(0, 10), more: r.results.length > 10 };
}
const trend = [
  ["Registrations", "users", "created_at"],
  [
    "Quizzes",
    "revisions v JOIN works w ON w.id=v.work",
    "v.created",
    "w.kind='quiz' AND v.version=1",
  ],
  ["Exams", "attempts", "started/1000"],
  ["Practice", "practice", "json_extract(progress,'$.started')/1000"],
  ["Gaming", "activity", "at/1000", "kind!='Practice'"],
  ["AI", "ai_usage", "day*86400"],
] as const;
export async function overview(c: C) {
  const u = requireUser(c, "operations.read"),
    days = Number(c.req.query("days") ?? 30);
  if (![7, 30, 90].includes(days)) refuse(400, "Invalid range.");
  const start = (Math.floor(Date.now() / 86400000) - days + 1) * 86400;
  const practiceCounts = [
    "SELECT count(*) practice_sessions,total(finished>0) finished_sessions,total(finished=0) incomplete,total(json_extract(settings,'$.mode')='Learning') learning,total(json_extract(settings,'$.mode')='Mock test') mock_tests,total(CASE WHEN finished>0 THEN json_array_length(progress,'$.items') ELSE 0 END) completed_items,round(avg(json_extract(summary,'$.accuracy')),2) mean_accuracy FROM practice",
  ];
  const aiCounts = [
    "SELECT count(*) ai_drafts,total(json_array_length(items)) retained_questions FROM ai_drafts",
    "SELECT count(*) requests,total(outcome='accepted') accepted,total(outcome IN ('failed','invalid')) failed,total(outcome='reserved') reserved FROM ai_usage",
  ];
  const queueCounts = [
    "SELECT total(status='Pending') pending,total(status IN ('Open','Under review')) open_reports FROM (" +
      review +
      ")",
  ];
  const section = c.req.query("section");
  const selected =
    section === "ai"
      ? aiCounts
      : section === "practice"
        ? practiceCounts
        : section === "alerts"
          ? queueCounts
          : null;
  if (selected) {
    const results = await c.env.DB.batch(
      selected.map((query) => sql(c, query)),
    );
    return {
      counts: Object.assign({}, ...results.map((r) => r.results[0])),
      trend: [],
      popular: [],
      recent: [],
    };
  }
  const queries = [
    "SELECT count(*) users,count(verified_at) verified,count(*)-count(verified_at) unverified,total(status='active') active,total(status='suspended') suspended,total(created_at>=?) registrations FROM users",
    "SELECT total(kind='question') personal_questions,total(kind='question')+(SELECT count(*) FROM official_bank) total_questions,total(kind='quiz') quizzes,total(kind='quiz' AND json_extract(doc,'$.access')='private') private_quizzes,(SELECT count(*) FROM official_bank) official_questions FROM works WHERE deleted=0",
    "SELECT count(*) published_quizzes,count(*) FILTER (WHERE r.official=1) live_tests FROM releases r JOIN works w ON w.id=r.work WHERE state='live' AND w.kind='quiz'",
    "SELECT count(*) live_questions FROM official_bank WHERE published=1 AND archived=0",
    "SELECT count(*) attempts,count(finished) completed_exams FROM attempts",
    "SELECT count(*) active_rooms FROM live_rooms WHERE phase IN ('running','lobby','paused','closing')",
    ...practiceCounts,
    ...aiCounts,
    "SELECT count(*) gaming_sessions,(SELECT count(*) FROM blueprints) custom_games FROM games",
    ...queueCounts,
  ];
  const data = await c.env.DB.batch<Record<string, unknown>>([
    ...queries.map((s, i) => sql(c, s, ...(i ? [] : [start]))),
    sql(
      c,
      `WITH blocked AS (SELECT value FROM json_each(?))
    SELECT count(*) FILTER (WHERE published_work IS NOT NULL AND id NOT IN blocked AND EXISTS(SELECT 1 FROM releases r WHERE r.work=published_work AND r.state='live' AND r.official=1)) published_packs,
     count(*) FILTER (WHERE published_work IS NULL AND id NOT IN blocked) awaiting,
     count(*) FILTER (WHERE published_work IS NULL AND id IN blocked) editorial_holds
     FROM content_packs`,
      JSON.stringify([...holds.keys()]),
    ),
    ...trend.map(([name, t, time, w]) =>
      sql(
        c,
        "SELECT date(" +
          time +
          ",'unixepoch') date,? kind,count(*) events FROM " +
          t +
          " WHERE " +
          time +
          ">=?" +
          (w ? " AND " + w : "") +
          " GROUP BY date ORDER BY date DESC",
        name,
        start,
      ),
    ),
    sql(
      c,
      "SELECT name,depth,count(*) items FROM taxonomy t JOIN works w ON t.id=json_extract(w.doc,'$.category') WHERE deleted=0 GROUP BY t.id ORDER BY items DESC LIMIT 10",
    ),
    sql(c, "SELECT at,action FROM audit ORDER BY id DESC LIMIT 8"),
  ]);
  return {
    counts: Object.assign(
      {},
      ...data.slice(0, queries.length + 1).map((r) => r.results[0]),
    ),
    trend: data
      .slice(queries.length + 1, -2)
      .flatMap((r) => r.results)
      .sort((a, b) => String(b.date).localeCompare(String(a.date))),
    popular: data.at(-2)!.results,
    recent: u.permissions.split(",").includes("audit.read")
      ? data.at(-1)!.results
      : [],
  };
}
export async function providerInfo(c: C) {
  requireUser(c, "operations.read");
  const p = await policy(c);
  let available = false;
  if (local(c.env) && !c.env.LOCAL_AI)
    try {
      const res = await fetch("http://127.0.0.1:8788/model", {
        headers: {
          Authorization: "Bearer " + (await digest("ai:" + c.env.RATE_SECRET)),
        },
        redirect: "manual",
        signal: AbortSignal.timeout(2000),
      });
      available = res.status === 204;
    } catch {
      available = false;
    }
  return {
    provider: local(c.env) ? "Local llama.cpp" : "Cloudflare Workers AI",
    model: model(c),
    model_file: !local(c.env)
      ? c.env.AI
        ? "Binding configured"
        : "Unavailable"
      : available
        ? "Available"
        : "Unavailable or unconfirmed",
    generation: p.ai ? "Enabled" : "Paused",
    per_user: p.quota,
    global_daily: p.globalLimit,
  };
}
