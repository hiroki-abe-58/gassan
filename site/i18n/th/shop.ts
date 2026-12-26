import type ja from '../ja/shop';

export default {
  lead: 'รายการสินค้า และรายละเอียดสินค้า หน้า 2 หน้าสำหรับ “ค้นหา” กับ “เลือก” ของเว็บไซต์ขายสินค้า เตรียมไว้เป็นหน้าที่มีเฉพาะเนื้อหา ข้อมูลสินค้า การคำนวณการกรองและการเรียงลำดับ และตะกร้า ยังเป็นหน้าที่ของแอป ส่วนหน้าเหล่านี้รับผิดชอบการแสดงผลและการโต้ตอบ โครงด้านนอก (ส่วนหัวและส่วนท้าย) แอปเป็นผู้ห่อเอง',
  list: {
    title: 'รายการสินค้า',
    intro: 'หน้าที่วางตัวกรอง จำนวนรายการ การเรียงลำดับ กริดสินค้า และการแบ่งหน้า ซ้อนต่อกันลงมา เงื่อนไขปัจจุบันส่งผ่าน `query` (ตัวกรอง การเรียงลำดับ และหน้า) และเมื่อเปลี่ยนจะส่งมาทาง `onQueryChange` ให้ดึงสินค้าใหม่ตามเงื่อนไขที่ได้รับ แล้วส่ง `products` (เฉพาะของหน้าปัจจุบัน) กับ `total` (จำนวนที่ตรงกับเงื่อนไข) เข้ามาใหม่ ตัวกรองจะอยู่ในคอลัมน์ด้านซ้ายเมื่อคอนเทนเนอร์กว้าง และเมื่อคอนเทนเนอร์แคบจะอยู่ในแผงที่เปิดจากปุ่ม “ตัวกรอง” เมื่อเปลี่ยนเงื่อนไขจะกลับไปที่หน้า 1 ระหว่างที่กำลังดึงข้อมูลใหม่ให้ส่ง `loading`',
    code: `import { useState } from 'react';
import { ProductListPage, type ProductListQuery } from '@genelab/gassan';

import { useProducts } from './api'; // ดึงสินค้าที่ตรงกับเงื่อนไข

const SORTS = [
  { value: 'recommended', label: 'สินค้าแนะนำ' },
  { value: 'price-asc', label: 'ราคาต่ำไปสูง' },
  { value: 'rating', label: 'คะแนนรีวิวสูงสุด' },
];

export function Shirts() {
  const [query, setQuery] = useState<ProductListQuery>({ facets: {}, sort: 'recommended', page: 1 });
  const { products, total, pageCount, facets, loading } = useProducts('shirts', query);

  return (
    <ProductListPage
      title="เสื้อเชิ้ต"
      breadcrumbs={[{ label: 'หน้าแรก', href: '/' }, { label: 'เสื้อเชิ้ต' }]}
      products={products}
      total={total}
      pageCount={pageCount}
      facets={facets}
      sortOptions={SORTS}
      query={query}
      onQueryChange={setQuery}
      loading={loading}
      priceNote="รวมภาษีแล้ว"
    />
  );
}`,
  },
  detail: {
    title: 'รายละเอียดสินค้า',
    intro: 'หน้าที่วางรูป ชื่อ คะแนนรีวิว ราคา ตัวเลือก จำนวน และ “ใส่ตะกร้า” แล้วตามด้วยส่วนรายละเอียดสินค้า ข้อมูลจำเพาะ รีวิว และสินค้าที่เกี่ยวข้อง ซ้อนต่อกันลงมา รูปกดเพื่อดูภาพขยายได้ สีหรือขนาด (`options`) ต้องเลือกให้ครบทุกกลุ่มก่อนจึงจะใส่ตะกร้าได้ ถ้ากดโดยยังไม่ได้เลือก จะแสดงข้อผิดพลาดที่กลุ่มที่ยังไม่ได้เลือก `onAddToCart` จะได้รับตัวเลือกที่เลือกไว้กับจำนวน ถ้าคืนค่าข้อความแจ้งว่าล้มเหลว (`{ error }`) จะแสดงข้อความนั้นใต้ปุ่ม เมื่อสำเร็จจะแจ้งว่า “ใส่ (ชื่อสินค้า) ลงตะกร้าแล้ว” โดยไม่เปลี่ยนหน้า ส่วนรายละเอียดสินค้า ข้อมูลจำเพาะ รีวิว และสินค้าที่เกี่ยวข้อง จะแสดงเฉพาะที่ส่งให้เท่านั้น',
    code: `import { ProductDetailPage } from '@genelab/gassan';

import { addToCart } from './api';

export function Product({ product }) {
  return (
    <ProductDetailPage
      name={product.name}
      breadcrumbs={[{ label: 'หน้าแรก', href: '/' }, { label: 'เสื้อเชิ้ต', href: '/shirts' }, { label: product.name }]}
      images={product.images}
      rating={{ value: product.rating, count: product.reviewCount }}
      price={product.price}
      compareAt={product.listPrice}
      priceNote="รวมภาษีแล้ว"
      options={[
        { id: 'color', label: 'สี', options: product.colors },
        { id: 'size', label: 'ขนาด', options: product.sizes },
      ]}
      stock={product.stock}
      onAddToCart={({ options, quantity }) => addToCart(product.id, options, quantity)}
      cartHref="/cart"
      description={product.description}
      specs={product.specs}
      reviews={product.reviews}
      reviewsHref={\`/products/\${product.id}/reviews\`}
      related={product.related}
    />
  );
}`,
  },
  variants: {
    title: 'ปรับตามตัวเลือกที่เลือก',
    intro: 'สำหรับสินค้าที่รูปต่างกันตามสี หรือสินค้าคงเหลือต่างกันตามขนาด ให้รับตัวเลือกที่เลือกไว้ผ่าน `onOptionsChange` แล้วส่ง `images`, `price`, `stock` และ `disabled` ของตัวเลือกเข้ามาใหม่ เมื่อชุดของรูปเปลี่ยน จะกลับไปแสดงตั้งแต่รูปแรก ระหว่างที่สินค้าหมด (`stock="out"`) ปุ่มจะยังอยู่แต่กดไม่ได้ และสถานะสินค้าคงเหลือจะถูกอ่านออกเสียงเป็นเหตุผล',
    code: `const [chosen, setChosen] = useState({});
const variant = findVariant(product, chosen); // ชุดของสีและขนาดที่เลือก

<ProductDetailPage
  name={product.name}
  images={imagesOf(product, chosen.color)}
  price={variant?.price ?? product.price}
  stock={variant?.stock}
  options={[
    { id: 'color', label: 'สี', options: product.colors },
    // ขนาดที่ไม่มีในสีที่เลือก จะทำให้เลือกไม่ได้
    { id: 'size', label: 'ขนาด', options: product.sizes.map((size) => ({ ...size, disabled: !hasVariant(product, chosen.color, size.value) })) },
  ]}
  onOptionsChange={setChosen}
  onAddToCart={({ options, quantity }) => addToCart(product.id, options, quantity)}
/>`,
  },
  samples: {
    home: 'หน้าแรก',
    allProducts: 'สินค้าทั้งหมด',
    listDescription: 'เสื้อผ้าและแอ็กเซสซอรีชิ้นประจำที่ใช้ได้ทุกวัน',
    brand: 'Atlas Wear',
    taxIncluded: 'รวมภาษีแล้ว',
    nameWithColor: '{0} ({1})',
    facets: { category: 'หมวดหมู่', color: 'สี', price: 'ราคา' },
    categories: { tops: 'เสื้อ', goods: 'แอ็กเซสซอรี', tableware: 'ภาชนะ' },
    colors: { white: 'ขาว', navy: 'กรมท่า', beige: 'เบจ' },
    prices: { low: 'ต่ำกว่า ¥3,000', middle: '¥3,000–6,000', high: 'ตั้งแต่ ¥6,000 ขึ้นไป' },
    sorts: { recommended: 'สินค้าแนะนำ', priceAsc: 'ราคาต่ำไปสูง', priceDesc: 'ราคาสูงไปต่ำ', rating: 'คะแนนรีวิวสูงสุด' },
    badges: { new: 'มาใหม่', sale: 'ลดราคา' },
    products: {
      shirt: 'เสื้อเชิ้ตลินิน',
      tee: 'เสื้อยืดคอตตอน',
      cap: 'หมวกแก๊ปผ้าทวิล',
      tote: 'กระเป๋าโท้ตผ้าแคนวาส',
      mug: 'แก้วมัคพอร์ซเลน',
      socks: 'ถุงเท้าผ้าริบ',
    },
    detail: {
      optionColor: 'สี',
      optionSize: 'ขนาด',
      alts: { front: 'ด้านหน้าของเสื้อเชิ้ตสี{0}', back: 'ด้านหลังของเสื้อเชิ้ตสี{0}', collar: 'ปกและกระดุมของเสื้อเชิ้ตสี{0}' },
      description: 'เสื้อเชิ้ตผ้าลินินจากฝรั่งเศส ยิ่งซักยิ่งนุ่ม ระบายอากาศได้ดี หน้าร้อนใส่ตัวเดียวได้ ส่วนฤดูใบไม้ผลิและฤดูใบไม้ร่วงใส่เป็นเสื้อคลุมได้ ทรงหลวมสบาย จึงขยับช่วงไหล่ได้คล่อง',
      specs: [
        { term: 'วัสดุ', details: 'ลินิน 100%' },
        { term: 'ประเทศผู้ผลิต', details: 'ญี่ปุ่น' },
        { term: 'วิธีซัก', details: 'ซักเครื่องได้ (ใส่ถุงซักผ้า)' },
        { term: 'ความยาวเสื้อ', details: 'S 68 cm / M 71 cm / L 74 cm' },
      ],
      note: 'สั่งซื้อตั้งแต่ ¥5,000 ขึ้นไป จัดส่งฟรี คืนสินค้าได้ภายใน 30 วันนับจากวันที่ได้รับสินค้า',
      limit: 'ใส่ตะกร้าได้ครั้งละไม่เกิน 3 ชิ้น กรุณาลดจำนวนลง',
      reviews: [
        { author: 'ฝน', title: 'หน้าร้อนใส่แต่ตัวนี้', body: 'เบา เหงื่อออกก็ไม่แนบตัว\nซักเครื่องแล้วก็ไม่เสียทรง' },
        { author: 'ภูมิ', title: 'ใหญ่ไปนิด', body: 'ปกติใส่ M แต่ตัวนี้ใส่ S พอดี เนื้อผ้าดีมาก' },
        { author: 'มายด์', title: 'สีสวย', body: 'ซื้อสีกรมท่ามา สีเข้มสวยตรงตามรูป' },
      ],
    },
  },
  a11yCaption: 'การทำงานของหน้าแสดงสินค้า',
} satisfies typeof ja;
