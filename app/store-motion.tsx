'use client';
import {useEffect} from 'react';

// Content stays visible without JavaScript; animation never gates access.
export default function StoreMotion({revision}:{revision:string}) {
  useEffect(()=>{
    const preference=window.matchMedia('(prefers-reduced-motion: reduce)');
    if(!('IntersectionObserver' in window))return;
    const animations=new Set<Animation>();
    const observer=new IntersectionObserver(entries=>{
      entries.forEach(entry=>{
        if(!entry.isIntersecting)return;
        observer.unobserve(entry.target);
        if(preference.matches)return;
        const element=entry.target as HTMLElement;
        if(element.dataset.revealed)return;
        element.dataset.revealed='true';
        const animation=element.animate([
          {opacity:.15,transform:'translateY(22px)'},
          {opacity:1,transform:'translateY(0)'}
        ],{duration:650,easing:'cubic-bezier(.2,.65,.3,1)',delay:Number(element.dataset.revealDelay||0)});
        animations.add(animation);
        animation.onfinish=()=>animations.delete(animation);
      });
    },{threshold:.08});
    document.querySelectorAll<HTMLElement>('.section-heading,.room,.product,.home-projects>div,.custom-copy,.story>div,.project-tile,.contact-information,.contact-form,.product-support>div,.related-products article,.footer-invitation>div,.footer-columns>div,.footer-columns>nav').forEach((element,index)=>{
      element.dataset.revealDelay=String((index%3)*60);
      observer.observe(element);
    });
    const cancel=()=>{if(preference.matches){animations.forEach(animation=>animation.cancel());animations.clear();}};
    preference.addEventListener('change',cancel);
    return()=>{observer.disconnect();animations.forEach(animation=>animation.cancel());preference.removeEventListener('change',cancel);};
  },[revision]);
  return null;
}
