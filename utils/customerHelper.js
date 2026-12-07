
const Customer = require("../models/Customer");

const findOrCreateCustomer = async ({
    customerName,
    companyName,
    email,
    mobile
}) => {
    const normalizedMobile = String(mobile).trim();
    const normalizedEmail = String(email || "").trim().toLowerCase();

    // First search by email, then by mobile
    let customer = null;

    if (normalizedEmail) {
        customer = await Customer.findOne({
            email: normalizedEmail
        });
    }

    if (!customer) {
        customer = await Customer.findOne({
            mobile: normalizedMobile
        });
    }

    const customerData = {
        customerName: customerName.trim(),
        companyName: companyName || "",
        email: normalizedEmail,
        mobile: normalizedMobile,
        source: "Website"
    };

    if (customer) {
        Object.assign(customer, customerData);
        await customer.save();
    } else {
        customer = await Customer.create(customerData);
    }

    return customer;
};

module.exports = findOrCreateCustomer;
