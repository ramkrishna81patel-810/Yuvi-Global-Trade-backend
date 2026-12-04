
const mongoose = require("mongoose");

const Quote = require("../models/Quote");
const QuoteRequest = require("../models/QuoteRequest");

// ADMIN: Create Quotation
const addQuote = async (req, res) => {
    try {
        const {
            quoteRequestId,
            unitPrice,
            currency,
            notes,
            validUntil
        } = req.body;

        if (!quoteRequestId || unitPrice === undefined) {
            return res.status(400).json({
                success: false,
                message: "Quote request ID and unit price are required"
            });
        }

        if (!mongoose.Types.ObjectId.isValid(quoteRequestId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid quote request ID"
            });
        }

        if (!Number.isFinite(Number(unitPrice)) || Number(unitPrice) < 0) {
            return res.status(400).json({
                success: false,
                message: "Invalid unit price"
            });
        }

        const request = await QuoteRequest.findById(quoteRequestId);

        if (!request) {
            return res.status(404).json({
                success: false,
                message: "Quote request not found"
            });
        }

        if (["Completed", "Cancelled"].includes(request.status)) {
            return res.status(400).json({
                success: false,
                message: "This quote request is closed"
            });
        }

        const existingQuote = await Quote.findOne({ quoteRequestId });

        if (existingQuote) {
            return res.status(409).json({
                success: false,
                message: "Quotation already exists for this request"
            });
        }

        if (validUntil && Number.isNaN(Date.parse(validUntil))) {
            return res.status(400).json({
                success: false,
                message: "Invalid valid until date"
            });
        }

        const totalAmount =
            Number(unitPrice) * Number(request.quantity);

        const quote = await Quote.create({
            quoteRequestId: request._id,
            customerId: request.customerId,
            productId: request.productId,
            quantity: request.quantity,
            unitPrice: Number(unitPrice),
            totalAmount,
            currency: currency || "INR",
            notes: notes || "",
            validUntil: validUntil || null
        });

        request.status = "Quotation Created";
        await request.save();

        return res.status(201).json({
            success: true,
            status: 201,
            message: "Quotation created successfully",
            data: quote
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};


// ADMIN: Get All Quotations
const getAllQuotes = async (req, res) => {
    try {
        const quotes = await Quote.find()
            .populate("quoteRequestId")
            .populate("customerId")
            .populate("productId")
            .sort({ createdAt: -1 });

        return res.status(200).json({
            success: true,
            data: quotes
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};


// ADMIN: Get Quotation By ID
const getQuoteById = async (req, res) => {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid quote ID"
            });
        }

        const quote = await Quote.findById(req.params.id)
            .populate("quoteRequestId")
            .populate("customerId")
            .populate("productId");

        if (!quote) {
            return res.status(404).json({
                success: false,
                message: "Quotation not found"
            });
        }

        return res.status(200).json({
            success: true,
            data: quote
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};


// ADMIN: Update Quotation Status
const updateQuoteStatus = async (req, res) => {
    try {
        const { status } = req.body;

        const allowedStatus = [
            "Draft",
            "Sent",
            "Accepted",
            "Rejected",
            "Expired"
        ];

        if (!allowedStatus.includes(status)) {
            return res.status(400).json({
                success: false,
                message: "Invalid quotation status"
            });
        }

        const updateData = { status };

        if (status === "Sent") {
            updateData.sentAt = new Date();
        }

        const quote = await Quote.findByIdAndUpdate(
            req.params.id,
            updateData,
            { new: true, runValidators: true }
        );

        if (!quote) {
            return res.status(404).json({
                success: false,
                message: "Quotation not found"
            });
        }

        return res.status(200).json({
            success: true,
            message: "Quotation status updated successfully",
            data: quote
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};


module.exports = {
    addQuote,
    getAllQuotes,
    getQuoteById,
    updateQuoteStatus
};
