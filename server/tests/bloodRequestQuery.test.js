const test = require("node:test");
const assert = require("node:assert/strict");
const BloodRequest = require("../models/BloodRequest");
const { getBloodRequests } = require("../controllers/bloodRequestController");

const invokeQuery = async (t, safeQuery) => {
    const originalUpdateMany = BloodRequest.updateMany;
    const originalFind = BloodRequest.find;
    let capturedFilter;

    BloodRequest.updateMany = async () => ({});
    BloodRequest.find = (filter) => {
        capturedFilter = filter;
        return {
            populate() {
                return this;
            },
            async sort() {
                return [];
            },
        };
    };

    t.after(() => {
        BloodRequest.updateMany = originalUpdateMany;
        BloodRequest.find = originalFind;
    });

    const response = {
        statusCode: null,
        body: null,
        status(code) {
            this.statusCode = code;
            return this;
        },
        json(body) {
            this.body = body;
            return this;
        },
    };

    await getBloodRequests({ safeQuery }, response);
    return { response, capturedFilter };
};

test("blood-request search treats regex characters as literal text", async (t) => {
    const { response, capturedFilter } = await invokeQuery(t, {
        search: ".*",
        district: "[a-z]+",
    });

    assert.equal(response.statusCode, 200);
    assert.equal(capturedFilter.$or[0].patientName.$regex, "\\.\\*");
    assert.equal(capturedFilter.location.$regex, "\\[a-z\\]\\+");
});

test("invalid blood-request filters and oversized query values are rejected", async (t) => {
    for (const query of [
        { status: "$ne" },
        { urgency: "Critical" },
        { search: "x".repeat(101) },
        { district: { "$ne": "" } },
    ]) {
        const { response, capturedFilter } = await invokeQuery(t, query);
        assert.equal(response.statusCode, 400);
        assert.equal(capturedFilter, undefined);
    }
});
