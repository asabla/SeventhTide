import {
  isRetryMode,
  retryModeName,
  type RetryMode,
} from "../shared/voyage-retry.ts";
import { createHash, createHmac, randomBytes, randomUUID } from "node:crypto";
import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import { Pool } from "pg";
import {
  canChooseCharacter,
  characters,
  defaultRoster,
  isCrewRoster,
  rosterRulesVersion,
  type CharacterId,
  moves,
  challenges,
  challengeInfo,
  challengeSeed,
  isChallenge,
  rulesVersion,
  responsibilityRulesVersion,
  lastWatch,
  type Voyage,
} from "@seventh-tide/rules";
import { courseSeat } from "@seventh-tide/rules/crew";
import {
  crewSignals,
  isPlanSignal,
  isCrewIntent,
  visibleIntent,
  intentPositions,
  type IntentPosition,
  type CrewSignal,
} from "../shared/crew-signals.ts";
import { migrate } from "./storage.ts";

import {
  type Row,
  type RoomSnapshot,
  replay,
  projectSeat,
  resolveOrder,
} from "../shared/authority.ts";
export type { RoomSnapshot } from "../shared/authority.ts";
function guestToken(owner: string, seat: number) {
  return createHmac("sha256", owner)
    .update("crew-seat-" + seat)
    .digest("base64url");
}

function snapshot(row: Row, state: Voyage, token: string): RoomSnapshot {
  return projectSeat(
    row,
    state,
    row.seat === 0
      ? Array.from({ length: row.guests }, (_, i) => guestToken(token, i + 1))
      : [],
  );
}
const params = {
  type: "object",
  required: ["id"],
  properties: { id: { type: "string", format: "uuid" } },
};

const helmExpired = "helm_seen_at + interval '90 seconds' <= now()";
const crewColumns = `crew_launched, joined_mask, crew_revision, assisted_tides, crew_signals, route_recommendations,
  helm_seat, (${helmExpired}) AS helm_away`;
const roomColumns = `id, rules_version, roster, challenge_id, seed, moves, revision, volunteer_mask, offer_revision,
  ${crewColumns}, previous_voyage, cardinality(guest_digests) AS guests,
  departure_mode,
  (SELECT next.id FROM voyages AS next WHERE next.previous_voyage = voyages.id) AS rematch_id,
  (SELECT next.departure_mode FROM voyages AS next WHERE next.previous_voyage = voyages.id) AS rematch_mode`;
type CrewState = Pick<
  Row,
  | "crew_launched"
  | "joined_mask"
  | "crew_revision"
  | "assisted_tides"
  | "crew_signals"
  | "route_recommendations"
  | "helm_seat"
  | "helm_away"
>;

function digest(token: string) {
  return createHash("sha256").update(token).digest();
}

