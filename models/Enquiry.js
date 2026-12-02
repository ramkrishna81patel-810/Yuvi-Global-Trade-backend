
const mongoose = require("mongoose");

const enquirySchema = new mongoose.Schema(
    {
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
            required: true,
            min: 1
        },

        message: {
            type: String,
            default: ""
        },

        status: {
            type: String,
            enum: [
                "New",
                "Under Review",
                "Quotation Sent",
                "Converted",
                "Rejected",
                "Closed"
            ],
            default: "New"
        }
    },
    {
        timestamps: true
    }
);

module.exports = mongoose.model("Enquiry", enquirySchema);
