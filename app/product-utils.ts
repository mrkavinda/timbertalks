import {Product} from './data';
export const productLink=(id:string)=>'/products/'+encodeURIComponent(id);
export const money=(value:number)=>'Rs. '+value.toLocaleString('en-LK',{minimumFractionDigits:2,maximumFractionDigits:2});
export function pricing(p:Pick<Product,'price'|'salePrice'>){const regular=p.price!==undefined&&String(p.price).trim()!==''&&Number.isFinite(Number(p.price))&&Number(p.price)>=0?Number(p.price):null;const sale=regular!==null&&p.salePrice!==undefined&&String(p.salePrice).trim()!==''&&Number.isFinite(Number(p.salePrice))&&Number(p.salePrice)>=0&&Number(p.salePrice)<regular?Number(p.salePrice):null;return {regular,sale,current:sale??regular,saving:sale!==null?regular!-sale:0,percent:sale!==null?Math.round((regular!-sale)/regular!*100):0};}
