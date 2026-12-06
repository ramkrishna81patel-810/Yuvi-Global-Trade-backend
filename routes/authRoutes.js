
const express = require("express");
const router = express.Router();

const {
    registerUser,
    loginUser,
    forgotPassword,
    getAllUsers,
    deleteAllAdmins
} = require("../controllers/authController");

// Register API
router.post("/register", registerUser);

// Login API
router.post("/login", loginUser);
router.post("/forgot-password", forgotPassword);
router.get("/users", getAllUsers);
router.post("/delete-all-admins", deleteAllAdmins);

module.exports = router;
