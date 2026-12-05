import { useState, useEffect, useRef } from 'react';
import { House, Utensils, ShoppingBag, Gift, UserRound, Search, Bell, Sparkles, ArrowRight, MapPin, Clock, ChevronRight, Minus, Plus, Trash2, Star, Heart, Check, TicketPercent, Wallet, CreditCard, Smartphone, Banknote, BedDouble, Receipt, MessageCircle, CircleCheck, X, HeartHandshake, Copy, ChevronLeft, Send, Globe, Coffee, Settings, CalendarDays, Sunrise, Sun, Sunset, Moon, Play, Pause } from 'lucide-react';
import { Logo, Button, SectionTitle, DishCard, DishImage, Modal, Empty, Status, FacilityIcon, Notice } from '../components/UI.jsx';
import { categories, statusSteps, paymentMethods } from '../data/seed';
import { activePromos, money, priceCart, sessionBill } from '../data/store';
import Concierge from '../components/Concierge.jsx';
const tabs = [['home', 'Home', House], ['menu', 'Menu', Utensils], ['orders', 'Orders', ShoppingBag], ['rewards', 'Rewards', Gift], ['visit', 'My visit', UserRound]];
// The greeting follows the hotel's local time, not the rotating colour theme.
const HOTEL_TIME_ZONE = 'Africa/Kampala';
const hotelHour = new Intl.DateTimeFormat('en-GB', {
    timeZone: HOTEL_TIME_ZONE,
    hour: 'numeric',
    hourCycle: 'h23',
});

const dayParts = {
    morning: {
        greeting: 'Good morning', icon: Sunrise,
        welcome: 'Start your day with something delicious.',
        headline: ['Rise and shine.', 'Breakfast awaits.'],
        description: 'Discover our breakfast favourites and freshly brewed drinks.',
        action: 'Explore breakfast', category: 'Breakfast',
        preferred: ['breakfast', 'coffee', 'juice'],
        categories: ['Breakfast', 'Drinks'],
    },
    afternoon: {
        greeting: 'Good afternoon', icon: Sun,
        welcome: 'Take a break and treat yourself to something delicious.',
        headline: ['Lunch time.', 'Make it delicious.'],
        description: 'Enjoy a satisfying meal, fresh ingredients and refreshing drinks.',
        action: 'Explore lunch', category: 'Main meals',
        preferred: ['chicken', 'pasta', 'salad', 'matoke'],
        categories: ['Main meals', 'Local dishes'],
    },
    evening: {
        greeting: 'Good evening', icon: Sunset,
        welcome: 'Make tonight a memorable one with good food and great company.',
        headline: ['Good food.', 'Beautiful evenings.'],
        description: 'Discover dinner favourites and unwind with something special.',
        action: 'Explore dinner', category: 'Main meals',
        preferred: ['tilapia', 'chicken', 'matoke', 'pasta'],
        categories: ['Main meals', 'Local dishes'],
    },
    night: {
        greeting: 'Good night', icon: Moon,
        welcome: 'Wind down with a little indulgence. Check our restaurant hours before ordering.',
        headline: ['A little treat.', 'A lovely night.'],
        description: 'Explore our desserts and drinks, and check with staff for late-night service.',
        action: 'Explore desserts', category: 'Desserts',
        preferred: ['cake', 'coffee', 'juice'],
        categories: ['Desserts', 'Drinks'],
    },
};

function getDayPart(date = new Date()) {
    const hour = Number(hotelHour.formatToParts(date).find(part => part.type === 'hour').value);
    if (hour >= 5 && hour < 12) return 'morning';
    if (hour >= 12 && hour < 17) return 'afternoon';
    if (hour >= 17 && hour < 21) return 'evening';
    return 'night';
}

function getFeaturedDishes(dishes, period) {
    const available = dishes.filter(dish => dish.available);
    const preferred = period.preferred.map(id => available.find(dish => dish.id === id)).filter(Boolean);
    const matching = available.filter(dish => period.categories.includes(dish.category));
    return [...new Map([...preferred, ...matching, ...available].map(dish => [dish.id, dish])).values()].slice(0, 4);
}

