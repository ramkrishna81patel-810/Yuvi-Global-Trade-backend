
const express = require("express");
const cors = require("cors");
require("dotenv").config();

const connectDB = require("./config/db");
const authRoutes = require("./routes/authRoutes");
const productRouter = require('./routes/ProductRoutes')
const app = express();
const path = require("path");
const quoteRouter = require("./routes/quoteRoutes");
const enquiryRouter = require("./routes/enquiryRoutes");
const customerRouter = require("./routes/customerRoutes");
const quoteRequestRouter = require("./routes/quoteRequestRoutes");
const quoteRoutes = require("./routes/quoteRoutes");
const orderRoutes = require("./routes/orderRoutes");

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(
    "/uploads",
    express.static(path.join(__dirname, "uploads"))
);
// Routes
app.use("/api/auth", authRoutes);
app.use('/api/product', productRouter)
app.use('/api/quote', quoteRouter)
app.use('/api/enquiry', enquiryRouter)
app.use('/api/customer', customerRouter)
app.use("/api/quote-request", quoteRequestRouter);
app.use("/api/quote", quoteRoutes);
app.use("/api/order", orderRoutes);

// Home API
app.get("/", (req, res) => {
    res.json({
        success: true,
        message: "Yuvi Global Trade API Running"
    });
});

// Start Server after DB connection
const startServer = async () => {
    try {
        await connectDB();

        const PORT = process.env.PORT || 5000;

        app.listen(PORT, () => {
            console.log(`Server running on port ${PORT}`);
        });

    } catch (error) {
        console.error("Server Start Failed:", error.message);
        process.exit(1);
    }
};

startServer();
