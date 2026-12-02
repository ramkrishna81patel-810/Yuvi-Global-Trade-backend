
const Quote = require("../models/Quote");
const Enquiry = require("../models/Enquiry");

// ADD QUOTE
const addQuote = async (req, res) => {
    try {
        const {
            enquiryId,
            unitPrice,
            currency,
            notes,
            validUntil
        } = req.body;

        // 1. Validate enquiry ID
        if (!enquiryId || !enquiryId.match(/^[0-9a-fA-F]{24}$/)) {
            return res.status(400).json({
                success: false,
                message: "Valid enquiry ID is required"
            });
        }

        // 2. Validate unit price
        if (
            unitPrice === undefined ||
            !Number.isFinite(Number(unitPrice)) ||
            Number(unitPrice) < 0
        ) {
            return res.status(400).json({
                success: false,
                message: "Valid unit price is required"
            });
        }

        // 3. Find enquiry
        const enquiry = await Enquiry.findById(enquiryId);

        if (!enquiry) {
            return res.status(404).json({
                success: false,
                message: "Enquiry not found"
            });
        }

        // 4. Calculate total amount
        const quantity = enquiry.quantity;
        const price = Number(unitPrice);
        const totalAmount = quantity * price;

        // 5. Create quote
        const quote = await Quote.create({
            enquiryId: enquiry._id,
            customerId: enquiry.customerId,
            productId: enquiry.productId,
            quantity,
            unitPrice: price,
            totalAmount,
            currency: currency || "INR",
            notes: notes || "",
            validUntil: validUntil || undefined,
            status: "Draft"
        });

        return res.status(201).json({
            success: true,
            message: "Quote created successfully",
            quote
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};


// GET ALL QUOTES
const getAllQuotes = async (req, res) => {
    try {
        const page = Math.max(1, parseInt(req.query.page) || 1);
        const limit = Math.max(1, Math.min(100, parseInt(req.query.limit) || 10));

        const skip = (page - 1) * limit;

        const totalQuotes = await Quote.countDocuments();

        const quotes = await Quote.find()
            .populate("enquiryId")
            .populate("customerId", "customerName companyName email mobile")
            .populate("productId", "Productname category size price image")
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limit);

        return res.status(200).json({
            success: true,
            quotes,
            pagination: {
                totalQuotes,
                currentPage: page,
                totalPages: Math.ceil(totalQuotes / limit),
                limit
            }
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};


// GET QUOTE BY ID
const getQuoteById = async (req, res) => {
    try {
        const { id } = req.params;

        if (!id.match(/^[0-9a-fA-F]{24}$/)) {
            return res.status(400).json({
                success: false,
                message: "Invalid quote ID"
            });
        }

        const quote = await Quote.findById(id)
            .populate("enquiryId")
            .populate("customerId")
            .populate("productId");

        if (!quote) {
            return res.status(404).json({
                success: false,
                message: "Quote not found"
            });
        }

        return res.status(200).json({
            success: true,
            quote
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};


// UPDATE QUOTE
const updateQuote = async (req, res) => {
    try {
        const { id } = req.params;

        if (!id.match(/^[0-9a-fA-F]{24}$/)) {
            return res.status(400).json({
                success: false,
                message: "Invalid quote ID"
            });
        }

        const allowedFields = [
            "quantity",
            "unitPrice",
            "currency",
            "notes",
            "validUntil",
            "status"
        ];

        const updateData = {};

        allowedFields.forEach((field) => {
            if (req.body[field] !== undefined) {
                updateData[field] = req.body[field];
            }
        });

        if (Object.keys(updateData).length === 0) {
            return res.status(400).json({
                success: false,
                message: "Please provide fields to update"
            });
        }

        // Validate quantity
        if (updateData.quantity !== undefined) {
            if (
                !Number.isFinite(Number(updateData.quantity)) ||
                Number(updateData.quantity) < 1
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Quantity must be at least 1"
                });
            }

            updateData.quantity = Number(updateData.quantity);
        }

        // Validate unit price
        if (updateData.unitPrice !== undefined) {
            if (
                !Number.isFinite(Number(updateData.unitPrice)) ||
                Number(updateData.unitPrice) < 0
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Unit price cannot be negative"
                });
            }

            updateData.unitPrice = Number(updateData.unitPrice);
        }

        // Get existing quote
        const existingQuote = await Quote.findById(id);

        if (!existingQuote) {
            return res.status(404).json({
                success: false,
                message: "Quote not found"
            });
        }

        // Calculate total using updated values or existing values
        const quantity = updateData.quantity !== undefined
            ? updateData.quantity
            : existingQuote.quantity;

        const unitPrice = updateData.unitPrice !== undefined
            ? updateData.unitPrice
            : existingQuote.unitPrice;

        updateData.totalAmount = quantity * unitPrice;

        // Set sent date when quote is sent
        if (updateData.status === "Sent") {
            updateData.sentAt = new Date();
        }

        const quote = await Quote.findByIdAndUpdate(
            id,
            updateData,
            {
                new: true,
                runValidators: true
            }
        );

        // Update related enquiry status
        if (updateData.status === "Sent") {
            await Enquiry.findByIdAndUpdate(
                quote.enquiryId,
                { status: "Quotation Sent" }
            );
        }

        if (updateData.status === "Accepted") {
            await Enquiry.findByIdAndUpdate(
                quote.enquiryId,
                { status: "Converted" }
            );
        }

        if (updateData.status === "Rejected") {
            await Enquiry.findByIdAndUpdate(
                quote.enquiryId,
                { status: "Rejected" }
            );
        }

        return res.status(200).json({
            success: true,
            message: "Quote updated successfully",
            quote
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};


// DELETE QUOTE
const deleteQuote = async (req, res) => {
    try {
        const { id } = req.params;

        if (!id.match(/^[0-9a-fA-F]{24}$/)) {
            return res.status(400).json({
                success: false,
                message: "Invalid quote ID"
            });
        }

        const quote = await Quote.findByIdAndDelete(id);

        if (!quote) {
            return res.status(404).json({
                success: false,
                message: "Quote not found"
            });
        }

        return res.status(200).json({
            success: true,
            message: "Quote deleted successfully"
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
    updateQuote,
    deleteQuote
};
