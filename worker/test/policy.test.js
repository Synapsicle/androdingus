import test from "node:test";
import assert from "node:assert/strict";
import {
    createOpenRouterPayload,
    filterFreeModels,
    isExplicitFreeModelId,
    liveFreeModelIds,
    approvedFreeModelIds,
    resolveSelectedFreeModel
} from "../src/policy.js";

test("accepts only explicit free model IDs", () => {
    assert.equal(isExplicitFreeModelId("provider/model:free"), true);
    assert.equal(isExplicitFreeModelId("openrouter/free"), false);
    assert.equal(isExplicitFreeModelId("provider/model"), false);
    assert.equal(isExplicitFreeModelId("provider/model:free:thinking"), false);
    assert.equal(isExplicitFreeModelId("provider/model:free extra"), false);
});

test("model catalog filtering excludes paid, router, and non-chat entries", () => {
    assert.deepEqual(filterFreeModels([
        { id: "vendor/b:free", name: "Beta", endpoints: ["/api/v1/chat/completions"] },
        { id: "vendor/paid", name: "Paid" },
        { id: "openrouter/free", name: "Router" },
        { id: "vendor/old:free", name: "Old", endpoints: ["/api/v1/embeddings"] },
        { id: "vendor/a:free", name: "Alpha" }
    ]), [
        { id: "vendor/a:free", name: "Alpha" },
        { id: "vendor/b:free", name: "Beta" }
    ]);
});

test("approved list is deduplicated and checked against current free catalog", () => {
    const available = new Set(["vendor/a:free", "vendor/b:free"]);
    assert.deepEqual(approvedFreeModelIds({ approvedModels: [
        "vendor/a:free", "vendor/a:free", "vendor/paid", "vendor/deprecated:free"
    ] }, available), ["vendor/a:free"]);
    assert.deepEqual([...liveFreeModelIds([{ id: "vendor/a:free" }, { id: "vendor/paid" }])], ["vendor/a:free"]);
});

test("rejects paid, unapproved, deprecated, and router selections without fallback", () => {
    const config = {
        defaultModel: "vendor/default:free",
        userModelSelectionEnabled: true,
        approvedModels: ["vendor/default:free", "vendor/approved:free"]
    };
    const available = new Set(["vendor/default:free", "vendor/approved:free", "vendor/paid"]);
    assert.equal(resolveSelectedFreeModel(config, "vendor/approved:free", available), "vendor/approved:free");
    for (const model of ["vendor/paid", "vendor/deprecated:free", "openrouter/free"]) {
        assert.throws(() => resolveSelectedFreeModel(config, model, available), /explicitly free|unavailable|not approved/i);
    }
    assert.throws(() => resolveSelectedFreeModel({ ...config, defaultModel: "openrouter/free" }, "", available), /no available free model/i);
});

test("disabling user selection pins every request to the admin default", () => {
    const config = {
        defaultModel: "vendor/default:free",
        userModelSelectionEnabled: false,
        approvedModels: ["vendor/other:free"]
    };
    const available = new Set(["vendor/default:free", "vendor/other:free"]);
    assert.equal(resolveSelectedFreeModel(config, undefined, available), "vendor/default:free");
    assert.throws(() => resolveSelectedFreeModel(config, "vendor/other:free", available), /unavailable|not approved/i);
});

test("OpenRouter request explicitly disables downstream fallbacks and rejects routers", () => {
    const payload = createOpenRouterPayload("vendor/model:free", [{ role: "user", content: "Hi" }]);
    assert.equal(payload.model, "vendor/model:free");
    assert.equal(payload.stream, true);
    assert.equal(payload.provider.allow_fallbacks, false);
    assert.throws(() => createOpenRouterPayload("openrouter/free", []), /explicitly free/);
});