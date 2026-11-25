
const mongoose = require("mongoose");

const productSchema = new mongoose.Schema(
    {
        Productname: {
            type: String,
            required: [true, "Product name is required"],
            trim: true,
        },

        category: {
            type: String,
            required: [true, "Product category is required"],
            trim: true,
        },

        size: {
            type: String,
            required: [true, "Product size is required"],
            trim: true,
        },

        price: {
            type: Number,
            required: [true, "Product price is required"],
            min: 0,
        },

        status: {
            type: String,
            enum: ["Active", "Inactive"],
            default: "Active",
        },
    },
    {
        timestamps: true,
    }
);

module.exports = mongoose.model("Product", productSchema);
