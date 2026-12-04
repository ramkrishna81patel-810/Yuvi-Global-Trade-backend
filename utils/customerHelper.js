
const Customer = require("../models/Customer");

const findOrCreateCustomer = async ({
    customerName,
    companyName,
    email,
    mobile
}) => {
    let customer = await Customer.findOne({ mobile });

    if (!customer && email) {
        customer = await Customer.findOne({ email });
    }

    if (!customer) {
        customer = await Customer.create({
            customerName,
            companyName: companyName || "",
            email: email || "",
            mobile,
            source: "Website"
        });
    }

    return customer;
};

module.exports = findOrCreateCustomer;
