import React, { useState, useRef, useEffect } from 'react';
import { Sparkles, Send, X, Bell, Plus } from 'lucide-react';

import { money, activePromos, sessionBill, priceCart } from '../data/store.js';

const normalize = text => String(text || '').toLowerCase().normalize('NFKD')
    .replace(/[’']/g, '').replace(/[^a-z0-9,.\s-]/g, ' ').replace(/\s+/g, ' ').trim();
const aliases = {
    chicken: ['chicken'], pasta: ['pasta', 'mushroom'], tilapia: ['tilapia', 'fish'],
    breakfast: ['garden breakfast', 'eggs'], salad: ['salad'], juice: ['juice', 'passion fruit'],
    cake: ['cake', 'chocolate'], matoke: ['matoke', 'beef', 'stew'], coffee: ['coffee'],
};
const corrections = { chiken: 'chicken', coffe: 'coffee', cofffee: 'coffee', passta: 'pasta', brekfast: 'breakfast', brakfast: 'breakfast', vegitarian: 'vegetarian', resturant: 'restaurant', discout: 'discount', watter: 'water', alergy: 'allergy', alergic: 'allergic', tilpia: 'tilapia', swimmng: 'swimming', reccomend: 'recommend', recomend: 'recommend', shiling: 'shilling' };
const tidy = text => normalize(text).replace(/\b[a-z]+\b/g, word => corrections[word] || word);
function findDishes(q, dishes) {
    const padded = ` ${q.replace(/[,.]/g, ' ')} `;
    return dishes.filter(d => [d.name, ...(aliases[d.id] || []), ...normalize(d.name).split(' ').filter(w => w.length > 3 && !['fresh','garden','traditional','ugandan','creamy','herb','grilled','local','lake'].includes(w))].some(a => {
        const name = normalize(a).replace(/[,.]/g, ' ');
        return padded.includes(` ${name} `);
    }));
}
function budgetFrom(q) {
    const m = q.match(/\b(\d+(?:,\d{3})*(?:\.\d+)?)\s*(k\b|thousand\b|ugx\b|shillings?\b|shs\b)?/);
    if (!m) return null;
    const n = Number(m[1].replaceAll(',', '')) * (/^(k|thousand)$/.test(m[2] || '') ? 1000 : 1);
    return n >= 1000 && Number.isFinite(n) ? n : null;
}
const response = (text, dishes = [], extra = {}) => ({ text, dishes: dishes.filter(d => d.available).map(d => d.id), ...extra });
const quote = (d, data) => d.available ? money(priceCart([{ dishId: d.id, qty: 1 }], data).total) : `${money(d.price)} (currently unavailable)`;
const dishLines = (ds, data) => ds.map(d => `${d.name} — ${quote(d, data)}`).join('\n');

// Optional, verified hotel FAQ entries: { question, keywords: ['phrase'], answer }.
// Add these to data.hotel.faq when actual hotel information becomes available.
export function answerQuestion(question, data, visit, history = []) {
    const q = tidy(question);
    const hotel = data.hotel;
    const available = data.dishes.filter(d => d.available);
    const last = [...history].reverse().find(m => m.role === 'assistant');
    let selected = findDishes(q, data.dishes);
    const followup = /\b(it|that|those|them|they|this one|the first one|the second one|how much|how long|ingredients|sides)\b/.test(q);
    if (!selected.length && followup && last?.dishes?.length && !/budget|under|below|ugx|shs|drinks?|desserts?|vegetarian|room|pool|bill|owe|discount|order|wifi|hotel/.test(q)) {
        selected = last.dishes.map(id => data.dishes.find(d => d.id === id)).filter(Boolean);
        if (/first one/.test(q)) selected = selected.slice(0, 1);
        if (/second one/.test(q)) selected = selected.slice(1, 2);
    }
    if (/allerg|cross.contact|celiac|gluten.free|nut.free|anaphyla|intoleran|lactose|safe for|can i eat.*pregnan/.test(q)) {
        const details = selected.map(d => `${d.name}: ${d.allergens}`).join('\n');
        return response(`${details ? details + '\n\n' : ''}Please confirm with kitchen staff before ordering. I cannot guarantee allergen safety or absence of cross-contact.`, [], { staff: true });
    }
    if (/\b(call|send|get|speak to|talk to|need|request)\b.*\b(waiter|staff|human|manager|reception)\b/.test(q) || /^(waiter|help|staff)$/.test(q)) {
        return response('Tap below to send a request for staff assistance.', [], { staff: true });
    }
    if (/\b(my order|order status|track.*order|where.*order|is.*order.*ready|how long.*my (food|meal|order)|what did i order)\b/.test(q)) {
        const b = visit?.id ? sessionBill(data, visit.id) : { orders: [] };
        return response(b.orders.length ? b.orders.map(o => `${o.id}: ${o.status}.`).join('\n') + '\nPreparation times may vary; ask a waiter for a live estimate.' : 'You have not placed an order in this visit yet.');
    }
    if (/\b(my bill|my balance|how much.*owe|amount due|outstanding|total bill|paid already)\b/.test(q)) {
        if (!visit?.id) return response('There is no active visit yet.');
        const b = sessionBill(data, visit.id);
        return response(`Total: ${money(b.total)}\nPaid: ${money(b.paid)}\nPending: ${money(b.pending)}\nOutstanding: ${money(b.due)}. Open Orders for checkout.`);
    }
    if (/\b(wifi|wi-fi|internet|wi fi|password)\b/.test(q)) return response(hotel.wifi);
    if (/\b(where are you|location|address|where.*hotel|where.*restaurant)\b/.test(q)) return response(`${hotel.name} is listed in ${hotel.location}. Ask reception for exact directions.`, [], { staff: true });
    if (/\b(opening|closing|hours|open time|close time|what time.*(open|close)|when.*(open|close)|are you open)\b/.test(q) && !/pool|swim|room/.test(q)) return response(`The listed restaurant hours are ${hotel.hours}.`);
    const faq = (hotel.faq || []).find(f => tidy(f.question) === q || f.keywords?.some(k => q.includes(tidy(k))));
    if (faq?.answer) return response(faq.answer);
    if (/\b(pool|swim|swimming|room|rooms|accommodation|stay|conference|conferences|meeting|event|parking|park|facility|facilities|reception|check in|check out)\b/.test(q) && !/pay|charge|bill/.test(q)) {
        const groups = [[/pool|swim/, /pool/], [/room|accommodation|stay|check in|check out/, /room/], [/conference|meeting|event/, /conference/], [/park/, /parking/]];
        const relevant = hotel.facilities.filter(f => groups.some(([p, name]) => p.test(q) && name.test(normalize(f.name))));
        return response((relevant.length ? relevant : hotel.facilities).map(f => `${f.name}: ${f.detail}`).join('\n'), [], { staff: true });
    }
    if (/\b(reward|rewards|loyalty|voucher|vouchers|return visit|next visit|come back|freebie|freebies)\b/.test(q)) return response('The demo offers a 10% voucher after an eligible paid visit, valid for 30 days. Save your code and apply it on the Rewards page next time.');
    if (/\b(pay|payment|payments|bill|split|mobile money|mtn|airtel|card|cash|receipt)\b/.test(q)) return response('Open Orders for checkout or to split your bill. The demo simulates MTN Mobile Money, Airtel Money and card payments; cash and room charges require staff confirmation.');
    if (/\b(offer|offers|discount|discounts|promotion|promotions|happy hour|deals)\b/.test(q)) {
        const promos = activePromos(data.promotions);
        const relevant = selected.length ? promos.filter(p => !p.dishId || selected.some(d => d.id === p.dishId)) : promos;
        return response(relevant.length ? relevant.map(p => p.description).join('\n') : 'No matching active promotion is listed right now.');
    }
    if (/\b(new dish|new dishes|new meals|new on|whats new|what is new|new food)\b/.test(q)) {
        const ds = available.filter(d => d.tags.some(t => normalize(t) === 'new'));
        return response(ds.length ? `New on the menu:\n${dishLines(ds, data)}` : 'No new dishes are marked right now.', ds);
    }
    if (/\b(airport|transfer|transport|taxi|laundry|gym|spa|pets?|pet friendly|wheelchair|accessibility|reservation|book a table|birthday|anniversary|lost property|complaint)\b/.test(q) && !selected.length) return response('I do not have confirmed details about that service. Please ask reception or request staff assistance below.', [], { staff: true });
    if (selected.length && /\b(compare|difference|versus|vs|cheaper|more expensive)\b/.test(q)) {
        return response(selected.map(d => `${d.name}: ${quote(d, data)}; ${d.minutes} min estimate; ${d.description}`).join('\n\n'), selected);
    }
    const budget = budgetFrom(q);
    const budgetIntent = budget !== null && /\b(budget|under|below|less|spend|have|afford|with|within|ugx|shs|shillings|for|recommend|eat|meal|food|drink|drinks)\b|\d\s*k\b/.test(q);
    const vegetarian = /\b(vegetarian|veggie|meat free|no meat|without meat)\b/.test(q);
    if (/\b(vegan|halal|kosher|diabetic|low sodium|no sugar|sugar free)\b/.test(q)) return response('The menu does not verify that dietary requirement. Please confirm ingredients and preparation with the kitchen staff.', [], { staff: true });
    const categoryRules = [[/\b(breakfast|morning meal)\b/, 'Breakfast'], [/\b(drink|drinks|beverage|beverages|something to drink)\b/, 'Drinks'], [/\b(dessert|desserts|sweet treat)\b/, 'Desserts'], [/\b(local food|local dishes|ugandan food|traditional food)\b/, 'Local dishes'], [/\b(main meals|main course|main dishes)\b/, 'Main meals']];
    const category = categoryRules.find(([p]) => p.test(q))?.[1];
    const pool = available.filter(d => (!selected.length || selected.some(item => item.id === d.id)) && (!vegetarian || d.tags.some(t => normalize(t) === 'vegetarian')) && (!category || d.category === category));
    if (budgetIntent) {
        const candidates = pool.filter(d => priceCart([{ dishId: d.id, qty: 1 }], data).total <= budget);
        if (!candidates.length) return response(`I couldn't find a matching available dish within ${money(budget)}.`, [], { staff: true });
        if (!selected.length && !category && !vegetarian && !/\b(cheapest|cheaper|lowest)\b/.test(q)) {
            const meals = candidates.filter(d => ['Main meals', 'Local dishes', 'Breakfast'].includes(d.category));
            const drinks = available.filter(d => d.category === 'Drinks');
            const pairs = meals.flatMap(m => drinks.map(d => ({ items: [m,d], total: priceCart([{ dishId: m.id, qty: 1 },{ dishId: d.id, qty: 1 }], data).total }))).filter(p => p.total <= budget).sort((a,b) => b.total-a.total);
            if (pairs.length) return response(`With ${money(budget)}, I suggest ${pairs[0].items[0].name} and ${pairs[0].items[1].name}. Estimated total: ${money(pairs[0].total)}.`, pairs[0].items);
        }
        const ds = candidates.sort((a,b) => priceCart([{dishId:a.id,qty:1}],data).total-priceCart([{dishId:b.id,qty:1}],data).total).slice(0,5);
        return response(`Options within ${money(budget)}:\n${dishLines(ds,data)}${vegetarian ? '\nConfirm dietary suitability with the kitchen.' : ''}`, ds);
    }
    if (selected.length) {
        if (/\b(available|availability|sold out|in stock|do you have|do you serve)\b/.test(q)) return response(selected.map(d => `${d.name}: ${d.available ? 'Available on the current menu' : 'Currently unavailable'}.`).join('\n'), selected);
        if (/\b(price|cost|how much|prices)\b/.test(q)) return response(dishLines(selected,data), selected);
        if (/\b(how long|minutes|preparation|cook time|ready)\b/.test(q)) return response(selected.map(d => `${d.name}: ${d.minutes} minutes estimated preparation${d.available ? '' : ' (unavailable)'}.`).join('\n') + '\nActual waiting time may vary.', selected);
        if (/\b(ingredients|contains?|made of|made with|whats in|what is in)\b/.test(q)) return response(selected.map(d => `${d.name}: ${d.ingredients}.`).join('\n') + '\nAsk staff to confirm any dietary concerns.', selected);
        if (/\b(side|sides|served with|customize|customise|change)\b/.test(q)) return response(selected.map(d => `${d.name}: ${d.sides?.join(', ') || 'Ask staff about sides'}.`).join('\n'), selected);
        if (/\b(add|order|buy|want)\b/.test(q)) return response('Choose an available item below to review and customise it before adding it to your cart.', selected);
        return response(selected.map(d => `${d.name} — ${quote(d,data)}\n${d.description}\nIngredients: ${d.ingredients}.\nEstimated preparation: ${d.minutes} minutes.`).join('\n\n'), selected);
    }
    if (/\b(cheapest|cheaper|most affordable|lowest price|most expensive|highest price)\b/.test(q)) {
        const descending = /expensive|highest/.test(q);
        const ds = [...pool].sort((a,b) => (priceCart([{dishId:a.id,qty:1}],data).total-priceCart([{dishId:b.id,qty:1}],data).total)*(descending?-1:1)).slice(0,1);
        return response(ds.length ? dishLines(ds,data) : 'No matching available dishes.', ds);
    }
    if (/\b(fastest|quickest|quick meal|in a hurry|something quick)\b/.test(q)) {
        const ds = [...pool].filter(d=>category || !/meal|food|eat/.test(q) || ['Main meals','Local dishes','Breakfast'].includes(d.category)).sort((a,b)=>a.minutes-b.minutes).slice(0,3);
        return response(ds.length ? ds.map(d=>`${d.name}: about ${d.minutes} minutes.`).join('\n')+'\nActual waiting time may vary.' : 'No matching dishes.', ds);
    }
    if (vegetarian || category || /\b(menu|food|meals|recommend|hungry|eat|chef|suggest|dishes|drink|special)\b/.test(q)) {
        let ds = pool;
        if (/chef|special|recommend|suggest/.test(q) && !vegetarian && !category) ds = [...pool].sort((a,b)=>Number(b.tags.some(t=>/chef/i.test(t)))-Number(a.tags.some(t=>/chef/i.test(t)))).slice(0,4);
        return response(ds.length ? `Here are some available options:\n${dishLines(ds,data)}${vegetarian ? '\nPlease confirm dietary suitability with staff.' : ''}` : 'There are no matching available dishes.', ds);
    }
    if (/\b(thank|thanks|thankyou)\b/.test(q)) return response('You are very welcome! Enjoy your time with us.');
    if (/^(hi|hello|hey|good morning|good afternoon|good evening)[!. ]*$/.test(q)) return response(`Welcome to ${hotel.name}! Ask me about meals, prices, offers, your bill or hotel facilities.`);
    if (/\b(bye|goodbye|leave|leaving|end visit)\b/.test(q)) return response('Thank you for visiting! Open My Visit to complete your visit and see any eligible rewards. Have a safe journey.');
    return response('I don’t have verified information about that yet. You can ask about menu prices, ingredients, meal budgets, preparation times, offers, your order or hotel facilities. For anything else, please ask our staff.', [], { staff: true });
}

const conciergeStyles = `
.chat-message.typing-indicator {
    display: flex;
    align-items: center;
    gap: 5px;
    min-height: 38px;
    padding: 14px 16px;
}
.chat-panel .typing-indicator span {
    width: 7px;
    height: 7px;
    border-radius: 50%;
    background: #789180;
    animation: guestora-typing 1.2s ease-in-out infinite;
}
.chat-panel .typing-indicator span:nth-child(2) { animation-delay: 0.15s; }
.chat-panel .typing-indicator span:nth-child(3) { animation-delay: 0.3s; }
@keyframes guestora-typing {
    0%, 60%, 100% { transform: translateY(0); opacity: 0.45; }
    30% { transform: translateY(-5px); opacity: 1; }
}
.chat-panel form button:disabled,
.chat-prompts button:disabled {
    opacity: 0.5;
    cursor: not-allowed;
}
@media (prefers-reduced-motion: reduce) {
    .chat-panel .typing-indicator span { animation: none; }
}

.chat-panel .typing-indicator { flex-shrink: 0; }
.chat-panel .typing-indicator span { display: block; flex: 0 0 7px; }
.chat-panel .chat-message { overflow-wrap: anywhere; }
`;

export default function Concierge({ data, visit, onClose, request, onChoose }) {
    const [messages, setMessages] = useState([
        { role: 'assistant', text: `Hello! Welcome to ${data.hotel.name}. I can compare dishes, suggest meals within your budget, explain ingredients, check orders and more. How may I help?` },
    ]);
    const [input, setInput] = useState('');
    const [isTyping, setIsTyping] = useState(false);
    const bottom = useRef(null);
    const timer = useRef(null);
    const latest = useRef({ data, visit });
    useEffect(() => { latest.current = { data, visit }; }, [data, visit]);
    useEffect(() => {
        bottom.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }, [messages, isTyping]);
    useEffect(() => () => { clearTimeout(timer.current); timer.current = null; }, []);

    function send(question) {
        const q = question.trim();
        if (!q || timer.current !== null) return;
        const history = messages;
        setMessages(previous => [...previous, { role: 'guest', text: q }]);
        setInput('');
        setIsTyping(true);
        timer.current = setTimeout(() => {
            try {
                const result = answerQuestion(q, latest.current.data, latest.current.visit, history);
                setMessages(previous => [...previous, { role: 'assistant', ...result }]);
            } catch (error) {
                console.error('Concierge error:', error);
                setMessages(previous => [...previous, { role: 'assistant', text: 'Sorry, I could not answer that right now. Please try again or contact staff.', staff: true }]);
            } finally {
                timer.current = null;
                setIsTyping(false);
            }
        }, 1800);
    }

    const prompts = ['Today’s offers', 'What can I eat with 30k?', 'What is new?', 'Hotel facilities'];
    return (
        <aside className="chat-panel" role="dialog" aria-label="Hotel concierge">
            <style>{conciergeStyles}</style>
            <header>
                <div className="chat-logo"><Sparkles size={25} /></div>
                <div>
                    <strong>Hotel concierge</strong>
                    <small>{isTyping ? 'Typing…' : 'Smart concierge v2.1 · offline'}</small>
                </div>
                <button className="icon-button" onClick={onClose} aria-label="Close concierge"><X /></button>
            </header>
            <div className="chat-body" role="log" aria-live="polite" aria-relevant="additions">
                {messages.map((message, index) => (
                    <div key={index} className={`chat-message ${message.role}`}>
                        <p>{message.text}</p>
                        {message.dishes?.map(id => {
                            const dish = data.dishes.find(item => item.id === id && item.available);
                            return dish && <button key={id} className="chat-dish" onClick={() => onChoose(dish)}>{dish.name}<Plus size={16} /></button>;
                        })}
                        {message.staff && <button className="chat-dish" onClick={() => request('Call waiter')}><Bell size={15} /> Request staff assistance</button>}
                    </div>
                ))}
                {isTyping && (
                    <div className="chat-message assistant typing-indicator" role="status" aria-label="Concierge is typing">
                        <span aria-hidden="true" />
                        <span aria-hidden="true" />
                        <span aria-hidden="true" />
                    </div>
                )}
                <div ref={bottom} />
            </div>
            <div className="chat-prompts">
                {prompts.map(q => <button key={q} disabled={isTyping} onClick={() => send(q)}>{q}</button>)}
            </div>
            <form onSubmit={event => { event.preventDefault(); send(input); }}>
                <input value={input} onChange={event => setInput(event.target.value)} placeholder="Ask me anything…" aria-label="Ask concierge" maxLength={500} />
                <button aria-label="Send" disabled={isTyping || !input.trim()}><Send size={19} /></button>
            </form>
            <div className="chat-footer">Smart concierge v2.1 · local hotel knowledge</div>
        </aside>
    );
}
