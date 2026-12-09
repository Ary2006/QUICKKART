import React from 'react'
import { HiArrowPathRoundedSquare, HiOutlineCreditCard, HiShoppingBag } from 'react-icons/hi2'

const FeatureSection = () => {
    return (
        <section className='py-10 px-4 bg-white'>
            <div className="container mx-auto grid grid-cols-1 md:grid-cols-3 gap-8 text-center">
                {/* feature 1 */}
                <div className="flex flex-col items-center">
                    <div className="p-4 rounded-full mb-4">
                        <HiShoppingBag className='text-4xl' />
                    </div>
                    <h4 className='tracking-tighter mb-2'>
                        FREE INTERNATIONAL SHIPPING
                    </h4>
                    <p className="text-gray-600 text-sm tracking-tighter">
                        On all orders over ₹2,000
                    </p>
                </div>

                {/* feature 2 */}
                <div className="flex flex-col items-center">
                    <div className="p-4 rounded-full mb-4">
                        <HiArrowPathRoundedSquare className='text-4xl' />
                    </div>
                    <h4 className='tracking-tighter mb-2'>
                        45 DAYS RETURN
                    </h4>
                    <p className="text-gray-600 text-sm tracking-tighter">
                        Money back guarantee
                    </p>
                </div>

                {/* feature 3 */}
                <div className="flex flex-col items-center">
                    <div className="p-4 rounded-full mb-4">
                        <HiOutlineCreditCard className='text-4xl' />
                    </div>
                    <h4 className='tracking-tighter mb-2'>
                        SECURE CHECKOUT
                    </h4>
                    <p className="text-gray-600 text-sm tracking-tighter">
                        100% secure checkout process
                    </p>
                </div>

            </div>
        </section>
    )
}

export default FeatureSection
