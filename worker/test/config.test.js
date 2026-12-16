import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

test("worker configuration uses the Firebase project and a SQLite rate limiter without secrets in vars", () => {
    const configPath = new URL("../wrangler.jsonc", import.meta.url);
    const config = JSON.parse(readFileSync(configPath, "utf8"));
    assert.equal(config.main, "src/index.js");
    assert.equal(config.vars.FIREBASE_PROJECT_ID, "bobby-bcbfe");
    assert.equal("OPENROUTER_API_KEY" in config.vars, false);
    assert.deepEqual(config.durable_objects.bindings, [
        { name: "AI_RATE_LIMITER", class_name: "AIUserRateLimiter" }
    ]);
    assert.deepEqual(config.migrations[0].new_sqlite_classes, ["AIUserRateLimiter"]);
});

test("Firebase CLI configuration remains valid JSON", () => {
    const firebasePath = new URL("../../firebase.json", import.meta.url);
    const config = JSON.parse(readFileSync(firebasePath, "utf8"));
    assert.equal(config.firestore.rules, "firestore.rules");
});