
const mongoose = require("mongoose");

const productSchema = new mongoose.Schema(
    {
        Productname: {
            type: String,
            trim: true,
        },

        category: {
            type: String,
            trim: true,
        },

        size: {
            type: String,
            trim: true,
        },

        price: {
            type: Number,
            min: 0,
        },

        status: {
            type: String,
            enum: ["Active", "Inactive"],
            default: "Active",
            trim: true,
        },
        image: {
            type: String,
            required: false,
        },
    },
    {
        timestamps: true,
    }
);

module.exports = mongoose.model("Product", productSchema);
