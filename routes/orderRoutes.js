
const express = require("express");
const router = express.Router();

const {
    createOrder,
    getAllOrders,
    getOrderById,
    updateOrder,
    updateOrderStatus,
    updatePaymentStatus,
    sendOrderEmail
} = require("../controllers/orderController");

// Admin Order APIs
router.post("/create/:quoteId", createOrder);

router.get("/getall", getAllOrders);

router.get("/get/:id", getOrderById);

router.put("/update/:id", updateOrder);

router.put("/status/:id", updateOrderStatus);

router.put("/payment/:id", updatePaymentStatus);

router.post("/send-email/:id", sendOrderEmail);

module.exports = router;
