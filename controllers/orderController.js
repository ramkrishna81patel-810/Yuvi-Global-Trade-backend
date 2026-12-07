
const mongoose = require("mongoose");
const Order = require("../models/Order");
const Quote = require("../models/Quote");
const transporter = require("../config/email");

const createOrder = async (req, res) => {
    try {
        const { quoteId } = req.params;

        if (!mongoose.Types.ObjectId.isValid(quoteId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid quote ID"
            });
        }

        const quote = await Quote.findById(quoteId)
            .populate("customerId")
            .populate("productId")
            .populate("quoteRequestId");

        if (!quote) {
            return res.status(404).json({
                success: false,
                message: "Quotation not found"
            });
        }

        if (quote.status !== "Accepted") {
            return res.status(400).json({
                success: false,
                message: "Only Accepted quotations can create orders"
            });
        }

        const existingOrder = await Order.findOne({ quoteId });

        if (existingOrder) {
            return res.status(409).json({
                success: false,
                message: "Order already exists for this quotation",
                data: existingOrder
            });
        }

        const customer = quote.customerId;

        if (!customer) {
            return res.status(400).json({
                success: false,
                message: "Customer not found"
            });
        }

        const productName =
            quote.productId?.Productname ||
            quote.productId?.name ||
            quote.quoteRequestId?.customDetails?.productName ||
            "Custom Product";

        const orderNumber =
            `YPB-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`;

        const order = await Order.create({
            orderNumber,
            quoteId: quote._id,
            quoteRequestId: quote.quoteRequestId?._id || null,
            customerId: customer._id,
            productId: quote.productId?._id || null,
            productName,
            quantity: quote.quantity,
            unitPrice: quote.unitPrice,
            totalAmount: quote.totalAmount,
            currency: quote.currency || "INR",

            deliveryAddress: [
                customer.address,
                customer.city,
                customer.country
            ].filter(Boolean).join(", "),

            orderStatus: "Confirmed",
            statusHistory: [{
                status: "Confirmed",
                note: "Order created from accepted quotation"
            }]
        });

        return res.status(201).json({
            success: true,
            message: "Order created successfully",
            data: order
        });

    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: "Order already exists for this quotation"
            });
        }

        console.error("Create Order Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to create order"
        });
    }
};


const getAllOrders = async (req, res) => {
    try {
        const page = Math.max(1, Number(req.query.page) || 1);
        const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 10));
        const skip = (page - 1) * limit;

        const { status, search } = req.query;

        const filter = {};

        if (status && status !== "All") {
            filter.orderStatus = status;
        }

        if (search) {
            filter.$or = [
                { orderNumber: { $regex: search, $options: "i" } },
                { productName: { $regex: search, $options: "i" } }
            ];
        }

        const [orders, totalOrders] = await Promise.all([
            Order.find(filter)
                .populate("customerId", "customerName companyName email mobile")
                .populate("quoteId", "status")
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(limit),

            Order.countDocuments(filter)
        ]);
console.log("Fetched Orders:", orders);
        return res.status(200).json({
            success: true,
            message: "Orders fetched successfully",
            data: orders,
            pagination: {
                totalOrders,
                currentPage: page,
                totalPages: Math.ceil(totalOrders / limit),
                limit
            }
        });

    } catch (error) {
        console.error("Get All Orders Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to fetch orders"
        });
    }
};



const getOrderById = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid order ID"
            });
        }

        const order = await Order.findById(id)
            .populate("customerId")
            .populate("quoteId")
            .populate("quoteRequestId")
            .populate("productId");

        if (!order) {
            return res.status(404).json({
                success: false,
                message: "Order not found"
            });
        }

        return res.status(200).json({
            success: true,
            data: order
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: "Unable to fetch order"
        });
    }
};


