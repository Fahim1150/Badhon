const test = require("node:test");
const assert = require("node:assert/strict");
const { serializeBloodRequest } = require("../utils/privacy");

const request = {
    _id: "request-1",
    requester: { _id: "owner-1", name: "Request Owner", email: "owner@example.com" },
    patientName: "Patient",
    bloodGroup: "O+",
    location: "Dhaka",
    hospital: "General Hospital",
    status: "Matched",
    contactNumber: "01712345678",
    notes: "Coordinate at the front desk",
    matchedDonor: {
        _id: "donor-1",
        name: "Donor",
        phone: "01812345678",
    },
    matchedDonorUser: "donor-user-1",
    responses: [
        {
            user: "donor-user-1",
            status: "Accepted",
            message: "I can donate",
            donorPhone: "01812345678",
        },
        {
            user: "donor-user-2",
            status: "Declined",
            message: "Unavailable",
            donorPhone: "01912345678",
        },
    ],
};

test("public and unrelated viewers do not receive private request fields", () => {
    for (const viewer of [{}, { userId: "other-user", role: "USER" }]) {
        const result = serializeBloodRequest(request, viewer);

        assert.equal(result.contactNumber, undefined);
        assert.equal(result.notes, undefined);
        assert.equal(result.requester, undefined);
        assert.equal(result.matchedDonor, undefined);
        assert.equal(result.responses, undefined);
        assert.equal(result.patientName, "Patient");
    }
});

test("request owner and administrator retain full request details", () => {
    for (const viewer of [
        { userId: "owner-1", role: "USER" },
        { userId: "admin-1", role: "ADMIN" },
    ]) {
        const result = serializeBloodRequest(request, viewer);

        assert.equal(result.contactNumber, request.contactNumber);
        assert.equal(result.requester.email, "owner@example.com");
        assert.equal(result.responses.length, 2);
    }
});

test("a donor who accepted may see coordination contact but not other responses", () => {
    const result = serializeBloodRequest(request, {
        userId: "donor-user-1",
        role: "USER",
    });

    assert.equal(result.contactNumber, request.contactNumber);
    assert.equal(result.notes, request.notes);
    assert.equal(result.requester, undefined);
    assert.equal(result.matchedDonor, undefined);
    assert.equal(result.responses, undefined);
});

test("a former matched donor loses coordination contact after the match ends", () => {
    const result = serializeBloodRequest(
        { ...request, status: "Fulfilled" },
        { userId: "donor-user-1", role: "USER" }
    );

    assert.equal(result.contactNumber, undefined);
    assert.equal(result.notes, undefined);
});
