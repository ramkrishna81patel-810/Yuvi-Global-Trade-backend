const express = require("express");
const { addEnquiry, getAllEnquiries, getEnquiryById, updateEnquiry, deleteEnquiry } = require("../controllers/enquiryController");
const enquiryRouter = express.Router();



enquiryRouter.post("/add", addEnquiry);
enquiryRouter.get("/getall", getAllEnquiries);
enquiryRouter.get("/getenquiry/:id", getEnquiryById);
enquiryRouter.post("/update/:id", updateEnquiry);
enquiryRouter.post("/delete/:id", deleteEnquiry);
// enquiryRouter.post("/reset", deleteAllEnquiries);
// enquiryRouter.get("/search", searchEnquiries);

module.exports = enquiryRouter;