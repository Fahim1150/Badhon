const test = require("node:test");
const assert = require("node:assert/strict");
const sanitizeInput = require("../middleware/sanitizeMiddleware");
const { escapeRegex, isOptionalStringWithin } = require("../utils/query");

test("query sanitization removes MongoDB operators without changing valid values", () => {
    const req = {
        body: {},
        params: {},
        query: {
            search: "Dhaka",
            filter: { "$ne": "blocked", district: "Mirpur" },
        },
    };

    sanitizeInput(req, {}, () => {});

    assert.equal(req.safeQuery.search, "Dhaka");
    assert.equal(req.safeQuery.filter.district, "Mirpur");
    assert.equal(Object.hasOwn(req.safeQuery.filter, "$ne"), false);
});

test("query values are bounded scalar strings and regex metacharacters are literal", () => {
    assert.equal(isOptionalStringWithin("Dhaka", 100), true);
    assert.equal(isOptionalStringWithin(["Dhaka"], 100), false);
    assert.equal(isOptionalStringWithin({ "$ne": "" }, 100), false);
    assert.equal(isOptionalStringWithin("x".repeat(101), 100), false);
    assert.equal(escapeRegex(".*[a-z]+"), "\\.\\*\\[a-z\\]\\+");
});
