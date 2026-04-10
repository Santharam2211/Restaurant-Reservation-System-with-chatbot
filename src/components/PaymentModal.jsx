import { useState } from 'react';
import { X } from 'lucide-react';
import axios from '../api/axios';
import { toast } from 'react-hot-toast';
import { AuthContext } from '../context/AuthContext';
import { useContext } from 'react';

const PaymentModal = ({ isOpen, onClose, amount, type, referenceId, restaurant, items = [], customerName = 'Customer', onSuccess }) => {
  const { user, refreshUser } = useContext(AuthContext);
  const [method, setMethod] = useState('card');
  const [processing, setProcessing] = useState(false);
  const [receipt, setReceipt] = useState(null);
  const [walletPassword, setWalletPassword] = useState('');

  if (!isOpen) return null;

  const handlePay = async () => {
    setProcessing(true);
    try {
      // Simulate/record payment
      const { data: payment } = await axios.post('/payments', {
        type,
        referenceId,
        amount,
        paymentMethod: method,
        password: method === 'wallet' ? walletPassword : undefined
      });

      if (method === 'wallet') {
        await refreshUser();
      }

      // Show success toast immediately
      toast.success('Payment successful');

      // Generate receipt
      const receiptRes = await axios.post('/payments/receipt', {
        paymentId: payment.paymentId,
        items: items.map((i) => ({ name: i.name, price: i.price, quantity: i.quantity || 1 })),
        restaurant: {
          name: restaurant?.name || 'Restaurant',
          address: restaurant?.address || restaurant?.location || '',
        },
        totalAmount: amount,
        customerName,
      });

      setReceipt(receiptRes.data);
      if (onSuccess) onSuccess({ payment, receipt: receiptRes.data });

      // Trigger browser download in caller using receipt path, or could auto-open
      if (receiptRes.data?.filename) {
        const link = document.createElement('a');
        link.href = `${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/payments/receipt/${receiptRes.data.filename}`;
        link.download = receiptRes.data.filename;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Payment failed');
      setProcessing(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="relative bg-white rounded-lg max-w-md w-full p-6">
        <button onClick={onClose} className="absolute top-4 right-4 text-gray-400 hover:text-gray-600">
          <X className="h-6 w-6" />
        </button>
        {!receipt ? (
          <>
            <h2 className="text-xl font-bold text-gray-900 mb-4">Pay ₹{Number(amount).toFixed(2)}</h2>
            <div className="space-y-3">
              <label className="flex items-center space-x-3">
                <input type="radio" name="method" value="card" checked={method === 'card'} onChange={(e) => setMethod(e.target.value)} />
                <span>Card</span>
              </label>
              <label className="flex items-center space-x-3">
                <input type="radio" name="method" value="upi" checked={method === 'upi'} onChange={(e) => setMethod(e.target.value)} />
                <span>UPI</span>
              </label>
              <label className="flex items-center space-x-3">
                <input type="radio" name="method" value="netbanking" checked={method === 'netbanking'} onChange={(e) => setMethod(e.target.value)} />
                <span>Net Banking</span>
              </label>
              <label className="flex items-center space-x-3">
                <input type="radio" name="method" value="cash" checked={method === 'cash'} onChange={(e) => setMethod(e.target.value)} />
                <span>Cash</span>
              </label>
              <label className="flex items-center space-x-3 p-2 bg-gray-50 rounded-md border border-gray-100 hover:bg-orange-50 transition-colors">
                <input type="radio" name="method" value="wallet" checked={method === 'wallet'} onChange={(e) => setMethod(e.target.value)} />
                <div className="flex flex-col">
                  <span className="font-medium">Wallet Balance</span>
                  <span className="text-xs text-gray-500">Available: ₹{(user?.walletBalance || 0).toFixed(2)}</span>
                </div>
              </label>
            </div>
            {method === 'wallet' && (
              <div className="mt-4">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Confirm Password
                </label>
                <input
                  type="password"
                  value={walletPassword}
                  onChange={(e) => setWalletPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-orange-500"
                  required
                />
              </div>
            )}
            <button
              onClick={handlePay}
              disabled={processing}
              className="mt-6 w-full bg-orange-600 text-white py-3 rounded-md hover:bg-orange-700 disabled:opacity-50"
            >
              {processing ? 'Processing...' : 'Pay Now'}
            </button>
          </>
        ) : (
          <>
            <h2 className="text-xl font-bold text-gray-900 mb-2">Payment successful</h2>
            <p className="text-sm text-gray-600">You can download your receipt below.</p>
            <a
              href={`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/payments/receipt/${receipt.filename}`}
              download={receipt.filename}
              className="mt-4 inline-flex justify-center w-full bg-green-600 text-white py-3 rounded-md hover:bg-green-700"
            >
              Download Receipt
            </a>
            <button
              onClick={onClose}
              className="mt-3 w-full border border-gray-300 text-gray-700 py-3 rounded-md hover:bg-gray-50"
            >
              Close
            </button>
          </>
        )}
      </div>
    </div>
  );
};

export default PaymentModal;


