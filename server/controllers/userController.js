const User = require("../models/User");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { getJwtSecret } = require("../config/security");
const { serializeUser } = require("../utils/privacy");

const getMyProfile = async (req, res) => {
    try {
        const user = await User.findById(req.user.userId).select("-password");

        if (!user) {
            return res.status(404).json({ message: "User not found" });
        }

        return res.status(200).json(user);
    } catch (error) {
        console.error("Get user profile error:", error.message);
        return res.status(500).json({ message: "Unable to load user profile" });
    }
};

const updateMyProfile = async (req, res) => {
    const name = typeof req.body.name === "string" ? req.body.name.trim() : "";
    const email = typeof req.body.email === "string"
        ? req.body.email.trim().toLowerCase()
        : "";

    if (name.length < 2 || name.length > 100) {
        return res.status(400).json({
            message: "Name must be between 2 and 100 characters",
        });
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return res.status(400).json({ message: "Please provide a valid email" });
    }

    try {
        const user = await User.findByIdAndUpdate(
            req.user.userId,
            { name, email },
            { new: true, runValidators: true, select: "-password" }
        );

        if (!user) {
            return res.status(404).json({ message: "User not found" });
        }

        return res.status(200).json(user);
    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({ message: "Email is already in use" });
        }

        console.error("Update user profile error:", error.message);
        return res.status(400).json({ message: error.message });
    }
};

// Create User
const createUser = async (req, res) => {
    try {
        const { name, email, password, role } = req.body;

        if (
            typeof name !== "string" ||
            name.trim().length < 2 ||
            name.trim().length > 100 ||
            typeof email !== "string" ||
            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ||
            typeof password !== "string" ||
            password.length < 8 ||
            (role !== undefined && !["USER", "ADMIN"].includes(role))
        ) {
            return res.status(400).json({ message: "Invalid user details" });
        }

        const user = await User.create({
            name: name.trim(),
            email: email.trim().toLowerCase(),
            password: await bcrypt.hash(password, 10),
            role: role || "USER",
        });

        res.status(201).json(serializeUser(user));
    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({ message: "Email is already in use" });
        }

        res.status(400).json({
            message: error.message,
        });
    }
};

// Get All Users
const getUsers = async (req, res) => {
    try {
        const users = await User.find().select("-password");

        res.status(200).json(users);
    } catch (error) {
        res.status(500).json({
            message: error.message,
        });
    }
};

// Get User By ID
const getUserById = async (req, res) => {
    try {
        const user = await User.findById(req.params.id).select("-password");

        if (!user) {
            return res.status(404).json({
                message: "User not found",
            });
        }

        res.status(200).json(user);
    } catch (error) {
        res.status(500).json({
            message: error.message,
        });
    }
};

// Update User
const updateUser = async (req, res) => {
    const body = req.body;
    const allowedFields = new Set(["name", "email", "role"]);

    if (!body || typeof body !== "object" || Array.isArray(body)) {
        return res.status(400).json({ message: "Invalid user update" });
    }

    if (Object.hasOwn(body, "password")) {
        return res.status(400).json({
            message: "Password cannot be changed through this endpoint",
        });
    }

    if (Object.keys(body).some((field) => !allowedFields.has(field))) {
        return res.status(400).json({
            message: "Only name, email and role can be updated",
        });
    }

    if (Object.keys(body).length === 0) {
        return res.status(400).json({ message: "No user fields provided" });
    }

    if (
        body.name !== undefined &&
        (typeof body.name !== "string" ||
            body.name.trim().length < 2 ||
            body.name.trim().length > 100)
    ) {
        return res.status(400).json({
            message: "Name must be between 2 and 100 characters",
        });
    }

    if (
        body.email !== undefined &&
        (typeof body.email !== "string" ||
            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.email.trim()))
    ) {
        return res.status(400).json({ message: "Please provide a valid email" });
    }

    if (
        body.role !== undefined &&
        !["USER", "ADMIN"].includes(body.role)
    ) {
        return res.status(400).json({ message: "Role must be USER or ADMIN" });
    }

    try {
        const user = await User.findById(req.params.id);

        if (!user) {
            return res.status(404).json({
                message: "User not found",
            });
        }

        if (body.name !== undefined) {
            user.name = body.name.trim();
        }

        if (body.email !== undefined) {
            user.email = body.email.trim().toLowerCase();
        }

        if (body.role !== undefined) {
            user.role = body.role;
        }

        await user.save();

        res.status(200).json(serializeUser(user));
    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({ message: "Email is already in use" });
        }

        res.status(400).json({
            message: error.message,
        });
    }
};

// Delete User
const deleteUser = async (req, res) => {
    try {
        const user = await User.findByIdAndDelete(req.params.id);

        if (!user) {
            return res.status(404).json({
                message: "User not found",
            });
        }

        res.status(200).json({
            message: "User deleted successfully",
        });
    } catch (error) {
        res.status(500).json({
            message: error.message,
        });
    }
};

// Login User
const loginUser = async (req, res) => {
    try {
        const { Email, Password } = req.body;

        const user = await User.findOne({ Email });

        if (!user) {
            return res.status(401).json({
                message: "Invalid email or password",
            });
        }

        const isMatch = await bcrypt.compare(
            Password,
            user.Password
        );

        if (!isMatch) {
            return res.status(401).json({
                message: "Invalid email or password",
            });
        }

        const token = jwt.sign(
            {
                User_ID: user.User_ID,
                Role: user.Role,
            },
            getJwtSecret(),
            {
                expiresIn: "1d",
            }
        );

        res.status(200).json({
            message: "Login successful",
            token: token,
        });

    } catch (error) {
        res.status(500).json({
            message: error.message,
        });
    }
};
module.exports = {
    getMyProfile,
    updateMyProfile,
    createUser,
    getUsers,
    getUserById,
    updateUser,
    deleteUser,
    loginUser,
};
