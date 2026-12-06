
const express = require("express");
const { addQuoteRequest, getAllQuoteRequests, getQuoteRequestById, updateQuoteRequestStatus } = require("../controllers/quoteRequestController");
const { verifyAdmin } = require("../middleware/authMiddleware");
const router = express.Router();




// USER
router.post("/add", addQuoteRequest);

// ADMIN
router.get("/getall", verifyAdmin, getAllQuoteRequests);
router.get("/:id", verifyAdmin, getQuoteRequestById);
router.post("/update/:id", verifyAdmin, updateQuoteRequestStatus);

module.exports = router;