export default function Customer({ data, visit, table, cart, startVisit, add, changeQty, remove, placeOrder, request, redeem, pay, closeVisit, restart, notify }) {
    const [page, setPage] = useState('home');
    const [dayPart, setDayPart] = useState(() => getDayPart());
    useEffect(() => {
        const refresh = () => setDayPart(getDayPart());
        refresh();
        const timer = window.setInterval(refresh, 15000);
        document.addEventListener('visibilitychange', refresh);
        window.addEventListener('focus', refresh);
        return () => {
            window.clearInterval(timer);
            document.removeEventListener('visibilitychange', refresh);
            window.removeEventListener('focus', refresh);
        };
    }, []);
    const period = dayParts[dayPart];
    const GreetingIcon = period.icon;
    const featuredDishes = getFeaturedDishes(data.dishes, period);
    const heroDish = featuredDishes[0];
    const hasPeriodCategory = data.dishes.some(dish => dish.available && dish.category === period.category);

    const [category, setCategory] = useState('All');
    const [query, setQuery] = useState('');
    const [diet, setDiet] = useState('All');
    const [maxPrice, setMaxPrice] = useState('');
    const [selected, setSelected] = useState(null);
    const [cartOpen, setCartOpen] = useState(false);
    const [chatOpen, setChatOpen] = useState(false);
    const [feedbackOpen, setFeedbackOpen] = useState(false);
    const [rating, setRating] = useState(0);
    const [comment, setComment] = useState('');
    const count = cart.reduce((s, l) => s + l.qty, 0);
    const bill = sessionBill(data, visit?.id);
    const promos = activePromos(data.promotions);
    const navigate = p => { setPage(p); window.scrollTo({ top: 0, behavior: 'instant' }); };
    const menu = () => navigate('menu');
    const pick = dish => setSelected(dish);
    const browse = (cat = 'All') => { setCategory(cat); setQuery(''); setDiet('All'); setMaxPrice(''); menu(); };
    const active = visit?.status === 'Active';
    const closed = visit?.status === 'Closed';
    const earned = data.vouchers.find(v => v.id === visit?.earnedVoucherId);
    const filtered = data.dishes.filter(d => (category === 'All' || d.category === category) && (!query || `${d.name} ${d.description} ${d.ingredients}`.toLowerCase().includes(query.toLowerCase())) && (diet === 'All' || d.tags.includes(diet)) && (!maxPrice || d.price <= Number(maxPrice)));
    return <div className="guest-app">
    <header className="guest-header"><div className="header-inner"><a href="#" onClick={e => { e.preventDefault(); navigate('home'); }}><Logo /></a><nav className="desktop-nav">{tabs.map(([id, label, Icon]) => <button key={id} className={page === id && !closed ? 'active' : ''} onClick={() => navigate(id)}><Icon size={17}/>{label}</button>)}</nav><div className="header-actions"><span className="table-pill"><span className="live-dot"/> Table {table}</span><button className="icon-button bell-button" title="Call a waiter" onClick={() => request('Call waiter')} disabled={closed}><Bell size={20}/></button><button className="header-cart" onClick={() => setCartOpen(true)} disabled={closed} aria-label={`Cart, ${count} items`}><ShoppingBag size={19}/><span>Cart</span><b>{count}</b></button></div></div></header>
    <main className="guest-main">
      {closed ? <div className="farewell"><div className="farewell-icon"><HeartHandshake size={52}/></div><div className="eyebrow">UNTIL WE MEET AGAIN</div><h1>Thank you for being our guest.</h1><p>It was a pleasure serving you. We hope you enjoyed every moment at {data.hotel.name}.</p>{earned && <div className="farewell-voucher"><Gift size={25}/><div className="eyebrow">A LITTLE GIFT FOR YOUR NEXT VISIT</div><h2>10% off</h2><p>Your next eligible visit · Valid for 30 days</p><strong>{earned.code}</strong><Button variant="outline" onClick={() => { navigator.clipboard?.writeText(earned.code).then(() => notify('Voucher copied.')).catch(() => notify('Please copy the displayed voucher code.')) || notify('Please copy the displayed voucher code.'); }}><Copy size={15}/> Copy voucher</Button></div>}<h2>Have a safe journey!</h2><p>Travel safely, take care, and remember there is always a place for you at our table.</p><Button onClick={() => { restart(); navigate('home'); }}>Start another visit <ArrowRight size={17}/></Button></div> : <>
      {page === 'home' && <>
        <div className="welcome-line"><div><div className="eyebrow"><MapPin size={14}/> {data.hotel.location} · DINE WITH US</div><h1>{period.greeting}, <em>Guest.</em></h1><p>Welcome to {data.hotel.name}. {period.welcome}</p><p><small>Restaurant hours: {data.hotel.hours}</small></p></div><div className="welcome-side"><div className="mini-icon"><Clock size={20}/></div><div><small>Restaurant hours</small><strong>{data.hotel.hours}</strong></div></div></div>
        <FoodStories dishes={data.dishes} promotions={data.promotions} featured={featuredDishes} onChoose={pick} onBrowse={browse}/>
        <section className="hero"><div className="hero-content"><div className="eyebrow"><GreetingIcon size={17}/> THE GOOD LIFE, SERVED FRESH</div><h2>{period.headline[0]}<br />{period.headline[1]}</h2><p>{period.description}</p><div className="hero-actions"><Button onClick={() => browse(hasPeriodCategory ? period.category : 'All')}>{hasPeriodCategory ? period.action : 'Explore the menu'} <ArrowRight size={18}/></Button><button className="hero-link" onClick={() => navigate('rewards')}>Discover rewards <ChevronRight size={17}/></button></div></div><div className="hero-image">{heroDish && <DishImage key={heroDish.id} dish={heroDish}/>}</div><div className="hero-seal"><span>MADE WITH</span><Heart size={22}/><span>CARE</span></div></section>
        <div className="quick-strip"><button onClick={() => browse()}><Utensils /><span><strong>Explore menu</strong><small>Made fresh, just for you</small></span><ChevronRight size={16}/></button><button onClick={() => setChatOpen(true)}><Sparkles /><span><strong>Ask concierge</strong><small>Let us help you choose</small></span><ChevronRight size={16}/></button><button onClick={() => request('Call waiter')}><Bell /><span><strong>Call a waiter</strong><small>We're here to help</small></span><ChevronRight size={16}/></button></div>
        {promos.length > 0 && <section className="offers-section"><SectionTitle eyebrow="A LITTLE SOMETHING EXTRA" title="Today's offers" action="All rewards" onAction={() => navigate('rewards')}/><div className="offers-grid">{promos.map(p => <article className="offer-card" key={p.id}><div className="offer-number">{p.percent}<small>%</small></div><div><h3>{p.title}</h3><p>{p.description}</p><button className="text-button" onClick={() => { if (p.dishId) {
                const d = data.dishes.find(d => d.id === p.dishId);
                if (d)
                    pick(d);
                else
                    browse();
            }
            else
                browse(); }}>Explore offer <ArrowRight size={15}/></button></div></article>)}</div></section>}
        <section><SectionTitle eyebrow="FRESH FROM OUR KITCHEN" title="Chef’s recommendations" description="Available favourites, selected for this time of day." action="Full menu" onAction={() => browse()}/><div className="dish-grid home-dishes">{featuredDishes.map(d => <DishCard key={d.id} dish={d} data={data} onChoose={pick}/>)}</div>{!featuredDishes.length && <Empty title="No dishes currently available" description="Please ask our staff for assistance."/>}</section>
        <section><SectionTitle eyebrow="SOMETHING NEW TO TRY" title="New on the menu"/><div className="dish-grid">{data.dishes.filter(d => d.available && d.tags.includes('New')).map(d => <DishCard key={d.id} dish={d} data={data} onChoose={pick}/>)}</div></section>
        <div className="return-banner"><Gift size={36}/><div><h2>Make this a regular thing.</h2><p>Complete an eligible visit and unlock a little gift for next time.</p></div><Button variant="outline" onClick={() => navigate('rewards')}>My rewards <ArrowRight size={16}/></Button></div>
      </>}
      {page === 'menu' && <><SectionTitle eyebrow="THE MENU" title="What are you craving?" description="Made with care. Served with a smile."/><div className="menu-controls"><label className="search-field"><Search size={19}/><input placeholder="Search dishes, ingredients…" value={query} onChange={e => setQuery(e.target.value)}/>{query && <button className="icon-button" onClick={() => setQuery('')} aria-label="Clear search"><X size={16}/></button>}</label><select aria-label="Dietary preference" value={diet} onChange={e => setDiet(e.target.value)}>{['All', 'Vegetarian', 'High protein'].map(x => <option key={x} value={x}>{x === 'All' ? 'All diets' : x}</option>)}</select><select aria-label="Maximum price" value={maxPrice} onChange={e => setMaxPrice(e.target.value)}><option value="">Any price</option>{[10000, 20000, 30000, 40000].map(p => <option key={p} value={p}>Under {money(p)}</option>)}</select></div><div className="category-tabs">{categories.map(c => <button key={c} className={category === c ? 'active' : ''} onClick={() => setCategory(c)}>{c}</button>)}</div><p className="result-count">{filtered.length} dishes found</p><div className="dish-grid">{filtered.map(d => <DishCard key={d.id} dish={d} data={data} onChoose={pick}/>)}</div>{!filtered.length && <Empty title="No dishes found" description="Try a different search or category."/>}</>}
      {page === 'orders' && <><SectionTitle eyebrow="FRESHLY PREPARED FOR YOU" title="Your orders" description={`Table ${table} · Follow your meals from kitchen to table.`}/>{!bill.orders.length ? <Empty title="Nothing ordered yet" description="Explore the menu and choose something delicious."><Button onClick={() => browse()}>Browse the menu</Button></Empty> : <div className="order-layout"><div className="stack">{bill.orders.map(o => <OrderCard key={o.id} order={o}/>)}</div><Checkout bill={bill} pay={pay} request={request} notify={notify}/></div>}</>}
      {page === 'rewards' && <Rewards data={data} visit={visit} redeem={redeem} navigate={navigate}/>}
      {page === 'visit' && <><SectionTitle eyebrow="YOUR STAY WITH US" title="My visit" description="Everything you need for a comfortable experience."/><div className="visit-grid"><section className="panel"><div className="panel-heading"><div className="mini-icon"><MapPin /></div><div><h3>Table {table}</h3><p>{data.hotel.name} · {active ? 'Active visit' : 'Ready to welcome you'}</p></div></div><div className="kv"><span>Visit reference</span><strong>{visit?.id || 'Not started'}</strong></div><div className="kv"><span>Outstanding balance</span><strong>{money(bill.due)}</strong></div>{!active && <Button onClick={startVisit}>Start dining visit</Button>}<div className="stack compact"><Button variant="outline" onClick={() => request('Call waiter')}><Bell size={18}/> Call a waiter</Button><Button variant="outline" onClick={() => request('Request bill')}><Receipt size={18}/> Request bill</Button><Button variant="outline" onClick={() => navigate('orders')}><Wallet size={18}/> View orders & payment</Button><Button onClick={() => setFeedbackOpen(true)}>End my visit <ArrowRight size={17}/></Button></div><p className="fineprint">You can end your visit once all meals are served and the bill is settled.</p></section><section><h2 className="subheading">Around the hotel</h2><div className="facility-grid">{data.hotel.facilities.map(f => <article key={f.name} className="facility-card"><FacilityIcon name={f.icon}/><h3>{f.name}</h3><p>{f.detail}</p></article>)}</div></section></div></>}
    </>}
    </main>
    <footer className="guest-footer"><Logo small/><span>Made for moments worth repeating.</span><a href="#staff"><Settings size={15}/> Staff workspace (demo)</a></footer>
    {!closed && <><button className="concierge-fab" onClick={() => setChatOpen(true)} aria-label="Open hotel concierge"><Sparkles size={23}/><span>Ask concierge</span></button><nav className="mobile-nav">{tabs.map(([id, label, Icon]) => <button key={id} className={page === id ? 'active' : ''} onClick={() => navigate(id)}><Icon size={21}/><span>{label}</span></button>)}</nav></>}
    {selected && <DishModal dish={selected} data={data} onClose={() => setSelected(null)} add={(...args) => { add(...args); setSelected(null); }}/>}
    {cartOpen && <CartModal data={data} cart={cart} onClose={() => setCartOpen(false)} changeQty={changeQty} remove={remove} placeOrder={() => { if (placeOrder()) {
        setCartOpen(false);
        navigate('orders');
    } }} browse={() => { setCartOpen(false); browse(); }}/>}
    {chatOpen && <Concierge data={data} visit={visit} onClose={() => setChatOpen(false)} request={request} onChoose={d => { setChatOpen(false); pick(d); }}/>}
    {feedbackOpen && <Modal title="Before you go" onClose={() => setFeedbackOpen(false)}><p>We'd love to hear about your experience. Feedback is optional.</p><div className="stars">{[1, 2, 3, 4, 5].map(n => <button key={n} aria-label={`Rate ${n} stars`} onClick={() => setRating(n)} className={rating >= n ? 'selected' : ''}><Star size={31} fill={rating >= n ? 'currentColor' : 'none'}/></button>)}</div><label className="field">Anything we can improve?<textarea rows={4} value={comment} onChange={e => setComment(e.target.value)} placeholder="Tell us about your visit…"/></label>{(bill.due > 0 || bill.pending > 0 || bill.orders.some(o => o.status !== 'Served') || cart.length > 0) && <div className="warning">You have unfinished orders, cart items or an unsettled bill. Please complete these before leaving.</div>}<Button className="full" onClick={() => { if (closeVisit(rating, comment))
        setFeedbackOpen(false); }}>Finish visit <Heart size={17}/></Button></Modal>}
  </div>;
}
function DishModal({ dish, data, onClose, add }) {
    const [qty, setQty] = useState(1), [side, setSide] = useState(dish.sides?.[0] || ''), [note, setNote] = useState('');
    const estimate = priceCart([{ dishId: dish.id, qty }], data);
    return <Modal title={dish.name} onClose={onClose}><DishImage dish={dish} className="modal-dish-img"/><div className="dish-meta">{dish.category} · {dish.minutes} minutes approx.</div><p>{dish.description}</p><div className="ingredient-block"><strong>Ingredients</strong><p>{dish.ingredients}</p><strong>Allergy information</strong><p>{dish.allergens} Please confirm any serious allergy with kitchen staff.</p></div>{dish.sides?.length > 0 && <label className="field">Choose your side / preference<select value={side} onChange={e => setSide(e.target.value)}>{dish.sides.map(x => <option key={x}>{x}</option>)}</select></label>}<label className="field">Special instructions (optional)<textarea rows={2} value={note} onChange={e => setNote(e.target.value)} placeholder="No onions, less spicy…"/></label><div className="modal-bottom"><div className="quantity"><button onClick={() => setQty(q => Math.max(1, q - 1))} aria-label="Decrease quantity"><Minus size={16}/></button><strong>{qty}</strong><button onClick={() => setQty(q => Math.min(20, q + 1))} aria-label="Increase quantity"><Plus size={16}/></button></div><Button disabled={!dish.available} onClick={() => add(dish, qty, side, note)}>{dish.available ? `Add · ${money(estimate.total)}` : 'Unavailable'} <ShoppingBag size={17}/></Button></div></Modal>;
}
function CartModal({ data, cart, onClose, changeQty, remove, placeOrder, browse }) {
    const price = priceCart(cart, data);
    return <Modal title="Your dining cart" onClose={onClose} wide>{cart.length ? <><div className="cart-lines">{cart.map(l => { const d = data.dishes.find(x => x.id === l.dishId); const priced = price.lines.find(x => x.id === l.id); return <article className="cart-line" key={l.id}>{d && <DishImage dish={d}/>}<div className="cart-details"><strong>{d?.name || 'Removed item'}</strong><small>{l.side}{l.note ? ` · ${l.note}` : ''}</small><div className="quantity"><button onClick={() => changeQty(l.id, -1)} aria-label="Decrease"><Minus size={14}/></button><b>{l.qty}</b><button onClick={() => changeQty(l.id, 1)} aria-label="Increase"><Plus size={14}/></button></div></div><div className="cart-price"><strong>{priced ? money(priced.total) : 'Unavailable'}</strong><button className="icon-button" aria-label="Remove item" onClick={() => remove(l.id)}><Trash2 size={17}/></button></div></article>; })}</div><div className="bill-summary"><div className="kv"><span>Subtotal</span><strong>{money(price.subtotal)}</strong></div><div className="kv savings"><span>Automatic offers</span><strong>− {money(price.discount)}</strong></div><div className="kv total"><span>Order total</span><strong>{money(price.total)}</strong></div></div><Button className="full" disabled={price.lines.length !== cart.length} onClick={placeOrder}>Confirm order <ArrowRight size={18}/></Button><p className="fineprint">Your order goes to the kitchen. Payment can be made after ordering.</p></> : <Empty title="Your cart is empty" description="Add something delicious to get started."><Button onClick={browse}>Explore menu</Button></Empty>}</Modal>;
}
function OrderCard({ order }) { const idx = statusSteps.indexOf(order.status); return <article className="panel order-card"><div className="panel-heading"><div><div className="eyebrow">{order.id.toUpperCase()}</div><h3>{order.lines.map(l => l.name).join(', ')}</h3><p>{new Date(order.createdAt).toLocaleTimeString('en', { hour: '2-digit', minute: '2-digit' })} · {money(order.total)}</p></div><Status status={order.status}/></div><div className="order-steps">{statusSteps.map((s, i) => <div key={s} className={`order-step ${i <= idx ? 'done' : ''} ${i === idx ? 'current' : ''}`}><span>{i < idx ? <Check size={15}/> : i + 1}</span><div><strong>{s}</strong>{i === idx && <small>{s === 'Served' ? 'Enjoy your meal!' : 'We will update this as your order progresses.'}</small>}</div></div>)}</div></article>; }
function Checkout({ bill, pay, request, notify }) {
    const [method, setMethod] = useState(paymentMethods[0]), [split, setSplit] = useState(false), [amount, setAmount] = useState(''), [confirm, setConfirm] = useState(false), [parts, setParts] = useState(2);
    const due = split ? Number(amount) : bill.payable;
    function receipt() { const text = ['GUESTORA — DEMO RECEIPT', ...bill.orders.flatMap(o => o.lines.map(l => `${l.qty} × ${l.name} — ${money(l.total)}`)), `Total: ${money(bill.total)}`, `Paid: ${money(bill.paid)}`, 'No actual payment was processed.'].join('\n'); const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'text/plain' })); a.download = 'guestora-demo-receipt.txt'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); }
    return <section className="panel checkout"><h2>Checkout</h2><div className="kv"><span>Subtotal</span><strong>{money(bill.gross)}</strong></div><div className="kv savings"><span>Promotions</span><strong>− {money(bill.promo)}</strong></div><div className="kv savings"><span>Loyalty reward</span><strong>− {money(bill.reward)}</strong></div><div className="kv total"><span>Total bill</span><strong>{money(bill.total)}</strong></div><div className="kv"><span>Paid</span><strong>{money(bill.paid)}</strong></div><div className="kv"><span>Pending</span><strong>{money(bill.pending)}</strong></div><div className="kv total"><span>Remaining</span><strong>{money(bill.due)}</strong></div>{bill.due === 0 ? <><Notice>Bill settled. Thank you!</Notice><Button variant="outline" className="full" onClick={receipt}><Receipt size={16}/> Download demo receipt</Button></> : <>{bill.payable > 0 && <><label className="toggle-label"><input type="checkbox" checked={split} onChange={e => { setSplit(e.target.checked); setAmount(String(Math.ceil(bill.payable / parts))); }}/> Split the bill</label>{split && <div className="split-fields"><label className="field">Number of diners<select value={parts} onChange={e => { setParts(Number(e.target.value)); setAmount(String(Math.ceil(bill.payable / Number(e.target.value)))); }}>{[2, 3, 4, 5, 6].map(n => <option key={n}>{n}</option>)}</select></label><label className="field">Your share (UGX)<input type="number" min="1" max={bill.payable} value={amount} onChange={e => setAmount(e.target.value)}/></label></div>}<h3>Payment method</h3><div className="payment-methods">{paymentMethods.map((m, i) => { const Icon = [Smartphone, Smartphone, CreditCard, Banknote, BedDouble][i]; return <label key={m} className={method === m ? 'selected' : ''}><input type="radio" name="payment" checked={method === m} onChange={() => setMethod(m)}/><Icon size={18}/><span>{m}</span></label>; })}</div><Button className="full" disabled={!(due > 0 && due <= bill.payable)} onClick={() => setConfirm(true)}>{method === 'Cash' || method === 'Charge to room' ? 'Request payment' : `Simulate payment · ${money(due)}`}</Button></>}<Button variant="outline" className="full" onClick={() => request('Request bill')}>Request bill from waiter</Button></>}<p className="fineprint">Demo only. Mobile money and cards are simulated; cash and room charges require staff confirmation.</p>{bill.payments.map(p => <div className="payment-row" key={p.id}><span>{p.method} · {money(p.amount)}</span><Status status={p.status}/></div>)}{confirm && <Modal title="Confirm demo payment" onClose={() => setConfirm(false)}><p>{method} · {money(due)}. No real money will be transferred.</p><Button className="full" onClick={() => { if (pay(method, due))
        setConfirm(false); }}>Confirm <Check size={17}/></Button></Modal>}</section>;
}
function Rewards({ data, visit, redeem, navigate }) {
    const [code, setCode] = useState('');
    const completed = data.sessions.filter(s => s.status === 'Closed' && sessionBill(data, s.id).total > 0).length;
    const stamps = completed % 5;
    return <><SectionTitle eyebrow="BECAUSE YOU DESERVE A LITTLE EXTRA" title="Good things come back." description="Discover offers and rewards for your next dining experience."/><div className="rewards-grid"><article className="loyalty-card"><div className="eyebrow"><Gift size={18}/> THE GUEST REWARDS CLUB</div><h2>Your loyalty matters.</h2><p>Every qualifying visit is another reason to celebrate.</p><div className="stamp-row">{[1, 2, 3, 4, 5].map(n => <div key={n} className={n <= stamps ? 'filled' : ''}>{n <= stamps ? <Check /> : n === 5 ? <Gift /> : <Utensils />}</div>)}</div><strong>{stamps} of 5 qualifying visits</strong><p>{5 - stamps} more until the next milestone. Complimentary meal milestone is a proposed hotel reward, not yet redeemable in this demo.</p><small>Visit progress is local to this browser.</small></article><section className="panel"><div className="mini-icon"><TicketPercent /></div><h2>Welcome back</h2><p>Have a voucher from an earlier visit? Apply it before payment.</p><form className="voucher-form" onSubmit={e => { e.preventDefault(); if (redeem(code))
        setCode(''); }}><input placeholder="Enter voucher code" value={code} onChange={e => setCode(e.target.value)} required/><Button>Apply</Button></form>{visit?.voucherId && <Notice>Welcome-back reward applied.</Notice>}<p className="fineprint">One valid voucher per visit. 10% off eligible bill, valid for 30 days after issuance.</p></section></div><SectionTitle eyebrow="AVAILABLE RIGHT NOW" title="Current promotions"/><div className="offers-grid">{activePromos(data.promotions).map(p => <article className="offer-card" key={p.id}><div className="offer-number">{p.percent}<small>%</small></div><div><h3>{p.title}</h3><p>{p.description}</p><button className="text-button" onClick={() => navigate('menu')}>Browse menu <ArrowRight size={16}/></button></div></article>)}</div><SectionTitle eyebrow="FUTURE POSSIBILITIES" title="More reasons to return"/><div className="facility-grid">{[['Free welcome-back drink', 'A complimentary juice on an eligible return visit.'], ['Birthday treat', 'Celebrate with a special dessert.'], ['VIP rewards', 'Exclusive benefits for frequent visitors.'], ['Spend & earn', 'A little extra when you reach a spending milestone.']].map(([t, d]) => <article className="facility-card" key={t}><Gift /><h3>{t}</h3><p>{d}</p><small>Proposed reward · not active</small></article>)}</div></>;
}