export async function voyageRoutes(
  app: FastifyInstance,
  options: { databaseUrl: string },
) {
  const pool = new Pool({
    connectionString: options.databaseUrl,
    connectionTimeoutMillis: 5000,
  });
  pool.on("error", (err) =>
    app.log.error({ err }, "Idle database connection failed"),
  );
  app.addHook("onClose", () => pool.end());
  try {
    await migrate(pool);
  } catch (error) {
    await pool.end();
    throw error;
  }

  app.addHook("onRequest", async (_request, reply) => {
    reply.header("Cache-Control", "no-store");
  });
  app.setErrorHandler(
    (error: Error & { statusCode?: number }, request, reply) => {
      if (error.statusCode && error.statusCode < 500)
        return reply.code(error.statusCode).send({ error: error.message });
      request.log.error({ err: error }, "Voyage operation failed");
      return reply.code(500).send({ error: "Voyage operation failed." });
    },
  );

  async function load(
    request: FastifyRequest<{ Params: { id: string } }>,
    reply: FastifyReply,
  ) {
    const token = /^Bearer ([A-Za-z0-9_-]{43})$/.exec(
      request.headers.authorization ?? "",
    )?.[1];
    if (!token) {
      reply
        .header("WWW-Authenticate", "Bearer")
        .code(401)
        .send({ error: "Voyage token required." });
      return undefined;
    }
    const result = await pool.query<Row>(
      `SELECT ${roomColumns},
              COALESCE(array_position(guest_digests, $2::bytea), 0) AS seat
         FROM voyages WHERE id = $1 AND (owner_digest = $2 OR $2 = ANY(guest_digests))`,
      [request.params.id, digest(token)],
    );
    const row = result.rows[0];
    if (!row) reply.code(404).send({ error: "Voyage unavailable." });
    return row && { row, token };
  }

  app.post<{
    Body: {
      players?: number;
      prepareCrew?: boolean;
      roster?: unknown;
      challengeId?: unknown;
    } | null;
  }>(
    "/",
    {
      schema: {
        body: {
          type: ["object", "null"],
          additionalProperties: false,
          properties: {
            players: { type: "integer", enum: [2, 3] },
            prepareCrew: { type: "boolean" },
            challengeId: { type: "string", enum: challenges.map((c) => c.id) },
            roster: {
              type: "array",
              minItems: defaultRoster.length,
              maxItems: defaultRoster.length,
              uniqueItems: true,
              items: { type: "string", enum: Object.keys(characters) },
            },
          },
          dependencies: { prepareCrew: ["players"] },
        },
      },
    },
    async (request, reply) => {
      const roster = request.body?.roster ?? defaultRoster;
      if (!isCrewRoster(roster))
        return reply
          .code(400)
          .send({ error: "Choose three different sailors." });
      const requested = request.body?.challengeId;
      if (requested !== undefined && !isChallenge(requested))
        return reply.code(400).send({ error: "Unknown challenge." });
      const challenge = challengeInfo(requested);
      const token = randomBytes(32).toString("base64url");
      const guests = Array.from(
        { length: (request.body?.players ?? 1) - 1 },
        (_, i) => digest(guestToken(token, i + 1)),
      );
      const result = await pool.query<Row>(
        `INSERT INTO voyages (id, owner_digest, rules_version, seed, guest_digests, crew_launched, roster, challenge_id)
          VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING ${roomColumns}, 0 AS seat`,
        [
          randomUUID(),
          digest(token),
          rulesVersion,
          challengeSeed(challenge?.id, rulesVersion) ??
            randomBytes(4).readUInt32BE(),
          guests,
          !request.body?.prepareCrew,
          roster,
          challenge?.id ?? null,
        ],
      );
      const row = result.rows[0];
      if (!row) throw new Error("Created voyage is missing.");
      return reply
        .code(201)
        .send({ ...snapshot(row, replay(row), token), token });
    },
  );

  app.get<{ Params: { id: string } }>(
    "/:id",
    { schema: { params } },
    async (request, reply) => {
      const session = await load(request, reply);
      return session
        ? snapshot(session.row, replay(session.row), session.token)
        : reply;
    },
  );

  app.post<{ Params: { id: string }; Body: { mode?: unknown } | undefined }>(
    "/:id/rematch",
    { schema: { params } },
    async (request, reply) => {
      const session = await load(request, reply);
      if (!session) return reply;
      const { row } = session;
      if (row.seat !== 0 && row.seat !== row.helm_seat)
        return reply.code(403).send({
          error: "The host or sailor at the helm can prepare another voyage.",
        });
      const { phase } = replay(row);
      if (!row.guests || (phase !== "won" && phase !== "lost"))
        return reply
          .code(422)
          .send({ error: "The crew must finish this voyage first." });
      const requested = request.body?.mode;
      if (
        request.body !== undefined &&
        (!request.body ||
          typeof request.body !== "object" ||
          Object.keys(request.body).length !== 1 ||
          !isRetryMode(requested))
      )
        return reply.code(400).send({ error: "Choose a same or fresh deal." });
      const mode = isRetryMode(requested) ? requested : null;
      const nextRoom = (id: string, chosen: RetryMode | null) => {
        if (mode !== null && chosen !== mode)
          return reply.code(409).send({
            error: `The crew already prepared ${chosen ? retryModeName(chosen).toLowerCase() : "another voyage"}. Rejoin that voyage from its report.`,
          });
        return { id, ...(chosen ? { mode: chosen } : {}) };
      };
      if (row.rematch_id) return nextRoom(row.rematch_id, row.rematch_mode);

      // Same-deal retries preserve the original deal and rules. Fresh deals
      // use current rules and remove a fixed charter, which has its own seed.
      // Body-less legacy clients retain their original rematch behaviour.
      const version = mode === "retry" ? row.rules_version : rulesVersion;
      const charter = mode === "fresh" ? null : row.challenge_id;
      const randomSeed = randomBytes(4).readUInt32BE();
      const freshSeed =
        randomSeed === Number(row.seed) ? (randomSeed + 1) >>> 0 : randomSeed;
      const seed =
        mode === "retry"
          ? Number(row.seed)
          : (challengeSeed(charter, version) ?? freshSeed);
      const created = await pool.query<{
        id: string;
        departure_mode: RetryMode | null;
      }>(
        `INSERT INTO voyages (id, owner_digest, rules_version, seed, guest_digests, crew_launched,
          previous_voyage, helm_seat, joined_mask, roster, challenge_id, departure_mode)
          SELECT $2, owner_digest, $3, $4, guest_digests, false, id, $5::smallint, 1 << $5::smallint, roster, $6, $7
          FROM voyages WHERE id = $1
          ON CONFLICT (previous_voyage) DO NOTHING RETURNING id, departure_mode`,
        [row.id, randomUUID(), version, seed, row.seat, charter, mode],
      );
      if (created.rows[0])
        return nextRoom(created.rows[0].id, created.rows[0].departure_mode);
      const existing = await pool.query<{
        id: string;
        departure_mode: RetryMode | null;
      }>("SELECT id, departure_mode FROM voyages WHERE previous_voyage = $1", [
        row.id,
      ]);
      if (!existing.rows[0])
        return reply.code(404).send({ error: "Voyage unavailable." });
      return nextRoom(existing.rows[0].id, existing.rows[0].departure_mode);
    },
  );

  app.put<{ Params: { id: string } }>(
    "/:id/seat",
    { schema: { params } },
    async (request, reply) => {
      const session = await load(request, reply);
      if (!session) return reply;
      const { row, token } = session;
      const seatBit = 1 << row.seat;
      if (row.joined_mask & seatBit) return snapshot(row, replay(row), token);
      const joined = await pool.query<Row>(
        `UPDATE voyages SET joined_mask = joined_mask | $3,
          crew_revision = crew_revision + CASE WHEN (joined_mask & $3) = 0 THEN 1 ELSE 0 END
          WHERE id = $1 RETURNING ${roomColumns}, $2::integer AS seat`,
        [row.id, row.seat, seatBit],
      );
      const saved = joined.rows[0];
      if (!saved) return reply.code(404).send({ error: "Voyage unavailable." });
      return snapshot(saved, replay(saved), token);
    },
  );

  app.put<{
    Params: { id: string };
    Body: {
      seat: number;
      character: CharacterId;
      expectedCrewRevision: number;
    };
  }>(
    "/:id/character",
    {
      schema: {
        params,
        body: {
          type: "object",
          required: ["seat", "character", "expectedCrewRevision"],
          additionalProperties: false,
          properties: {
            seat: {
              type: "integer",
              minimum: 0,
              maximum: defaultRoster.length - 1,
            },
            character: { type: "string", enum: Object.keys(characters) },
            expectedCrewRevision: { type: "integer", minimum: 0 },
          },
        },
      },
    },
    async (request, reply) => {
      const session = await load(request, reply);
      if (!session) return reply;
      const { row, token } = session;
      const { seat, character, expectedCrewRevision } = request.body;
      const canChangeBot = row.seat === 0 && seat > row.guests;
      if (row.seat !== seat && !canChangeBot)
        return reply.code(403).send({ error: "You cannot change that seat." });
      if (
        row.crew_launched ||
        row.departure_mode === "retry" ||
        row.rules_version < rosterRulesVersion ||
        !canChooseCharacter(character, row.rules_version) ||
        expectedCrewRevision !== row.crew_revision ||
        row.roster.some((id, i) => id === character && i !== seat)
      )
        return reply
          .code(409)
          .send({ error: "That sailor is no longer available." });
      if (row.roster[seat] === character)
        return snapshot(row, replay(row), token);

      const roster = row.roster.map((id, i) => (seat === i ? character : id));
      const selected = await pool.query<Row>(
        `UPDATE voyages SET roster = $3, crew_revision = crew_revision + 1
          WHERE id = $1 AND crew_revision = $2 AND NOT crew_launched
          RETURNING ${roomColumns}, $4::integer AS seat`,
        [row.id, expectedCrewRevision, roster, row.seat],
      );
      const saved = selected.rows[0];
      if (!saved)
        return reply.code(409).send({ error: "The crew has changed." });
      return snapshot(saved, replay(saved), token);
    },
  );

  app.put<{ Params: { id: string } }>(
    "/:id/launch",
    { schema: { params } },
    async (request, reply) => {
      const session = await load(request, reply);
      if (!session) return reply;
      const { row, token } = session;
      if (row.seat !== 0 && row.seat !== row.helm_seat)
        return reply.code(403).send({
          error: "The host or sailor at the helm can begin the voyage.",
        });
      if (row.crew_launched) return snapshot(row, replay(row), token);
      if (row.departure_mode && row.joined_mask !== (1 << (row.guests + 1)) - 1)
        return reply.code(409).send({
          error: "All friends must join the next voyage before setting sail.",
        });
      const launched = await pool.query<Row>(
        `UPDATE voyages SET crew_launched = true,
          helm_seen_at = now(),
          crew_revision = crew_revision + CASE WHEN crew_launched THEN 0 ELSE 1 END
          WHERE id = $1 RETURNING ${roomColumns}, $2::integer AS seat`,
        [row.id, row.seat],
      );
      const saved = launched.rows[0];
      if (!saved) return reply.code(404).send({ error: "Voyage unavailable." });
      return snapshot(saved, replay(saved), token);
    },
  );

  app.put<{ Params: { id: string } }>(
    "/:id/presence",
    { schema: { params } },
    async (request, reply) => {
      const session = await load(request, reply);
      if (!session) return reply;
      const { row, token } = session;
      if (!row.crew_launched || !row.guests || row.seat !== row.helm_seat)
        return snapshot(row, replay(row), token);
      const updated = await pool.query<Row>(
        `UPDATE voyages SET helm_seen_at = now()
          WHERE id = $1 AND helm_seat = $2 AND helm_seen_at + interval '15 seconds' <= now()
          RETURNING ${roomColumns}, $2::integer AS seat`,
        [row.id, row.seat],
      );
      const present = updated.rows[0] ?? row;
      return snapshot(present, replay(present), token);
    },
  );

  app.put<{ Params: { id: string } }>(
    "/:id/helm",
    { schema: { params } },
    async (request, reply) => {
      const session = await load(request, reply);
      if (!session) return reply;
      const { row, token } = session;
      const state = replay(row);
      if (
        !row.crew_launched ||
        !row.guests ||
        state.phase === "won" ||
        state.phase === "lost"
      )
        return reply
          .code(422)
          .send({ error: "The crew cannot change the helm right now." });
      if (row.seat === row.helm_seat) return snapshot(row, state, token);
      const updated = await pool.query<Row>(
        `UPDATE voyages SET helm_seat = $2, helm_seen_at = now(), crew_revision = crew_revision + 1,
          route_recommendations = route_recommendations - $2::text
          WHERE id = $1 AND revision = $3 AND helm_seat = $4 AND (${helmExpired})
            AND (joined_mask & (1 << $2::integer)) <> 0
          RETURNING ${roomColumns}, $2::integer AS seat`,
        [row.id, row.seat, row.revision, row.helm_seat],
      );
      const lead = updated.rows[0];
      if (!lead)
        return reply.code(409).send({ error: "The helm is no longer open." });
      return snapshot(lead, state, token);
    },
  );

  app.put<{
    Params: { id: string };
    Body: {
      tide: number;
      signal: CrewSignal | null;
      position?: IntentPosition;
      target?: number | null;
      phase?: "board" | "cards";
    };
  }>(
    "/:id/signal",
    {
      schema: {
        params,
        body: {
          type: "object",
          required: ["tide", "signal"],
          additionalProperties: false,
          properties: {
            tide: {
              type: "integer",
              minimum: 1,
              maximum: lastWatch({ rulesVersion }),
            },
            position: { type: "string", enum: intentPositions },
            target: { type: ["integer", "null"], minimum: 0, maximum: 2 },
            phase: { type: "string", enum: ["board", "cards"] },
            signal: {
              anyOf: [{ type: "string", enum: crewSignals }, { type: "null" }],
            },
          },
        },
      },
    },
    async (request, reply) => {
      const session = await load(request, reply);
      if (!session) return reply;
      const { row, token } = session;
      const {
        tide,
        signal,
        position = "either",
        target = null,
        phase,
      } = request.body;
      const state = replay(row);
      if (
        isPlanSignal(signal) &&
        (row.rules_version < responsibilityRulesVersion ||
          (state.phase !== "board" && state.acted.includes(row.seat)))
      )
        return reply.code(422).send({
          error: "Planning flags are for sailors who have not played.",
        });
      if (
        state.tide !== tide ||
        !["board", "cards"].includes(state.phase) ||
        (phase !== undefined && phase !== state.phase)
      )
        return reply
          .code(409)
          .send({ error: "Signals are open during boarding and card play." });
      const intent = signal === null ? null : { signal, position, target };
      if (
        intent &&
        (!isCrewIntent(intent) ||
          !visibleIntent(
            intent,
            state.phase,
            state.swimmer,
            state.acted,
            row.seat,
          ))
      )
        return reply
          .code(422)
          .send({ error: "That signal does not match the sailor's position." });
      // Legacy string flags remain valid. Preserve simple requests as strings
      // for backwards-compatible storage and use structured JSON for targets.
      const stored =
        intent && (position !== "either" || target !== null) ? intent : signal;
      const result = await pool.query<Row>(
        `UPDATE voyages SET
          crew_signals = CASE WHEN $4::jsonb IS NULL THEN crew_signals - $3::text
            ELSE crew_signals || jsonb_build_object($3::text, $4::jsonb) END,
          crew_revision = crew_revision + CASE WHEN crew_signals -> $3::text IS DISTINCT FROM $4::jsonb THEN 1 ELSE 0 END
          WHERE id = $1 AND revision = $2 RETURNING ${roomColumns}, $3::integer AS seat`,
        [
          row.id,
          row.revision,
          row.seat,
          stored === null ? null : JSON.stringify(stored),
        ],
      );
      const saved = result.rows[0];
      if (!saved) return reply.code(409).send({ error: "The tide changed." });
      return snapshot(saved, state, token);
    },
  );

  app.put<{
    Params: { id: string };
    Body: {
      expectedRevision: number;
      expectedHelmSeat?: number;
      routeId: string | null;
    };
  }>(
    "/:id/route-recommendation",
    {
      schema: {
        params,
        body: {
          type: "object",
          required: ["expectedRevision", "routeId"],
          additionalProperties: false,
          properties: {
            expectedRevision: {
              type: "integer",
              minimum: 0,
              maximum: 2147483647,
            },
            expectedHelmSeat: { type: "integer", minimum: 0, maximum: 2 },
            routeId: {
              anyOf: [
                { type: "string", minLength: 1, maxLength: 64 },
                { type: "null" },
              ],
            },
          },
        },
      },
    },
    async (request, reply) => {
      const session = await load(request, reply);
      if (!session) return reply;
      const { row, token } = session;
      const { expectedRevision, routeId } = request.body;
      const conflict = () =>
        reply.code(409).send({ error: "The route decision has changed." });
      if (
        !row.crew_launched ||
        row.revision !== expectedRevision ||
        (request.body.expectedHelmSeat !== undefined &&
          request.body.expectedHelmSeat !== row.helm_seat)
      )
        return conflict();
      const state = replay(row);
      if (state.phase !== "event") return conflict();
      if (row.seat === courseSeat(state, row.guests + 1, row.helm_seat))
        return reply
          .code(403)
          .send({ error: "The responsible sailor chooses the route." });
      if (routeId !== null && !moves(state).some(({ id }) => id === routeId))
        return reply.code(422).send({ error: "This route is unavailable." });
      const result = await pool.query<Row>(
        `UPDATE voyages SET
          route_recommendations = CASE WHEN $4::text IS NULL THEN route_recommendations - $3::text
            ELSE route_recommendations || jsonb_build_object($3::text, $4::text) END,
          crew_revision = crew_revision + CASE WHEN route_recommendations ->> $3::text IS DISTINCT FROM $4::text THEN 1 ELSE 0 END
          WHERE id = $1 AND revision = $2 AND helm_seat = $5
          RETURNING ${roomColumns}, $3::integer AS seat`,
        [row.id, expectedRevision, row.seat, routeId, row.helm_seat],
      );
      const saved = result.rows[0];
      if (!saved) return conflict();
      return snapshot(saved, state, token);
    },
  );

  app.put<{
    Params: { id: string };
    Body: { expectedRevision: number; sailor: number; offer: boolean };
  }>(
    "/:id/volunteers",
    {
      schema: {
        params,
        body: {
          type: "object",
          required: ["expectedRevision", "sailor", "offer"],
          properties: {
            expectedRevision: {
              type: "integer",
              minimum: 0,
              maximum: 2147483647,
            },
            sailor: { type: "integer", minimum: 0, maximum: 2 },
            offer: { type: "boolean" },
          },
        },
      },
    },
    async (request, reply) => {
      const session = await load(request, reply);
      if (!session) return reply;
      const { row, token } = session;
      const { expectedRevision, sailor, offer } = request.body;
      if (row.revision !== expectedRevision)
        return reply.code(409).send({ error: "The voyage has changed." });
      const state = replay(row);
      if (state.phase !== "board" || !row.guests || sailor !== row.seat)
        return reply
          .code(422)
          .send({ error: "This sailor cannot volunteer now." });
      const update = await pool.query<
        Pick<Row, "volunteer_mask" | "offer_revision"> & CrewState
      >(
        `UPDATE voyages SET volunteer_mask = CASE WHEN $3 THEN volunteer_mask | $4 ELSE volunteer_mask & ~$4 END,
          offer_revision = offer_revision + CASE WHEN ((volunteer_mask & $4) <> 0) = $3 THEN 0 ELSE 1 END
        WHERE id = $1 AND revision = $2
        RETURNING volunteer_mask, offer_revision, ${crewColumns}`,
        [row.id, expectedRevision, offer, 1 << sailor],
      );
      const saved = update.rows[0];
      if (!saved) return reply.code(409).send({ error: "Boarding has ended." });
      return snapshot({ ...row, ...saved }, state, token);
    },
  );

  app.post<{
    Params: { id: string };
    Body: {
      expectedRevision: number;
      moveId?: string;
      assistSailor?: number;
      expectedOfferRevision?: number;
      expectedHelmSeat?: number;
    };
  }>(
    "/:id/moves",
    {
      schema: {
        params,
        body: {
          type: "object",
          required: ["expectedRevision"],
          oneOf: [{ required: ["moveId"] }, { required: ["assistSailor"] }],
          properties: {
            expectedRevision: {
              type: "integer",
              minimum: 0,
              maximum: 2147483647,
            },
            expectedHelmSeat: { type: "integer", minimum: 0, maximum: 2 },
            expectedOfferRevision: {
              type: "integer",
              minimum: 0,
              maximum: 2147483647,
            },
            moveId: { type: "string", minLength: 1, maxLength: 64 },
            assistSailor: { type: "integer", minimum: 0, maximum: 2 },
          },
        },
      },
    },
    async (request, reply) => {
      const session = await load(request, reply);
      if (!session) return reply;
      const { row, token } = session;
      const { expectedRevision, moveId, assistSailor } = request.body;
      const conflict = () =>
        reply
          .code(409)
          .send({ error: "Voyage changed. Reload before choosing a move." });
      if (
        row.revision !== expectedRevision ||
        (request.body.expectedHelmSeat !== undefined &&
          request.body.expectedHelmSeat !== row.helm_seat) ||
        (request.body.expectedOfferRevision !== undefined &&
          request.body.expectedOfferRevision !== row.offer_revision)
      )
        return conflict();
      const before = replay(row);
      const players = row.guests + 1;
      const next = resolveOrder(row, before, moveId, assistSailor);
      if (!next)
        return reply.code(422).send({ error: "This move is unavailable." });
      const assisted =
        assistSailor !== undefined && assistSailor < players
          ? { [assistSailor]: before.tide }
          : {};
      // PostgreSQL checks this condition again after waiting for a concurrent writer.
      const updated = await pool.query<
        Pick<Row, "revision" | "volunteer_mask"> & CrewState
      >(
        `UPDATE voyages SET moves = moves || $1::text[], volunteer_mask = 0,
          assisted_tides = assisted_tides || $5::jsonb,
          crew_signals = CASE WHEN $6::boolean THEN '{}'::jsonb ELSE crew_signals END,
          route_recommendations = CASE WHEN $6::boolean THEN '{}'::jsonb ELSE route_recommendations END,
          helm_seen_at = CASE WHEN helm_seat = $8 THEN now() ELSE helm_seen_at END
          WHERE id = $2 AND revision = $3 AND offer_revision = $4 AND helm_seat = $7
          RETURNING revision, volunteer_mask, ${crewColumns}`,
        [
          next.history,
          row.id,
          expectedRevision,
          row.offer_revision,
          JSON.stringify(assisted),
          before.phase === "event",
          row.helm_seat,
          row.seat,
        ],
      );
      const saved = updated.rows[0];
      if (!saved) return conflict();
      return snapshot({ ...row, ...saved }, next.state, token);
    },
  );
}
