import React, { useState } from 'react';
import {
  Banknote,
  CheckCircle2,
  Download,
  Heart,
  Info,
  Minus,
  Package,
  Plus,
  Receipt,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { useReWear } from '../context/ReWearContext';
import { PaymentMethodType, ThriftOrder } from '../types/rewear';
import { FashionImage } from './BrandLogo';

function downloadReceiptText(order: ThriftOrder) {
  const lines = [
    '================================================',
    '            REWEAR AI — ORDER RECEIPT',
    '================================================',
    `Order ID:       ${order.id}`,
    `Receipt No.:    ${order.receiptNumber || order.id}`,
    `Date:           ${order.createdAt}`,
    `Payment Mode:   ${order.paymentMethod || 'Cash on Delivery'}`,
    `Notice:         ${
      order.paymentMethod === 'Cash on Delivery'
        ? 'Pay in cash upon delivery. No online card charge processed.'
        : 'SIMULATED CHECKOUT RECEIPT (DEMONSTRATION ONLY — NO REAL PAYMENT PROCESSED).'
    }`,
    '------------------------------------------------',
    `Customer:       ${order.customerName || 'ReWear Shopper'}`,
    `Phone:          ${order.customerPhone || 'Not provided'}`,
    `Address:        ${order.deliveryAddress}`,
    `Postal Code:    ${order.postalCode || 'Not provided'}`,
    '------------------------------------------------',
    'ITEMS:',
    ...order.items.map(
      (i) =>
        `  • ${i.product.name} (${i.product.size}) x${i.quantity} — ₹${(
          i.product.price * i.quantity
        ).toLocaleString('en-IN')}`,
    ),
    '------------------------------------------------',
    `TOTAL DUE:      ₹${order.total.toLocaleString('en-IN')}`,
    '================================================',
  ];
  const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `ReWear-Receipt-${order.id}.txt`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export const CartCheckoutDrawer: React.FC = () => {
  const {
    cart,
    cartOpen,
    setCartOpen,
    updateCartQty,
    removeFromCart,
    completeThriftCheckout,
    orders,
    wishlistIds,
    thriftProducts,
    toggleWishlist,
    addToCart,
    profile,
  } = useReWear();

  const [tab, setTab] = useState<'cart' | 'wishlist' | 'orders'>('cart');
  const [customerName, setCustomerName] = useState(profile.name || 'Aarav Sharma');
  const [customerPhone, setCustomerPhone] = useState('+91 98450 12345');
  const [address, setAddress] = useState('42, 12th Main, Indiranagar, Bengaluru');
  const [postalCode, setPostalCode] = useState('560038');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethodType>('Cash on Delivery');
  const [confirmedOrder, setConfirmedOrder] = useState<ThriftOrder | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  if (!cartOpen) return null;

  const subtotal = cart.reduce((sum, item) => sum + item.product.price * item.quantity, 0);
  const retailTotal = cart.reduce((sum, item) => sum + item.product.originalPrice * item.quantity, 0);
  const savings = Math.max(0, retailTotal - subtotal);
  const deliveryFee = profile.isProSubscriber || subtotal >= 1200 || subtotal === 0 ? 0 : 49;
  const grandTotal = subtotal + deliveryFee;

  const wishlistedProducts = thriftProducts.filter((p) => wishlistIds.includes(p.id));

  const handleCheckout = (e: React.FormEvent) => {
    e.preventDefault();
    if (cart.length === 0) return;
    if (!customerName.trim() || !customerPhone.trim() || !address.trim() || !postalCode.trim()) {
      setFormError('Please enter your name, phone number, delivery address, and postal code.');
      return;
    }
    setFormError(null);

    const created = completeThriftCheckout({
      deliveryAddress: `${address.trim()} — ${postalCode.trim()}`,
      customerName: customerName.trim(),
      customerPhone: customerPhone.trim(),
      postalCode: postalCode.trim(),
      paymentMethod,
    });
    setConfirmedOrder(created);
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/55 backdrop-blur-sm">
      <div
        className="w-full max-w-md bg-[#F8F7F4] dark:bg-[#1A1A1A] text-[#111111] dark:text-[#F5F5F5] h-full flex flex-col shadow-2xl border-l border-[#111111]/10 dark:border-[#2E2E2E]"
        role="dialog"
        aria-modal="true"
        aria-label="Shopping Bag, Saved Items and Order History"
      >
        {/* Header */}
        <div className="px-5 py-4 bg-white dark:bg-[#121212] border-b border-[#111111]/10 dark:border-[#2E2E2E] flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                setTab('cart');
                setConfirmedOrder(null);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors ${
                tab === 'cart'
                  ? 'bg-[#176B4D] text-white'
                  : 'text-[#5F5F5F] dark:text-[#A3A3A3] hover:bg-black/5 dark:hover:bg-white/6'
              }`}
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              Bag ({cart.reduce((s, c) => s + c.quantity, 0)})
            </button>
            <button
              type="button"
              onClick={() => {
                setTab('wishlist');
                setConfirmedOrder(null);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors ${
                tab === 'wishlist'
                  ? 'bg-[#176B4D] text-white'
                  : 'text-[#5F5F5F] dark:text-[#A3A3A3] hover:bg-black/5 dark:hover:bg-white/6'
              }`}
            >
              <Heart className="w-3.5 h-3.5" />
              Saved ({wishlistedProducts.length})
            </button>
            <button
              type="button"
              onClick={() => {
                setTab('orders');
                setConfirmedOrder(null);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors ${
                tab === 'orders'
                  ? 'bg-[#176B4D] text-white'
                  : 'text-[#5F5F5F] dark:text-[#A3A3A3] hover:bg-black/5 dark:hover:bg-white/6'
              }`}
            >
              <Package className="w-3.5 h-3.5" />
              Orders ({orders.length})
            </button>
          </div>
          <button
            type="button"
            onClick={() => setCartOpen(false)}
            aria-label="Close bag drawer"
            className="p-2 rounded-lg hover:bg-black/5 dark:hover:bg-white/10"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {tab === 'orders' ? (
            orders.length === 0 ? (
              <div className="py-16 text-center space-y-2">
                <Receipt className="w-10 h-10 mx-auto text-[#176B4D]/40" />
                <p className="font-editorial text-xl">No orders recorded yet</p>
                <p className="text-xs text-[#5F5F5F] dark:text-[#A3A3A3]">
                  Completed Cash on Delivery or Simulated Demo orders appear here with downloadable receipts.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {orders.map((ord) => (
                  <div
                    key={ord.id}
                    className="p-4 rounded-2xl bg-white dark:bg-[#121212] border border-[#111111]/10 dark:border-[#2E2E2E] space-y-2.5 text-xs"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-mono font-bold text-[#176B4D] dark:text-[#C5A46D]">
                          {ord.id} · {ord.receiptNumber || 'DEMO'}
                        </p>
                        <p className="text-[11px] opacity-65">
                          {ord.createdAt} · {ord.paymentMethod || 'Cash on Delivery'}
                        </p>
                      </div>
                      <span className="font-mono font-bold text-sm tabular-nums">
                        ₹{ord.total.toLocaleString('en-IN')}
                      </span>
                    </div>
                    <ul className="space-y-1 opacity-80 border-t border-[#111111]/8 dark:border-[#2E2E2E] pt-2">
                      {ord.items.map((item, idx) => (
                        <li key={idx} className="flex justify-between gap-2">
                          <span className="truncate">
                            {item.product.name} ×{item.quantity}
                          </span>
                          <span className="font-mono tabular-nums shrink-0">
                            ₹{(item.product.price * item.quantity).toLocaleString('en-IN')}
                          </span>
                        </li>
                      ))}
                    </ul>
                    <p className="text-[11px] opacity-65">Ship to: {ord.deliveryAddress}</p>
                    <div className="flex items-center justify-between pt-1">
                      <span className="text-[10px] text-amber-700 dark:text-amber-300 font-semibold">
                        No real online charge processed
                      </span>
                      <button
                        type="button"
                        onClick={() => downloadReceiptText(ord)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#176B4D]/12 text-[#176B4D] dark:text-[#9BE3C6] font-semibold hover:bg-[#176B4D] hover:text-white transition-colors"
                      >
                        <Download className="w-3 h-3" />
                        Receipt
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )
          ) : tab === 'wishlist' ? (
            wishlistedProducts.length === 0 ? (
              <div className="py-16 text-center space-y-2">
                <Heart className="w-10 h-10 mx-auto text-[#176B4D]/40" />
                <p className="font-editorial text-xl">Your saved edit is empty</p>
                <p className="text-xs text-[#5F5F5F] dark:text-[#A3A3A3]">
                  Tap the heart icon on any marketplace listing to save it in IndexedDB.
                </p>
              </div>
            ) : (
              wishlistedProducts.map((p) => (
                <div
                  key={p.id}
                  className="flex gap-3 p-3 bg-white dark:bg-[#121212] rounded-2xl border border-[#111111]/8 dark:border-[#2E2E2E]"
                >
                  <FashionImage
                    src={p.image}
                    alt={p.name}
                    className="w-16 h-20 rounded-xl object-cover shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-[11px] opacity-60">{p.brand}</p>
                    <p className="text-sm font-semibold truncate">{p.name}</p>
                    <p className="text-xs font-mono font-semibold text-[#176B4D] dark:text-[#C5A46D] mt-0.5 tabular-nums">
                      ₹{p.price.toLocaleString('en-IN')}
                    </p>
                    <div className="flex items-center gap-2 mt-2">
                      <button
                        type="button"
                        onClick={() => addToCart(p)}
                        className="px-3 py-1 rounded-lg bg-[#176B4D] text-white text-xs font-semibold"
                      >
                        Move to Bag
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleWishlist(p.id)}
                        className="text-xs opacity-60 hover:text-red-500"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )
          ) : confirmedOrder ? (
            /* Itemized Post-Order Demonstration Receipt */
            <div className="bg-white dark:bg-[#121212] rounded-2xl border border-[#111111]/10 dark:border-[#2E2E2E] p-5 space-y-4">
              <div className="text-center space-y-2">
                <CheckCircle2 className="w-11 h-11 text-[#176B4D] dark:text-[#C5A46D] mx-auto" />
                <h3 className="font-editorial text-2xl">
                  {confirmedOrder.paymentMethod === 'Cash on Delivery'
                    ? 'Cash on Delivery Confirmed'
                    : 'Simulated Checkout Receipt'}
                </h3>
                <p className="text-xs font-mono opacity-75">
                  Order #{confirmedOrder.id} · Receipt {confirmedOrder.receiptNumber}
                </p>
              </div>

              <div className="p-3 rounded-xl bg-amber-500/12 border border-amber-500/35 text-[11px] text-amber-900 dark:text-amber-200 leading-relaxed">
                <strong>Important Transparency Notice:</strong>{' '}
                {confirmedOrder.paymentMethod === 'Cash on Delivery'
                  ? 'Order logged for Cash on Delivery. No online card or UPI payment was charged.'
                  : 'This is a clearly labelled simulated demo checkout receipt. No real online payment was processed.'}
              </div>

              <div className="space-y-1.5 text-xs border-t border-b border-[#111111]/10 dark:border-[#2E2E2E] py-3">
                <div className="flex justify-between">
                  <span className="opacity-65">Customer</span>
                  <span className="font-semibold">{confirmedOrder.customerName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="opacity-65">Phone</span>
                  <span className="font-mono">{confirmedOrder.customerPhone}</span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="opacity-65 shrink-0">Delivery</span>
                  <span className="text-right">{confirmedOrder.deliveryAddress}</span>
                </div>
                <div className="flex justify-between">
                  <span className="opacity-65">Payment Mode</span>
                  <span className="font-semibold text-[#176B4D] dark:text-[#9BE3C6]">
                    {confirmedOrder.paymentMethod}
                  </span>
                </div>
              </div>

              <div className="space-y-1.5 text-xs">
                {confirmedOrder.items.map((item, idx) => (
                  <div key={idx} className="flex justify-between gap-2">
                    <span className="truncate">
                      {item.product.name} ×{item.quantity}
                    </span>
                    <span className="font-mono tabular-nums">
                      ₹{(item.product.price * item.quantity).toLocaleString('en-IN')}
                    </span>
                  </div>
                ))}
                <div className="flex justify-between pt-2 border-t border-[#111111]/10 dark:border-[#2E2E2E] text-sm font-bold">
                  <span>Order Total</span>
                  <span className="font-mono tabular-nums">
                    ₹{confirmedOrder.total.toLocaleString('en-IN')}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => downloadReceiptText(confirmedOrder)}
                  className="py-2.5 rounded-xl bg-[#176B4D] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 hover:bg-[#135A40]"
                >
                  <Download className="w-3.5 h-3.5" />
                  Download Receipt
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setConfirmedOrder(null);
                    setTab('orders');
                  }}
                  className="py-2.5 rounded-xl border border-[#111111]/15 dark:border-[#2E2E2E] text-xs font-semibold"
                >
                  View Order History
                </button>
              </div>
            </div>
          ) : cart.length === 0 ? (
            <div className="py-16 text-center space-y-2">
              <ShoppingBag className="w-10 h-10 mx-auto text-[#176B4D]/40" />
              <p className="font-editorial text-xl">Your shopping bag is empty</p>
              <p className="text-xs text-[#5F5F5F] dark:text-[#A3A3A3]">
                Explore pre-loved finds in the Marketplace or Nearby OpenStreetMap Listings.
              </p>
            </div>
          ) : (
            <form onSubmit={handleCheckout} className="space-y-4">
              {cart.map(({ product, quantity }) => (
                <div
                  key={product.id}
                  className="flex gap-3 p-3 bg-white dark:bg-[#121212] rounded-2xl border border-[#111111]/8 dark:border-[#2E2E2E]"
                >
                  <FashionImage
                    src={product.image}
                    alt={product.name}
                    className="w-16 h-20 rounded-xl object-cover shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-[11px] opacity-60">
                      {product.brand} · Size {product.size}
                    </p>
                    <p className="text-sm font-semibold truncate">{product.name}</p>
                    <div className="flex items-baseline gap-2 mt-0.5 font-mono tabular-nums">
                      <span className="text-sm font-bold">
                        ₹{(product.price * quantity).toLocaleString('en-IN')}
                      </span>
                      <span className="text-[11px] opacity-45 line-through">
                        ₹{(product.originalPrice * quantity).toLocaleString('en-IN')}
                      </span>
                    </div>
                    <div className="flex items-center justify-between mt-2">
                      <div className="inline-flex items-center rounded-lg border border-[#111111]/12 dark:border-[#2E2E2E] bg-[#F8F7F4] dark:bg-[#1A1A1A]">
                        <button
                          type="button"
                          onClick={() => updateCartQty(product.id, -1)}
                          aria-label="Decrease quantity"
                          className="p-1.5"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="px-2.5 text-xs font-mono font-semibold">{quantity}</span>
                        <button
                          type="button"
                          onClick={() => updateCartQty(product.id, 1)}
                          aria-label="Increase quantity"
                          className="p-1.5"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeFromCart(product.id)}
                        aria-label={`Remove ${product.name}`}
                        className="p-1.5 opacity-55 hover:text-red-500"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}

              {/* Payment Method Choice: COD vs Simulated Demo Checkout */}
              <div className="space-y-2 pt-1">
                <span className="block text-xs font-semibold">Select Payment Option (Keyless)</span>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('Cash on Delivery')}
                    className={`p-3 rounded-xl border text-left transition-colors ${
                      paymentMethod === 'Cash on Delivery'
                        ? 'bg-[#176B4D] text-white border-[#176B4D]'
                        : 'bg-white dark:bg-[#121212] border-[#111111]/12 dark:border-[#2E2E2E]'
                    }`}
                  >
                    <Banknote className="w-4 h-4 mb-1" />
                    <div className="text-xs font-bold">Cash on Delivery</div>
                    <div className={`text-[10px] mt-0.5 ${paymentMethod === 'Cash on Delivery' ? 'text-white/80' : 'opacity-65'}`}>
                      Pay upon handover
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setPaymentMethod('Simulated Online Checkout (Demo)')}
                    className={`p-3 rounded-xl border text-left transition-colors ${
                      paymentMethod === 'Simulated Online Checkout (Demo)'
                        ? 'bg-[#111111] dark:bg-[#C5A46D] text-white dark:text-[#111111] border-transparent'
                        : 'bg-white dark:bg-[#121212] border-[#111111]/12 dark:border-[#2E2E2E]'
                    }`}
                  >
                    <Sparkles className="w-4 h-4 mb-1" />
                    <div className="text-xs font-bold">Simulated Checkout</div>
                    <div
                      className={`text-[10px] mt-0.5 ${
                        paymentMethod === 'Simulated Online Checkout (Demo)'
                          ? 'opacity-85'
                          : 'opacity-65'
                      }`}
                    >
                      Demo receipt · ₹0 charged
                    </div>
                  </button>
                </div>
              </div>

              {/* Customer Delivery Verification Fields */}
              <div className="space-y-2.5 bg-white dark:bg-[#121212] p-3.5 rounded-2xl border border-[#111111]/10 dark:border-[#2E2E2E]">
                <p className="text-xs font-semibold">Delivery &amp; Receipt Details</p>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Full Name"
                    aria-label="Full Name"
                    className="px-3 py-2 bg-[#F8F7F4] dark:bg-[#1A1A1A] border border-[#111111]/12 dark:border-[#2E2E2E] rounded-lg text-xs"
                  />
                  <input
                    type="tel"
                    required
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="Phone Number"
                    aria-label="Phone Number"
                    className="px-3 py-2 bg-[#F8F7F4] dark:bg-[#1A1A1A] border border-[#111111]/12 dark:border-[#2E2E2E] rounded-lg text-xs font-mono"
                  />
                </div>
                <input
                  type="text"
                  required
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Street Address & Landmark"
                  aria-label="Delivery street address"
                  className="w-full px-3 py-2 bg-[#F8F7F4] dark:bg-[#1A1A1A] border border-[#111111]/12 dark:border-[#2E2E2E] rounded-lg text-xs"
                />
                <input
                  type="text"
                  required
                  value={postalCode}
                  onChange={(e) => setPostalCode(e.target.value)}
                  placeholder="Postal / PIN Code (e.g. 560038)"
                  aria-label="Postal code"
                  className="w-full px-3 py-2 bg-[#F8F7F4] dark:bg-[#1A1A1A] border border-[#111111]/12 dark:border-[#2E2E2E] rounded-lg text-xs font-mono"
                />
              </div>

              {formError && (
                <p className="text-xs text-red-600 dark:text-red-400 font-medium">{formError}</p>
              )}

              {/* Totals */}
              <div className="bg-white dark:bg-[#121212] rounded-2xl p-4 border border-[#111111]/8 dark:border-[#2E2E2E] space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="opacity-70">Subtotal</span>
                  <span className="font-mono font-semibold tabular-nums">
                    ₹{subtotal.toLocaleString('en-IN')}
                  </span>
                </div>
                <div className="flex justify-between text-[#176B4D] dark:text-[#9BE3C6]">
                  <span>Savings vs. Retail</span>
                  <span className="font-mono font-semibold tabular-nums">
                    -₹{savings.toLocaleString('en-IN')}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="opacity-70">Local Delivery</span>
                  <span className="font-mono font-semibold tabular-nums">
                    {deliveryFee === 0 ? 'Free' : `₹${deliveryFee}`}
                  </span>
                </div>
                <div className="border-t border-[#111111]/10 dark:border-[#2E2E2E] pt-2 flex justify-between text-sm font-bold">
                  <span>
                    {paymentMethod === 'Cash on Delivery' ? 'Pay on Delivery' : 'Simulated Total'}
                  </span>
                  <span className="font-mono tabular-nums">
                    ₹{grandTotal.toLocaleString('en-IN')}
                  </span>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-amber-500/12 border border-amber-500/35 text-[11px] text-amber-900 dark:text-amber-200 flex items-start gap-2">
                <Info className="w-4 h-4 shrink-0 mt-0.5" />
                <span>
                  {paymentMethod === 'Cash on Delivery' ? (
                    <>
                      <strong>Cash on Delivery:</strong> No online payment gateway is used. Order is saved locally in IndexedDB with a printable receipt.
                    </>
                  ) : (
                    <>
                      <strong>Simulated Demo Checkout:</strong> Generates a demonstration order summary &amp; receipt. <strong>No real online payment is processed.</strong>
                    </>
                  )}
                </span>
              </div>

              <button
                type="submit"
                className="w-full py-3.5 rounded-xl bg-[#176B4D] hover:bg-[#135A40] text-white font-semibold text-sm transition-colors flex items-center justify-center gap-2"
              >
                <ShieldCheck className="w-4 h-4" />
                {paymentMethod === 'Cash on Delivery'
                  ? 'Confirm Cash on Delivery Order'
                  : 'Generate Simulated Demo Receipt (₹0 Charged)'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
