import type { ReviewDrill } from './types';

/** Original changes with planted problems. Line numbers in issues and decoys are 1-based into `code`. */
export const REVIEW_DRILLS: ReviewDrill[] = [
  {
    id: 'order-search-endpoint',
    title: 'Add order search',
    language: 'python',
    difficulty: 'warm-up',
    brief: "Adds GET /orders/search: the signed-in user's newest orders, filtered by note text and status, 50 at most.",
    code: `import sqlite3

from flask import Blueprint, g, jsonify, request

from .auth import login_required

bp = Blueprint("orders", __name__)
DB_PATH = "shop.db"
KNOWN_STATUSES = {"open", "paid", "shipped"}
SORTS = {"date": "created_at", "total": "total_cents"}


def parse_statuses(raw, statuses=[]):
    for part in (raw or "").split(","):
        if part in KNOWN_STATUSES:
            statuses.append(part)
    return statuses


@bp.get("/orders/search")
@login_required
def search_orders():
    term = request.args.get("q", "")[:100]
    order_by = SORTS.get(request.args.get("sort"), "created_at")
    statuses = parse_statuses(request.args.get("status")) or sorted(KNOWN_STATUSES)
    marks = ",".join("?" * len(statuses))

    conn = sqlite3.connect(DB_PATH)
    query = (
        "SELECT id, status, total_cents FROM orders "
        f"WHERE user_id = ? AND status IN ({marks}) "
        f"AND note LIKE '%{term}%' "
        f"ORDER BY {order_by} DESC LIMIT 50"
    )
    rows = conn.execute(query, (g.user.id, *statuses)).fetchall()
    return jsonify([{"id": r[0], "status": r[1], "total_cents": r[2]} for r in rows])`,
    issues: [
      {
        lines: [32],
        severity: 'blocker',
        title: 'SQL injection through the search term',
        why: "The term is pasted into the SQL. A quote lets the caller rewrite the query, for example to UNION in other users' rows.",
        fix: 'Use "note LIKE ?" and pass f"%{term}%" as a parameter.',
      },
      {
        lines: [13, 16],
        severity: 'major',
        title: 'Mutable default argument keeps statuses between requests',
        why: "The default list is created once. Each request appends to it, so one user's filter applies to later requests and the list grows without end.",
        fix: 'Build a new list inside the function and return it.',
      },
      {
        lines: [28, 35],
        severity: 'major',
        title: 'Database connection is never closed',
        why: 'Every request opens a connection and leaves cleanup to the garbage collector. Under load or after errors, file handles and locks pile up.',
        fix: 'Close it on all paths, for example with contextlib.closing(sqlite3.connect(DB_PATH)). A plain "with conn" only ends the transaction.',
      },
    ],
    decoys: [
      { line: 26, why: 'This only builds "?,?,?" placeholders. The values are still passed as parameters.' },
      { line: 33, why: 'order_by can only be one of the column names in SORTS, never user text.' },
    ],
  },
  {
    id: 'comment-pagination',
    title: 'Paginate the comment list',
    language: 'typescript',
    difficulty: 'warm-up',
    brief: 'Comments are public. This adds page and limit query parameters (pages start at 1) and shows each author name.',
    code: `import { Router } from 'express';
import { db } from './db';

export const comments = Router();

const PAGE_SIZE = 20;

comments.get('/posts/:postId/comments', async (req, res, next) => {
  try {
    const page = Number(req.query.page ?? 1);
    const limit = Number(req.query.limit ?? PAGE_SIZE);
    const offset = page * limit;

    const rows = await db.query(
      'SELECT id, author_id, body FROM comments WHERE post_id = $1 ORDER BY created_at, id LIMIT $2 OFFSET $3',
      [req.params.postId, limit, offset],
    );

    const items = [];
    for (const row of rows) {
      const [author] = await db.query('SELECT name FROM users WHERE id = $1', [row.author_id]);
      items.push({ id: row.id, body: row.body, author: author?.name ?? 'deleted user' });
    }

    res.json({ page, items });
  } catch (err) {
    next(err);
  }
});`,
    issues: [
      {
        lines: [12],
        severity: 'blocker',
        title: 'Offset skips the whole first page',
        why: 'With page 1 and limit 20 the offset is 20, so the first 20 comments can only be seen by asking for page 0.',
        fix: 'Use (page - 1) * limit.',
      },
      {
        lines: [11, 10],
        severity: 'major',
        title: 'page and limit are not validated',
        why: 'limit=10000000 returns a huge result and runs that many lookups. Negative or non-numeric values reach the database and cause 500s.',
        fix: 'Require positive integers, cap limit (for example at 100) and answer 400 otherwise.',
      },
      {
        lines: [21, 20],
        severity: 'major',
        title: 'One author query per comment (N+1)',
        why: 'A page of 20 comments makes 21 round trips one after another, and latency grows with the page size.',
        fix: 'Join users in the first query, or fetch all author ids with one WHERE id = ANY($1).',
      },
    ],
    decoys: [
      { line: 15, why: 'Values are bound as parameters, and ordering by created_at then id gives stable pages.' },
      { line: 22, why: 'A missing author is handled on purpose.' },
    ],
  },
  {
    id: 'partner-token-sync',
    title: 'Sync the catalog to a partner',
    language: 'python',
    difficulty: 'warm-up',
    brief: 'A nightly job gets an OAuth token and uploads our catalog. The scheduler alerts when sync_catalog raises or returns False.',
    code: `import logging

import requests

log = logging.getLogger(__name__)

TOKEN_URL = "https://auth.partner.example/oauth/token"


def fetch_token(client_id, client_secret):
    payload = {
        "grant_type": "client_credentials",
        "client_id": client_id,
        "client_secret": client_secret,
    }
    log.info("requesting token: %s", payload)
    response = requests.post(TOKEN_URL, data=payload)
    response.raise_for_status()
    body = response.json()
    log.info("token received, expires in %s s", body["expires_in"])
    return body["access_token"]


def sync_catalog(client_id, client_secret, upload):
    try:
        token = fetch_token(client_id, client_secret)
        upload(token)
    except Exception:
        pass
    return True`,
    issues: [
      {
        lines: [16],
        severity: 'blocker',
        title: 'Client secret is written to the logs',
        why: 'The whole payload, including client_secret, is logged. Anyone who can read logs can act as us with the partner.',
        fix: 'Log only the client id, never the payload. Rotate the secret if this ever ran.',
      },
      {
        lines: [28, 29, 30],
        severity: 'blocker',
        title: 'All errors are swallowed and success is reported',
        why: 'A bad password, a partner outage or a bug in upload all return True, so no alert fires and the catalog goes stale unnoticed.',
        fix: 'Let the error propagate, or log it with log.exception and return False.',
      },
      {
        lines: [17],
        severity: 'major',
        title: 'No timeout on the token request',
        why: 'requests waits forever by default. A partner that accepts the connection and never answers hangs the job with no error.',
        fix: 'Pass timeout=(3, 10) or similar.',
      },
    ],
    decoys: [
      { line: 14, why: 'Sending the secret in the POST body over HTTPS is how this OAuth grant works.' },
      { line: 20, why: 'Only the lifetime is logged, not the token.' },
    ],
  },
  {
    id: 'invoice-api-lines',
    title: 'Return invoice lines and add void',
    language: 'typescript',
    difficulty: 'interview',
    brief: 'Express 4, public API. v1 clients read id, amountCents and currency. This adds line items to the response and a void action for open invoices.',
    code: `import { Router } from 'express';
import { db } from './db';
import { requireUser } from './auth';
import { logger } from './logger';

export const invoices = Router();

invoices.get('/v1/invoices/:id', requireUser, async (req, res, next) => {
  try {
    const invoice = await db.invoices.findById(req.params.id);
    if (!invoice) return res.status(404).json({ error: 'not_found' });

    res.json({
      id: invoice.id,
      totalCents: invoice.amountCents,
      currency: invoice.currency,
      lines: invoice.lines,
    });
  } catch (err) {
    next(err);
  }
});

invoices.post('/v1/invoices/:id/void', requireUser, async (req, res) => {
  const invoice = await db.invoices.findById(req.params.id);
  if (!invoice || invoice.ownerId !== req.user.id) {
    return res.status(404).json({ error: 'not_found' });
  }
  if (invoice.status !== 'open') return res.status(409).json({ error: 'not_open' });

  await db.invoices.update(invoice.id, { status: 'void' });
  logger.info('invoice voided', { invoiceId: invoice.id, userId: req.user.id });
  res.status(204).end();
});`,
    issues: [
      {
        lines: [11, 10],
        severity: 'blocker',
        title: 'Any signed-in user can read any invoice',
        why: 'The GET route checks that the caller is logged in but not that the invoice is theirs. Changing the id shows other customers data.',
        fix: 'Return 404 unless invoice.ownerId equals req.user.id, or include the owner in the query.',
      },
      {
        lines: [15],
        severity: 'blocker',
        title: 'Renaming amountCents breaks v1 clients',
        why: 'Scripts that read amountCents now get undefined, and may record a zero or crash. Nothing tells them the contract changed.',
        fix: 'Keep amountCents in v1. A rename needs a new version, or both fields during a deprecation period.',
      },
      {
        lines: [29, 31],
        severity: 'major',
        title: 'Status check and update are not atomic',
        why: 'A payment can mark the invoice paid between the read and the write. The update then voids a paid invoice.',
        fix: "Update conditionally (set void where id matches and status is 'open') and answer 409 if no row changed.",
      },
      {
        lines: [24],
        severity: 'major',
        title: 'Errors in the void route are not handled',
        why: 'Express 4 ignores a rejected promise from a handler. A database error leaves the request hanging and raises an unhandled rejection, which can stop the process.',
        fix: 'Wrap the body in try/catch and call next(err), as the GET route does.',
      },
    ],
    decoys: [
      { line: 26, why: "Answering 404 for someone else's invoice is deliberate: it does not reveal that the id exists." },
      { line: 32, why: 'Internal ids are fine to log and useful for audits.' },
    ],
  },
  {
    id: 'coupon-redeem',
    title: 'Redeem coupons on draft orders',
    language: 'python',
    difficulty: 'interview',
    brief: 'Applies a percent-off coupon with a limited number of uses to a draft order. expires_at is stored as naive UTC. The app runs several workers.',
    code: `from datetime import datetime

from .db import session
from .models import Coupon, Order


class CouponError(Exception):
    pass


def redeem_coupon(user_id, order_id, code):
    order = session.get(Order, order_id)
    if order is None or order.user_id != user_id or order.status != "draft":
        raise CouponError("order not found")

    coupon = session.query(Coupon).filter_by(code=code).one_or_none()
    if coupon is None:
        raise CouponError("unknown code")
    if coupon.expires_at < datetime.now():
        raise CouponError("expired")
    if coupon.times_used >= coupon.max_uses:
        raise CouponError("used up")

    discount = order.total_cents / 100 * (coupon.percent_off / 100)
    order.total_cents = int((order.total_cents / 100 - discount) * 100)
    order.coupon_id = coupon.id
    coupon.times_used = coupon.times_used + 1
    session.commit()
    return order.total_cents`,
    issues: [
      {
        lines: [21, 27],
        severity: 'blocker',
        title: 'Use limit can be exceeded by concurrent requests',
        why: 'Two requests both read times_used = 0, both pass the check and both write 1. A single-use coupon is spent many times.',
        fix: 'Lock the coupon row (SELECT ... FOR UPDATE), or run UPDATE ... SET times_used = times_used + 1 WHERE times_used < max_uses and check the row count.',
      },
      {
        lines: [26],
        severity: 'major',
        title: 'Repeating the request discounts the order again',
        why: 'Nothing checks whether the order already has a coupon. A double click or a client retry takes the percentage off twice and uses up another redemption.',
        fix: 'If coupon_id is already this coupon, return the current total. Reject a different one. Do the check under a lock on the order.',
      },
      {
        lines: [25, 24],
        severity: 'major',
        title: 'Money is computed with floats',
        why: 'Binary fractions are inexact and int() truncates, so a result like 56.99999 becomes a cent less than it should.',
        fix: 'Stay in integer cents: discount = (total_cents * percent_off + 50) // 100, with an agreed rounding rule.',
      },
      {
        lines: [19],
        severity: 'major',
        title: 'Local time is compared with a UTC timestamp',
        why: "datetime.now() is the server's local time. On a server not set to UTC, coupons expire hours early or late.",
        fix: 'Compare against the current time in UTC, ideally with timezone-aware columns.',
      },
    ],
    decoys: [
      { line: 13, why: 'Ownership and draft status are both checked, and one message avoids leaking which orders exist.' },
    ],
  },
  {
    id: 'payment-charge-retry',
    title: 'Retry failed card charges',
    language: 'typescript',
    difficulty: 'interview',
    brief: 'Adds retries to the charge call because the payment provider sometimes returns 503. The provider supports an Idempotency-Key header.',
    code: `import { randomUUID } from 'node:crypto';
import { config } from './config';
import { logger } from './logger';

export class ChargeDeclined extends Error {}

export async function charge(orderId: string, amountCents: number, cardToken: string) {
  const headers = {
    Authorization: \`Bearer \${config.paymentsKey}\`,
    'Content-Type': 'application/json',
  };

  for (let attempt = 1; attempt <= 10; attempt++) {
    try {
      const res = await fetch(\`\${config.paymentsUrl}/charges\`, {
        method: 'POST',
        headers: { ...headers, 'Idempotency-Key': randomUUID() },
        body: JSON.stringify({ orderId, amountCents, cardToken }),
      });

      if (res.status === 402) throw new ChargeDeclined('card declined');
      if (!res.ok) throw new Error(\`payments returned \${res.status}\`);
      return (await res.json()) as { id: string };
    } catch (err) {
      logger.warn('charge failed', { orderId, attempt, headers, error: String(err) });
    }
  }
  throw new Error(\`charge failed for order \${orderId}\`);
}`,
    issues: [
      {
        lines: [17],
        severity: 'blocker',
        title: 'A new idempotency key on every attempt',
        why: 'If the provider charged the card but the response was lost, the retry looks like a new charge. The customer pays twice.',
        fix: 'Derive one key per logical charge (from the order or payment attempt id) and reuse it for every retry.',
      },
      {
        lines: [25],
        severity: 'blocker',
        title: 'API key is written to the logs',
        why: 'headers holds the Authorization bearer key, so every failed attempt copies the payments secret into the log system.',
        fix: 'Never log headers. Log the order id, attempt and status, and rotate the key if this shipped.',
      },
      {
        lines: [21, 24, 22],
        severity: 'major',
        title: 'Declines and client errors are retried',
        why: 'The catch also catches ChargeDeclined and 4xx errors. A declined card is submitted 10 times and the caller never learns it was declined.',
        fix: 'Retry only network errors, timeouts, 429 and 5xx. Rethrow ChargeDeclined at once.',
      },
      {
        lines: [13],
        severity: 'major',
        title: 'Ten immediate retries with no backoff',
        why: 'When the provider is struggling, every caller hits it ten times back to back, which makes the outage worse.',
        fix: 'Use about 3 attempts with exponential backoff and jitter.',
      },
      {
        lines: [15, 16],
        severity: 'major',
        title: 'The request has no timeout',
        why: 'A stalled connection can hold the checkout request for minutes before fetch gives up, times ten attempts.',
        fix: 'Pass signal: AbortSignal.timeout(5000) and treat a timeout as retryable with the same key.',
      },
    ],
    decoys: [
      { line: 9, why: 'Reading the key from config and sending it in the header is correct. The problem is only where headers go later.' },
    ],
  },
  {
    id: 'profile-update-cache',
    title: 'Let users edit their profile',
    language: 'typescript',
    difficulty: 'interview',
    brief: 'Profiles are cached for a day. This adds an update route. db.profiles.update writes whatever fields it is given.',
    code: `import { app } from './app';
import { requireUser } from './auth';
import { cache } from './cache';
import { db } from './db';

const TTL_SECONDS = 86_400;

export async function getProfile(userId: string) {
  const key = \`profile:\${userId}\`;
  const hit = await cache.get(key);
  if (hit) return JSON.parse(hit);

  const profile = await db.profiles.findById(userId);
  if (profile) await cache.set(key, JSON.stringify(profile), TTL_SECONDS);
  return profile;
}

app.patch('/users/:id/profile', requireUser, async (req, res, next) => {
  try {
    await cache.del(\`profile:\${req.params.id}\`);
    const updated = await db.profiles.update(req.params.id, req.body);

    db.audit.insert({ actorId: req.user.id, action: 'profile.update' });
    res.json(updated);
  } catch (err) {
    next(err);
  }
});`,
    issues: [
      {
        lines: [18],
        severity: 'blocker',
        title: "Users can edit other people's profiles",
        why: 'The route requires a login but never compares :id with the caller. Any user can change any profile.',
        fix: 'Reject unless req.params.id equals req.user.id, or the caller has an admin role.',
      },
      {
        lines: [21],
        severity: 'blocker',
        title: 'The request body is written to the database as is',
        why: 'A caller can set fields that were never meant to be editable, such as a verified flag, a plan or an owner id.',
        fix: 'Parse the body with a schema and pass only the allowed fields.',
      },
      {
        lines: [20],
        severity: 'major',
        title: 'Cache is cleared before the write',
        why: 'A read that arrives between the delete and the update loads the old row and caches it again for a whole day.',
        fix: 'Delete the key after the write commits. A short TTL or versioned keys cover the remaining race with slow readers.',
      },
      {
        lines: [23],
        severity: 'major',
        title: 'Audit write is not awaited',
        why: 'If the insert fails, the try block cannot catch it: the rejection is unhandled and can stop the process, and the audit entry is lost.',
        fix: 'Await it. If it must not delay the response, attach a catch that logs and counts the failure.',
      },
    ],
    decoys: [
      { line: 11, why: 'The cached value was written with JSON.stringify by this same function.' },
      { line: 14, why: 'Skipping the cache for missing users is a reasonable choice, and the entry has a TTL.' },
    ],
  },
  {
    id: 'event-ingest-worker',
    title: 'Buffer events before storing them',
    language: 'python',
    difficulty: 'interview',
    brief: 'Puts an in-memory buffer between the message broker and a slow event store. The broker redelivers messages that are not acked.',
    code: `import json
import logging
import queue
import threading

log = logging.getLogger(__name__)

pending = queue.Queue()
seen_ids = set()


def on_message(message):
    event = json.loads(message.body)
    pending.put(event)
    message.ack()


def worker(store):
    while True:
        event = pending.get()
        if event["id"] in seen_ids:
            continue
        seen_ids.add(event["id"])
        try:
            store.insert(event)
        except Exception:
            log.debug("insert failed")


def start(store, consumer, workers=4):
    for _ in range(workers):
        threading.Thread(target=worker, args=(store,), daemon=True).start()
    consumer.subscribe("events", on_message)`,
    issues: [
      {
        lines: [15],
        severity: 'blocker',
        title: 'Message is acked before the event is stored',
        why: 'The broker forgets the message while the event exists only in memory. A crash or deploy loses everything in the buffer.',
        fix: 'Ack after store.insert succeeds, for example by putting the message itself on the queue.',
      },
      {
        lines: [26, 27],
        severity: 'blocker',
        title: 'Failed inserts are silently dropped',
        why: 'The error goes to a debug log without details and the event is never retried. An outage of the store loses data with no alert.',
        fix: 'Log with log.exception, retry with backoff, and nack or dead-letter the message when it keeps failing.',
      },
      {
        lines: [8],
        severity: 'major',
        title: 'The buffer has no size limit',
        why: 'When the store is slower than the broker, the queue grows until the process runs out of memory.',
        fix: 'Set maxsize so put blocks and pushes back, or limit unacked messages on the consumer.',
      },
      {
        lines: [9],
        severity: 'major',
        title: 'The dedup set grows forever and resets on restart',
        why: 'Memory grows with every event, and after a restart or on a second instance redelivered events are stored again.',
        fix: 'Make the store enforce it with a unique key on the event id, or use an expiring shared set.',
      },
      {
        lines: [21, 23],
        severity: 'major',
        title: 'Event is marked seen before it is saved, without a lock',
        why: 'Two threads can both pass the check. And if the insert fails, a redelivery is skipped as a duplicate.',
        fix: 'Record the id only after a successful insert, or rely on an idempotent insert in the store.',
      },
    ],
    decoys: [
      { line: 20, why: 'queue.Queue is thread safe, and blocking forever is normal for a daemon worker.' },
    ],
  },
  {
    id: 'dashboard-loader',
    title: 'Load the dashboard in one call',
    language: 'typescript',
    difficulty: 'interview',
    brief: 'One server function returns everything the dashboard shows and marks the shown notifications as read. Every api method returns a promise.',
    code: `import { api } from './api';
import { metrics } from './metrics';

export async function buildDashboard(userId: string) {
  const profile = await api.getProfile(userId);
  const orders = await api.getRecentOrders(userId, { limit: 5 });
  const tips = await api.getRecommendations(userId);

  const offers = [];
  if (api.isPremium(userId)) {
    offers.push(...(await api.getPremiumOffers(userId)));
  }

  const unread = await api.getNotifications(userId, { unreadOnly: true, limit: 20 });
  unread.forEach(async (notification) => {
    await api.markRead(notification.id);
  });

  metrics.record('dashboard.built', { userId }).catch(() => {});

  return {
    name: profile.name,
    orders,
    tips,
    offers,
    notifications: unread,
  };
}`,
    issues: [
      {
        lines: [10],
        severity: 'blocker',
        title: 'Missing await makes everyone premium',
        why: 'isPremium returns a promise, and a promise object is always truthy. Free users get premium offers.',
        fix: 'Write if (await api.isPremium(userId)). A lint rule against misused promises catches this.',
      },
      {
        lines: [15, 16],
        severity: 'major',
        title: 'forEach does not wait for the async callbacks',
        why: 'The function returns before anything is marked read, and a failing markRead becomes an unhandled rejection.',
        fix: 'Use await Promise.all(unread.map(...)), or a single bulk call, and decide what a failure should do.',
      },
      {
        lines: [6, 5, 7],
        severity: 'minor',
        title: 'Independent calls run one after another',
        why: 'The three requests do not depend on each other, so the page waits for the sum of their times instead of the slowest one.',
        fix: 'Start them together with Promise.all.',
      },
    ],
    decoys: [
      { line: 19, why: 'Metrics are best effort: ignoring the error here keeps a metrics outage from breaking the page.' },
      { line: 11, why: 'The await resolves before the spread, so this appends the offers correctly.' },
    ],
  },
  {
    id: 'daily-sales-export',
    title: 'Export a daily sales CSV',
    language: 'typescript',
    difficulty: 'interview',
    brief: 'Shops download one calendar day of sales, in the shop time zone. total is NUMERIC. The route checks shop ownership and the day format.',
    code: `import type { Pool } from 'pg';

export async function dailySalesCsv(pool: Pool, shopId: string, day: string) {
  const client = await pool.connect();

  const start = new Date(\`\${day}T00:00:00\`);
  const end = new Date(start.getTime() + 24 * 60 * 60 * 1000);

  const { rows: orders } = await client.query(
    'SELECT id, customer_id, total FROM orders ' +
      'WHERE shop_id = $1 AND created_at >= $2 AND created_at < $3 ORDER BY created_at',
    [shopId, start, end],
  );

  let revenue = 0;
  const lines = ['order,customer,total'];
  for (const order of orders) {
    const found = await client.query('SELECT name FROM customers WHERE id = $1', [order.customer_id]);
    const name = found.rows[0]?.name ?? '';
    revenue += parseFloat(order.total);
    lines.push(\`\${order.id},\${name},\${order.total}\`);
  }

  lines.push(\`total,,\${revenue}\`);
  client.release();
  return lines.join('\\n');
}`,
    issues: [
      {
        lines: [25, 4],
        severity: 'blocker',
        title: 'Connection leaks when a query fails',
        why: 'release runs only on success. A few failed exports drain the pool and every other request waits for a connection.',
        fix: 'Put release in a finally block right after connect.',
      },
      {
        lines: [6, 7],
        severity: 'major',
        title: 'Day boundaries use the server time zone',
        why: "A date-time without an offset is read as server local time, not the shop's. Orders near midnight land on the wrong day, and DST days are not 24 hours.",
        fix: "Compute both midnights in the shop's time zone, with a time zone library or AT TIME ZONE in SQL.",
      },
      {
        lines: [21],
        severity: 'major',
        title: 'Customer name is put into CSV unescaped',
        why: 'A comma, quote or newline in a name shifts columns. A name starting with = can run as a formula when opened in a spreadsheet.',
        fix: 'Use a CSV library, and prefix cells that start with = + - or @.',
      },
      {
        lines: [20, 24],
        severity: 'major',
        title: 'Money is summed as floating point',
        why: 'Adding floats drifts, so the total can read 1023.4499999999999 and not match the accounts.',
        fix: 'Let SQL compute SUM(total), or use integer cents or a decimal library.',
      },
      {
        lines: [18, 17],
        severity: 'minor',
        title: 'One customer query per order (N+1)',
        why: 'A busy day with thousands of orders means thousands of round trips while the connection is held.',
        fix: 'Join customers in the first query.',
      },
    ],
    decoys: [
      { line: 11, why: 'A half-open range is correct: midnight belongs to exactly one day.' },
      { line: 12, why: 'Passing Date objects as parameters is safe and the driver converts them.' },
    ],
  },
  {
    id: 'signup-handler',
    title: 'Add username signup',
    language: 'python',
    difficulty: 'interview',
    brief: 'A new public signup handler for our WSGI app. The server turns ValueError into a 400 response.',
    code: `import hashlib
import json
import logging
import os
import re

log = logging.getLogger(__name__)

USERNAME_RE = re.compile(r"^([a-z0-9]+[._-]?)+$")


def signup(environ, users):
    length = int(environ.get("CONTENT_LENGTH") or 0)
    body = json.loads(environ["wsgi.input"].read(length))
    if not isinstance(body, dict):
        return 400, {"error": "expected an object"}
    username = str(body.get("username", "")).strip().lower()
    password = str(body.get("password", ""))

    if not USERNAME_RE.match(username):
        return 400, {"error": "bad username"}
    if len(password) < 10:
        return 400, {"error": "password too short"}
    if users.find_by_username(username):
        return 409, {"error": "username taken"}

    salt = os.urandom(16)
    digest = hashlib.sha256(salt + password.encode()).hexdigest()
    users.insert(username=username, salt=salt.hex(), password_hash=digest)
    log.info("new signup: %s", body)
    return 201, {"username": username}`,
    issues: [
      {
        lines: [9, 20],
        severity: 'blocker',
        title: 'Username regex backtracks exponentially',
        why: 'Because the separator is optional, a run of letters can be split in many ways. About 30 letters followed by "!" can pin a CPU for minutes (ReDoS).',
        fix: 'Require the separator between groups, ^[a-z0-9]+([._-][a-z0-9]+)*[._-]?$, and check a maximum length first.',
      },
      {
        lines: [30],
        severity: 'blocker',
        title: 'Password is written to the logs',
        why: 'body still holds the plain password, so every signup stores it in the logs.',
        fix: 'Log only the username or the new user id.',
      },
      {
        lines: [14, 13],
        severity: 'major',
        title: 'Request body size is not limited',
        why: 'The client chooses CONTENT_LENGTH, so it can make the server read hundreds of megabytes into memory. A negative value reads until the stream ends.',
        fix: 'Reject lengths below 0 or above a few kilobytes before reading.',
      },
      {
        lines: [28],
        severity: 'major',
        title: 'Password hashed with a fast hash',
        why: 'One SHA-256 is so cheap that a leaked table can be brute forced at billions of guesses per second, salt or not.',
        fix: 'Use argon2id, scrypt or bcrypt.',
      },
      {
        lines: [24, 29],
        severity: 'major',
        title: 'Two signups can take the same username',
        why: 'Both requests can find nothing and both insert. Accounts with one name break login and allow impersonation.',
        fix: 'Add a unique index on username and turn the insert conflict into 409.',
      },
    ],
    decoys: [
      { line: 27, why: 'os.urandom is a secure random source, and 16 bytes is a fine salt.' },
      { line: 17, why: 'Normalizing before both the lookup and the insert keeps names consistent.' },
    ],
  },
  {
    id: 'wallet-transfer',
    title: 'Lock accounts during transfers',
    language: 'python',
    difficulty: 'hard',
    brief: 'Adds locking to wallet transfers in a single threaded-server process. The gateway checks that the caller owns the source account and may retry on timeouts.',
    code: `import threading

account_locks = {}


def lock_for(account_id):
    return account_locks.setdefault(account_id, threading.Lock())


def transfer(db, ledger, request):
    source = request["from"]
    target = request["to"]
    amount = float(request["amount"])

    if amount <= 0:
        raise ValueError("amount must be positive")

    balance = db.get_balance(source)
    with lock_for(source):
        if balance < amount:
            raise ValueError("insufficient funds")
        with lock_for(target):
            db.set_balance(source, balance - amount)
            db.set_balance(target, db.get_balance(target) + amount)

    ledger.publish({"from": source, "to": target, "amount": amount})
    return {"status": "ok"}`,
    issues: [
      {
        lines: [18],
        severity: 'blocker',
        title: 'Balance is read before the lock is taken',
        why: 'Two transfers can read the same balance, then take the lock in turn and both pass the check. One debit overwrites the other and money is created.',
        fix: 'Read the balance inside the lock, or use a conditional update in the database.',
      },
      {
        lines: [22, 19],
        severity: 'blocker',
        title: 'Nested locks can deadlock',
        why: 'A to B and B to A at once each hold one lock and wait for the other forever. A transfer to yourself hangs too, since Lock is not reentrant.',
        fix: 'Reject source == target and always take the two locks in sorted id order.',
      },
      {
        lines: [23, 24],
        severity: 'blocker',
        title: 'Debit and credit are not one transaction',
        why: 'If the process dies or the second write fails, the money leaves the source and never arrives.',
        fix: 'Do both updates in one database transaction with row locks.',
      },
      {
        lines: [26, 10],
        severity: 'major',
        title: 'A retried request moves the money twice',
        why: 'There is no request id. If the reply times out, or publish fails after the balances changed, the retry runs the whole transfer again.',
        fix: 'Require an idempotency key, store it in the same transaction, and publish through an outbox.',
      },
      {
        lines: [13, 15],
        severity: 'major',
        title: 'Money is a float, and "nan" passes validation',
        why: 'Floats lose cents. "nan" fails neither amount <= 0 nor balance < amount, so it is written into both balances.',
        fix: 'Use integer minor units (or Decimal) and reject anything that is not a finite positive number.',
      },
    ],
    decoys: [
      { line: 7, why: 'setdefault is atomic here, so all threads get the same lock object for an account.' },
    ],
  },
  {
    id: 'price-cache-limiter',
    title: 'Cache prices and rate limit clients',
    language: 'typescript',
    difficulty: 'hard',
    brief: 'A public price lookup calls a slow pricing service. This adds request coalescing, caching and a limit of 100 requests per minute per IP.',
    code: `import { config } from './config';

export type Price = { sku: string; cents: number };

const prices = new Map<string, Promise<Price>>();
const hits = new Map<string, number[]>();

export function allow(clientIp: string, now = Date.now()): boolean {
  const recent = (hits.get(clientIp) ?? []).filter((t) => now - t < 60_000);
  recent.push(now);
  hits.set(clientIp, recent);
  return recent.length <= 100;
}

export function getPrice(sku: string): Promise<Price> {
  let pending = prices.get(sku);
  if (!pending) {
    const url = \`\${config.pricingUrl}/prices/\${sku}\`;
    pending = fetch(url)
      .then((res) => res.json() as Promise<Price>);
    prices.set(sku, pending);
  }
  return pending;
}`,
    issues: [
      {
        lines: [21, 20],
        severity: 'blocker',
        title: 'Failures are cached forever',
        why: 'A rejected promise, or the JSON of a 404 or 500 reply, stays in the map. One blip breaks that SKU until restart.',
        fix: 'Check res.ok, and delete the entry when the request fails.',
      },
      {
        lines: [5],
        severity: 'major',
        title: 'Price cache never expires and has no size limit',
        why: 'A changed price is never seen until restart, and every new SKU string a client sends adds an entry.',
        fix: 'Store an expiry with each entry and use a bounded LRU.',
      },
      {
        lines: [18],
        severity: 'major',
        title: 'sku goes into the upstream URL unencoded',
        why: 'A value with ../ or ? changes which internal endpoint is called, and the reply is returned to the public caller.',
        fix: 'Validate the SKU format and wrap it in encodeURIComponent.',
      },
      {
        lines: [19],
        severity: 'major',
        title: 'Upstream call has no timeout',
        why: 'A hung request is shared by every caller of that SKU, so they all wait, for as long as the stuck entry lasts.',
        fix: 'Pass signal: AbortSignal.timeout(2000).',
      },
      {
        lines: [10, 6, 11],
        severity: 'major',
        title: 'Rate limiter memory grows without bound',
        why: 'Rejected requests are recorded too, so a flooding client grows its own array and stays blocked while retrying. Idle IPs are never removed.',
        fix: 'Record only accepted requests or use a counter per window, and evict idle keys.',
      },
    ],
    decoys: [
      { line: 16, why: 'Get then set looks racy, but there is no await in between, so one thread cannot interleave here.' },
      { line: 9, why: 'This is a correct sliding window over the last minute.' },
    ],
  },
  {
    id: 'webhook-dispatcher',
    title: 'Deliver webhooks from a queue table',
    language: 'python',
    difficulty: 'hard',
    brief: 'A single background task sends pending webhooks with retries. All repo methods are coroutines. URLs are checked when customers register them.',
    code: `import asyncio
import logging
import random

import httpx

log = logging.getLogger(__name__)


async def deliver(client, repo, hook):
    headers = {"X-Event-Id": str(hook.id)}
    for attempt in range(6):
        try:
            response = await client.post(hook.url, json=hook.payload, headers=headers)
            if response.status_code < 500:
                break
        except httpx.HTTPError as error:
            log.warning("delivery %s failed: %s", hook.id, type(error).__name__)
        await asyncio.sleep(2**attempt + random.random())
    repo.mark_delivered(hook.id)


async def dispatch_forever(repo):
    async with httpx.AsyncClient(timeout=None) as client:
        while True:
            hooks = await repo.list_undelivered()
            for hook in hooks:
                asyncio.create_task(deliver(client, repo, hook))
            await asyncio.sleep(1)`,
    issues: [
      {
        lines: [20],
        severity: 'blocker',
        title: 'mark_delivered is never awaited',
        why: 'Calling the coroutine without await only creates it. Nothing is written, so every hook stays pending and is sent again and again.',
        fix: 'await repo.mark_delivered(hook.id).',
      },
      {
        lines: [26, 29],
        severity: 'blocker',
        title: 'Hooks still in flight are picked up again',
        why: 'A delivery can take over a minute, but the loop lists undelivered rows every second and starts another task for the same hook.',
        fix: 'Claim rows before sending (status and lease time), and list only unclaimed or expired ones.',
      },
      {
        lines: [15, 16],
        severity: 'major',
        title: 'Failed deliveries count as delivered',
        why: 'A 4xx or 429 breaks out as if it worked, and after six failures the code falls through to the same mark call. Events are lost.',
        fix: 'Mark delivered only on 2xx. Retry 429 and 5xx, and record a failed state for dead-lettering.',
      },
      {
        lines: [24],
        severity: 'major',
        title: 'Timeouts are turned off',
        why: 'A customer endpoint that never answers keeps its task and connection forever, and soon the pool is exhausted for everyone.',
        fix: 'Set a short timeout, for example httpx.Timeout(10.0).',
      },
      {
        lines: [28, 27],
        severity: 'major',
        title: 'Unlimited, untracked tasks',
        why: 'A large backlog starts one task per row at once. No reference is kept, so a task can be garbage collected and its errors go unseen.',
        fix: 'Use a fixed number of workers or a semaphore with a batch limit, and keep the tasks (for example in a TaskGroup).',
      },
    ],
    decoys: [
      { line: 11, why: 'A stable id lets receivers drop duplicates.' },
      { line: 19, why: 'Exponential backoff with jitter is what you want here.' },
      { line: 18, why: 'Logging only the id and error type keeps payloads and URLs with tokens out of logs.' },
    ],
  },
];
