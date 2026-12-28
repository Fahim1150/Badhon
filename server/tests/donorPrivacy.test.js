const test = require("node:test");
const assert = require("node:assert/strict");
const Donor = require("../models/Donor");
const { getDonorById } = require("../controllers/donorController");

const callGetDonor = async (t, viewer, available = false) => {
    const originalFindById = Donor.findById;
    Donor.findById = async () => ({
        _id: "donor-1",
        user: "donor-user",
        name: "Donor",
        email: "donor@example.com",
        phone: "01712345678",
        bloodGroup: "O+",
        district: "Dhaka",
        available,
        lastDonationDate: null,
        toObject() {
            return { ...this };
        },
    });
    t.after(() => {
        Donor.findById = originalFindById;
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

    await getDonorById(
        { params: { id: "donor-1" }, user: viewer },
        response
    );
    return response;
};

test("another authenticated user cannot read an unavailable donor's contacts", async (t) => {
    const response = await callGetDonor(t, { userId: "other-user", role: "USER" });

    assert.equal(response.statusCode, 200);
    assert.equal(response.body.phone, undefined);
    assert.equal(response.body.email, undefined);
});

test("donor and administrator may read unavailable donor contact details", async (t) => {
    for (const viewer of [
        { userId: "donor-user", role: "USER" },
        { userId: "admin-user", role: "ADMIN" },
    ]) {
        const response = await callGetDonor(t, viewer);

        assert.equal(response.body.phone, "01712345678");
        assert.equal(response.body.email, "donor@example.com");
    }
});

test("available donor contact visibility by ID remains compatible", async (t) => {
    const response = await callGetDonor(
        t,
        { userId: "other-user", role: "USER" },
        true
    );

    assert.equal(response.body.available, true);
    assert.equal(response.body.phone, "01712345678");
    assert.equal(response.body.email, "donor@example.com");
});
