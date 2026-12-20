import type ja from '../ja/checkout';

export default {
  lead: 'ตะกร้าสินค้า ขั้นตอนสั่งซื้อ และรายละเอียดคำสั่งซื้อ หน้า 3 หน้าสำหรับ “ซื้อ” ของเว็บไซต์ขายสินค้า เตรียมไว้เป็นหน้าที่มีเฉพาะเนื้อหา สินค้าในตะกร้า การคำนวณค่าจัดส่งและส่วนลด การชำระเงิน และข้อมูลคำสั่งซื้อ ยังเป็นหน้าที่ของแอป ส่วนหน้าเหล่านี้รับผิดชอบการแสดงผล การโต้ตอบ และการแจ้งจุดที่ต้องแก้ โครงด้านนอก (ส่วนหัวและส่วนท้าย) แอปเป็นผู้ห่อเอง',
  cart: {
    title: 'ตะกร้าสินค้า',
    intro: 'หน้าที่วางรายการสินค้า ยอดเงิน (ยอดรวมย่อย ค่าจัดส่ง ส่วนลด และยอดรวมทั้งสิ้น) และปุ่มไปยังขั้นตอนสั่งซื้อ ซ้อนต่อกันลงมา เมื่อเปลี่ยนจำนวนจะเรียก `onQuantityChange` และเมื่อกด “ลบ” จะเรียก `onRemove` เมื่อเสร็จแล้วให้ส่ง `lines` เข้ามาใหม่ ยอดเงินจะแสดงตาม `lines` ที่ได้รับ ถ้าคืนค่าข้อความแจ้งว่าล้มเหลว (`{ error }`) จะแสดงข้อความนั้นที่แถวนั้น และคืนจำนวนกลับเป็นค่าเดิม ถ้ากดต่อเนื่องกันหลายครั้ง จะรับเฉพาะผลของจำนวนที่ขอครั้งสุดท้าย ถ้ายังไม่รู้ค่าจัดส่ง ไม่ต้องส่ง `shippingFee` (จะไม่นำไปรวมในยอดรวมทั้งสิ้น และเขียนว่าจะคำนวณในขั้นตอนสั่งซื้อ) เมื่อส่ง `coupon` ช่องกรอกคูปองจะปรากฏ ส่วนยอดเงินส่วนลดให้ส่งผ่าน `discounts`',
    code: `import { CartPage } from '@genelab/gassan';

import { useCart } from './cart'; // สินค้าในตะกร้า และคำขอที่ส่งไปยังเซิร์ฟเวอร์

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
        onApply: (code) => cart.applyCoupon(code), // ถ้าใช้ไม่ได้ ให้คืนค่า { error: '…' }
        onRemove: () => cart.removeCoupon(),
      }}
      checkoutHref="/checkout"
      continueHref="/products"
    >
      สั่งซื้อตั้งแต่ ¥5,000 ขึ้นไป จัดส่งฟรี
    </CartPage>
  );
}`,
  },
  checkout: {
    title: 'ดำเนินการสั่งซื้อ',
    intro: 'หน้าที่ถามข้อมูลติดต่อ ที่อยู่จัดส่ง วิธีจัดส่ง และวิธีชำระเงินในหน้าเดียว ด้านขวา (หรือด้านล่างเมื่อพื้นที่แคบ) จะแสดงรายการสั่งซื้อและยอดเงินไว้ตลอด จะไม่ฟ้องข้อผิดพลาดที่ช่องใดจนกว่าจะกดส่ง ถ้ามีจุดที่ต้องแก้ จะแสดงสรุปไว้ด้านบนและย้ายโฟกัสไปที่สรุปนั้น เมื่อกดแถวในสรุป จะย้ายไปยังช่องนั้น (ถ้าเป็นกลุ่มอย่างที่อยู่ จะไปยังจุดแรกที่ต้องแก้ในกลุ่ม) เมื่อข้อมูลครบถ้วน ค่าจะส่งมาทาง `onSubmit` หน้านี้ยังไม่ยืนยันคำสั่งซื้อ ปุ่มคือ “ไปยังหน้าตรวจสอบคำสั่งซื้อ” และขั้นต่อไปให้แสดงการตรวจสอบคำสั่งซื้อขั้นสุดท้าย (`OrderReviewPage`) เมื่อส่ง `savedAddresses` จะเลือกจากที่อยู่จัดส่งที่บันทึกไว้ได้ และช่องกรอกจะปรากฏเฉพาะเมื่อเลือก “กรอกที่อยู่จัดส่งใหม่”',
    variants: { guest: 'สั่งซื้อครั้งแรก', member: 'มีที่อยู่จัดส่งที่บันทึกไว้' },
    code: `import { CheckoutPage } from '@genelab/gassan';

import { lookupAddress, saveCheckout } from './api';

export function Checkout({ cart, navigate }) {
  return (
    <CheckoutPage
      items={cart.items}
      discounts={cart.discounts}
      lookupAddress={lookupAddress} // ค้นหาที่อยู่จากรหัสไปรษณีย์
      shippingMethods={[
        { value: 'standard', label: 'ส่งแบบปกติ', description: 'ได้รับภายใน 3–5 วัน', end: '¥550' },
        { value: 'express', label: 'ส่งด่วน', description: 'ได้รับในวันถัดไป', end: '¥990' },
      ]}
      paymentMethods={[
        { value: 'card', label: 'บัตรเครดิต' },
        { value: 'cod', label: 'เก็บเงินปลายทาง', end: 'ค่าธรรมเนียม ¥330' },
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
    title: 'ปรับตามวิธีที่เลือก',
    intro: 'ค่าจัดส่งและค่าธรรมเนียมเปลี่ยนไปตามวิธีที่เลือก ให้รับค่าปัจจุบันผ่าน `onValuesChange` แล้วส่ง `shippingFee` กับ `fees` เข้ามาใหม่ จนกว่าจะเลือกวิธีจัดส่ง ไม่ต้องส่ง `shippingFee` (จะไม่นำไปรวมในยอดรวมทั้งสิ้น และเขียนว่าขึ้นอยู่กับวิธีจัดส่งที่เลือก) ช่องเฉพาะของแต่ละวิธี (ช่วงเวลาจัดส่ง หรือส่วนประกอบของผู้ให้บริการชำระเงินสำหรับกรอกหมายเลขบัตร) ให้วางไว้ใน `content` ของวิธีนั้น ซึ่งจะแสดงใต้ตัวเลือกเฉพาะระหว่างที่เลือกวิธีนั้นอยู่ ค่าข้างในแอปเป็นผู้เก็บเอง หน้านี้ไม่รับหมายเลขบัตร',
    code: `const [values, setValues] = useState<CheckoutValues>();
const shipping = SHIPPING.find((method) => method.value === values?.shipping);

<CheckoutPage
  items={cart.items}
  onValuesChange={setValues}
  shippingFee={shipping?.fee}
  fees={values?.payment === 'cod' ? [{ label: 'ค่าธรรมเนียมเก็บเงินปลายทาง', amount: 330 }] : []}
  shippingMethods={SHIPPING.map((method) => ({
    value: method.value,
    label: method.label,
    end: <Price amount={method.fee} size="sm" />,
    // แสดงเฉพาะระหว่างที่เลือกอยู่ ค่าเก็บไว้เอง
    content: method.value === 'standard' ? <DeliveryTime value={time} onValueChange={setTime} /> : undefined,
  }))}
  paymentMethods={[
    { value: 'card', label: 'บัตรเครดิต', content: <CardElement /> }, // ส่วนประกอบของผู้ให้บริการชำระเงิน
    { value: 'cod', label: 'เก็บเงินปลายทาง' },
  ]}
  onSubmit={(next) => saveCheckout({ ...next, time })}
/>`,
  },
  order: {
    title: 'รายละเอียดคำสั่งซื้อ',
    intro: 'หน้าที่ดูหลังจากสั่งซื้อแล้ว แสดงหมายเลขคำสั่งซื้อ วันที่สั่งซื้อ และสถานะ ตามด้วยสินค้า ที่อยู่จัดส่ง วิธีจัดส่งและวิธีชำระเงิน และยอดเงิน (หัวข้อของแต่ละส่วนและวิธีแสดงยอดเงิน เหมือนกับการตรวจสอบคำสั่งซื้อขั้นสุดท้าย) เมื่อส่ง `progress` จะแสดงเป็นขั้นตอนว่าดำเนินไปถึงไหนแล้ว และเมื่อส่ง `shipment` จะแสดงบริษัทขนส่งกับหมายเลขพัสดุ วางข้อความแจ้งไว้ใต้หัวเรื่อง (`children`) ได้ ดังนั้นถ้าเปลี่ยน `title` ก็ใช้เป็นหน้า “ขอบคุณ” หลังสั่งซื้อทันทีได้ด้วย',
    variants: { shipped: 'คำสั่งซื้อที่จัดส่งแล้ว', thanks: 'หลังสั่งซื้อทันที' },
    code: `import { Banner, Button, OrderDetailPage } from '@genelab/gassan';

export function Order({ order, justPlaced }) {
  return (
    <OrderDetailPage
      title={justPlaced ? 'ขอบคุณที่สั่งซื้อ' : undefined}
      breadcrumbs={[{ label: 'ประวัติการสั่งซื้อ', href: '/orders' }, { label: order.number }]}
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
      actions={<Button onAction={() => downloadReceipt(order.id)}>ดาวน์โหลดใบเสร็จรับเงิน</Button>}
    >
      {justPlaced ? <Banner tone="success">เราได้รับคำสั่งซื้อของคุณแล้ว และส่งอีเมลยืนยันให้แล้ว</Banner> : null}
    </OrderDetailPage>
  );
}`,
  },
  samples: {
    colorAndSize: '{0} / {1}',
    lowStock: 'เหลือ 2 ชิ้น',
    quantityLimit: 'สินค้านี้สั่งซื้อได้ครั้งละไม่เกิน 3 ชิ้น',
    cartNote: 'สั่งซื้อตั้งแต่ ¥5,000 ขึ้นไป จัดส่งฟรี ในตัวอย่างนี้ใช้รหัสคูปอง “WELCOME10” ได้',
    couponLabel: 'คูปอง ({0})',
    couponInvalid: 'รหัสคูปองนี้ใช้ไม่ได้ กรุณาตรวจสอบตัวอักษรที่กรอก',
    shipping: { standard: 'ส่งแบบปกติ', standardText: 'ได้รับภายใน 3–5 วัน', free: 'ฟรี', express: 'ส่งด่วน', expressText: 'ได้รับในวันถัดไป', expressNote: 'ส่งด่วนเลือกช่วงเวลาจัดส่งไม่ได้' },
    time: { label: 'ช่วงเวลาจัดส่ง', any: 'ไม่ระบุ', morning: 'ช่วงเช้า', afternoon: '14:00–16:00 น.', evening: '18:00–20:00 น.' },
    payment: { card: 'บัตรเครดิต', cardNote: 'หมายเลขบัตรจะกรอกในหน้าถัดไป', cod: 'เก็บเงินปลายทาง', codFee: 'ค่าธรรมเนียมเก็บเงินปลายทาง', bank: 'โอนเงินผ่านธนาคาร', bankText: 'ขณะนี้ใช้งานไม่ได้' },
    saved: { home: 'อาโออิ ซาโต้', homeAddress: '1-1-1 มารุโนะอุจิ เขตชิโยดะ โตเกียว 100-0005', homePhone: '090-1234-5678', office: 'อาโออิ ซาโต้ (ที่ทำงาน)', officeAddress: '2-2 คิตะอิจิโจนิชิ เขตชูโอ ซัปโปโร ฮอกไกโด 060-0001', officePhone: '011-123-4567' },
    review: { deliveryTiming: 'ได้รับสินค้าภายใน 3–5 วันหลังยืนยันคำสั่งซื้อ', paymentTiming: 'ชำระเงินเมื่อยืนยันคำสั่งซื้อ', cancellationPolicy: 'คืนสินค้าได้ภายใน 30 วันนับจากวันที่ได้รับสินค้า ลูกค้าเป็นผู้รับผิดชอบค่าส่งคืน' },
    order: {
      history: 'ประวัติการสั่งซื้อ',
      shipped: 'จัดส่งแล้ว',
      accepted: 'ได้รับคำสั่งซื้อแล้ว',
      steps: { accepted: 'รับคำสั่งซื้อ', preparing: 'เตรียมจัดส่ง', shipped: 'จัดส่ง', delivered: 'ส่งถึงผู้รับ' },
      carrier: 'Atlas ขนส่ง',
      shippedDelivery: 'กำหนดส่งถึงพรุ่งนี้',
      paid: 'ชำระเงินแล้ว',
      receipt: 'ดาวน์โหลดใบเสร็จรับเงิน',
      receiptDone: 'นี่คือตัวอย่าง จึงไม่มีใบเสร็จรับเงินให้ดาวน์โหลด',
      thanksTitle: 'ขอบคุณที่สั่งซื้อ',
      thanksText: 'เราได้รับคำสั่งซื้อของคุณแล้ว และส่งอีเมลยืนยันไปที่ {0} แล้ว',
    },
  },
  a11yCaption: 'การทำงานของหน้าสำหรับซื้อสินค้า',
} satisfies typeof ja;
