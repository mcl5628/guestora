import React, { useEffect, useState } from 'react';
import { loadData, saveData, tableFromURL, newSession, STORAGE_KEY, uid, priceCart, sessionBill, createVoucher } from './data/store';
import Customer from './pages/Customer.jsx';
import Staff from './pages/Staff.jsx';
const table = tableFromURL();
function currentVisit(data) {
    try {
        const id = localStorage.getItem(`guestora-visit-${table}`);
        return data.sessions.find(s => s.id === id) || null;
    }
    catch {
        return null;
    }
}
export default function App() {
    const [data, setData] = useState(loadData);
    const [visitId, setVisitId] = useState(() => currentVisit(loadData())?.id || null);
    const [mode, setMode] = useState(() => location.hash === '#staff' ? 'staff' : 'guest');
    const [toast, setToast] = useState('');
    const [cart, setCart] = useState(() => { try {
        return JSON.parse(sessionStorage.getItem(`guestora-cart-${table}`)) || [];
    }
    catch {
        return [];
    } });
    const visit = data.sessions.find(s => s.id === visitId);
    useEffect(() => { const handler = e => { if (e.key === STORAGE_KEY)
        setData(loadData()); }; window.addEventListener('storage', handler); return () => window.removeEventListener('storage', handler); }, []);
    useEffect(() => { const handler = () => setMode(location.hash === '#staff' ? 'staff' : 'guest'); window.addEventListener('hashchange', handler); return () => window.removeEventListener('hashchange', handler); }, []);
    useEffect(() => { sessionStorage.setItem(`guestora-cart-${table}`, JSON.stringify(cart)); }, [cart]);
    useEffect(() => { if (!toast)
        return; const t = setTimeout(() => setToast(''), 3800); return () => clearTimeout(t); }, [toast]);
    function update(fn) { const next = fn(loadData()); saveData(next); setData(next); return next; }
    function startVisit() {
        const latest = loadData();
        if (!latest.tables.find(t => t.id === table)?.enabled) {
            setToast('This table is unavailable. Please contact a waiter.');
            return null;
        }
        const s = newSession(table);
        update(d => ({ ...d, sessions: [...d.sessions, s] }));
        localStorage.setItem(`guestora-visit-${table}`, s.id);
        setVisitId(s.id);
        return s;
    }
    function ensureVisit() { const active = loadData().sessions.find(s => s.id === visitId && s.status === 'Active'); return active || (!visitId ? startVisit() : null); }
    function add(dish, qty, side, note) { if (visit?.status === 'Closed') {
        setToast('Start a new visit first.');
        return;
    } setCart(c => [...c, { id: uid('line'), dishId: dish.id, qty, side, note }]); setToast(`${dish.name} added to your order.`); }
    function changeQty(id, delta) { setCart(c => c.map(l => l.id === id ? { ...l, qty: l.qty + delta } : l).filter(l => l.qty > 0)); }
    function placeOrder() { const s = ensureVisit(); if (!s)
        return false; const latest = loadData(); if (!latest.tables.find(t => t.id === table)?.enabled) {
        setToast('Please contact staff to activate this table.');
        return false;
    } const p = priceCart(cart, latest); if (!p.lines.length || p.lines.length !== cart.length) {
        setToast('Some items are unavailable. Please review your cart.');
        return false;
    } const id = uid('ORD'); const lines = p.lines.map(({ dish, ...l }) => l); update(d => ({ ...d, orders: [...d.orders, { id, sessionId: s.id, table, status: 'Received', createdAt: new Date().toISOString(), lines, subtotal: p.subtotal, discount: p.discount, total: p.total, history: [{ status: 'Received', at: new Date().toISOString() }] }] })); setCart([]); setToast('Order sent to the kitchen!'); return true; }
    function request(type) { const s = ensureVisit(); if (!s) {
        setToast('Start a new visit first.');
        return;
    } update(d => ({ ...d, requests: [...d.requests, { id: uid('REQ'), sessionId: s.id, table, type, status: 'Open', createdAt: new Date().toISOString() }] })); setToast(`${type} request sent to staff.`); }
    function redeem(code) { const s = ensureVisit(); if (!s)
        return false; const latest = loadData(); const b = sessionBill(latest, s.id); if (b.payments.some(p => p.status === 'Paid' || p.status === 'Pending')) {
        setToast('Apply rewards before making payments.');
        return false;
    } if (latest.sessions.find(v => v.id === s.id)?.voucherId) {
        setToast('A reward is already applied.');
        return false;
    } const v = latest.vouchers.find(v => v.code === code.trim().toUpperCase() && !v.used && !v.reservedBy && new Date(v.expiresAt) > new Date() && v.issuedFor !== s.id); if (!v) {
        setToast('Voucher is invalid, expired or already used.');
        return false;
    } update(d => ({ ...d, vouchers: d.vouchers.map(x => x.id === v.id ? { ...x, reservedBy: s.id } : x), sessions: d.sessions.map(x => x.id === s.id ? { ...x, voucherId: v.id } : x) })); setToast('Your 10% welcome-back reward is applied.'); return true; }
    function pay(method, amount) { if (!visitId)
        return false; const latest = loadData(); const s = latest.sessions.find(x => x.id === visitId); if (s?.status !== 'Active')
        return false; const b = sessionBill(latest, visitId); if (!Number.isFinite(amount) || amount <= 0 || amount > b.payable) {
        setToast('Enter a valid amount within the outstanding balance.');
        return false;
    } const cash = method === 'Cash' || method === 'Charge to room'; const p = { id: uid('PAY'), sessionId: visitId, table, method, amount, status: cash ? 'Pending' : 'Paid', createdAt: new Date().toISOString(), demo: true }; update(d => ({ ...d, payments: [...d.payments, p] })); setToast(cash ? 'Payment request sent to the cashier.' : 'Demo payment confirmed. No money was transferred.'); return true; }
    function closeVisit(rating, comment) { const s = ensureVisit(); if (!s)
        return false; const latest = loadData(); const b = sessionBill(latest, s.id); if (b.due > 0 || b.pending > 0 || b.orders.some(o => o.status !== 'Served') || cart.length) {
        setToast('Please complete your order and settle your bill first.');
        return false;
    } const earned = b.total > 0 ? createVoucher(s.id) : null; update(d => ({ ...d, sessions: d.sessions.map(x => x.id === s.id ? { ...x, status: 'Closed', closedAt: new Date().toISOString(), earnedVoucherId: earned?.id || null } : x), vouchers: [...d.vouchers.map(v => v.id === s.voucherId ? { ...v, used: b.total > 0, reservedBy: b.total > 0 ? s.id : null } : v), ...(earned ? [earned] : [])], feedback: rating ? [...d.feedback, { id: uid('FB'), sessionId: s.id, rating, comment, createdAt: new Date().toISOString() }] : d.feedback, requests: d.requests.map(r => r.sessionId === s.id ? { ...r, status: 'Resolved' } : r) })); setCart([]); return true; }
    function restart() { localStorage.removeItem(`guestora-visit-${table}`); setVisitId(null); setCart([]); }
    return <>{mode === 'staff' ? <Staff data={data} update={update} notify={setToast}/> : <Customer data={data} visit={visit} table={table} cart={cart} startVisit={startVisit} add={add} changeQty={changeQty} remove={id => setCart(c => c.filter(l => l.id !== id))} placeOrder={placeOrder} request={request} redeem={redeem} pay={pay} closeVisit={closeVisit} restart={restart} notify={setToast}/>} {toast && <div role="status" className="toast">{toast}<button aria-label="Dismiss notification" onClick={() => setToast('')}>×</button></div>}</>;
}
