import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const rules = readFileSync(new URL("../../firestore.rules", import.meta.url), "utf8");
const app = readFileSync(new URL("../../index.html", import.meta.url), "utf8");
const indexConfig = JSON.parse(readFileSync(new URL("../../firestore.indexes.json", import.meta.url), "utf8"));

test("friends-only profile access and comments require reciprocal friendship", () => {
    const profileMatch = rules.match(/function canReadProfile\(uid\) \{([\s\S]*?)\n    \}/);
    assert.ok(profileMatch, "profile access should be checked by canReadProfile");
    assert.match(profileMatch[1], /friendsWith\(uid, request\.auth\.uid\)/);
    assert.doesNotMatch(profileMatch[1], /users\/\$\(uid\)\/friends\/\$\(request\.auth\.uid\)/);

    const commentsMatch = rules.match(/match \/comments\/\{commentId\} \{([\s\S]*?)\n      \}/);
    assert.ok(commentsMatch, "profile comments should have an explicit create rule");
    assert.match(commentsMatch[1], /friendsWith\(uid, request\.auth\.uid\)/);
    assert.doesNotMatch(commentsMatch[1], /users\/\$\(uid\)\/friends\/\$\(request\.auth\.uid\)/);
});

test("leaderboard query and indexes comply with public profile list access", () => {
    const leaderboardMatch = app.match(/function openLeaderboards\(\) \{([\s\S]*?)\/\* ====================== Notifications/);
    assert.ok(leaderboardMatch, "leaderboards should have an explicit query implementation");
    assert.match(leaderboardMatch[1], /where\("profileVisibility", "==", "public"\)/);
    assert.match(rules, /allow list: if signedIn\(\)\s*&& \(isAdmin\(\) \|\| resource\.data\.profileVisibility == 'public'\);/);

    for (const field of ["gamesPlayed", "achCount", "bestStreak", "messagesSent"]) {
        assert.ok(indexConfig.indexes.some(index => index.collectionGroup === "users"
            && index.fields.some(item => item.fieldPath === "profileVisibility" && item.order === "ASCENDING")
            && index.fields.some(item => item.fieldPath === field && item.order === "DESCENDING")),
        `the users collection should have a composite index for ${field}`);
    }
});