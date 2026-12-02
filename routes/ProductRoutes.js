
const express = require("express");
const productRouter = express.Router();
const upload = require('../middleware/upload');
const { addProduct, getAllProducts, getProductById, updateProduct, deleteProduct, searchProducts, deleteAllProducts } = require("../controllers/productController");

// Add Product API
// productRouter.post("/add", addProduct);
productRouter.post(
    "/add",
    upload.single("image"),
    addProduct
);
productRouter.get("/getall", getAllProducts);
productRouter.get("/getproduct/:id", getProductById);
productRouter.post("/update/:id", upload.single("image"), updateProduct);
productRouter.post("/delete/:id", deleteProduct);
productRouter.post("/reset", deleteAllProducts);
productRouter.get("/search", searchProducts);

module.exports = productRouter;
