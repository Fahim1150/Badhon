const test = require("node:test");
const assert = require("node:assert/strict");
const { register } = require("../controllers/authController");

const invokeRegister = async (name) => {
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

    await register(
        {
            body: {
                name,
                email: "new-user@example.com",
                password: "passphrase",
            },
        },
        response
    );

    return response;
};

test("registration rejects names containing numbers", async () => {
    for (const name of ["12345", "Amina2"]) {
        const response = await invokeRegister(name);
        assert.equal(response.statusCode, 400);
        assert.match(response.body.message, /Name can contain letters/);
    }
});
