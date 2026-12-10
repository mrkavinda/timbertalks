import {Phone, Mail, MapPin, MessageCircle, Clock} from 'lucide-react';
import {Settings} from './data';
import {shopLink} from './navigation';

export default function Footer({settings,categories}:{settings:Settings;categories:string[]}) {
  const whatsapp=settings.whatsapp.replace(/\D/g,'');
  return <footer className="site-footer">
    <div className="footer-inner">
      <section className="footer-invitation" aria-labelledby="footer-invitation-title">
        <div><p className="eyebrow">LET’S MAKE ROOM FOR YOU</p><h2 id="footer-invitation-title">Your next chapter.<br/><em>Beautifully furnished.</em></h2><p>A favourite piece, a fresh space, or an idea of your own.<br/>We’d love to talk about it.</p></div>
        <div className="footer-invitation-actions">
          {whatsapp?<a className="button light" href={'https://wa.me/'+whatsapp+'?text='+encodeURIComponent('Hello '+settings.brand+', I would like to discuss furniture for my space.')} target="_blank" rel="noopener noreferrer"><MessageCircle size={19}/>Let’s talk on WhatsApp</a>:<a className="button light" href="/contact">Start a conversation</a>}
          <a className="footer-project-link" href="/our-projects">Find inspiration in our projects</a>
        </div>
      </section>
      <div className="footer-columns">
        <div className="footer-brand"><a href="/" aria-label="Timber Talks home"><img src="/timber-talks-logo.png" alt="Timber Talks" width="738" height="147" loading="lazy"/></a><p>{settings.description}</p><span>Furniture with a story to tell.</span></div>
        <nav className="footer-links" aria-label="Footer pages"><h3>Explore</h3><a href="/">Home</a><a href="/our-projects">Our Projects</a><a href="/shop">Shop all furniture</a><a href="/contact">Contact us</a></nav>
        <nav className="footer-links" aria-label="Footer product categories"><h3>Furniture</h3>{categories.map(category=><a href={shopLink(category)} key={category}>{category}</a>)}</nav>
        <div className="footer-contact"><h3>Come say hello</h3><address>
          {settings.phone&&<a href={'tel:'+settings.phone.replace(/\s/g,'')}><Phone size={17}/><span>{settings.phone}</span></a>}
          {settings.email&&<a href={'mailto:'+settings.email}><Mail size={17}/><span>{settings.email}</span></a>}
          {settings.address&&<a href={'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(settings.address)} target="_blank" rel="noopener noreferrer"><MapPin size={17}/><span>{settings.address}</span></a>}
        </address>{settings.hours&&<p className="footer-hours"><Clock size={17}/><span>{settings.hours}</span></p>}</div>
      </div>
      <div className="footer-base"><span>© {new Date().getFullYear()} {settings.brand}. All rights reserved.</span><span>Designed &amp; Developed by Zenvasoft</span></div>
    </div>
  </footer>;
}
