import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { clearCart } from '../redux/slice/cartSlice';
import { FiDownload } from 'react-icons/fi';
import { FaCheckCircle, FaCreditCard, FaMobileAlt, FaUniversity } from 'react-icons/fa';

const OrderConfirmationPage = () => {
    const dispatch = useDispatch();
    const navigate = useNavigate();
    const location = useLocation();
    
    // Retrieve order passed via navigate state, or fallback to redux checkout
    const orderFromState = location.state?.order;
    const { checkout } = useSelector((state) => state.checkout);
    const activeData = orderFromState || checkout;
    
    const [downloading, setDownloading] = useState(false);

    // Clear cart once order is confirmed
    useEffect(() => {
        if (activeData && activeData._id) {
            dispatch(clearCart());
            localStorage.removeItem("cart");
        } else {
            navigate("/my-orders");
        }
    }, [activeData, dispatch, navigate]);

    const calculateEstimatedDelivery = (createdAt) => {
        const orderDate = new Date(createdAt || Date.now());
        orderDate.setDate(orderDate.getDate() + 7);
        return orderDate.toLocaleDateString('en-IN', {
            day: 'numeric',
            month: 'short',
            year: 'numeric'
        });
    };

    const formatTimestamp = (dateString) => {
        const date = new Date(dateString || Date.now());
        return date.toLocaleString('en-IN', {
            day: 'numeric',
            month: 'short',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
            hour12: true
        });
    };

    const handleDownloadInvoice = async () => {
        if (!activeData?._id) return;
        setDownloading(true);
        try {
            const token = localStorage.getItem("userToken");
            const response = await fetch(`${import.meta.env.VITE_BACKEND_URL}/api/orders/${activeData._id}/invoice`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            
            if (!response.ok) {
                throw new Error("Failed to download invoice");
            }
            
            const blob = await response.blob();
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement("a");
            a.href = url;
            a.download = `QuickKart_Invoice_${activeData._id}.pdf`;
            document.body.appendChild(a);
            a.click();
            window.URL.revokeObjectURL(url);
            a.remove();
        } catch (error) {
            console.error("Invoice download error:", error);
            alert("Could not generate PDF invoice immediately. You can also view and download it from 'My Orders'.");
        } finally {
            setDownloading(false);
        }
    };

    if (!activeData || !activeData._id) {
        return null;
    }

    const items = activeData.orderItems || activeData.checkoutItems || [];
    const paymentMethod = activeData.paymentDetails?.method || activeData.paymentMethod || "Online Payment";
    const txnId = activeData.paymentDetails?.id || `TXN_${activeData._id?.slice(-8).toUpperCase()}`;
    const paidAt = activeData.paidAt || activeData.paymentDetails?.paidAt || activeData.createdAt;

    const renderPaymentIcon = () => {
        if (paymentMethod.toLowerCase().includes("card")) {
            return <FaCreditCard className="text-gray-700 text-lg" />;
        }
        if (paymentMethod.toLowerCase().includes("upi")) {
            return <FaMobileAlt className="text-gray-700 text-lg" />;
        }
        if (paymentMethod.toLowerCase().includes("bank")) {
            return <FaUniversity className="text-gray-700 text-lg" />;
        }
        return <FaCheckCircle className="text-emerald-600 text-lg" />;
    };

    return (
        <div className='max-w-4xl mx-auto p-4 sm:p-6 bg-white min-h-[80vh]'>
            {/* Header Banner */}
            <div className="text-center py-6 border-b border-gray-100 mb-8">
                <div className="w-16 h-16 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-4">
                    <FaCheckCircle className="text-emerald-600 text-3xl" />
                </div>
                <h1 className="text-3xl sm:text-4xl font-bold text-gray-900 mb-2">
                    Thank You For Your Order!
                </h1>
                <p className="text-gray-600 text-base max-w-lg mx-auto">
                    Your payment was successfully processed. A confirmation has been generated and your order is being prepped for shipment.
                </p>
            </div>

            {/* Order Confirmation Card */}
            <div className="border border-gray-200 rounded-xl overflow-hidden shadow-xs">
                {/* Top Summary Bar */}
                <div className="bg-gray-50 p-6 border-b border-gray-200 flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div>
                        <div className="flex items-center gap-2 mb-1">
                            <span className="text-xs font-semibold uppercase tracking-wider text-gray-500">Order Placed</span>
                            <span className="bg-emerald-100 text-emerald-800 text-xs font-semibold px-2.5 py-0.5 rounded-full flex items-center gap-1">
                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span> Confirmed & Paid
                            </span>
                        </div>
                        <h2 className="text-xl font-bold text-gray-900">
                            Order ID: #{activeData._id}
                        </h2>
                        <p className="text-sm text-gray-500 mt-1">
                            Placed on {formatTimestamp(activeData.createdAt)}
                        </p>
                    </div>

                    <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
                        <button
                            onClick={handleDownloadInvoice}
                            disabled={downloading}
                            className="inline-flex items-center gap-2 px-4 py-2.5 bg-black hover:bg-neutral-800 text-white rounded-lg text-sm font-medium transition cursor-pointer disabled:opacity-50"
                        >
                            <FiDownload className="text-base" />
                            {downloading ? "Preparing Invoice..." : "Download Invoice (PDF)"}
                        </button>
                    </div>
                </div>

                {/* Real-time Order Details Grid */}
                <div className="p-6 grid grid-cols-1 md:grid-cols-3 gap-6 border-b border-gray-200 bg-white">
                    {/* Payment Info */}
                    <div className="p-4 rounded-lg bg-gray-50 border border-gray-100">
                        <div className="flex items-center justify-between mb-3">
                            <h3 className="text-xs font-bold uppercase tracking-wider text-gray-500">Payment Information</h3>
                            {renderPaymentIcon()}
                        </div>
                        <p className="font-semibold text-gray-900 text-base mb-1">{paymentMethod}</p>
                        <div className="space-y-1 text-xs text-gray-600">
                            <p><span className="text-gray-400">Txn ID:</span> <span className="font-mono text-gray-800">{txnId}</span></p>
                            <p><span className="text-gray-400">Status:</span> <span className="text-emerald-700 font-medium">Completed / Paid</span></p>
                            <p><span className="text-gray-400">Paid At:</span> {formatTimestamp(paidAt)}</p>
                        </div>
                    </div>

                    {/* Delivery Info */}
                    <div className="p-4 rounded-lg bg-gray-50 border border-gray-100">
                        <h3 className="text-xs font-bold uppercase tracking-wider text-gray-500 mb-3">Delivery Address</h3>
                        <p className="font-semibold text-gray-900 text-sm mb-1">
                            {activeData.shippingAddress?.firstName} {activeData.shippingAddress?.lastName}
                        </p>
                        <p className="text-xs text-gray-600 leading-relaxed">
                            {activeData.shippingAddress?.address}<br />
                            {activeData.shippingAddress?.city}, {activeData.shippingAddress?.country} - {activeData.shippingAddress?.postalCode}
                        </p>
                        {activeData.shippingAddress?.phone && (
                            <p className="text-xs text-gray-500 mt-2">
                                Phone: {activeData.shippingAddress.phone}
                            </p>
                        )}
                    </div>

                    {/* Estimated Shipping */}
                    <div className="p-4 rounded-lg bg-gray-50 border border-gray-100">
                        <h3 className="text-xs font-bold uppercase tracking-wider text-gray-500 mb-3">Shipping Status</h3>
                        <p className="text-sm font-semibold text-gray-900 mb-1">Standard Delivery (Free)</p>
                        <p className="text-xs text-gray-600">
                            Estimated Delivery By:
                        </p>
                        <p className="text-emerald-700 font-bold text-sm mt-1">
                            {calculateEstimatedDelivery(activeData.createdAt)}
                        </p>
                        <p className="text-[11px] text-gray-400 mt-2">Tracking updates will be sent to your email.</p>
                    </div>
                </div>

                {/* Ordered Items List */}
                <div className="p-6">
                    <h3 className="text-sm font-bold uppercase tracking-wider text-gray-500 mb-4">
                        Purchased Items ({items.length})
                    </h3>
                    <div className="divide-y divide-gray-100">
                        {items.map((item, index) => (
                            <div key={item.productId || index} className="flex items-center justify-between py-4">
                                <div className="flex items-center gap-4">
                                    <img 
                                        src={item.image} 
                                        alt={item.name} 
                                        className='w-16 h-20 object-cover rounded-md border border-gray-100'
                                    />
                                    <div>
                                        <h4 className="text-sm font-semibold text-gray-900">{item.name}</h4>
                                        <div className="flex items-center gap-2 text-xs text-gray-500 mt-1">
                                            {item.color && <span>Color: {item.color}</span>}
                                            {item.color && item.size && <span>•</span>}
                                            {item.size && <span>Size: {item.size}</span>}
                                        </div>
                                        <p className="text-xs text-gray-500 mt-0.5">Qty: {item.quantity}</p>
                                    </div>
                                </div>
                                <div className="text-right">
                                    <p className="text-sm font-bold text-gray-900">
                                        ₹{(item.price * item.quantity)?.toLocaleString()}
                                    </p>
                                    <p className="text-xs text-gray-400">
                                        ₹{item.price?.toLocaleString()} each
                                    </p>
                                </div>
                            </div>
                        ))}
                    </div>

                    {/* Order Total Breakdown */}
                    <div className="border-t border-gray-200 mt-4 pt-4 space-y-2">
                        <div className="flex justify-between text-sm text-gray-600">
                            <span>Subtotal</span>
                            <span>₹{activeData.totalPrice?.toLocaleString()}</span>
                        </div>
                        <div className="flex justify-between text-sm text-gray-600">
                            <span>Shipping</span>
                            <span className="text-emerald-700 font-medium">Free</span>
                        </div>
                        <div className="flex justify-between text-base font-bold text-gray-900 border-t border-gray-100 pt-3">
                            <span>Total Amount Paid</span>
                            <span>₹{activeData.totalPrice?.toLocaleString()}</span>
                        </div>
                    </div>
                </div>

                {/* Footer Navigation */}
                <div className="bg-gray-50 px-6 py-4 border-t border-gray-200 flex flex-wrap items-center justify-between gap-4">
                    <Link 
                        to="/" 
                        className="text-sm font-medium text-gray-700 hover:text-black underline underline-offset-4"
                    >
                        ← Continue Shopping
                    </Link>
                    <Link 
                        to="/my-orders" 
                        className="px-4 py-2 border border-gray-300 hover:border-black rounded-lg text-sm font-medium transition text-gray-800"
                    >
                        View in My Orders
                    </Link>
                </div>
            </div>
        </div>
    );
};

export default OrderConfirmationPage;