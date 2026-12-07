
const mongoose = require("mongoose");

const orderSchema = new mongoose.Schema(
    {
        orderNumber: {
            type: String,
            unique: true,
            required: true
        },

        quoteId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Quote",
            required: true,
            unique: true
        },

        quoteRequestId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "QuoteRequest",
            default: null
        },

        customerId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Customer",
            required: true
        },

        productId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Product",
            default: null
        },

        productName: {
            type: String,
            required: true
        },

        quantity: {
            type: Number,
            required: true,
            min: 1
        },

        unitPrice: {
            type: Number,
            required: true,
            min: 0
        },

        totalAmount: {
            type: Number,
            required: true,
            min: 0
        },

        currency: {
            type: String,
            default: "INR"
        },

        paymentStatus: {
            type: String,
            enum: ["Pending", "Partial", "Paid", "Refunded"],
            default: "Pending"
        },

        paymentTerms: {
            type: String,
            default: ""
        },

        advanceAmount: {
            type: Number,
            default: 0,
            min: 0
        },

        deliveryAddress: {
            type: String,
            default: ""
        },

        expectedDeliveryDate: {
            type: Date,
            default: null
        },

        orderStatus: {
            type: String,
            enum: [
                "Confirmed",
                "In Production",
                "Ready",
                "Dispatched",
                "Delivered",
                "Cancelled"
            ],
            default: "Confirmed"
        },

        courierName: {
            type: String,
            default: ""
        },

        trackingNumber: {
            type: String,
            default: ""
        },

        notes: {
            type: String,
            default: ""
        },

        statusHistory: [
            {
                status: {
                    type: String
                },
                note: {
                    type: String,
                    default: ""
                },
                changedAt: {
                    type: Date,
                    default: Date.now
                }
            }
        ]
    },
    {
        timestamps: true
    }
);

module.exports = mongoose.model("Order", orderSchema);