// Food stories are derived from the same menu and promotions as the checkout.
const STORY_DURATION = 7000;
function buildFoodStories(dishes, promotions, featured, now = new Date()) {
    const available = dishes.filter(dish => dish.available);
    const byId = new Map(available.map(dish => [dish.id, dish]));
    const stories = [];
    const seenDishes = new Set();

    for (const promotion of activePromos(promotions, now)) {
        const dish = promotion.dishId ? byId.get(promotion.dishId) : (featured.find(d => byId.has(d.id)) || available[0]);
        if (!dish) continue;
        stories.push({
            id: `offer-${promotion.id}`, label: `${promotion.percent}% off`,
            eyebrow: 'TODAY’S OFFER', title: promotion.title, description: promotion.description,
            dish, promotion, menuWide: !promotion.dishId,
        });
    }

    function addDish(dish, label, eyebrow) {
        if (!dish || !byId.has(dish.id) || seenDishes.has(dish.id)) return;
        seenDishes.add(dish.id);
        stories.push({ id: `dish-${dish.id}`, label, eyebrow, title: dish.name, description: dish.description, dish });
    }

    available.filter(d => d.tags?.includes('New')).forEach(d => addDish(d, 'New dish', 'NEW ON THE MENU'));
    available.filter(d => d.tags?.some(tag => /chef/i.test(tag))).forEach(d => addDish(d, 'Chef’s pick', 'FROM OUR CHEF'));
    featured.slice(0, 2).forEach(d => addDish(d, 'For you', 'TIME-OF-DAY FAVOURITE'));
    addDish(available.find(d => d.category === 'Local dishes' && !seenDishes.has(d.id)), 'Local flavours', 'A TASTE OF UGANDA');
    addDish(available.find(d => d.category === 'Drinks' && !seenDishes.has(d.id)), 'Fresh drinks', 'SOMETHING REFRESHING');
    addDish(available.find(d => d.category === 'Desserts' && !seenDishes.has(d.id)), 'Sweet treats', 'A LITTLE INDULGENCE');
    return stories.slice(0, 14);
}

