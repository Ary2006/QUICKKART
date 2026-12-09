import React, { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate} from "react-router-dom";
import login from "../assets/login1.webp"
import {loginUser} from  "../redux/slice/authSlice";
import { useDispatch, useSelector } from 'react-redux';
import { mergeCart } from '../redux/slice/cartSlice';
import { toast } from 'sonner'; 
import { FiEye, FiEyeOff } from 'react-icons/fi';

const Login = () => {

    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [loginAttempted, setLoginAttempted] = useState(false);


    const dispatch = useDispatch();
    const navigate = useNavigate();
    const location = useLocation();
    // const {user, guestId, loading} = useSelector((state) => state.auth);
    const { user, guestId, loading, error } = useSelector((state) => state.auth);
    const {cart} = useSelector((state) => state.cart);

    //fet redirect parameter and check if it's checkout or something
    const redirect = new URLSearchParams(location.search).get("redirect") || "/";
    const isCheckoutRedirect = redirect.includes("checkout");

    useEffect(() => {
        if (loginAttempted && error) {
            toast.error(error || "❌ Invalid email or password", {
                style: {
                    color: 'black',          
                    backgroundColor: 'white' 
                }
            });
            setLoginAttempted(false);
        }
    }, [error, loginAttempted]);


    useEffect(() => {
        if(user){
            if(cart?.products.length > 0 && guestId){
                dispatch(mergeCart({guestId, user})).then(() => {
                    navigate(isCheckoutRedirect ? "/checkout" : "/");
                })
            } else{
                    navigate(isCheckoutRedirect ? "/checkout" : "/");
            }
        }
    }, [user, guestId, cart, navigate, isCheckoutRedirect, dispatch]);

    const handleSubmit = (e) => {
        e.preventDefault();
        setLoginAttempted(true); 
        dispatch(loginUser({email, password}));
    };

    return (
        <div className='flex'>
            <div className="w-full md:w-1/2 flex flex-col justify-center items-center p-8 md:p-12">
                <form 
                onSubmit={handleSubmit}
                className='w-full max-w-md bg-white p-8 rounded-lg border shadow-sm'>
                    <div className="flex justify-center mb-6">
                        <h2 className='text-xl font-medium '>
                            QuickKart
                        </h2>
                    </div>
                    <h2 className="text-2xl font-bold text-center mb-6">Hey there! 👋</h2>
                    <p className="text-center mb-6">Enter your username and password to Login</p>
                    <div className="mb-4">
                        <label htmlFor="" className="block text-sm font-semibold mb-2">Email</label>
                        <input type="email" value={email} 
                        onChange={(e) => setEmail(e.target.value)}
                        className='w-full p-2 border rounded'
                        placeholder='Enter your email address'/>
                    </div>
                    <div className="mb-4">
                        <label htmlFor="" className="block text-sm font-semibold mb-2">Password</label>
                        <div className="relative">
                            <input type={showPassword ? "text" : "password"} value={password} 
                            onChange={(e) => setPassword(e.target.value)}
                            className='w-full p-2 border rounded'
                            placeholder='Enter your password'/>
                            <button 
                                type="button" 
                                onClick={() => setShowPassword(!showPassword)}
                                className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-500 hover:text-gray-700 focus:outline-none"
                            >
                                {showPassword ? <FiEyeOff size={18} /> : <FiEye size={18} />}
                            </button>
                        </div>
                    </div>
                    <button type="submit" className="w-full bg-black cursor-pointer text-white p-2 rounded-lg font-semibold hover:bg-gray-800 transition">
                        {loading ? "loading..." : "Sign In"}
                    </button>
                    <p className="mt-6 text-center text-sm">
                        Don't have an account?{" "}
                        <Link to={`/register?redirect=${encodeURIComponent(redirect)}`} 
                        className="text-blue-500 ">
                            Register
                        </Link>
                    </p>
                </form>
            </div>

            <div className="hidden md:block w-1/2 bg-gray-800">
                <div className="h-full flex flex-col justify-center items-center">
                    <img src={login} alt="Login to Account"
                    className='h-[650px] w-full object-cover' />
                </div>
            </div>
        </div>
    )
}

export default Login
