import { db, K, wrap, send, requireJson, HttpError, COOKIE, readSession, checkDomain } from './_lib/core.js';

const MAX_BYTES = 300 * 1024;
const MAX_TOPICS = 80;
const num = (v, lo, hi) => {
  if (v === null || v === undefined || v === '') return null;
  const n = Number(v);
  return Number.isFinite(n) ? Math.min(hi, Math.max(lo, Math.round(n))) : null;
};
const topicId = (v) => (typeof v === 'string' && /^[a-z0-9-]{1,40}$/.test(v) ? v : null);

// Keep only known score fields, as clamped numbers and safe ids, so the admin view never renders raw client input.
function cleanSummary(s) {
  s = s && typeof s === 'object' ? s : {};
  const topics = Array.isArray(s.topics) ? s.topics.slice(0, MAX_TOPICS) : [];
  return {
    topicsDone: num(s.topicsDone, 0, MAX_TOPICS) ?? 0,
    topicsTotal: num(s.topicsTotal, 0, MAX_TOPICS) ?? 0,
    quizAvg: num(s.quizAvg, 0, 100),           // average best score over attempted topics
    quizAttempted: num(s.quizAttempted, 0, MAX_TOPICS) ?? 0,
    answers: num(s.answers, 0, 1e6) ?? 0,      // total MCQ answers given
    accuracy: num(s.accuracy, 0, 100),         // all-time MCQ accuracy
    mockBest: num(s.mockBest, 0, 100),
    mockTaken: num(s.mockTaken, 0, 10000) ?? 0,
    iqReady: num(s.iqReady, 0, 2000) ?? 0,     // interview answers marked "I can say this"
    iqTotal: num(s.iqTotal, 0, 2000) ?? 0,
    missed: num(s.missed, 0, 10000) ?? 0,
    readiness: num(s.readiness, 0, 100) ?? 0,
    streak: num(s.streak, 0, 3650) ?? 0,
    activeDays: num(s.activeDays, 0, 3650) ?? 0,
    topics: topics
      .map((t) => {
        const id = topicId(t && t.id);
        if (!id) return null;
        return {
          id,
          done: !!t.done,
          best: num(t.best, 0, 100),
          attempts: num(t.attempts, 0, 10000) ?? 0,
          iqReady: num(t.iqReady, 0, 100) ?? 0,
        };
      })
      .filter(Boolean),
  };
}

export default wrap(async (req, res) => {
  const s = await readSession(req, COOKIE.student, 'student');
  if (!s) throw new HttpError(401, 'Sign in to save your progress.');
  const email = s.sub;
  checkDomain(String(email));                         // 403 if the domain is no longer allowed
  const r = db();

  if (req.method === 'GET') {
    const rec = await r.get(K.progress(email));
    return send(res, 200, { progress: rec ? rec.p : null, updatedAt: rec ? rec.updatedAt : null });
  }

  if (req.method === 'PUT' || req.method === 'POST') {
    const body = requireJson(req);
    if (!body.p || typeof body.p !== 'object' || Array.isArray(body.p)) throw new HttpError(400, 'Missing progress data.');
    if (JSON.stringify(body.p).length > MAX_BYTES) throw new HttpError(413, 'Progress data is too large.');
    if (!(await r.exists(K.user(email)))) throw new HttpError(401, 'This account no longer exists.');

    const now = Date.now();
    const summary = { ...cleanSummary(body.summary), updatedAt: now };
    await r.set(K.progress(email), { p: body.p, updatedAt: now });
    await r.set(K.summary(email), summary);
    await r.hset(K.user(email), { lastActive: now });
    return send(res, 200, { ok: true, updatedAt: now });
  }

  throw new HttpError(405, 'Use GET or PUT.');
});