function FoodStories({ dishes, promotions, featured, onChoose, onBrowse }) {
    const [now, setNow] = useState(() => new Date());
    const [openId, setOpenId] = useState(null);
    const [viewed, setViewed] = useState(() => new Set());
    const stories = buildFoodStories(dishes, promotions, featured, now);
    const index = stories.findIndex(story => story.id === openId);
    const story = stories[index];

    useEffect(() => {
        const refresh = () => setNow(new Date());
        const timer = window.setInterval(refresh, 15000);
        window.addEventListener('focus', refresh);
        document.addEventListener('visibilitychange', refresh);
        return () => {
            window.clearInterval(timer);
            window.removeEventListener('focus', refresh);
            document.removeEventListener('visibilitychange', refresh);
        };
    }, []);

    useEffect(() => {
        if (openId && index < 0) setOpenId(null);
    }, [openId, index]);

    function open(id) {
        setViewed(previous => new Set([...previous, id]));
        setOpenId(id);
    }
    function close() { setOpenId(null); }
    function next() {
        if (index + 1 < stories.length) open(stories[index + 1].id);
        else close();
    }
    function previous() {
        if (index > 0) open(stories[index - 1].id);
    }
    function explore() {
        // Re-check offer validity at the time of the click, not only at render time.
        if (story.promotion && !activePromos(promotions).some(p => p.id === story.promotion.id)) {
            setNow(new Date());
            close();
            return;
        }
        close();
        if (story.menuWide) onBrowse('All');
        else onChoose(story.dish);
    }

    if (!stories.length) return null;
    return (
        <section className="gs-stories" aria-label="Food stories">
            <style>{foodStoriesCss}</style>
            <div className="gs-heading">
                <div>
                    <div className="eyebrow"><Sparkles size={14}/> FRESH FROM OUR KITCHEN</div>
                    <h2>Food stories<span>.</span></h2>
                    <p>Little moments worth tasting.</p>
                </div>
                <span className="gs-count">{stories.filter(s => !viewed.has(s.id)).length} unseen</span>
            </div>
            <div className="gs-rail">
                {stories.map(item => (
                    <button type="button" key={item.id}
                        className={`gs-thumb ${viewed.has(item.id) ? 'gs-viewed' : ''}`}
                        aria-label={`View story: ${item.label} — ${item.title}${viewed.has(item.id) ? ', viewed' : ''}`}
                        onClick={() => open(item.id)}>
                        <span className="gs-ring">
                            <span className="gs-thumb-photo"><DishImage dish={item.dish}/></span>
                            {item.promotion && <span className="gs-mini-offer">{item.promotion.percent}%</span>}
                        </span>
                        <span className="gs-label">{item.label}</span>
                    </button>
                ))}
            </div>
            {story && <FoodStoryViewer story={story} stories={stories} index={index}
                onClose={close} onNext={next} onPrevious={previous} onExplore={explore}/>}
        </section>
    );
}

