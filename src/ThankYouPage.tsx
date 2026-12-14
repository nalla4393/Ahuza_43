import { useEffect, useRef } from 'react';
import { ArrowRight, Check } from 'lucide-react';

type Props = {
  orderId?: string;
  amount?: string;
  reference?: string;
  paymentMethod?: 'upi' | 'cod';
  items?: { name: string; quantity: number; size?: string }[];
  onContinueShopping: () => void;
  onViewOrders: () => void;
};

export default function ThankYouPage({ orderId, amount, reference, paymentMethod, items, onContinueShopping, onViewOrders }: Props) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => { heading.current?.focus(); }, []);

  return <section className="payment-success-page" aria-labelledby="thank-you-title">
    <div className="payment-success-card">
      <div className="payment-success-brand"><span>AHUZAH</span></div>
      <div className="payment-success-body">
        <div className="payment-success-mark"><Check size={32} strokeWidth={2} aria-hidden="true" /></div>
        <p className="payment-success-eyebrow">ORDER RECEIVED</p>
        <h1 id="thank-you-title" ref={heading} tabIndex={-1}>Thank you for your order</h1>
        <p className="payment-success-lead">{paymentMethod === 'upi'
          ? 'Your payment is confirmed and your order is being prepared.'
          : paymentMethod === 'cod'
            ? 'Your order is confirmed. Please pay the delivery partner when it arrives.'
            : 'We’ve received your order and are getting it ready.'}</p>
        {(amount || orderId || reference) && <dl className="payment-success-details">
          {amount && <div><dt>{paymentMethod === 'upi' ? 'Amount paid' : 'Order total'}</dt><dd>{amount}</dd></div>}
          {orderId && <div><dt>Order ID</dt><dd>{orderId}</dd></div>}
          {reference && <div><dt>Payment reference</dt><dd>{reference}</dd></div>}
        </dl>}
        {items && items.length > 0 && <div className="payment-success-items" aria-label="Order summary">
          <h2>Order summary</h2>
          {items.map((item, index) => <p key={`${item.name}-${index}`}><span>{item.name}{item.size ? ` · Size ${item.size}` : ''}</span><span>Qty {item.quantity}</span></p>)}
        </div>}
        <p className="payment-success-note">You can find your order in your account. We’ll email you tracking details when it’s on its way.</p>
        <div className="payment-success-actions">
          <button className="dark-button" type="button" onClick={onViewOrders}>View order <ArrowRight size={16} aria-hidden="true" /></button>
          <button className="payment-success-secondary" type="button" onClick={onContinueShopping}>Continue shopping</button>
        </div>
      </div>
    </div>
  </section>;
}
