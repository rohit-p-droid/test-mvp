'use client';

import { useState } from 'react';
import Script from 'next/script';

declare global {
  interface Window {
    Razorpay: any;
  }
}

export default function PaymentPage() {
  const [amount, setAmount] = useState<number>(0);
  const [loading, setLoading] = useState(false);

  const handlePayment = async () => {
    if (amount <= 0) {
      alert('Please enter a valid amount');
      return;
    }

    setLoading(true);

    try {
      // 1. Create order from server
      const orderResponse = await fetch('/api/create-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ amount }),
      });

      const order = await orderResponse.json();
      if (!order.id) {
        alert('Order creation failed');
        setLoading(false);
        return;
      }

      // 2. Configure Razorpay
      const options = {
        key: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID,
        amount: order.amount,
        currency: order.currency,
        name: 'Next.js Demo Store',
        description: 'Test Transaction',
        order_id: order.id,
        handler: async function (response: any) {
          // 3. Verify payment
          const verifyResponse = await fetch('/api/verify-payment', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(response),
          });
          const verifyResult = await verifyResponse.json();

          if (verifyResult.success) {
            alert('✅ Payment Successful and Verified!');
          } else {
            alert('❌ Payment verification failed');
          }
        },
        prefill: {
          name: 'Test User',
          email: 'test@example.com',
          contact: '9999999999',
        },
        theme: { color: '#4F46E5' },
      };

      const rzp = new window.Razorpay(options);
      rzp.open();
    } catch (err) {
      console.error(err);
      alert('Payment failed to initialize');
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      {/* Razorpay checkout script */}
      <Script src="https://checkout.razorpay.com/v1/checkout.js" strategy="afterInteractive" />

      <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50 dark:bg-gray-900 p-6">
        <div className="max-w-md w-full bg-white dark:bg-gray-800 rounded-2xl shadow-lg p-8 space-y-6">
          <h2 className="text-2xl font-bold text-center text-gray-800 dark:text-gray-200">
            Razorpay Payment Demo
          </h2>

          <input
            type="number"
            placeholder="Enter Amount (INR)"
            value={amount || ''}
            onChange={(e) => setAmount(Number(e.target.value))}
            className="w-full border border-gray-300 dark:border-gray-700 rounded-lg px-4 py-2 focus:ring-2 focus:ring-indigo-500 outline-none bg-gray-50 dark:bg-gray-700 text-gray-800 dark:text-gray-100"
          />

          <button
            onClick={handlePayment}
            disabled={loading}
            className={`w-full py-2 rounded-lg font-semibold text-white ${
              loading ? 'bg-gray-400 cursor-not-allowed' : 'bg-indigo-600 hover:bg-indigo-700'
            }`}
          >
            {loading ? 'Processing...' : 'Pay Now'}
          </button>
        </div>
      </div>
    </>
  );
}