function FoodStoryViewer({ story, stories, index, onClose, onNext, onPrevious, onExplore }) {
    const dialog = useRef(null);
    const closeButton = useRef(null);
    const handlers = useRef({ onClose, onNext, onPrevious });
    handlers.current = { onClose, onNext, onPrevious };
    const [paused, setPaused] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    const [hidden, setHidden] = useState(() => document.hidden);

    useEffect(() => {
        const element = dialog.current;
        const focused = document.activeElement;
        const overflow = document.body.style.overflow;
        element.showModal();
        document.body.style.overflow = 'hidden';
        closeButton.current?.focus();
        const visibility = () => setHidden(document.hidden);
        document.addEventListener('visibilitychange', visibility);
        return () => {
            if (element.open) element.close();
            document.body.style.overflow = overflow;
            document.removeEventListener('visibilitychange', visibility);
            if (focused?.isConnected) focused.focus({ preventScroll: true });
        };
    }, []);

    return (
        <dialog ref={dialog} className="gs-dialog" aria-label="Food story viewer"
            onCancel={event => { event.preventDefault(); onClose(); }}
            onClick={event => { if (event.target === event.currentTarget) onClose(); }}
            onKeyDown={event => {
                if (event.key === 'ArrowLeft') { event.preventDefault(); handlers.current.onPrevious(); }
                if (event.key === 'ArrowRight') { event.preventDefault(); handlers.current.onNext(); }
            }}>
            <FoodStorySlide key={story.id} story={story} stories={stories} index={index}
                paused={paused || hidden} manuallyPaused={paused} setPaused={setPaused} closeButton={closeButton}
                onClose={onClose} onNext={onNext} onPrevious={onPrevious} onExplore={onExplore}/>
        </dialog>
    );
}

