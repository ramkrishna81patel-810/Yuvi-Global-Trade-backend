
const mongoose = require("mongoose");

const Quote = require("../models/Quote");
const QuoteRequest = require("../models/QuoteRequest");
const transporter = require("../config/email");

const crypto = require("crypto");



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

        // REQUIRED FIELDS
        if (!quoteRequestId || unitPrice === undefined || unitPrice === "") {
            return res.status(400).json({
                success: false,
                message: "Quote request ID and unit price are required"
            });
        }

        // VALIDATE REQUEST ID
        if (!mongoose.Types.ObjectId.isValid(quoteRequestId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid quote request ID"
            });
        }

        // VALIDATE PRICE
        if (
            !Number.isFinite(Number(unitPrice)) ||
            Number(unitPrice) <= 0
        ) {
            return res.status(400).json({
                success: false,
                message: "Unit price must be greater than zero"
            });
        }

        // FIND REQUEST
        const request = await QuoteRequest.findById(quoteRequestId);

        if (!request) {
            return res.status(404).json({
                success: false,
                message: "Quote request not found"
            });
        }

        // ONLY UNDER REVIEW REQUEST CAN BE QUOTED
        if (request.status !== "Under Review") {
            return res.status(400).json({
                success: false,
                message: "Only Under Review requests can be quoted"
            });
        }

        // CHECK EXISTING QUOTE
        const existingQuote = await Quote.findOne({
            quoteRequestId: request._id
        });

        if (existingQuote) {
            return res.status(409).json({
                success: false,
                message: "Quotation already exists for this request"
            });
        }

        // VALIDATE DATE
        if (validUntil) {
            const parsedDate = new Date(validUntil);

            if (Number.isNaN(parsedDate.getTime())) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid valid until date"
                });
            }

            if (parsedDate < new Date(new Date().setHours(0, 0, 0, 0))) {
                return res.status(400).json({
                    success: false,
                    message: "Validity date cannot be in the past"
                });
            }
        }

        // CALCULATE TOTAL AMOUNT
        const totalAmount =
            Number(unitPrice) * Number(request.quantity);

        // CREATE QUOTATION
        const quote = await Quote.create({
            quoteRequestId: request._id,
            customerId: request.customerId,
            productId: request.productId || null,
            quantity: request.quantity,
            unitPrice: Number(unitPrice),
            totalAmount,
            currency: currency || "INR",
            notes: notes || "",
            validUntil: validUntil || null
        });

        // UPDATE REQUEST STATUS
        request.status = "Quotation Created";
        await request.save();

        return res.status(201).json({
            success: true,
            status: 201,
            message: "Quotation created successfully",
            data: quote
        });

    } catch (error) {
        console.error("Add Quote Error:", error);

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



const sendQuote = async (req, res) => {
    try {
        const { id } = req.params;

        // 1. Get Customer Website URL from backend .env
        const frontendUrl = process.env.FRONTEND_URL?.trim();

        const allowedFrontendUrls = [
            "http://localhost:3000",
            "https://your-netlify-site.netlify.app"
        ];

        if (!frontendUrl || !allowedFrontendUrls.includes(frontendUrl)) {
            return res.status(400).json({
                success: false,
                message: "Invalid frontend URL configuration"
            });
        }

        // 2. Find quotation
        const quote = await Quote.findById(id)
            .populate("customerId")
            .populate("productId")
            .populate("quoteRequestId");

        if (!quote) {
            return res.status(404).json({
                success: false,
                message: "Quotation not found"
            });
        }

        // 3. Only Draft quotation can be sent
        if (quote.status !== "Draft") {
            return res.status(400).json({
                success: false,
                message: "Only Draft quotations can be sent"
            });
        }

        // 4. Customer details
        const customer = quote.customerId;
        const request = quote.quoteRequestId;

        const customerEmail = customer?.email?.trim();

        const customerName =
            customer?.customerName ||
            "Customer";

        if (!customerEmail) {
            return res.status(400).json({
                success: false,
                message: "Customer email address not found"
            });
        }

        // 5. Product details
        const productName =
            quote.productId?.Productname ||
            quote.productId?.name ||
            request?.customDetails?.productName ||
            "Custom Product";

        const currency = quote.currency || "INR";

        const money = (amount) => {
            return new Intl.NumberFormat("en-IN", {
                style: "currency",
                currency
            }).format(Number(amount) || 0);
        };

        const validUntil = quote.validUntil
            ? new Date(quote.validUntil).toLocaleDateString("en-IN")
            : "Not specified";

        // 6. Generate secure response token
        const responseToken = crypto.randomBytes(32).toString("hex");

        const tokenHash = crypto
            .createHash("sha256")
            .update(responseToken)
            .digest("hex");

        const responseExpiresAt = new Date(
            Date.now() + 7 * 24 * 60 * 60 * 1000
        );

        // Customer Website URL (Port 3000)
        const responseUrl =
            `${frontendUrl}/quote-response/${responseToken}`;

        const acceptUrl = `${responseUrl}?action=accept`;
        const rejectUrl = `${responseUrl}?action=reject`;

        // 7. Escape HTML values
        const escapeHtml = (value) => {
            return String(value ?? "").replace(/[&<>"']/g, (char) => ({
                "&": "&amp;",
                "<": "&lt;",
                ">": "&gt;",
                '"': "&quot;",
                "'": "&#39;"
            })[char]);
        };

        const safeName = escapeHtml(customerName);
        const safeProduct = escapeHtml(productName);
        const safeNotes = escapeHtml(
            quote.notes || "No additional notes"
        );

        const safeQuantity = escapeHtml(quote.quantity);
        const safeUnitPrice = escapeHtml(money(quote.unitPrice));
        const safeTotalAmount = escapeHtml(money(quote.totalAmount));

        // 8. Prepare email
        const mailOptions = {
            from: {
                name: "Yuvi Paper Bag",
                address: process.env.EMAIL_USER
            },

            to: customerEmail,

            replyTo: process.env.EMAIL_USER,

            subject: "Your Quotation from Yuvi Paper Bag",

            text: `
Dear ${customerName},

Thank you for your interest in Yuvi Paper Bag.

Quotation Details:

Product: ${productName}
Quantity: ${quote.quantity}
Unit Price: ${money(quote.unitPrice)}
Total Amount: ${money(quote.totalAmount)}
Valid Until: ${validUntil}

Additional Notes:
${quote.notes || "No additional notes"}

Please review your quotation:

${responseUrl}

Regards,
Yuvi Paper Bag Team
            `,

            html: `
                <div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;padding:25px;color:#263449;border:1px solid #e5eaf2;border-radius:10px;">

                    <h2 style="color:#1760ed;text-align:center;">
                        YUVI PAPER BAG
                    </h2>

                    <p style="text-align:center;color:#7b8798;">
                        PACK • PRINT • PROMOTE
                    </p>

                    <p>Dear ${safeName},</p>

                    <p>
                        Thank you for your interest in Yuvi Paper Bag.
                        Please find your quotation details below.
                    </p>

                    <table style="width:100%;border-collapse:collapse;">
                        <tr>
                            <td style="padding:10px;border:1px solid #ddd;">Product</td>
                            <td style="padding:10px;border:1px solid #ddd;">${safeProduct}</td>
                        </tr>

                        <tr>
                            <td style="padding:10px;border:1px solid #ddd;">Quantity</td>
                            <td style="padding:10px;border:1px solid #ddd;">${safeQuantity}</td>
                        </tr>

                        <tr>
                            <td style="padding:10px;border:1px solid #ddd;">Unit Price</td>
                            <td style="padding:10px;border:1px solid #ddd;">${safeUnitPrice}</td>
                        </tr>

                        <tr>
                            <td style="padding:10px;border:1px solid #ddd;">Total Amount</td>
                            <td style="padding:10px;border:1px solid #ddd;">
                                <strong>${safeTotalAmount}</strong>
                            </td>
                        </tr>

                        <tr>
                            <td style="padding:10px;border:1px solid #ddd;">Valid Until</td>
                            <td style="padding:10px;border:1px solid #ddd;">${validUntil}</td>
                        </tr>
                    </table>

                    <p style="margin-top:20px;">
                        <strong>Additional Notes:</strong><br/>
                        ${safeNotes}
                    </p>

                    <h3 style="margin-top:25px;">Your Response</h3>

                    <p>
                        Please review your quotation.
                        Clicking either button will open a confirmation page.
                    </p>

                    <a href="${acceptUrl}"
                       style="display:inline-block;background:#16a34a;color:#ffffff;padding:12px 22px;text-decoration:none;border-radius:5px;margin:5px;">
                        Accept Quote
                    </a>

                    <a href="${rejectUrl}"
                       style="display:inline-block;background:#dc2626;color:#ffffff;padding:12px 22px;text-decoration:none;border-radius:5px;margin:5px;">
                        Reject Quote
                    </a>

                    <p style="margin-top:25px;">
                        Regards,<br/>
                        <strong>Yuvi Paper Bag Team</strong>
                    </p>
                </div>
            `
        };

        // 9. Check transporter
        if (!transporter || typeof transporter.sendMail !== "function") {
            throw new Error("Nodemailer transporter is not configured correctly");
        }

        // 10. Save token before sending email
        quote.responseTokenHash = tokenHash;
        quote.responseTokenExpiresAt = responseExpiresAt;

        await quote.save();

        // 11. Send email
        try {
            const emailResponse = await transporter.sendMail(mailOptions);

            console.log("Email sent:", emailResponse.messageId);

            // 12. Update quotation after successful email
            quote.status = "Sent";
            quote.sentAt = new Date();

            await quote.save();

            return res.status(200).json({
                success: true,
                status: 200,
                message: "Quotation email sent successfully",
                data: quote
            });

        } catch (emailError) {
            // Email failed: clear token and keep Draft status
            quote.responseTokenHash = null;
            quote.responseTokenExpiresAt = null;

            await quote.save();

            throw emailError;
        }

    } catch (error) {
        console.error("Send Quote Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to send quotation email",
            error: error.message
        });
    }
};



