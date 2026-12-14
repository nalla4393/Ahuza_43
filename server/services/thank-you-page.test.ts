import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import ThankYouPage from '../../src/ThankYouPage.js';

const props = {
  orderId: 'order-123',
  amount: '₹2,613.45',
  items: [{ name: 'Soft Form Shirt', quantity: 2, size: 'M' }],
  onContinueShopping: () => {},
  onViewOrders: () => {},
};

test('thank-you page confirms received UPI orders and summarizes the order', () => {
  const markup = renderToStaticMarkup(createElement(ThankYouPage, { ...props, paymentMethod: 'upi', reference: 'AHUZA-123' }));
  assert.match(markup, /Thank you for your order/);
  assert.match(markup, /payment is confirmed/);
  assert.match(markup, /Amount paid/);
  assert.match(markup, /order-123/);
  assert.match(markup, /AHUZA-123/);
  assert.match(markup, /Soft Form Shirt · Size M/);
  assert.match(markup, /Qty 2/);
});

test('thank-you page confirms COD orders without claiming payment', () => {
  const markup = renderToStaticMarkup(createElement(ThankYouPage, { ...props, paymentMethod: 'cod' }));
  assert.match(markup, /Order total/);
  assert.match(markup, /pay the delivery partner/);
  assert.doesNotMatch(markup, /Amount paid|payment is confirmed/);
});