function FoodStorySlide({ story, stories, index, paused, manuallyPaused, setPaused, closeButton, onClose, onNext, onPrevious, onExplore }) {
    const [elapsed, setElapsed] = useState(0);
    const [holding, setHolding] = useState(false);
    const gesture = useRef(null);
    const nextRef = useRef(onNext);
    nextRef.current = onNext;
    const advanced = useRef(false);

    useEffect(() => {
        if (paused || holding) return;
        let last = performance.now();
        const timer = window.setInterval(() => {
            const now = performance.now();
            const delta = now - last;
            last = now;
            setElapsed(value => Math.min(STORY_DURATION, value + delta));
        }, 60);
        return () => window.clearInterval(timer);
    }, [paused, holding]);
    useEffect(() => {
        if (elapsed >= STORY_DURATION && !advanced.current) {
            advanced.current = true;
            nextRef.current();
        }
    }, [elapsed]);

    function startGesture(event) {
        if (event.button !== 0) return;
        gesture.current = { x: event.clientX, y: event.clientY };
        event.currentTarget.setPointerCapture(event.pointerId);
        setHolding(true);
    }
    function endGesture(event) {
        const start = gesture.current;
        gesture.current = null;
        setHolding(false);
        if (!start) return;
        const dx = event.clientX - start.x;
        const dy = event.clientY - start.y;
        if (Math.abs(dx) >= 45 && Math.abs(dx) > Math.abs(dy)) {
            if (dx < 0) onNext();
            else onPrevious();
        }
    }

    return (
        <div className="gs-slide">
            <div className="gs-full-photo" onPointerDown={startGesture} onPointerUp={endGesture}
                onPointerCancel={() => { gesture.current = null; setHolding(false); }}
                onLostPointerCapture={() => { gesture.current = null; setHolding(false); }}>
                <DishImage dish={story.dish}/>
            </div>
            <div className="gs-shade" aria-hidden="true"/>
            <div className="gs-top">
                <div className="gs-progress" aria-label={`Story ${index + 1} of ${stories.length}`}>
                    {stories.map((item, i) => <span key={item.id}><i style={{ width: `${i < index ? 100 : i === index ? elapsed / STORY_DURATION * 100 : 0}%` }}/></span>)}
                </div>
                <div className="gs-top-row">
                    <span className="gs-story-brand"><Utensils size={16}/> guestora<span>.</span></span>
                    <div className="gs-controls">
                        <button type="button" title={manuallyPaused ? 'Play' : 'Pause'} aria-label={manuallyPaused ? 'Play story' : 'Pause story'} onClick={() => setPaused(value => !value)}>{manuallyPaused ? <Play size={19}/> : <Pause size={19}/>}</button>
                        <button type="button" ref={closeButton} title="Close" aria-label="Close stories" onClick={onClose}><X size={22}/></button>
                    </div>
                </div>
            </div>
            <div className="gs-arrows">
                <button type="button" aria-label="Previous story" disabled={index === 0} onClick={onPrevious}><ChevronLeft size={25}/></button>
                <button type="button" aria-label={index === stories.length - 1 ? 'Finish stories' : 'Next story'} onClick={onNext}><ChevronRight size={25}/></button>
            </div>
            <div className="gs-copy" aria-live="polite">
                <span className="gs-kicker">{story.eyebrow}</span>
                {story.promotion && <div className="gs-discount">{story.promotion.percent}% OFF</div>}
                <h2>{story.title}</h2>
                <p>{story.description}</p>
                {story.promotion && Number(story.promotion.minSpend || 0) > 0 && <p className="gs-terms">Minimum spend: {money(story.promotion.minSpend)}.</p>}
                {!story.menuWide && <div className="gs-dish-meta"><strong>{money(story.dish.price)}{story.promotion && <small> menu price</small>}</strong><span><Clock size={15}/> {story.dish.minutes} min</span></div>}
                <button type="button" className="gs-action" onClick={onExplore}>{story.menuWide ? 'Explore offer' : 'View dish'} <ArrowRight size={19}/></button>
                <small className="gs-hint">Swipe left or right · Hold to pause</small>
            </div>
        </div>
    );
}

