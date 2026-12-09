import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { createCheckout } from "../../redux/slice/checkoutSlice";
import axios from 'axios';
import { 
    FaCreditCard, 
    FaMobileAlt, 
    FaUniversity, 
    FaLock, 
    FaShieldAlt, 
    FaCheckCircle, 
    FaQrcode,
    FaCheck,
    FaArrowRight
} from 'react-icons/fa';
import { IoMdClose } from 'react-icons/io';

const CheckOut = () => {
    const navigate = useNavigate();
    const dispatch = useDispatch();
    const { cart, loading, error } = useSelector((state) => state.cart);
    const { user } = useSelector((state) => state.auth);

    const [checkoutId, setCheckoutId] = useState(null);
    const [isSubmittingCheckout, setIsSubmittingCheckout] = useState(false);

    const [shippingAddress, setShippingAddress] = useState({
        firstName: "",
        lastName: "",
        address: "",
        city: "",
        postalCode: "",
        country: "",
        phone: "",
    });

    // Payment Gateway Modal State
    const [showPaymentModal, setShowPaymentModal] = useState(false);
    const [paymentMethodType, setPaymentMethodType] = useState('card'); // 'card' | 'upi' | 'netbanking'
    
    // Payment inputs (allows any arbitrary demo input)
    const [cardData, setCardData] = useState({
        number: '4532 8920 1204 8839',
        name: 'Dhruv Mistry',
        expiry: '12/28',
        cvv: '892'
    });
    const [upiData, setUpiData] = useState({
        vpa: 'quickkart@okhdfcbank',
        app: 'gpay',
        showQr: false
    });
    const [netBankingData, setNetBankingData] = useState({
        bank: 'HDFC Bank'
    });

    // Payment simulation transition states
    const [paymentStage, setPaymentStage] = useState('input'); // 'input' | 'processing' | 'success' | 'error'
    const [progress, setProgress] = useState(0);
    const [stageMessage, setStageMessage] = useState('');
    const [txnId, setTxnId] = useState('');

    // Ensure cart is loaded before proceeding
    useEffect(() => {
        if (!cart || !cart.products || cart.products.length === 0) {
            navigate("/");
        }
    }, [cart, navigate]);

    // Handle initial form submission to create checkout session and open payment modal
    const handleCreateCheckout = async (e) => {
        e.preventDefault();
        if (!cart || !cart.products || cart.products.length === 0) return;

        setIsSubmittingCheckout(true);
        try {
            // If checkout session is already created, simply open the payment dialog
            if (checkoutId) {
                setPaymentStage('input');
                setShowPaymentModal(true);
                setIsSubmittingCheckout(false);
                return;
            }

            const res = await dispatch(createCheckout({
                checkoutItems: cart.products,
                shippingAddress,
                paymentMethod: "Online Payment",
                totalPrice: cart.totalPrice,
            }));

            if (res.payload && res.payload._id) {
                const newId = res.payload._id;
                setCheckoutId(newId);
                if (shippingAddress.firstName && shippingAddress.lastName) {
                    setCardData(prev => ({
                        ...prev,
                        name: `${shippingAddress.firstName} ${shippingAddress.lastName}`.trim() || 'Dhruv Mistry'
                    }));
                }
                setPaymentStage('input');
                setShowPaymentModal(true);
            } else {
                alert("Could not initialize checkout. Please check the delivery details.");
            }
        } catch (err) {
            console.error("Create checkout error:", err);
            alert("An error occurred while creating checkout.");
        } finally {
            setIsSubmittingCheckout(false);
        }
    };

    // Execute the realistic payment transition and auto-place order
    const handleExecutePayment = (activeId = checkoutId) => {
        const generatedTxn = `TXN_${Date.now().toString().slice(-8)}_${Math.random().toString(36).substring(2, 6).toUpperCase()}`;
        setTxnId(generatedTxn);
        setPaymentStage('processing');
        setProgress(20);
        setStageMessage('Connecting to secure banking gateway...');

        // Step 1: Connecting & token verification
        setTimeout(() => {
            setProgress(55);
            setStageMessage(`Authorizing payment of ₹${cart.totalPrice?.toLocaleString()}...`);
        }, 900);

        // Step 2: Processing transaction
        setTimeout(() => {
            setProgress(85);
            setStageMessage('Verifying 2-Factor security tokens with bank...');
        }, 1800);

        // Step 3: Payment Successful transition
        setTimeout(() => {
            setProgress(100);
            setPaymentStage('success');
            setStageMessage('Payment Authorized & Successful!');
        }, 2600);

        // Step 4: Auto place order & finalize without explicit click
        setTimeout(async () => {
            let methodLabel = "Credit / Debit Card";
            if (paymentMethodType === 'upi') {
                methodLabel = `UPI (${upiData.vpa || 'Direct UPI'})`;
            } else if (paymentMethodType === 'netbanking') {
                methodLabel = `Net Banking (${netBankingData.bank})`;
            }

            const paymentDetails = {
                id: generatedTxn,
                status: "COMPLETED",
                method: methodLabel,
                amount: cart.totalPrice,
                paidAt: new Date().toISOString()
            };

            await handlePaymentSuccess(paymentDetails, methodLabel, activeId);
        }, 3800);
    };

    const handlePaymentSuccess = async (details, methodLabel, currentCheckoutId = checkoutId) => {
        try {
            const activeId = currentCheckoutId || checkoutId;
            await axios.put(`${import.meta.env.VITE_BACKEND_URL}/api/checkout/${activeId}/pay`, 
                {
                    paymentStatus: "paid", 
                    paymentDetails: details,
                    paymentMethod: methodLabel
                },
                {
                    headers: {
                        Authorization: `Bearer ${localStorage.getItem("userToken")}`,
                    }
                }
            );
            
            await handleFinalizeCheckout(activeId, details);
        } catch (error) {
            console.error("Payment authorization error:", error);
            setPaymentStage('error');
            setStageMessage('Payment authorization failed. Please try again.');
        }
    };
    
    const handleFinalizeCheckout = async (activeCheckoutId, paymentDetails) => {
        try {
            const response = await axios.post(`${import.meta.env.VITE_BACKEND_URL}/api/checkout/${activeCheckoutId}/finalize`, {},
                {
                    headers: {
                        Authorization: `Bearer ${localStorage.getItem("userToken")}`,
                    }
                }
            );
            
            const finalOrder = response.data;
            if (finalOrder && paymentDetails && !finalOrder.paymentDetails) {
                finalOrder.paymentDetails = paymentDetails;
            }

            navigate("/order-confirmation", { state: { order: finalOrder } });

        } catch (error) {
            console.error("Finalize checkout error:", error);
            navigate("/order-confirmation");
        }
    };

    if (loading) return <p className="p-8 text-center text-gray-600">Loading cart...</p>;
    if (error) return <p className="p-8 text-center text-red-600">Error: {error}</p>;
    if (!cart || !cart.products || cart.products.length === 0) {
        return <p className="p-8 text-center text-gray-600">Your cart is empty.</p>;
    }

    return (
        <div className='grid grid-cols-1 lg:grid-cols-2 gap-8 max-w-7xl mx-auto py-10 px-6 tracking-tighter'>
            {/* Left Section: Checkout Form */}
            <div className="bg-white rounded-lg p-6 border border-gray-100 shadow-xs">
                <h2 className="text-2xl uppercase font-bold mb-6 text-gray-900">Checkout</h2>
                <form onSubmit={handleCreateCheckout}>
                    <h3 className="text-lg font-semibold mb-4 text-gray-800">Contact Details</h3>
                    <div className="mb-4">
                        <label className="block text-gray-700 text-sm mb-1 font-medium">Email</label>
                        <input 
                            type="email" 
                            value={user ? user.email : ""}
                            className='w-full p-2.5 border rounded-md bg-gray-50 text-gray-600' 
                            disabled
                        />
                    </div>

                    <h3 className="text-lg font-semibold mb-4 text-gray-800">Delivery Address</h3>
                    <div className="mb-4 grid grid-cols-2 gap-4">
                        <div>   
                            <label className="block text-gray-700 text-sm mb-1 font-medium">First Name</label>
                            <input 
                                type="text" 
                                value={shippingAddress.firstName}
                                onChange={(e) => setShippingAddress({...shippingAddress, firstName: e.target.value})}
                                className='w-full p-2.5 border rounded-md focus:border-black focus:outline-hidden' 
                                placeholder="Enter first name"
                                required
                            />
                        </div>

                        <div>   
                            <label className="block text-gray-700 text-sm mb-1 font-medium">Last Name</label>
                            <input 
                                type="text" 
                                value={shippingAddress.lastName}
                                onChange={(e) => setShippingAddress({...shippingAddress, lastName: e.target.value})}
                                className='w-full p-2.5 border rounded-md focus:border-black focus:outline-hidden' 
                                placeholder="Enter last name"
                                required
                            />
                        </div>
                    </div>

                    <div className="mb-4">
                        <label className="block text-gray-700 text-sm mb-1 font-medium">Address</label>
                        <input 
                            type="text" 
                            value={shippingAddress.address}
                            onChange={(e) => setShippingAddress({...shippingAddress, address: e.target.value})}
                            className='w-full p-2.5 border rounded-md focus:border-black focus:outline-hidden' 
                            placeholder="Street address or apartment"
                            required 
                        />
                    </div>

                    <div className="mb-4 grid grid-cols-2 gap-4">
                        <div>   
                            <label className="block text-gray-700 text-sm mb-1 font-medium">City</label>
                            <input 
                                type="text" 
                                value={shippingAddress.city}
                                onChange={(e) => setShippingAddress({...shippingAddress, city: e.target.value})}
                                className='w-full p-2.5 border rounded-md focus:border-black focus:outline-hidden' 
                                placeholder="City"
                                required
                            />
                        </div>

                        <div>   
                            <label className="block text-gray-700 text-sm mb-1 font-medium">Postal Code</label>
                            <input 
                                type="text" 
                                value={shippingAddress.postalCode}
                                onChange={(e) => setShippingAddress({...shippingAddress, postalCode: e.target.value})}
                                className='w-full p-2.5 border rounded-md focus:border-black focus:outline-hidden' 
                                placeholder="Postal code"
                                required
                            />
                        </div>
                    </div>

                    <div className="mb-4">
                        <label className="block text-gray-700 text-sm mb-1 font-medium">Country</label>
                        <input 
                            type="text" 
                            value={shippingAddress.country}
                            onChange={(e) => setShippingAddress({...shippingAddress, country: e.target.value})}
                            className='w-full p-2.5 border rounded-md focus:border-black focus:outline-hidden' 
                            placeholder="Country"
                            required 
                        />
                    </div>

                    <div className="mb-4">
                        <label className="block text-gray-700 text-sm mb-1 font-medium">Phone</label>
                        <input 
                            type="tel" 
                            value={shippingAddress.phone}
                            onChange={(e) => setShippingAddress({...shippingAddress, phone: e.target.value})}
                            className='w-full p-2.5 border rounded-md focus:border-black focus:outline-hidden' 
                            placeholder="Phone number"
                            required 
                        />
                    </div>

                    <div className="mt-6">
                        <button 
                            type='submit' 
                            disabled={isSubmittingCheckout}
                            className='w-full bg-black hover:bg-neutral-800 text-white py-3.5 px-4 cursor-pointer rounded-lg font-medium transition flex items-center justify-center gap-2 shadow-xs disabled:opacity-50'
                        >
                            <FaLock className="text-xs" />
                            {isSubmittingCheckout 
                                ? "Connecting to Payment Gateway..." 
                                : !checkoutId 
                                    ? "Continue to Payment" 
                                    : "Proceed with Payment"}
                        </button>
                    </div>
                </form>
            </div>

            {/* Right Section: Order Summary */}
            <div className="bg-gray-50 p-6 rounded-lg border border-gray-200 h-fit">
                <h3 className="text-lg font-bold mb-4 text-gray-900 uppercase">Order Summary</h3>
                <div className="border-t border-gray-200 py-2 mb-4 divide-y divide-gray-100">
                    {cart.products.map((product, index) => (
                        <div key={index} className="flex items-start justify-between py-3">
                            <div className="flex items-start">
                                <img 
                                    src={product.image} 
                                    alt={product.name} 
                                    className='w-16 h-20 object-cover rounded-md mr-4 border border-gray-200' 
                                />
                                <div>
                                    <h3 className="text-sm font-semibold text-gray-900">{product.name}</h3>
                                    <p className="text-xs text-gray-500 mt-0.5">Size: {product.size}</p>
                                    <p className="text-xs text-gray-500">Color: {product.color}</p>
                                    <p className="text-xs text-gray-500">Qty: {product.quantity || 1}</p>
                                </div>
                            </div>
                            <p className="text-base font-bold text-gray-900">₹{product.price?.toLocaleString()}</p>
                        </div>
                    ))}
                </div>

                <div className="flex justify-between items-center text-sm mb-2 text-gray-600">
                    <p>Subtotal</p>
                    <p className="font-semibold text-gray-800">₹{cart.totalPrice?.toLocaleString()}</p>
                </div>
                <div className="flex justify-between items-center text-sm text-gray-600">
                    <p>Shipping</p>
                    <p className="text-emerald-700 font-semibold">Free</p>
                </div>
                <div className="flex justify-between items-center text-lg mt-4 border-t border-gray-200 pt-4">
                    <p className="font-bold text-gray-900">Total</p>
                    <p className="font-bold text-gray-900">₹{cart.totalPrice?.toLocaleString()}</p>
                </div>

                <div className="mt-6 flex items-center justify-center gap-2 text-xs text-gray-500">
                    <FaShieldAlt className="text-emerald-600" />
                    <span>Safe & Secure 256-Bit SSL Encrypted Checkout</span>
                </div>
            </div>

            {/* INTERACTIVE PAYMENT GATEWAY MODAL & TRANSITION */}
            {showPaymentModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-xs p-4 animate-fadeIn">
                    <div className="bg-white rounded-2xl shadow-2xl w-full max-w-xl overflow-hidden border border-gray-200 flex flex-col transition-all">
                        
                        {/* Modal Top Header */}
                        <div className="bg-[#ea2e0e] text-white p-5 flex items-center justify-between">
                            <div className="flex items-center gap-3">
                                <div className="w-9 h-9 rounded-full bg-white/20 text-white flex items-center justify-center border border-white/30">
                                    <FaShieldAlt className="text-base" />
                                </div>
                                <div>
                                    <h3 className="font-bold text-base tracking-tight flex items-center gap-2 text-white">
                                        QuickKart Secure Pay
                                        <span className="bg-white/20 text-white text-[10px] font-semibold px-2 py-0.5 rounded-full border border-white/40">
                                            SECURE GATEWAY
                                        </span>
                                    </h3>
                                    <p className="text-xs text-white/80">256-Bit Bank Level Encryption</p>
                                </div>
                            </div>

                            <div className="flex items-center gap-4">
                                <div className="text-right">
                                    <span className="text-[10px] uppercase tracking-wider text-white/80 block">Total Amount</span>
                                    <span className="font-bold text-lg text-white">₹{cart.totalPrice?.toLocaleString()}</span>
                                </div>
                                {paymentStage === 'input' && (
                                    <button 
                                        onClick={() => setShowPaymentModal(false)}
                                        className="text-white/80 hover:text-white p-1 rounded-md transition cursor-pointer"
                                    >
                                        <IoMdClose className="text-xl" />
                                    </button>
                                )}
                            </div>
                        </div>

                        {/* Modal Body */}
                        <div className="p-6">
                            
                            {/* VIEW 1: INTERACTIVE PAYMENT METHOD SELECTION & INPUTS */}
                            {paymentStage === 'input' && (
                                <div>
                                    <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3">
                                        Select Payment Method
                                    </p>

                                    {/* Method Navigation Tabs */}
                                    <div className="grid grid-cols-3 gap-2 mb-6">
                                        <button
                                            type="button"
                                            onClick={() => setPaymentMethodType('card')}
                                            className={`py-3 px-3 rounded-xl border text-xs sm:text-sm font-semibold flex flex-col sm:flex-row items-center justify-center gap-2 transition cursor-pointer ${
                                                paymentMethodType === 'card'
                                                    ? 'bg-black text-white border-black shadow-xs'
                                                    : 'bg-gray-50 text-gray-700 border-gray-200 hover:bg-gray-100'
                                            }`}
                                        >
                                            <FaCreditCard className="text-base" />
                                            <span>Cards</span>
                                        </button>

                                        <button
                                            type="button"
                                            onClick={() => setPaymentMethodType('upi')}
                                            className={`py-3 px-3 rounded-xl border text-xs sm:text-sm font-semibold flex flex-col sm:flex-row items-center justify-center gap-2 transition cursor-pointer ${
                                                paymentMethodType === 'upi'
                                                    ? 'bg-black text-white border-black shadow-xs'
                                                    : 'bg-gray-50 text-gray-700 border-gray-200 hover:bg-gray-100'
                                            }`}
                                        >
                                            <FaMobileAlt className="text-base" />
                                            <span>UPI / QR</span>
                                        </button>

                                        <button
                                            type="button"
                                            onClick={() => setPaymentMethodType('netbanking')}
                                            className={`py-3 px-3 rounded-xl border text-xs sm:text-sm font-semibold flex flex-col sm:flex-row items-center justify-center gap-2 transition cursor-pointer ${
                                                paymentMethodType === 'netbanking'
                                                    ? 'bg-black text-white border-black shadow-xs'
                                                    : 'bg-gray-50 text-gray-700 border-gray-200 hover:bg-gray-100'
                                            }`}
                                        >
                                            <FaUniversity className="text-base" />
                                            <span>Net Banking</span>
                                        </button>
                                    </div>

                                    {/* TAB 1: CREDIT / DEBIT CARD INPUTS */}
                                    {paymentMethodType === 'card' && (
                                        <div className="space-y-4 animate-fadeIn">
                                            <div className="flex items-center justify-between text-xs text-gray-500 mb-1">
                                                <span>Card Details</span>
                                            </div>

                                            <div>
                                                <label className="block text-xs font-medium text-gray-700 mb-1">Card Number</label>
                                                <div className="relative">
                                                    <input 
                                                        type="text" 
                                                        value={cardData.number}
                                                        onChange={(e) => setCardData({...cardData, number: e.target.value})}
                                                        placeholder="4532 8920 1204 8839"
                                                        className="w-full p-2.5 border border-gray-300 rounded-lg text-sm font-mono focus:border-black focus:outline-hidden"
                                                    />
                                                    <span className="absolute right-3 top-2.5 text-xs font-bold text-blue-600 bg-blue-50 px-1.5 py-0.5 rounded">
                                                        VISA
                                                    </span>
                                                </div>
                                            </div>

                                            <div>
                                                <label className="block text-xs font-medium text-gray-700 mb-1">Cardholder Name</label>
                                                <input 
                                                    type="text" 
                                                    value={cardData.name}
                                                    onChange={(e) => setCardData({...cardData, name: e.target.value})}
                                                    placeholder="Full name as printed on card"
                                                    className="w-full p-2.5 border border-gray-300 rounded-lg text-sm focus:border-black focus:outline-hidden"
                                                />
                                            </div>

                                            <div className="grid grid-cols-2 gap-4">
                                                <div>
                                                    <label className="block text-xs font-medium text-gray-700 mb-1">Valid Thru</label>
                                                    <input 
                                                        type="text" 
                                                        value={cardData.expiry}
                                                        onChange={(e) => setCardData({...cardData, expiry: e.target.value})}
                                                        placeholder="MM/YY"
                                                        maxLength={5}
                                                        className="w-full p-2.5 border border-gray-300 rounded-lg text-sm font-mono focus:border-black focus:outline-hidden"
                                                    />
                                                </div>
                                                <div>
                                                    <label className="block text-xs font-medium text-gray-700 mb-1">CVV / CVC</label>
                                                    <input 
                                                        type="password" 
                                                        value={cardData.cvv}
                                                        onChange={(e) => setCardData({...cardData, cvv: e.target.value})}
                                                        placeholder="•••"
                                                        maxLength={4}
                                                        className="w-full p-2.5 border border-gray-300 rounded-lg text-sm font-mono focus:border-black focus:outline-hidden"
                                                    />
                                                </div>
                                            </div>
                                        </div>
                                    )}

                                    {/* TAB 2: UPI / QR INPUTS */}
                                    {paymentMethodType === 'upi' && (
                                        <div className="space-y-4 animate-fadeIn">
                                            <div>
                                                <span className="text-xs font-medium text-gray-700 block mb-2">Fast App Checkout</span>
                                                <div className="grid grid-cols-4 gap-2 mb-3">
                                                    {[
                                                        { id: 'gpay', label: 'Google Pay', color: 'border-blue-300 text-blue-700 bg-blue-50/50' },
                                                        { id: 'phonepe', label: 'PhonePe', color: 'border-purple-300 text-purple-700 bg-purple-50/50' },
                                                        { id: 'paytm', label: 'Paytm', color: 'border-sky-300 text-sky-700 bg-sky-50/50' },
                                                        { id: 'bhim', label: 'BHIM UPI', color: 'border-emerald-300 text-emerald-700 bg-emerald-50/50' }
                                                    ].map((app) => (
                                                        <button
                                                            key={app.id}
                                                            type="button"
                                                            onClick={() => setUpiData({...upiData, app: app.id, vpa: `demo@${app.id}`})}
                                                            className={`p-2 border rounded-lg text-xs font-semibold text-center cursor-pointer transition ${
                                                                upiData.app === app.id
                                                                    ? `${app.color} ring-2 ring-black font-bold`
                                                                    : 'border-gray-200 text-gray-600 hover:bg-gray-50'
                                                            }`}
                                                        >
                                                            {app.label}
                                                        </button>
                                                    ))}
                                                </div>
                                            </div>

                                            <div>
                                                <label className="block text-xs font-medium text-gray-700 mb-1">Or Enter UPI ID / VPA</label>
                                                <input 
                                                    type="text" 
                                                    value={upiData.vpa}
                                                    onChange={(e) => setUpiData({...upiData, vpa: e.target.value})}
                                                    placeholder="username@okhdfcbank"
                                                    className="w-full p-2.5 border border-gray-300 rounded-lg text-sm font-mono focus:border-black focus:outline-hidden"
                                                />
                                            </div>

                                            {/* Simulated QR Code Option */}
                                            <div className="pt-2">
                                                <button
                                                    type="button"
                                                    onClick={() => setUpiData({...upiData, showQr: !upiData.showQr})}
                                                    className="text-xs font-semibold text-neutral-800 hover:text-black flex items-center gap-1.5 cursor-pointer underline underline-offset-2"
                                                >
                                                    <FaQrcode /> {upiData.showQr ? "Hide QR Code" : "Show Instant UPI QR Code"}
                                                </button>

                                                {upiData.showQr && (
                                                    <div className="mt-3 p-4 bg-gray-50 rounded-xl border border-gray-200 text-center">
                                                        <div className="w-32 h-32 bg-white p-2 mx-auto rounded-lg shadow-xs border border-gray-200 flex flex-col items-center justify-center">
                                                            {/* Realistic stylized QR mockup */}
                                                            <div className="w-full h-full border-4 border-black p-1 grid grid-cols-6 gap-0.5 bg-neutral-900 rounded">
                                                                {[...Array(36)].map((_, i) => (
                                                                    <div key={i} className={`${(i % 2 === 0 || i % 7 === 0) ? 'bg-white' : 'bg-transparent'} rounded-xs`}></div>
                                                                ))}
                                                            </div>
                                                        </div>
                                                        <p className="text-xs font-bold text-gray-800 mt-2">Scan & Pay with Any UPI App</p>
                                                        <p className="text-[11px] text-gray-500">QR active for 5:00 minutes</p>
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    )}

                                    {/* TAB 3: NET BANKING INPUTS */}
                                    {paymentMethodType === 'netbanking' && (
                                        <div className="space-y-4 animate-fadeIn">
                                            <span className="text-xs font-medium text-gray-700 block mb-1">Popular Indian Banks</span>
                                            <div className="grid grid-cols-3 gap-2">
                                                {['HDFC Bank', 'State Bank of India', 'ICICI Bank', 'Axis Bank', 'Kotak Mahindra', 'Punjab National Bank'].map((bank) => (
                                                    <button
                                                        key={bank}
                                                        type="button"
                                                        onClick={() => setNetBankingData({ bank })}
                                                        className={`p-2.5 border rounded-lg text-xs font-semibold text-center cursor-pointer transition ${
                                                            netBankingData.bank === bank
                                                                ? 'border-black bg-black text-white'
                                                                : 'border-gray-200 text-gray-700 hover:bg-gray-50'
                                                        }`}
                                                    >
                                                        {bank}
                                                    </button>
                                                ))}
                                            </div>

                                            <div className="pt-2">
                                                <label className="block text-xs font-medium text-gray-700 mb-1">All Other Banks</label>
                                                <select 
                                                    value={netBankingData.bank}
                                                    onChange={(e) => setNetBankingData({ bank: e.target.value })}
                                                    className="w-full p-2.5 border border-gray-300 rounded-lg text-sm bg-white focus:border-black focus:outline-hidden cursor-pointer"
                                                >
                                                    <option value="HDFC Bank">HDFC Bank</option>
                                                    <option value="State Bank of India">State Bank of India (SBI)</option>
                                                    <option value="ICICI Bank">ICICI Bank</option>
                                                    <option value="Axis Bank">Axis Bank</option>
                                                    <option value="Kotak Mahindra">Kotak Mahindra Bank</option>
                                                    <option value="Bank of Baroda">Bank of Baroda</option>
                                                    <option value="Canara Bank">Canara Bank</option>
                                                    <option value="Union Bank of India">Union Bank of India</option>
                                                    <option value="IDBI Bank">IDBI Bank</option>
                                                    <option value="Federal Bank">Federal Bank</option>
                                                </select>
                                            </div>
                                        </div>
                                    )}

                                    {/* Modal Action Pay Button */}
                                    <div className="mt-6 pt-4 border-t border-gray-100">
                                        <button
                                            type="button"
                                            onClick={() => handleExecutePayment()}
                                            className="w-full bg-black hover:bg-neutral-800 text-white py-3.5 px-4 rounded-xl font-bold text-sm tracking-wide transition flex items-center justify-center gap-2 cursor-pointer shadow-md"
                                        >
                                            <FaLock className="text-xs" />
                                            <span>Pay ₹{cart.totalPrice?.toLocaleString()} Securely</span>
                                            <FaArrowRight className="text-xs ml-1" />
                                        </button>
                                        <p className="text-[11px] text-gray-500 text-center mt-2 flex items-center justify-center gap-1">
                                            <span>256-Bit SSL Encrypted</span> • <span>Instant Order Confirmation</span>
                                        </p>
                                    </div>
                                </div>
                            )}

                            {/* VIEW 2: REALISTIC PAYMENT PROCESSING ANIMATION */}
                            {paymentStage === 'processing' && (
                                <div className="py-8 px-4 text-center space-y-6 animate-fadeIn">
                                    <div className="relative w-20 h-20 mx-auto">
                                        <div className="w-20 h-20 rounded-full border-4 border-gray-100 border-t-black animate-spin"></div>
                                        <div className="absolute inset-0 flex items-center justify-center">
                                            <FaLock className="text-gray-700 text-xl" />
                                        </div>
                                    </div>

                                    <div>
                                        <span className="text-[11px] uppercase tracking-widest font-bold text-emerald-600 block mb-1">
                                            Step 1 of 2: Authorizing
                                        </span>
                                        <h4 className="text-xl font-bold text-gray-900">{stageMessage}</h4>
                                        <p className="text-xs text-gray-500 mt-1">
                                            Contacting bank server for ₹{cart.totalPrice?.toLocaleString()}...
                                        </p>
                                    </div>

                                    {/* Progress Bar */}
                                    <div className="w-full max-w-md mx-auto">
                                        <div className="w-full bg-gray-100 rounded-full h-2.5 overflow-hidden">
                                            <div 
                                                className="bg-black h-2.5 rounded-full transition-all duration-700 ease-out"
                                                style={{ width: `${progress}%` }}
                                            ></div>
                                        </div>
                                        <div className="flex justify-between text-[11px] text-gray-400 mt-1">
                                            <span>Encryption active</span>
                                            <span>{progress}%</span>
                                        </div>
                                    </div>

                                    <div className="p-3 bg-amber-50 rounded-lg border border-amber-200 text-amber-800 text-xs text-left max-w-md mx-auto">
                                        ⚠️ <strong>Notice:</strong> Please do not refresh, go back, or close this window while the payment is processing.
                                    </div>
                                </div>
                            )}

                            {/* VIEW 3: PAYMENT SUCCESSFUL & AUTO-PLACE ORDER */}
                            {paymentStage === 'success' && (
                                <div className="py-8 px-4 text-center space-y-6 animate-fadeIn">
                                    <div className="w-20 h-20 bg-emerald-100 rounded-full flex items-center justify-center mx-auto text-emerald-600 shadow-md">
                                        <FaCheckCircle className="text-4xl animate-bounce" />
                                    </div>

                                    <div>
                                        <span className="text-[11px] uppercase tracking-widest font-bold text-emerald-600 block mb-1">
                                            Payment Verified
                                        </span>
                                        <h4 className="text-2xl font-bold text-gray-900">Payment Successful!</h4>
                                        <p className="text-xs text-gray-600 mt-1">
                                            Your transaction has been authorized by the payment gateway.
                                        </p>
                                    </div>

                                    {/* Transaction Receipt Card */}
                                    <div className="p-4 bg-gray-50 rounded-xl border border-gray-200 text-xs space-y-2 text-left max-w-md mx-auto">
                                        <div className="flex justify-between">
                                            <span className="text-gray-500">Transaction ID:</span>
                                            <span className="font-mono font-bold text-gray-800">{txnId}</span>
                                        </div>
                                        <div className="flex justify-between">
                                            <span className="text-gray-500">Amount Paid:</span>
                                            <span className="font-bold text-emerald-700">₹{cart.totalPrice?.toLocaleString()}</span>
                                        </div>
                                        <div className="flex justify-between">
                                            <span className="text-gray-500">Payment Method:</span>
                                            <span className="font-medium text-gray-800">
                                                {paymentMethodType === 'card' ? 'Credit/Debit Card' : paymentMethodType === 'upi' ? 'UPI' : 'Net Banking'}
                                            </span>
                                        </div>
                                        <div className="flex justify-between">
                                            <span className="text-gray-500">Status:</span>
                                            <span className="font-bold text-emerald-600">✓ Completed</span>
                                        </div>
                                    </div>

                                    {/* Auto-Place Order Message */}
                                    <div className="pt-2 flex items-center justify-center gap-2 text-xs font-semibold text-gray-700">
                                        <div className="w-4 h-4 border-2 border-gray-400 border-t-black rounded-full animate-spin"></div>
                                        <span>Placing order and generating invoice automatically...</span>
                                    </div>
                                </div>
                            )}

                            {/* VIEW 4: ERROR / RETRY */}
                            {paymentStage === 'error' && (
                                <div className="py-8 px-4 text-center space-y-6 animate-fadeIn">
                                    <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto text-red-600">
                                        <IoMdClose className="text-3xl" />
                                    </div>
                                    <div>
                                        <h4 className="text-xl font-bold text-gray-900">Payment Failed</h4>
                                        <p className="text-xs text-gray-600 mt-1">{stageMessage}</p>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => setPaymentStage('input')}
                                        className="px-6 py-2.5 bg-black text-white text-xs font-bold rounded-lg cursor-pointer hover:bg-neutral-800 transition"
                                    >
                                        Try Again
                                    </button>
                                </div>
                            )}

                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default CheckOut;
