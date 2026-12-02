const express = require("express");
const { addCustomer, getAllCustomers, getCustomerById, updateCustomer, deleteCustomer } = require("../controllers/customerController");
const customerRouter = express.Router();



customerRouter.post("/add", addCustomer);
customerRouter.get("/getall", getAllCustomers);
customerRouter.get("/getcustomer/:id", getCustomerById);
customerRouter.post("/update/:id", updateCustomer);
customerRouter.post("/delete/:id", deleteCustomer);
// customerRouter.post("/reset", deleteAllCustomers);
// customerRouter.get("/search", searchCustomers);


module.exports = customerRouter;