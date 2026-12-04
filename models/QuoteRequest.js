
const mongoose = require("mongoose");

const quoteRequestSchema = new mongoose.Schema(
    {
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

        quoteType: {
            type: String,
            enum: ["Product", "Custom"],
            default: "Product"
        },

        quantity: {
            type: Number,
            required: true,
            min: 1
        },

        message: {
            type: String,
            default: ""
        },

        customDetails: {
            size: { type: String, default: "" },
            material: { type: String, default: "" },
            gsm: { type: String, default: "" },
            printing: { type: String, default: "" },
            handleType: { type: String, default: "" }
        },

        status: {
            type: String,
            enum: [
                "New",
                "Under Review",
                "Quotation Created",
                "Completed",
                "Cancelled"
            ],
            default: "New"
        }
    },
    {
        timestamps: true
    }
);

module.exports = mongoose.model("QuoteRequest", quoteRequestSchema);
