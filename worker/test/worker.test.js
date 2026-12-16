import test from "node:test";
import assert from "node:assert/strict";
import worker, { AIUserRateLimiter, extractSseFrames, firestoreRunQueryUrl, verifyFirebaseIdToken } from "../src/index.js";

function makeLimiter() {
    const state = { row: null };
    const context = {
        storage: {
            sql: {
                exec(statement, ...values) {
                    if (statement.startsWith("SELECT")) {
                        return { toArray: () => state.row ? [{ ...state.row }] : [] };
                    }
                    if (statement.startsWith("INSERT")) {
                        const [day, now] = values;
                        const count = state.row?.day === day ? state.row.request_count + 1 : 1;
                        state.row = { day, request_count: count, last_request_ms: now };
                        return { toArray: () => [] };
                    }
                    return { toArray: () => [] };
                }
            },
            transactionSync(callback) { return callback(); }
        },
        blockConcurrencyWhile(callback) { callback(); }
    };
    return { limiter: new AIUserRateLimiter(context), state };
}

async function limitRequest(limiter, action, now, dailyLimit = 2, cooldownSeconds = 3) {
    const response = await limiter.fetch(new Request("https://ai-limiter/request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, now, dailyLimit, cooldownSeconds })
    }));
    return { status: response.status, body: await response.json() };
}

test("worker rejects requests without a Firebase ID token", async () => {
    const response = await worker.fetch(new Request("https://worker.example/settings"), {
        FIREBASE_PROJECT_ID: "test-project",
        AI_ALLOWED_ORIGINS: "https://app.example"
    });
    assert.equal(response.status, 401);
    assert.match((await response.json()).error, /sign in/i);
});

test("worker rejects browser origins outside the configured allowlist", async () => {
    const response = await worker.fetch(new Request("https://worker.example/settings", {
        headers: { Origin: "https://unapproved.example" }
    }), {
        FIREBASE_PROJECT_ID: "test-project",
        AI_ALLOWED_ORIGINS: "https://app.example"
    });
    assert.equal(response.status, 403);
});

test("Firestore runQuery URLs carry the required collection/document parent", () => {
    const env = { FIREBASE_PROJECT_ID: "test-project" };
    assert.equal(
        firestoreRunQueryUrl(env, []),
        "https://firestore.googleapis.com/v1/projects/test-project/databases/(default)/documents:runQuery"
    );
    assert.equal(
        firestoreRunQueryUrl(env, ["users", "uid-1", "aiConversations", "conv-1"]),
        "https://firestore.googleapis.com/v1/projects/test-project/databases/(default)/documents/users/uid-1/aiConversations/conv-1:runQuery"
    );
});

test("SSE parser recognizes a CRLF frame delimiter split across stream chunks", () => {
    const frame = 'data: {"choices":[{"delta":{"content":"hello"}}]}';
    const firstChunk = extractSseFrames("", `${frame}\r\n\r`);
    const secondChunk = extractSseFrames(firstChunk.buffer, "\n");

    assert.deepEqual([...firstChunk.frames, ...secondChunk.frames], [frame]);
});

test("Firebase ID tokens with the wrong project audience are rejected before key lookup", async () => {
    const encode = value => Buffer.from(JSON.stringify(value)).toString("base64url");
    const now = Math.floor(Date.now() / 1000);
    const header = encode({ alg: "RS256", kid: "not-used" });
    const claims = encode({
        aud: "other-project",
        iss: "https://securetoken.google.com/other-project",
        sub: "user-123",
        exp: now + 3600,
        iat: now,
        auth_time: now
    });
    await assert.rejects(verifyFirebaseIdToken(`${header}.${claims}.signature`, "test-project"), /invalid or expired/i);
});

test("durable limiter applies cooldown, atomic daily limits, and status at quota", async () => {
    const { limiter, state } = makeLimiter();
    const first = await limitRequest(limiter, "reserve", 10000);
    assert.equal(first.status, 200);
    assert.equal(first.body.remainingRequests, 1);
    assert.equal(state.row.request_count, 1);

    const coolingDown = await limitRequest(limiter, "reserve", 10000);
    assert.equal(coolingDown.status, 429);
    assert.equal(coolingDown.body.retryAfterSeconds, 3);
    assert.equal(state.row.request_count, 1);

    const second = await limitRequest(limiter, "reserve", 13000);
    assert.equal(second.status, 200);
    assert.equal(second.body.remainingRequests, 0);
    assert.equal(state.row.request_count, 2);

    const limited = await limitRequest(limiter, "reserve", 16000);
    assert.equal(limited.status, 429);
    assert.match(limited.body.error, /daily AI limit/i);
    const status = await limitRequest(limiter, "status", 16000);
    assert.equal(status.status, 200);
    assert.equal(status.body.remainingRequests, 0);

    const nextDay = await limitRequest(limiter, "reserve", 86410000);
    assert.equal(nextDay.status, 200);
    assert.equal(nextDay.body.remainingRequests, 1);
    assert.equal(state.row.request_count, 1);
});