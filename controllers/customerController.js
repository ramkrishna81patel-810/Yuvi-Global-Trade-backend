
const Customer = require("../models/Customer");
const addCustomer = async (req, res) => {
    try {
        const {
            customerName,
            companyName,
            email,
            mobile,
            address,
            city,
            country,
            source,
            status
        } = req.body;

        // Required field validation
        if (!customerName || !mobile) {
            return res.status(400).json({
                success: false,
                message: "Customer name and mobile are required"
            });
        }

        // Check duplicate email or mobile
        const conditions = [{ mobile: mobile.trim() }];

        if (email && email.trim()) {
            conditions.push({
                email: email.trim().toLowerCase()
            });
        }

        const existingCustomer = await Customer.findOne({
            $or: conditions
        });

        if (existingCustomer) {
            return res.status(409).json({
                success: false,
                message: "Customer already exists"
            });
        }

        const customer = await Customer.create({
            customerName,
            companyName,
            email,
            mobile,
            address,
            city,
            country,
            source: source || "Manual",
            status: status || "Active"
        });

        return res.status(201).json({
            success: true,
            message: "Customer added successfully",
            customer
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};


// 2. GET ALL CUSTOMERS
const getAllCustomers = async (req, res) => {
    try {
        const page = Math.max(1, parseInt(req.query.page) || 1);
        const limit = Math.max(1, Math.min(
            100,
            parseInt(req.query.limit) || 10
        ));

        const skip = (page - 1) * limit;

        const totalCustomers = await Customer.countDocuments();

        const customers = await Customer.find()
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limit);

        return res.status(200).json({
            success: true,
            message: "Customers fetched successfully",
            customers,
            pagination: {
                totalCustomers,
                currentPage: page,
                totalPages: Math.ceil(totalCustomers / limit),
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


// 3. GET CUSTOMER BY ID
const getCustomerById = async (req, res) => {
    try {
        const { id } = req.params;

        if (!id.match(/^[0-9a-fA-F]{24}$/)) {
            return res.status(400).json({
                success: false,
                message: "Invalid customer ID"
            });
        }

        const customer = await Customer.findById(id);

        if (!customer) {
            return res.status(404).json({
                success: false,
                message: "Customer not found"
            });
        }

        return res.status(200).json({
            success: true,
            customer
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};


// 4. UPDATE CUSTOMER
const updateCustomer = async (req, res) => {
    try {
        const { id } = req.params;



        const customer = await Customer.findByIdAndUpdate(
            id,
            req.body,
            {
                new: true,
            }
        );

        if (!customer) {
            return res.status(404).json({
                success: false,
                message: "Customer not found"
            });
        }

        return res.status(200).json({
            success: true,
            message: "Customer updated successfully",
            customer
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};


// 5. DELETE CUSTOMER
const deleteCustomer = async (req, res) => {
    try {
        const { id } = req.params;
        const customer = await Customer.findByIdAndDelete(id);

        if (!customer) {
            return res.status(404).json({
                success: false,
                message: "Customer not found"
            });
        }

        return res.status(200).json({
            success: true,
            message: "Customer deleted successfully"
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};


module.exports = {
    addCustomer,
    getAllCustomers,
    getCustomerById,
    updateCustomer,
    deleteCustomer
};
