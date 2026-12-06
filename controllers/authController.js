
const User = require("../models/User");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const transporter = require("../config/email");
const crypto = require("crypto");


const registerUser = async (req, res) => {
    try {
        const { name, email, number, password, role } = req.body;

        if (!name || !email || !number || !password || !role) {
            return res.status(400).json({
                success: false,
                status: 400,
                message: "All fields are required"
            });
        }

        // Validate role
        if (!["user", "admin"].includes(role)) {
            return res.status(400).json({
                success: false,
                status: 400,
                message: "Invalid role"
            });
        }

        const normalizedEmail = email.toLowerCase().trim();

        const existingUser = await User.findOne({
            email: normalizedEmail
        });

        if (existingUser) {
            return res.status(409).json({
                success: false,
                status: 409,
                message: "Email already registered"
            });
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        const newUser = await User.create({
            name: name.trim(),
            email: normalizedEmail,
            number: number.trim(),
            password: hashedPassword,
            role
        });

        return res.status(201).json({
            success: true,
            status: 201,
            message: "Registration successful",
            data: {
                id: newUser._id,
                name: newUser.name,
                email: newUser.email,
                number: newUser.number,
                role: newUser.role
            }
        });

    } catch (error) {
        console.error("Register Error:", error);

        return res.status(500).json({
            success: false,
            status: 500,
            message: "Internal Server Error"
        });
    }
};






const loginUser = async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({
                success: false,
                status: 400,
                message: "Email and password are required"
            });
        }

        const normalizedEmail = email.toLowerCase().trim();

        // Find user
        const user = await User.findOne({
            email: normalizedEmail
        });

        if (!user) {
            return res.status(404).json({
                success: false,
                status: 404,
                message: "User not found"
            });
        }

        // Compare password
        const isMatch = await bcrypt.compare(
            password,
            user.password
        );

        if (!isMatch) {
            return res.status(401).json({
                success: false,
                status: 401,
                message: "Invalid email or password"
            });
        }

        // Generate JWT token
        const token = jwt.sign(
            {
                id: user._id,
                role: user.role
            },
            process.env.JWT_SECRET,
            {
                expiresIn: "1d"
            }
        );

        return res.status(200).json({
            success: true,
            status: 200,
            message: "Login successful",
            token,
            data: {
                id: user._id,
                name: user.name,
                email: user.email,
                number: user.number,
                role: user.role
            }
        });

    } catch (error) {
        console.error("Login Error:", error);

        return res.status(500).json({
            success: false,
            status: 500,
            message: "Internal Server Error"
        });
    }
};


module.exports = { loginUser };




const forgotPassword = async (req, res) => {
    try {
        const { email } = req.body;

        if (!email) {
            return res.status(400).json({
                success: false,
                message: "Email is required"
            });
        }

        // Find registered user
        const user = await User.findOne({
            email: email.toLowerCase().trim()
        });

        // Generic response to avoid revealing registered emails
        if (!user) {
            return res.status(200).json({
                success: true,
                message: "If the email is registered, an OTP will be sent."
            });
        }

        // Generate 6 digit OTP
        const otp = crypto.randomInt(100000, 1000000).toString();

        // Hash OTP before saving
        const otpHash = crypto
            .createHash("sha256")
            .update(otp)
            .digest("hex");

        // Save OTP and expiry (5 minutes)
        user.resetOtpHash = otpHash;

        // OTP expiry - 5 minutes


        user.resetOtpExpires = new Date(
            Date.now() + 5 * 60 * 1000
        );


        await user.save();

        // Send OTP email
        await transporter.sendMail({
            from: `"Yuvi Global Trade" <${process.env.EMAIL_USER}>`,
            to: user.email,
            subject: "Your Password Reset OTP",

            html: `
                <div style="font-family: Arial; padding: 20px;">
                    <h2>Yuvi Global Trade</h2>

                    <h3>Password Reset Request</h3>

                    <p>Hello ${user.name},</p>

                    <p>Your password reset OTP is:</p>

                    <h1 style="color: #2563eb; letter-spacing: 8px;">
                        ${otp}
                    </h1>

                    <p>This OTP is valid for 5 minutes.</p>

                    <p>Do not share this OTP with anyone.</p>

                    <p>Thank you,<br/>
                    Yuvi Global Trade Team</p>
                </div>
            `
        });

        res.status(200).json({
            success: true,
            message: "OTP sent successfully to your email"
        });

    } catch (error) {
        console.error("Forgot Password Error:", error);

        res.status(500).json({
            success: false,
            message: "Unable to send OTP. Please try again."
        });
    }
};


const getAllUsers = async (req, res) => {
    try {
        const users = await User.find();

        res.status(200).json({
            success: true,
            data: users
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};


const deleteAllAdmins = async (req, res) => {
    try {
        const result = await User.deleteMany();

        return res.status(200).json({
            success: true,
            status: 200,
            message: "All admin accounts deleted successfully",
            data: {
                deletedCount: result.deletedCount
            }
        });

    } catch (error) {
        console.error("Delete Admin Error:", error);

        return res.status(500).json({
            success: false,
            status: 500,
            message: "Internal Server Error"
        });
    }
};


module.exports = {
    registerUser,
    loginUser,
    forgotPassword,
    getAllUsers,
    deleteAllAdmins
};
