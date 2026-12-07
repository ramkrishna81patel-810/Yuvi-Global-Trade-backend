const express = require("express");
const { addQuote, getAllQuotes, updateQuote, updateQuoteStatus, sendQuote, getPublicQuote, acceptQuote, rejectQuote } = require("../controllers/quoteController");
const quoteRouter = express.Router();



quoteRouter.post("/add", addQuote);
quoteRouter.get("/getall", getAllQuotes);
quoteRouter.post("/update/:id", updateQuoteStatus);
quoteRouter.post("/send/:id", sendQuote);
// quoteRouter.post("/delete/:id", deleteQuote);

quoteRouter.get("/public/:token", getPublicQuote);

quoteRouter.post("/accept/:token", acceptQuote);

quoteRouter.post("/reject/:token", rejectQuote);




module.exports = quoteRouter;   