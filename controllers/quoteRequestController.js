
const mongoose = require("mongoose");

const QuoteRequest = require("../models/QuoteRequest");
const Product = require("../models/Product");
const findOrCreateCustomer = require("../utils/customerHelper");

const addQuoteRequest = async (req, res) => {
    try {
        const {
            customerName,
            companyName,
            email,
            mobile,
            productId,
            quoteType,
            quantity,
            message,
            customDetails
        } = req.body;

        if (!customerName || !mobile || !quantity) {
            return res.status(400).json({
                success: false,
                message: "Required fields are missing"
            });
        }

        if (!Number.isFinite(Number(quantity)) || Number(quantity) < 1) {
            return res.status(400).json({
                success: false,
                message: "Invalid quantity"
            });
        }

        const type = quoteType || "Product";

        if (!["Product", "Custom"].includes(type)) {
            return res.status(400).json({
                success: false,
                message: "Invalid quote type"
            });
        }

        if (type === "Product" && !productId) {
            return res.status(400).json({
                success: false,
                message: "Product ID is required"
            });
        }

        if (productId) {
            if (!mongoose.Types.ObjectId.isValid(productId)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid product ID"
                });
            }

            const product = await Product.findById(productId);

            if (!product) {
                return res.status(404).json({
                    success: false,
                    message: "Product not found"
                });
            }
        }

        const customer = await findOrCreateCustomer({
            customerName,
            companyName,
            email,
            mobile
        });

        const quoteRequest = await QuoteRequest.create({
            customerId: customer._id,
            productId: productId || null,
            quoteType: type,
            quantity: Number(quantity),
            message: message || "",
            customDetails: customDetails || {}
        });

        return res.status(201).json({
            success: true,
            status: 201,
            message: "Quote request submitted successfully",
            data: quoteRequest
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};


// ADMIN: Get All Quote Requests
const getAllQuoteRequests = async (req, res) => {
    try {
        const requests = await QuoteRequest.find()
            .populate("customerId")
            .populate("productId")
            .sort({ createdAt: -1 });

        return res.status(200).json({
            success: true,
            data: requests
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};


// ADMIN: Get Quote Request By ID
const getQuoteRequestById = async (req, res) => {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid quote request ID"
            });
        }

        const request = await QuoteRequest.findById(req.params.id)
            .populate("customerId")
            .populate("productId");

        if (!request) {
            return res.status(404).json({
                success: false,
                message: "Quote request not found"
            });
        }

        return res.status(200).json({
            success: true,
            data: request
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};


// ADMIN: Update Quote Request Status
const updateQuoteRequestStatus = async (req, res) => {
    try {
        const { status } = req.body;

        const allowedStatus = [
            "New",
            "Under Review",
            "Quotation Created",
            "Completed",
            "Cancelled"
        ];

        if (!allowedStatus.includes(status)) {
            return res.status(400).json({
                success: false,
                message: "Invalid quote request status"
            });
        }

        const request = await QuoteRequest.findByIdAndUpdate(
            req.params.id,
            { status },
            { new: true, runValidators: true }
        );

        if (!request) {
            return res.status(404).json({
                success: false,
                message: "Quote request not found"
            });
        }

        return res.status(200).json({
            success: true,
            message: "Quote request status updated successfully",
            data: request
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};


module.exports = {
    addQuoteRequest,
    getAllQuoteRequests,
    getQuoteRequestById,
    updateQuoteRequestStatus
};