// Scoped styles: the existing theme rotation supplies the accent colours.
const foodStoriesCss = `
.gs-stories { margin: 22px 0 28px; min-width: 0; }
.gs-heading { display: flex; align-items: flex-end; justify-content: space-between; gap: 12px; margin-bottom: 12px; }
.gs-heading .eyebrow { display: flex; gap: 6px; align-items: center; }
.gs-heading h2 { font-size: clamp(1.4rem, 3vw, 1.9rem); line-height: 1.15; margin: 5px 0 3px; }
.gs-heading h2 span { color: var(--theme-bright, #f97316); }
.gs-heading p { margin: 0; font-size: .8rem; color: var(--theme-muted, #78716c); }
.gs-count { font-size: .72rem; color: var(--theme-primary, #c2410c); white-space: nowrap; font-weight: 700; }
.gs-rail { display: flex; gap: 13px; overflow-x: auto; padding: 4px 3px 10px; scrollbar-width: thin; scroll-snap-type: x proximity; overscroll-behavior-x: contain; }
.gs-thumb { flex: 0 0 89px; min-width: 0; padding: 0; border: 0; background: transparent; color: inherit; display: flex; flex-direction: column; align-items: center; gap: 8px; cursor: pointer; scroll-snap-align: start; }
.gs-ring { display: grid; position: relative; place-items: center; width: 82px; height: 82px; border-radius: 50%; padding: 3px; background: linear-gradient(135deg, var(--theme-bright, #f97316), var(--theme-peach, #ffb347), var(--theme-primary, #c2410c)); transition: background .65s, transform .2s; }
.gs-thumb:hover .gs-ring { transform: translateY(-2px); }
.gs-viewed .gs-ring { background: var(--theme-border, #e5e7eb); }
.gs-thumb-photo { display: block; width: 100%; height: 100%; border: 3px solid var(--theme-paper, #fff7ed); border-radius: 50%; overflow: hidden; background: var(--theme-tint, #ffedd5); }
.gs-thumb-photo img { display: block; width: 100%; height: 100%; object-fit: cover; }
.gs-mini-offer { position: absolute; right: -1px; bottom: 1px; padding: 3px 6px; background: var(--theme-primary, #c2410c); color: white; border: 2px solid var(--theme-paper, #fff7ed); border-radius: 20px; font-size: .65rem; font-weight: 800; }
.gs-label { font-size: .73rem; font-weight: 700; text-align: center; line-height: 1.2; overflow-wrap: anywhere; }
.gs-dialog { position: fixed; inset: 0; margin: auto; padding: 0; border: none; width: min(440px, calc(100% - 24px)); max-width: none; height: min(760px, calc(100vh - 24px)); height: min(760px, calc(100dvh - 24px)); max-height: none; background: #1c1917; color: white; border-radius: 24px; overflow: hidden; box-shadow: 0 25px 100px #0006; }
.gs-dialog::backdrop { background: #12100edb; backdrop-filter: blur(8px); }
.gs-slide { position: relative; display: flex; flex-direction: column; justify-content: flex-end; height: 100%; isolation: isolate; overflow: hidden; }
.gs-full-photo, .gs-shade { position: absolute; inset: 0; }
.gs-full-photo { touch-action: none; user-select: none; }
.gs-full-photo img { width: 100%; height: 100%; object-fit: cover; display: block; pointer-events: none; }
.gs-shade { pointer-events: none; background: linear-gradient(180deg, #0009 0%, transparent 28%, #0002 38%, #000b 68%, #000f 100%); }
.gs-top { position: absolute; inset: 0 0 auto; padding: 16px 16px 0; z-index: 2; }
.gs-progress { display: flex; gap: 4px; margin-bottom: 14px; }
.gs-progress > span { flex: 1; height: 3px; background: #ffffff65; overflow: hidden; border-radius: 5px; }
.gs-progress i { height: 100%; display: block; background: white; border-radius: inherit; }
.gs-top-row, .gs-controls, .gs-story-brand { display: flex; align-items: center; gap: 9px; }
.gs-top-row { justify-content: space-between; }
.gs-story-brand { font-size: 1.1rem; font-weight: 800; gap: 5px; }
.gs-story-brand > span { color: var(--theme-peach, #ffb347); margin-left: -5px; }
.gs-controls button, .gs-arrows button { display: grid; place-items: center; background: #17171770; border: 1px solid #fff3; color: white; border-radius: 50%; width: 42px; height: 42px; padding: 0; cursor: pointer; }
.gs-arrows { position: absolute; inset: 43% 10px auto; display: flex; justify-content: space-between; pointer-events: none; z-index: 2; }
.gs-arrows button { pointer-events: auto; }
.gs-arrows button:disabled { visibility: hidden; }
.gs-copy { position: relative; z-index: 1; padding: 18px 22px 22px; max-height: 58%; overflow: auto; overscroll-behavior: contain; color: #fff; }
.gs-kicker { display: inline-block; font-size: .65rem; font-weight: 800; letter-spacing: .13em; border-radius: 20px; background: var(--theme-primary, #c2410c); color: #fff; padding: 7px 11px; margin-bottom: 8px; }
.gs-discount { font-weight: 800; font-size: clamp(1.7rem, 6vw, 2.4rem); color: var(--theme-peach, #ffb347); line-height: 1.05; margin-bottom: 5px; }
.gs-copy h2 { font-size: clamp(1.55rem, 5.5vw, 2.25rem); color: white; margin: 4px 0 9px; line-height: 1.1; overflow-wrap: anywhere; }
.gs-copy p { margin: 0 0 12px; font-size: .9rem; line-height: 1.55; color: #fff; }
.gs-copy .gs-terms { font-size: .75rem; }
.gs-dish-meta { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px; margin: 13px 0; }
.gs-dish-meta strong { font-size: 1.1rem; }
.gs-dish-meta small { font-weight: 400; font-size: .65rem; }
.gs-dish-meta span { display: flex; align-items: center; gap: 5px; font-size: .8rem; }
.gs-action { width: 100%; display: flex; align-items: center; justify-content: center; gap: 8px; background: var(--theme-primary, #c2410c); color: white; border: 1px solid #ffffff30; border-radius: 15px; font-weight: 800; min-height: 48px; padding: 12px; cursor: pointer; transition: background .65s; }
.gs-hint { display: block; color: #fff9; text-align: center; margin-top: 9px; font-size: .68rem; }
.gs-stories button:focus-visible { outline: 3px solid var(--theme-peach, #ffb347); outline-offset: 3px; }
@media (max-width: 600px) {
    .gs-thumb { flex-basis: 75px; }
    .gs-ring { width: 70px; height: 70px; }
    .gs-rail { gap: 9px; }
    .gs-dialog { width: 100%; height: 100%; height: 100dvh; border-radius: 0; }
    .gs-top { padding-top: calc(14px + env(safe-area-inset-top, 0px)); }
    .gs-copy { padding-bottom: calc(22px + env(safe-area-inset-bottom, 0px)); }
}
@media (max-height: 550px) { .gs-copy { max-height: 67%; } .gs-arrows { inset-block-start: 25%; } }
@media (prefers-reduced-motion: reduce) { .gs-ring, .gs-action { transition: none; } }
`;
