
const mongoose = require("mongoose");

const quoteSchema = new mongoose.Schema(
    {
        quoteRequestId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "QuoteRequest",
            required: true,
            unique: true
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

        quantity: {
            type: Number,
            required: true
        },

        unitPrice: {
            type: Number,
            required: true
        },

        totalAmount: {
            type: Number,
            required: true
        },

        currency: {
            type: String,
            default: "INR"
        },

        notes: {
            type: String,
            default: ""
        },

        validUntil: {
            type: Date,
            default: null
        },

        status: {
            type: String,
            enum: [
                "Draft",
                "Sent",
                "Accepted",
                "Rejected",
                "Expired"
            ],
            default: "Draft"
        },

        sentAt: {
            type: Date,
            default: null
        },
        responseTokenHash: {
            type: String,
            default: null
        },
        responseTokenExpiresAt: {
            type: Date,
            default: null
        },
        respondedAt: {
            type: Date,
            default: null
        }
    },
    {
        timestamps: true
    }
);

module.exports = mongoose.model("Quote", quoteSchema);
