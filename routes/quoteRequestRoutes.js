
const express = require("express");
const router = express.Router();

const {
    addQuoteRequest,
    getAllQuoteRequests,
    getQuoteRequestById,
    updateQuoteRequestStatus
} = require("../controllers/quoteRequestController");

const { verifyAdmin } = require("../middleware/authMiddleware");

// USER
router.post("/add", addQuoteRequest);

// ADMIN
router.get("/getall", verifyAdmin, getAllQuoteRequests);
router.get("/:id", verifyAdmin, getQuoteRequestById);
router.put("/update/:id", verifyAdmin, updateQuoteRequestStatus);

module.exports = router;
