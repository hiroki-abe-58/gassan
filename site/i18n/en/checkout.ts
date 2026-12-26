import type ja from '../ja/checkout';

export default {
  lead: 'A cart, a checkout and an order detail page. The three “buy” pages of a site that sells things, provided as pages with content only. The cart contents, the shipping and discount calculations, the payment and the order data stay with your app; the pages take care of the presentation, the interaction and telling people what needs fixing. Your app wraps them in the site frame (the header and footer).',
  cart: {
    title: 'Cart',
    intro:
      'A page that stacks the list of items, the amounts (subtotal, shipping, discounts and total) and the button that leads to checkout. Changing a quantity calls `onQuantityChange`, and pressing “Remove” calls `onRemove`. When the change is done, pass `lines` again. The amounts are worked out from the `lines` you pass. Return an error message (`{ error }`), and it is shown on that line and the quantity goes back to what it was. When the quantity is changed several times in a row, only the result for the last quantity requested is used. If the shipping fee is not known yet, leave out `shippingFee` (it is not added to the total, and the page says it is calculated at checkout). Pass `coupon`, and the coupon field appears. Pass the discount amounts as `discounts`.',
    code: `import { CartPage } from '@genelab/gassan';

import { useCart } from './cart'; // The cart contents and the requests to the server

export function Cart() {
  const cart = useCart();

  return (
    <CartPage
      lines={cart.lines}
      onQuantityChange={(id, quantity) => cart.setQuantity(id, quantity)}
      onRemove={(id) => cart.remove(id)}
      discounts={cart.discounts}
      coupon={{
        applied: cart.couponCode,
        onApply: (code) => cart.applyCoupon(code), // Returns { error: '…' } if the code cannot be used
        onRemove: () => cart.removeCoupon(),
      }}
      checkoutHref="/checkout"
      continueHref="/products"
    >
      Free shipping on orders of ¥5,000 or more.
    </CartPage>
  );
}`,
  },
  checkout: {
    title: 'Checkout',
    intro:
      'A page that asks for the contact details, the delivery address, the shipping method and the payment method all at once. The order and its amounts stay in view on the right (below, when the container is narrow). No field is flagged as an error until the form is submitted; if there is anything to fix, a summary appears at the top and focus moves to it. Pressing a line of the summary moves to that field (for a group such as the address, to the first field inside it that needs fixing). When everything is in place, the values arrive through `onSubmit`. This page does not place the order. Its button reads “Continue to review”, and the final order review (`OrderReviewPage`) comes next. Pass `savedAddresses`, and people can choose from their saved addresses; the address fields appear only when “Enter a new address” is chosen.',
    variants: { guest: 'First order', member: 'With saved addresses' },
    code: `import { CheckoutPage } from '@genelab/gassan';

import { lookupAddress, saveCheckout } from './api';

export function Checkout({ cart, navigate }) {
  return (
    <CheckoutPage
      items={cart.items}
      discounts={cart.discounts}
      lookupAddress={lookupAddress} // Looks up the address from the postal code
      shippingMethods={[
        { value: 'standard', label: 'Standard shipping', description: 'Arrives in 3–5 days', end: '¥550' },
        { value: 'express', label: 'Express shipping', description: 'Arrives the next day', end: '¥990' },
      ]}
      paymentMethods={[
        { value: 'card', label: 'Credit card' },
        { value: 'cod', label: 'Cash on delivery', end: '¥330 fee' },
      ]}
      onSubmit={async (values) => {
        const result = await saveCheckout(values);
        if (result.error) return { error: result.error };
        navigate('/checkout/review');
      }}
      cartHref="/cart"
    />
  );
}`,
  },
  methods: {
    title: 'Adapting to the chosen methods',
    intro:
      'The shipping fee and the other fees depend on the methods chosen. Take the current values through `onValuesChange`, and pass `shippingFee` and `fees` again. Leave out `shippingFee` until a shipping method is chosen (it is not added to the total, and the page says it depends on the shipping method). Put the fields that belong to one method (a delivery time slot, or the payment provider’s component for entering the card number) in that method’s `content`. They appear below the option only while it is chosen. Your app holds the values inside them. This page does not receive the card number.',
    code: `const [values, setValues] = useState<CheckoutValues>();
const shipping = SHIPPING.find((method) => method.value === values?.shipping);

<CheckoutPage
  items={cart.items}
  onValuesChange={setValues}
  shippingFee={shipping?.fee}
  fees={values?.payment === 'cod' ? [{ label: 'Cash on delivery fee', amount: 330 }] : []}
  shippingMethods={SHIPPING.map((method) => ({
    value: method.value,
    label: method.label,
    end: <Price amount={method.fee} size="sm" />,
    // Shown only while chosen. You hold the value yourself
    content: method.value === 'standard' ? <DeliveryTime value={time} onValueChange={setTime} /> : undefined,
  }))}
  paymentMethods={[
    { value: 'card', label: 'Credit card', content: <CardElement /> }, // The payment provider’s component
    { value: 'cod', label: 'Cash on delivery' },
  ]}
  onSubmit={(next) => saveCheckout({ ...next, time })}
/>`,
  },
  order: {
    title: 'Order details',
    intro:
      'The page people see after they have ordered. It lists the order number, the order date and the status, then the items, the delivery address, the delivery and payment methods, and the amounts (the section headings and the way the amounts are written are the same as in the final order review). Pass `progress`, and it shows how far the order has come as steps; pass `shipment`, and it shows the carrier and the tracking number. You can put a notice below the heading (`children`), so by changing `title` it also serves as the “thank you” page right after an order is placed.',
    variants: { shipped: 'A shipped order', thanks: 'Right after ordering' },
    code: `import { Banner, Button, OrderDetailPage } from '@genelab/gassan';

export function Order({ order, justPlaced }) {
  return (
    <OrderDetailPage
      title={justPlaced ? 'Thank you for your order' : undefined}
      breadcrumbs={[{ label: 'Order history', href: '/orders' }, { label: order.number }]}
      orderNumber={order.number}
      placedAt={order.placedAt}
      status={{ label: order.statusLabel, tone: order.shipped ? 'info' : 'neutral' }}
      progress={{ steps: STEPS, current: order.step }}
      shipment={order.shipment}
      items={order.items}
      shippingFee={order.shippingFee}
      discounts={order.discounts}
      shippingAddress={order.addressLines}
      delivery={order.delivery}
      payment={order.payment}
      actions={<Button onAction={() => downloadReceipt(order.id)}>Download receipt</Button>}
    >
      {justPlaced ? <Banner tone="success">We’ve received your order. We’ve sent you a confirmation email.</Banner> : null}
    </OrderDetailPage>
  );
}`,
  },
  samples: {
    colorAndSize: '{0}, {1}',
    lowStock: 'Only 2 left',
    quantityLimit: 'You can order up to 3 of this item at a time.',
    cartNote: 'Free shipping on orders of ¥5,000 or more. In this sample, you can use the coupon code “WELCOME10”.',
    couponLabel: 'Coupon ({0})',
    couponInvalid: 'This coupon code cannot be used. Check the code you entered.',
    shipping: { standard: 'Standard shipping', standardText: 'Arrives in 3–5 days', free: 'Free', express: 'Express shipping', expressText: 'Arrives the next day', expressNote: 'You cannot choose a delivery time slot with express shipping.' },
    time: { label: 'Delivery time slot', any: 'No preference', morning: 'Morning', afternoon: '14:00–16:00', evening: '18:00–20:00' },
    payment: { card: 'Credit card', cardNote: 'You enter the card number on the next screen.', cod: 'Cash on delivery', codFee: 'Cash on delivery fee', bank: 'Bank transfer', bankText: 'Currently unavailable' },
    saved: { home: 'Aoi Sato', homeAddress: '1-1-1 Marunouchi, Chiyoda-ku, Tokyo 100-0005', homePhone: '090-1234-5678', office: 'Aoi Sato (work)', officeAddress: '2-2 Kita 1-jo Nishi, Chuo-ku, Sapporo, Hokkaido 060-0001', officePhone: '011-123-4567' },
    review: { deliveryTiming: '3–5 days after you place the order', paymentTiming: 'When you place the order', cancellationPolicy: 'You can return items within 30 days of delivery. You pay the return shipping.' },
    order: {
      history: 'Order history',
      shipped: 'Shipped',
      accepted: 'Order received',
      steps: { accepted: 'Order received', preparing: 'Preparing to ship', shipped: 'Shipped', delivered: 'Delivered' },
      carrier: 'Atlas Transport',
      shippedDelivery: 'Arriving tomorrow',
      paid: 'Paid',
      receipt: 'Download receipt',
      receiptDone: 'This is a sample, so no receipt is issued.',
      thanksTitle: 'Thank you for your order',
      thanksText: 'We’ve received your order. We’ve sent a confirmation email to {0}.',
    },
  },
  a11yCaption: 'How the cart, checkout and order detail templates behave',
} satisfies typeof ja;
