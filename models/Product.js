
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
        enum: ["Active", "Inactive"],
        default: "Active"
    },
    image: {
        type: String,
        default: ""
    }
});

module.exports = mongoose.model("Product", productSchema);