const updateOrder = async (req, res) => {
    try {
        const { id } = req.params;

        const allowedFields = [
            "paymentTerms",
            "deliveryAddress",
            "expectedDeliveryDate",
            "notes"
        ];

        const updateData = {};

        allowedFields.forEach((field) => {
            if (req.body[field] !== undefined) {
                updateData[field] = req.body[field];
            }
        });

        if (Object.keys(updateData).length === 0) {
            return res.status(400).json({
                success: false,
                message: "No valid fields provided"
            });
        }

        const order = await Order.findByIdAndUpdate(
            id,
            { $set: updateData },
            { new: true, runValidators: true }
        );

        if (!order) {
            return res.status(404).json({
                success: false,
                message: "Order not found"
            });
        }

        return res.status(200).json({
            success: true,
            message: "Order updated successfully",
            data: order
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: "Unable to update order"
        });
    }
};



const updateOrderStatus = async (req, res) => {
    try {
        const { id } = req.params;
        const { orderStatus, note } = req.body;

        const allowedStatuses = [
            "Confirmed",
            "In Production",
            "Ready",
            "Dispatched",
            "Delivered",
            "Cancelled"
        ];

        if (!allowedStatuses.includes(orderStatus)) {
            return res.status(400).json({
                success: false,
                message: "Invalid order status"
            });
        }

        const order = await Order.findById(id);

        if (!order) {
            return res.status(404).json({
                success: false,
                message: "Order not found"
            });
        }

        const transitions = {
            "Confirmed": ["In Production", "Cancelled"],
            "In Production": ["Ready", "Cancelled"],
            "Ready": ["Dispatched", "Cancelled"],
            "Dispatched": ["Delivered"],
            "Delivered": [],
            "Cancelled": []
        };

        if (!transitions[order.orderStatus].includes(orderStatus)) {
            return res.status(400).json({
                success: false,
                message: `Cannot change ${order.orderStatus} to ${orderStatus}`
            });
        }

        order.orderStatus = orderStatus;

        order.statusHistory.push({
            status: orderStatus,
            note: note || ""
        });

        await order.save();

        return res.status(200).json({
            success: true,
            message: "Order status updated successfully",
            data: order
        });

    } catch (error) {
        console.error("Update Order Status Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to update order status"
        });
    }
};


