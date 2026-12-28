export type FoodType = 'VEG' | 'NON_VEG' | 'EGG';
export type OrderStatus =
  | 'PENDING_PAYMENT' | 'PLACED' | 'ACCEPTED' | 'PREPARING' | 'READY'
  | 'OUT_FOR_DELIVERY' | 'DELIVERED' | 'CANCELLED' | 'REJECTED' | 'EXPIRED';

export interface Variant { id: string; name: string; pricePaise: number; isDefault: boolean; inStock: boolean }
export interface AddOn { id: string; name: string; pricePaise: number; foodType: FoodType; isAvailable: boolean }
export interface AddOnGroup { id: string; name: string; minSelect: number; maxSelect: number; addOns: AddOn[] }
export interface Product {
  id: string; categoryId: string; name: string; slug: string; description: string | null; imageUrl: string | null;
  foodType: FoodType; tags: string[]; isFeatured: boolean;
  rating: { average: number | null; count: number };
  variants: Variant[]; addOnGroups: AddOnGroup[];
}
export interface Category { id: string; name: string; slug: string; description: string | null; imageUrl: string | null; products: Product[] }

export interface Cafe {
  name: string; tagline: string | null; description: string | null; logoUrl: string | null; coverImageUrl: string | null;
  primaryColor: string; secondaryColor: string; phone: string | null; email: string | null;
  addressLine: string; city: string; state: string; pincode: string; latitude: number; longitude: number;
  gstin: string | null; fssaiLicense: string | null; socialLinks: Record<string, string>; timezone: string;
  acceptingOrders: boolean; pauseReason: string | null; codEnabled: boolean; codMaxPaise: number; onlinePaymentEnabled: boolean;
  isOpen: boolean; closesAt: string | null; opensAt: string | null; canOrderNow: boolean;
  businessHours: { dayOfWeek: number; openMinute: number; closeMinute: number }[];
  upcomingSpecialDays: { id: string; date: string; isClosed: boolean; openMinute: number | null; closeMinute: number | null; reason: string | null }[];
}

export interface CartItem {
  itemId: string; productId: string; variantId: string; productName: string; variantName: string; imageUrl: string | null;
  addOns: { id: string; name: string; pricePaise: number }[]; notes: string | null; quantity: number;
  unitPricePaise: number; lineTotalPaise: number; issues: string[];
}
export interface Cart { items: CartItem[]; itemCount: number; subtotalPaise: number; isOrderable: boolean }

export interface Me {
  id: string; email: string; name: string; phone: string | null; type: 'CUSTOMER' | 'STAFF';
  emailVerifiedAt: string | null; role: string | null; permissions: string[];
}

export interface Address {
  id: string; label: string | null; contactName: string; contactPhone: string; line1: string; line2: string | null;
  landmark: string | null; city: string; state: string; pincode: string; latitude: number; longitude: number;
  instructions: string | null; isDefault: boolean; isDeliverable: boolean;
}

export interface Amounts {
  subtotalPaise: number; discountPaise: number; packagingFeePaise: number; deliveryFeePaise: number;
  deliveryDiscountPaise: number; taxPaise: number; totalPaise: number;
}
export interface Quote extends Amounts { couponCode: string | null; distanceMeters: number; zoneName: string; etaMinutes: number }

export interface Order {
  id: string; number: string; status: OrderStatus; contactName: string; contactPhone: string;
  deliveryAddress: Record<string, string | null>; distanceMeters: number; notes: string | null; amounts: Amounts; couponCode: string | null;
  items: { productId: string; variantId: string; productName: string; variantName: string; addOns: { id: string; name: string }[]; notes: string | null; quantity: number; lineTotalPaise: number }[];
  payment: null | { method: 'RAZORPAY' | 'COD'; status: string; amountPaise: number; refundedPaise: number; refunds: { id: string; amountPaise: number; status: string; reason: string }[] };
  estimatedDeliveryAt: string | null; paymentExpiresAt: string | null; closedReason: string | null; createdAt: string;
  /* customer view */
  deliveryOtp?: string | null; canCancel?: boolean; timeline?: { status: OrderStatus; at: string }[];
  /* staff view */
  history?: { toStatus: OrderStatus; note: string | null; createdAt: string }[];
  assignments?: { id: string; status: string; staff: { id: string; name: string; phone: string | null }; failureReason: string | null }[];
}

export interface PaymentIntent { keyId: string; razorpayOrderId: string; amountPaise: number; currency: string }

export interface Coupon {
  code: string; description: string | null; type: 'PERCENT' | 'FLAT' | 'FREE_DELIVERY'; value: number;
  maxDiscountPaise: number | null; minOrderPaise: number; endsAt: string; firstOrderOnly: boolean;
}
