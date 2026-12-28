const test = require("node:test");
const assert = require("node:assert/strict");
const User = require("../models/User");
const { createUser, updateUser } = require("../controllers/userController");

const invokeUpdate = async (body, existingUser) => {
    const originalFindById = User.findById;
    User.findById = async () => existingUser;

    const response = {
        statusCode: null,
        body: null,
        status(code) {
            this.statusCode = code;
            return this;
        },
        json(result) {
            this.body = result;
            return this;
        },
    };

    try {
        await updateUser({ body, params: { id: "user-1" } }, response);
    } finally {
        User.findById = originalFindById;
    }

    return response;
};

test("admin update response contains only allowlisted user fields", async () => {
    const user = {
        _id: "user-1",
        name: "Old Name",
        email: "old@example.com",
        role: "USER",
        password: "hashed-password",
        createdAt: new Date("2026-01-01T00:00:00.000Z"),
        updatedAt: new Date("2026-01-01T00:00:00.000Z"),
        async save() {},
    };

    const response = await invokeUpdate(
        { name: "New Name", email: "NEW@example.com" },
        user
    );

    assert.equal(response.statusCode, 200);
    assert.equal(response.body.name, "New Name");
    assert.equal(response.body.email, "new@example.com");
    assert.equal(response.body.password, undefined);
});

test("general user update rejects password and protected fields", async () => {
    for (const body of [
        { password: "new-password" },
        { isAdmin: true },
    ]) {
        const response = await invokeUpdate(body, null);
        assert.equal(response.statusCode, 400);
        assert.equal(response.body.password, undefined);
    }
});

test("admin-created user response does not return the password hash", async (t) => {
    const originalCreate = User.create;
    User.create = async (data) => ({
        _id: "created-user",
        ...data,
        createdAt: new Date("2026-01-01T00:00:00.000Z"),
        updatedAt: new Date("2026-01-01T00:00:00.000Z"),
    });
    t.after(() => {
        User.create = originalCreate;
    });

    const response = {
        statusCode: null,
        body: null,
        status(code) {
            this.statusCode = code;
            return this;
        },
        json(result) {
            this.body = result;
            return this;
        },
    };

    await createUser(
        {
            body: {
                name: "New User",
                email: "NEW@example.com",
                password: "passphrase",
                unexpected: "ignored",
            },
        },
        response
    );

    assert.equal(response.statusCode, 201);
    assert.equal(response.body.email, "new@example.com");
    assert.equal(response.body.password, undefined);
});
