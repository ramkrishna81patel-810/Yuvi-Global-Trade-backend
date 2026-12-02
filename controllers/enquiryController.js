
const Customer = require("../models/Customer");
const Product = require("../models/Product");
const Enquiry = require("../models/Enquiry");

// ADD ENQUIRY
const addEnquiry = async (req, res) => {
    try {
        const {
            customerName,
            companyName,
            email,
            mobile,
            productId,
            quantity,
            message
        } = req.body;

        // 1. Validate required fields
        if (!customerName || !customerName.trim()) {
            return res.status(400).json({
                success: false,
                message: "Customer name is required"
            });
        }

        if (!mobile || !mobile.trim()) {
            return res.status(400).json({
                success: false,
                message: "Mobile number is required"
            });
        }

        if (!productId || !productId.match(/^[0-9a-fA-F]{24}$/)) {
            return res.status(400).json({
                success: false,
                message: "Valid product ID is required"
            });
        }

        if (!Number.isFinite(Number(quantity)) || Number(quantity) < 1) {
            return res.status(400).json({
                success: false,
                message: "Quantity must be at least 1"
            });
        }

        // 2. Check product exists
        const product = await Product.findById(productId);

        if (!product) {
            return res.status(404).json({
                success: false,
                message: "Product not found"
            });
        }

        // 3. Find existing customer by mobile or email
        const conditions = [
            { mobile: mobile.trim() }
        ];

        if (email && email.trim()) {
            conditions.push({
                email: email.trim().toLowerCase()
            });
        }

        let customer = await Customer.findOne({
            $or: conditions
        });

        // 4. If customer does not exist, create customer
        if (!customer) {
            customer = await Customer.create({
                customerName: customerName.trim(),
                companyName: companyName || "",
                email: email ? email.trim().toLowerCase() : "",
                mobile: mobile.trim(),
                source: "Website",
                status: "Active"
            });
        }

        // 5. Create enquiry
        const enquiry = await Enquiry.create({
            customerId: customer._id,
            productId: product._id,
            quantity: Number(quantity),
            message: message || ""
        });

        return res.status(201).json({
            success: true,
            message: "Enquiry submitted successfully",
            customer,
            enquiry
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};


// GET ALL ENQUIRIES
const getAllEnquiries = async (req, res) => {
    try {
        const page = Math.max(1, parseInt(req.query.page) || 1);
        const limit = Math.max(1, Math.min(100, parseInt(req.query.limit) || 10));

        const skip = (page - 1) * limit;

        const totalEnquiries = await Enquiry.countDocuments();

        const enquiries = await Enquiry.find()
            .populate("customerId", "customerName companyName email mobile")
            .populate("productId", "Productname category size price image")
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limit);

        return res.status(200).json({
            success: true,
            enquiries,
            pagination: {
                totalEnquiries,
                currentPage: page,
                totalPages: Math.ceil(totalEnquiries / limit),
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


// GET ENQUIRY BY ID
const getEnquiryById = async (req, res) => {
    try {
        const { id } = req.params;

        if (!id.match(/^[0-9a-fA-F]{24}$/)) {
            return res.status(400).json({
                success: false,
                message: "Invalid enquiry ID"
            });
        }

        const enquiry = await Enquiry.findById(id)
            .populate("customerId")
            .populate("productId");

        if (!enquiry) {
            return res.status(404).json({
                success: false,
                message: "Enquiry not found"
            });
        }

        return res.status(200).json({
            success: true,
            enquiry
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};


// UPDATE ENQUIRY
const updateEnquiry = async (req, res) => {
    try {
        const { id } = req.params;

        if (!id.match(/^[0-9a-fA-F]{24}$/)) {
            return res.status(400).json({
                success: false,
                message: "Invalid enquiry ID"
            });
        }

        const allowedFields = [
            "quantity",
            "message",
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

        if (
            updateData.quantity !== undefined &&
            (!Number.isFinite(Number(updateData.quantity)) ||
                Number(updateData.quantity) < 1)
        ) {
            return res.status(400).json({
                success: false,
                message: "Quantity must be at least 1"
            });
        }

        if (updateData.quantity !== undefined) {
            updateData.quantity = Number(updateData.quantity);
        }

        const enquiry = await Enquiry.findByIdAndUpdate(
            id,
            updateData,
            {
                new: true,
                runValidators: true
            }
        );

        if (!enquiry) {
            return res.status(404).json({
                success: false,
                message: "Enquiry not found"
            });
        }

        return res.status(200).json({
            success: true,
            message: "Enquiry updated successfully",
            enquiry
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};


// DELETE ENQUIRY
const deleteEnquiry = async (req, res) => {
    try {
        const { id } = req.params;

        if (!id.match(/^[0-9a-fA-F]{24}$/)) {
            return res.status(400).json({
                success: false,
                message: "Invalid enquiry ID"
            });
        }

        const enquiry = await Enquiry.findByIdAndDelete(id);

        if (!enquiry) {
            return res.status(404).json({
                success: false,
                message: "Enquiry not found"
            });
        }

        return res.status(200).json({
            success: true,
            message: "Enquiry deleted successfully"
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};


module.exports = {
    addEnquiry,
    getAllEnquiries,
    getEnquiryById,
    updateEnquiry,
    deleteEnquiry
};
