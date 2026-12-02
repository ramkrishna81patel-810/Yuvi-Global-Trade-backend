
const mongoose = require("mongoose");

const quoteSchema = new mongoose.Schema(
    {
        enquiryId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Enquiry",
            required: true
        },

        customerId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Customer",
            required: true
        },

        productId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Product",
            required: true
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
            type: Date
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
        }
    },
    {
        timestamps: true
    }
);

module.exports = mongoose.model("Quote", quoteSchema);
    