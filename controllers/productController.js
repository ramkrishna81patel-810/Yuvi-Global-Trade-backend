const Product = require("../models/Product");


const addProduct = async (req, res) => {
    try {

        console.log("BODY:", req.body);
        console.log("FILE:", req.file);
        const product = await Product.create({
            ...req.body,
            image: req.file
                ? `/uploads/products/${req.file.filename}`
                : ""
        });
        res.status(201).json({
            success: true,
            message: "Product added successfully",
            data: product,
        });

    } catch (error) {

        res.status(400).json({
            success: false,
            message: error.message,
        });

    }
};

const getAllProducts = async (req, res) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 10;

        const skip = (page - 1) * limit;

        const totalProducts = await Product.countDocuments();

        const products = await Product.find()
            .skip(skip)
            .limit(limit);

        res.status(200).json({
            success: true,
            pagination: {
                totalProducts,
                currentPage: page,
                totalPages: Math.ceil(totalProducts / limit),
                limit,
            },
            data: products,
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};


const getProductById = async (req, res) => {
    try {
        const product = await Product.findById(req.params.id);

        if (!product) {
            return res.status(404).json({
                success: false,
                message: "Product not found",
            });
        }

        res.status(200).json({
            success: true,
            data: product,
        });
    } catch (error) {
        res.status(400).json({
            success: false,
            message: "Invalid product ID",
        });
    }
};

const updateProduct = async (req, res) => {
    try {
        const product = await Product.findByIdAndUpdate(
            req.params.id,
            {
                ...req.body,

                ...(req.file && {
                    image: `/uploads/products/${req.file.filename}`
                })
            },
            {
                new: true,
                runValidators: true,
            }
        );


        if (!product) {
            return res.status(404).json({
                success: false,
                message: "Product not found",
            });
        }

        res.status(200).json({
            success: true,
            message: "Product updated successfully",
            data: product,
        });
    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: "Product SKU already exists",
            });
        }

        res.status(400).json({
            success: false,
            message: error.message,
        });
    }
};

const deleteProduct = async (req, res) => {
    try {
        const product = await Product.findByIdAndDelete(req.params.id);

        if (!product) {
            return res.status(404).json({
                success: false,
                message: "Product not found",
            });
        }

        res.status(200).json({
            success: true,
            message: "Product deleted successfully",
        });
    } catch (error) {
        res.status(400).json({
            success: false,
            message: "Invalid product ID",
        });
    }
};


const searchProducts = async (req, res) => {
    try {
        const { search } = req.query;

        if (!search || !search.trim()) {
            return res.status(400).json({
                success: false,
                message: "Please enter product name to search",
            });
        }

        const products = await Product.find({
            $or: [
                { name: { $regex: search.trim(), $options: "i" } },
                { category: { $regex: search.trim(), $options: "i" } },
            ],
        });

        res.status(200).json({
            success: true,
            message: "Products searched successfully",
            totalProducts: products.length,
            data: products,
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

const deleteAllProducts = async (req, res) => {
    try {
        const result = await Product.deleteMany({});

        res.status(200).json({
            success: true,
            message: "All products deleted successfully",
            deletedCount: result.deletedCount
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};
module.exports = {
    addProduct,
    getAllProducts,
    updateProduct,
    deleteProduct,
    getProductById,
    searchProducts,
    deleteAllProducts
}