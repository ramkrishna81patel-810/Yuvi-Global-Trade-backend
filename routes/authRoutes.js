
const express = require("express");
const router = express.Router();

const {
    registerUser,
    loginUser,
    forgotPassword,
    getAllUsers
} = require("../controllers/authController");

// Register API
router.post("/register", registerUser);

// Login API
router.post("/login", loginUser);
router.post("/forgot-password", forgotPassword);
router.get("/users", getAllUsers);

module.exports = router;
