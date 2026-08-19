import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import '../styles/PaymentPage.css'; 

const PaymentPage: React.FC = () => {
  const [qrCodeUrl, setQrCodeUrl] = useState('');
  const navigate = useNavigate();

  const initiatePayment = async () => {
    try {
      const response = await axios.post('http://localhost:4000/create-order', {
        amount: 1000,
      });
      setQrCodeUrl(response.data.qrCodeUrl);
    } catch (error) {
      console.error('Error creating order:', error);
    }
  };

  useEffect(() => {
    if (qrCodeUrl) {
      const interval = setInterval(async () => {
        try {
          const verifyResponse = await axios.post('http://localhost:4000/payment-status', {
            orderId: 'your_order_id',
          });
          if (verifyResponse.data.success) {
            clearInterval(interval);
            navigate('/quiz');
          }
        } catch (error) {
          console.error('Error checking payment status:', error);
        }
      }, 5000);

      return () => clearInterval(interval);
    }
  }, [qrCodeUrl, navigate]);

  return (
    <div className="payment-container">
      <h1 className="payment-title">Scan QR Code and Pay ₹10</h1>
      <div className="qr-code-container">
        {qrCodeUrl ? (
          <>
            <img src={qrCodeUrl} alt="Scan to Pay" className="qr-code-image" />
            <p className="payment-instructions">Please scan the QR code with PhonePe to complete the payment.</p>
          </>
        ) : (
          <button onClick={initiatePayment} className="payment-button">Pay ₹10</button>
        )}
      </div>
    </div>
  );
};

export default PaymentPage;
