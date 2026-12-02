
const mongoose = require("mongoose");

const customerSchema = new mongoose.Schema(
    {
        customerName: {
            type: String,
            required: true,
            trim: true
        },

        companyName: {
            type: String,
            default: "",
            trim: true
        },

        email: {
            type: String,
            lowercase: true,
            trim: true,
            default: ""
        },

        mobile: {
            type: String,
            required: true,
            trim: true
        },

        address: {
            type: String,
            default: ""
        },

        city: {
            type: String,
            default: ""
        },

        country: {
            type: String,
            default: "India"
        },

        source: {
            type: String,
            enum: ["Website", "WhatsApp", "Phone", "Manual"],
            default: "Website"
        },

        status: {
            type: String,
            enum: ["Active", "Inactive"],
            default: "Active"
        }
    },
    {
        timestamps: true
    }
);

module.exports = mongoose.model("Customer", customerSchema);
