import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { SourceTextModule } from "node:vm";

test("application inline module parses as valid JavaScript", () => {
    const appPath = new URL("../../index.html", import.meta.url);
    const html = readFileSync(appPath, "utf8");
    const match = html.match(/<script type="module">([\s\S]*?)<\/script>/);
    assert.ok(match, "index.html should contain the Firebase application module");
    assert.doesNotThrow(() => new SourceTextModule(match[1]));
});

test("guest favorites recover from invalid or unavailable local storage", () => {
    const appPath = new URL("../../index.html", import.meta.url);
    const html = readFileSync(appPath, "utf8");
    const match = html.match(/function readGuestFavorites\(\) \{[\s\S]*?\n\}/);
    assert.ok(match, "the app should read guest favorites through a safe helper");
    const makeReader = getItem => new Function("localStorage", "console", `${match[0]}; return readGuestFavorites;`)({ getItem }, { warn() {} });

    assert.deepEqual(makeReader(() => "not JSON")(), []);
    assert.deepEqual(makeReader(() => JSON.stringify({ favorite: "game-1" }))(), []);
    assert.deepEqual(makeReader(() => JSON.stringify(["game-1", 42, "game-2"]))(), ["game-1", "game-2"]);
    assert.deepEqual(makeReader(() => { throw new Error("storage disabled"); })(), []);
});

test("application module never embeds an OpenRouter secret or calls OpenRouter directly", () => {
    const appPath = new URL("../../index.html", import.meta.url);
    const html = readFileSync(appPath, "utf8");
    const match = html.match(/<script type="module">([\s\S]*?)<\/script>/);
    assert.ok(match, "index.html should contain the Firebase application module");
    assert.doesNotMatch(match[1], /OPENROUTER_API_KEY|sk-or-v1-[A-Za-z0-9_-]+/);
    assert.doesNotMatch(match[1], /openrouter\.ai\/api\/v1\/chat\/completions/i);
});