const express = require("express");
const { addQuote, getAllQuotes, updateQuote, updateQuoteStatus } = require("../controllers/quoteController");
const quoteRouter = express.Router();



quoteRouter.post("/add", addQuote);
quoteRouter.get("/getall", getAllQuotes);
quoteRouter.post("/update/:id", updateQuoteStatus);
// quoteRouter.post("/delete/:id", deleteQuote);




module.exports = quoteRouter;