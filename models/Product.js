
const mongoose = require("mongoose");

const productSchema = new mongoose.Schema({
    Productname: {
        type: String,
        required: true
    },
    category: {
        type: String,
        required: true
    },
    size: {
        type: String
    },
    price: {
        type: Number
    },
    status: {
        type: String,
        trim: true,

        enum: ["Active", "Inactive"],
        default: "Active"
    },
    description: {
        type: String
    },
    image: {
        type: String,
        default: ""
    }
});

module.exports = mongoose.model("Product", productSchema);
