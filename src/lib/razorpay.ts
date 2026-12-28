import { api } from './api';
import type { Order, PaymentIntent } from './types';

let script: Promise<void> | null = null;
const loadScript = () =>
  (script ??= new Promise<void>((resolve, reject) => {
    const el = document.createElement('script');
    el.src = 'https://checkout.razorpay.com/v1/checkout.js';
    el.onload = () => resolve();
    el.onerror = () => {
      script = null;
      el.remove();
      reject(new Error('Could not load the payment window. Try again.'));
    };
    document.body.append(el);
  }));

/** Opens Razorpay checkout. Resolves true once the server has verified the payment, false if dismissed. */
export async function payOnline(order: Order, intent: PaymentIntent, cafeName: string, color: string): Promise<boolean> {
  await loadScript();
  return new Promise((resolve, reject) => {
    new (window as any).Razorpay({
      key: intent.keyId,
      order_id: intent.razorpayOrderId,
      amount: intent.amountPaise,
      currency: intent.currency,
      name: cafeName,
      description: order.number,
      prefill: { name: order.contactName, contact: order.contactPhone },
      theme: { color },
      modal: { ondismiss: () => resolve(false) },
      handler: (r: any) => {
        api('/payments/razorpay/verify', {
          method: 'POST',
          body: {
            orderId: order.id,
            razorpayOrderId: r.razorpay_order_id,
            razorpayPaymentId: r.razorpay_payment_id,
            razorpaySignature: r.razorpay_signature,
          },
        }).then(() => resolve(true), reject);
      },
    }).open();
  });
}