const sendOrderEmail = async (req, res) => {
    try {
        const { id } = req.params;
        const { emailType } = req.body;

        const order = await Order.findById(id)
            .populate("customerId");

        if (!order) {
            return res.status(404).json({
                success: false,
                message: "Order not found"
            });
        }

        const customer = order.customerId;

        if (!customer?.email) {
            return res.status(400).json({
                success: false,
                message: "Customer email not found"
            });
        }

        const emailTemplates = {
            confirmed: {
                status: "Confirmed",
                subject: "Your Order Has Been Confirmed",
                message: "Your order has been confirmed successfully."
            },
            production: {
                status: "In Production",
                subject: "Your Order Is In Production",
                message: "Your order is now in the production process."
            },
            ready: {
                status: "Ready",
                subject: "Your Order Is Ready",
                message: "Your order has been completed and is ready for dispatch."
            },
            dispatched: {
                status: "Dispatched",
                subject: "Your Order Has Been Dispatched",
                message: "Your order has been dispatched."
            },
            delivered: {
                status: "Delivered",
                subject: "Your Order Has Been Delivered",
                message: "Your order has been marked as delivered."
            }
        };

        const template = emailTemplates[emailType];

        if (!template) {
            return res.status(400).json({
                success: false,
                message: "Invalid email type"
            });
        }

        if (order.orderStatus !== template.status) {
            return res.status(400).json({
                success: false,
                message: `Order status must be ${template.status} before sending this email`
            });
        }

        const safe = (value) =>
            String(value ?? "").replace(/[&<>"']/g, (char) => ({
                "&": "&amp;",
                "<": "&lt;",
                ">": "&gt;",
                '"': "&quot;",
                "'": "&#39;"
            })[char]);

        const customerName = safe(customer.customerName || "Customer");

        const mailOptions = {
            from: {
                name: "Yuvi Paper Bag",
                address: process.env.EMAIL_USER
            },
            to: customer.email,
            replyTo: process.env.EMAIL_USER,
            subject: template.subject,

            text: `
Dear ${customerName},

${template.message}

Order Number: ${order.orderNumber}
Product: ${order.productName}
Quantity: ${order.quantity}
Total Amount: ${order.currency} ${order.totalAmount}
Order Status: ${order.orderStatus}

Thank you for choosing Yuvi Paper Bag.

Regards,
Yuvi Paper Bag Team
            `,

            html: `
                <div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;padding:25px;border:1px solid #e5e7eb;border-radius:12px;color:#263449;">

                    <h2 style="text-align:center;color:#15803d;">
                        YUVI PAPER BAG
                    </h2>

                    <p>Dear ${customerName},</p>

                    <p>${safe(template.message)}</p>

                    <table style="width:100%;border-collapse:collapse;">
                        <tr>
                            <td style="padding:10px;border:1px solid #ddd;">Order Number</td>
                            <td style="padding:10px;border:1px solid #ddd;">${safe(order.orderNumber)}</td>
                        </tr>
                        <tr>
                            <td style="padding:10px;border:1px solid #ddd;">Product</td>
                            <td style="padding:10px;border:1px solid #ddd;">${safe(order.productName)}</td>
                        </tr>
                        <tr>
                            <td style="padding:10px;border:1px solid #ddd;">Quantity</td>
                            <td style="padding:10px;border:1px solid #ddd;">${order.quantity}</td>
                        </tr>
                        <tr>
                            <td style="padding:10px;border:1px solid #ddd;">Total Amount</td>
                            <td style="padding:10px;border:1px solid #ddd;">
                                ${safe(order.currency)} ${order.totalAmount}
                            </td>
                        </tr>
                        <tr>
                            <td style="padding:10px;border:1px solid #ddd;">Status</td>
                            <td style="padding:10px;border:1px solid #ddd;">
                                ${safe(order.orderStatus)}
                            </td>
                        </tr>
                        ${order.trackingNumber ? `
                        <tr>
                            <td style="padding:10px;border:1px solid #ddd;">Tracking Number</td>
                            <td style="padding:10px;border:1px solid #ddd;">
                                ${safe(order.trackingNumber)}
                            </td>
                        </tr>` : ""}
                    </table>

                    <p style="margin-top:25px;">
                        Regards,<br/>
                        <strong>Yuvi Paper Bag Team</strong>
                    </p>
                </div>
            `
        };

        const emailResponse = await transporter.sendMail(mailOptions);

        return res.status(200).json({
            success: true,
            message: "Order email sent successfully",
            messageId: emailResponse.messageId
        });

    } catch (error) {
        console.error("Send Order Email Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to send order email"
        });
    }
};

const updatePaymentStatus = async (req, res) => {
    try {
        const { id } = req.params;
        const { paymentStatus, advanceAmount, paymentTerms } = req.body;

        const allowed = ["Pending", "Partial", "Paid", "Refunded"];

        if (!allowed.includes(paymentStatus)) {
            return res.status(400).json({
                success: false,
                message: "Invalid payment status"
            });
        }

        const order = await Order.findById(id);

        if (!order) {
            return res.status(404).json({
                success: false,
                message: "Order not found"
            });
        }

        if (advanceAmount !== undefined) {
            const amount = Number(advanceAmount);

            if (
                !Number.isFinite(amount) ||
                amount < 0 ||
                amount > order.totalAmount
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid advance amount"
                });
            }

            order.advanceAmount = amount;
        }

        order.paymentStatus = paymentStatus;

        if (paymentTerms !== undefined) {
            order.paymentTerms = paymentTerms;
        }

        await order.save();

        return res.status(200).json({
            success: true,
            message: "Payment details updated successfully",
            data: order
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: "Unable to update payment details"
        });
    }
};


module.exports = {
    createOrder,
    getAllOrders,
    getOrderById,
    updateOrder,
    updateOrderStatus,
    updatePaymentStatus,
    sendOrderEmail
};