const getPublicQuote = async (req, res) => {
    try {
        const { token } = req.params;

        const tokenHash = crypto
            .createHash("sha256")
            .update(token)
            .digest("hex");

        const quote = await Quote.findOne({
            responseTokenHash: tokenHash
        })
            .populate("productId")
            .populate("customerId");

        if (!quote) {
            return res.status(404).json({
                success: false,
                message: "Invalid quotation link"
            });
        }

        if (
            !quote.responseTokenExpiresAt ||
            quote.responseTokenExpiresAt < new Date()
        ) {
            return res.status(400).json({
                success: false,
                message: "Quotation link has expired"
            });
        }

        if (quote.status !== "Sent") {
            return res.status(400).json({
                success: false,
                message: "This quotation is no longer available for response"
            });
        }

        return res.status(200).json({
            success: true,
            data: {
                productName:
                    quote.productId?.Productname ||
                    quote.productId?.name ||
                    "Custom Product",
                quantity: quote.quantity,
                unitPrice: quote.unitPrice,
                totalAmount: quote.totalAmount,
                currency: quote.currency,
                validUntil: quote.validUntil,
                notes: quote.notes,
                status: quote.status
            }
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};


const acceptQuote = async (req, res) => {
    try {
        const { token } = req.params;

        const tokenHash = crypto
            .createHash("sha256")
            .update(token)
            .digest("hex");

        const quote = await Quote.findOneAndUpdate(
            {
                responseTokenHash: tokenHash,
                status: "Sent",
                responseTokenExpiresAt: { $gt: new Date() }
            },
            {
                $set: {
                    status: "Accepted",
                    respondedAt: new Date()
                },
                $unset: {
                    responseTokenHash: 1,
                    responseTokenExpiresAt: 1
                }
            },
            { new: true }
        );

        if (!quote) {
            return res.status(400).json({
                success: false,
                message: "Invalid, expired, or already responded quotation"
            });
        }

        return res.status(200).json({
            success: true,
            message: "Quotation accepted successfully",
            data: quote
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};


const rejectQuote = async (req, res) => {
    try {
        const { token } = req.params;

        const tokenHash = crypto
            .createHash("sha256")
            .update(token)
            .digest("hex");

        const quote = await Quote.findOneAndUpdate(
            {
                responseTokenHash: tokenHash,
                status: "Sent",
                responseTokenExpiresAt: { $gt: new Date() }
            },
            {
                $set: {
                    status: "Rejected",
                    respondedAt: new Date()
                },
                $unset: {
                    responseTokenHash: 1,
                    responseTokenExpiresAt: 1
                }
            },
            { new: true }
        );

        if (!quote) {
            return res.status(400).json({
                success: false,
                message: "Invalid, expired, or already responded quotation"
            });
        }

        return res.status(200).json({
            success: true,
            message: "Quotation rejected successfully",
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
    updateQuoteStatus,
    sendQuote,
    getPublicQuote,
    acceptQuote,
    rejectQuote
};
