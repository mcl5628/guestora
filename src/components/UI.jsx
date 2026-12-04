import React, { useEffect, useState } from 'react';
import { ArrowRight, X, ChefHat, CircleCheck, Utensils, BedDouble, Waves, Users, Wifi, Car, ImageOff } from 'lucide-react';
import { money, activePromos } from '../data/store';
export function Logo({ small = false }) {
    return <div className={`brand ${small ? 'brand-small' : ''}`}><img src="/guestora.svg" alt=""/><div><strong>guestora<span>.</span></strong>{!small && <small>THE GUEST EXPERIENCE</small>}</div></div>;
}
export function Button({ children, variant = 'primary', className = '', ...props }) { return <button className={`button ${variant} ${className}`} {...props}>{children}</button>; }
export function SectionTitle({ eyebrow, title, description, action, onAction }) { return <div className="section-title"><div>{eyebrow && <div className="eyebrow">{eyebrow}</div>}<h2>{title}</h2>{description && <p>{description}</p>}</div>{action && <button className="text-button" onClick={onAction}>{action}<ArrowRight size={17}/></button>}</div>; }
export function Modal({ title, children, onClose, wide = false }) {
    useEffect(() => { const fn = e => { if (e.key === 'Escape')
        onClose(); }; document.addEventListener('keydown', fn); return () => document.removeEventListener('keydown', fn); }, [onClose]);
    return <div className="modal-overlay" onClick={onClose}><section role="dialog" aria-modal="true" aria-label={title} className={`modal ${wide ? 'wide' : ''}`} onClick={e => e.stopPropagation()}><div className="modal-head"><h2>{title}</h2><button className="icon-button" aria-label="Close" onClick={onClose}><X /></button></div>{children}</section></div>;
}
export function DishImage({ dish, className = '' }) {
    const fallback = `/images/${dish.art || 'salad'}.svg`;
    const [src, setSrc] = useState(dish.image ? `https://images.unsplash.com/${dish.image}?auto=format&fit=crop&w=850&q=80` : fallback);
    useEffect(() => setSrc(dish.image ? `https://images.unsplash.com/${dish.image}?auto=format&fit=crop&w=850&q=80` : fallback), [dish.image, fallback]);
    return <img className={className} src={src} alt={dish.name} loading="lazy" onError={() => { if (src !== fallback)
        setSrc(fallback); }}/>;
}
export function DishCard({ dish, data, onChoose }) {
    const offer = activePromos(data.promotions).filter(p => p.dishId === dish.id && !p.minSpend).sort((a, b) => b.percent - a.percent)[0];
    return <article className={`dish-card ${dish.available ? '' : 'unavailable'}`}><button className="dish-photo" onClick={() => onChoose(dish)} aria-label={`View ${dish.name}`}><DishImage dish={dish}/><div className="dish-tags">{offer && <span className="tag discount">{offer.percent}% off</span>}{dish.tags.includes('New') && <span className="tag">New</span>}{dish.tags.includes('Chef’s pick') && <span className="tag">Chef’s pick</span>}</div></button><div className="dish-body"><div className="dish-meta">{dish.category} · {dish.minutes} min</div><button className="dish-title" onClick={() => onChoose(dish)}>{dish.name}</button><p>{dish.description}</p><div className="dish-bottom"><div>{offer && <del>{money(dish.price)}</del>}<strong>{money(offer ? dish.price * (1 - offer.percent / 100) : dish.price)}</strong></div><button className="add-button" aria-label={`Add ${dish.name}`} disabled={!dish.available} onClick={() => onChoose(dish)}>+</button></div>{!dish.available && <small>Currently unavailable</small>}</div></article>;
}
export function Empty({ title, description, children }) { return <div className="empty"><ChefHat size={38}/><h3>{title}</h3><p>{description}</p>{children}</div>; }
export function Status({ status }) { return <span className={`status status-${status.toLowerCase().replaceAll(' ', '-')}`}>{status}</span>; }
export function FacilityIcon({ name }) { const Icon = ({ utensils: Utensils, bed: BedDouble, waves: Waves, meeting: Users, wifi: Wifi, car: Car })[name] || Utensils; return <Icon size={22}/>; }
export function Notice({ children }) { return <div className="notice"><CircleCheck size={18}/><span>{children}</span></div>; }
