const express = require("express");
const Order = require("../models/Order");
const User = require("../models/User");
const { protect } = require("../middleware/authMiddleware");
const { generateInvoicePDF } = require("../utils/invoiceGenerator");

const router = express.Router();

//@route GET /api/orders/my-orders
//@access Private
//@desc get loggedin user's orders
router.get("/my-orders", protect, async (req, res) => {
    try {
        //find orders for the authenticated user
        const orders = await Order.find({ user: req.user._id}).sort({createdAt: -1,});//sort by mostrecent order
        res.json(orders);

    } catch (error) {
        console.error(error);
        res.status(500).json({message: "Server error."});
    }
});

//@route GET /api/orders/:id
//@desc get orders by id
//@access private
router.get("/:id", protect, async (req, res) => {
    try {
        const order = await Order.findById(req.params.id).populate("user", "name email");

        if(!order){
            return res.status(404).json({message: "Order not found."});
        }

        //return the full order deatails
        res.json(order);

    } catch (error) {
        console.error(error);
        res.status(500).json({message: "Server error."})
    }
});

//@route GET /api/orders/:id/invoice
//@desc download order invoice PDF
//@access private
router.get("/:id/invoice", protect, async (req, res) => {
    try {
        const order = await Order.findById(req.params.id);

        if(!order || order.user.toString() !== req.user._id.toString()){
            return res.status(404).json({message: "Order not found or unauthorized."});
        }

        const user = await User.findById(order.user);
        const pdfBuffer = await generateInvoicePDF(order, user);

        res.set({
            "Content-Type": "application/pdf",
            "Content-Disposition": `attachment; filename="QuickKart_Invoice_${order._id}.pdf"`,
            "Content-Length": pdfBuffer.length
        });

        res.end(pdfBuffer);

    } catch (error) {
        console.error("Invoice generation error:", error);
        res.status(500).json({message: "Server error generating invoice."})
    }
});

module.exports = router;