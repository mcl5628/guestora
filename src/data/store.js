import { dishes, promotions, hotel, statusSteps } from './seed.js';
export const STORAGE_KEY = 'guestora-demo-v1';
export const money = value => `UGX ${Math.round(value || 0).toLocaleString('en-UG')}`;
export const uid = prefix => `${prefix}-${globalThis.crypto?.randomUUID?.().slice(0, 8) || Date.now().toString(36) + Math.random().toString(36).slice(2, 6)}`;
export const tableFromURL = () => {
    const url = new URL(window.location.href);
    const raw = url.searchParams.get('table') || url.pathname.match(/\/table\/(\d+)/)?.[1] || '08';
    const n = Number(raw);
    return Number.isInteger(n) && n >= 1 && n <= 24 ? String(n).padStart(2, '0') : '08';
};
export const initialData = () => ({
    hotel, dishes, promotions, sessions: [], orders: [], payments: [], requests: [], feedback: [], vouchers: [],
    tables: Array.from({ length: 24 }, (_, i) => ({ id: String(i + 1).padStart(2, '0'), enabled: true })),
});
export function loadData() {
    try {
        const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
        return saved?.dishes && saved?.sessions ? saved : initialData();
    }
    catch {
        return initialData();
    }
}
export function saveData(data) { localStorage.setItem(STORAGE_KEY, JSON.stringify(data)); }
export function activePromos(promos, now = new Date()) {
    const date = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    return promos.filter(p => p.active && (!p.start || p.start <= date) && (!p.end || p.end >= date) && (!p.hours || (now.getHours() >= p.hours[0] && now.getHours() < p.hours[1])) && (!p.days || p.days.includes(now.getDay())));
}
export function priceCart(cart, data, now = new Date()) {
    const items = cart.map(line => ({ ...line, dish: data.dishes.find(d => d.id === line.dishId) })).filter(line => line.dish?.available);
    const subtotal = items.reduce((sum, line) => sum + line.dish.price * line.qty, 0);
    const promos = activePromos(data.promotions, now).filter(p => subtotal >= Number(p.minSpend || 0));
    const lines = items.map(line => {
        const gross = line.dish.price * line.qty;
        const p = promos.filter(p => !p.dishId || p.dishId === line.dishId).sort((a, b) => b.percent - a.percent)[0];
        const discount = p ? Math.round(gross * p.percent / 100) : 0;
        return { ...line, name: line.dish.name, price: line.dish.price, gross, discount, total: gross - discount, promotion: p?.title || '' };
    });
    const discount = lines.reduce((sum, line) => sum + line.discount, 0);
    return { lines, subtotal, discount, total: subtotal - discount };
}
export function sessionBill(data, sessionId) {
    const orders = data.orders.filter(o => o.sessionId === sessionId && o.status !== 'Cancelled');
    const gross = orders.reduce((s, o) => s + o.subtotal, 0);
    const promo = orders.reduce((s, o) => s + o.discount, 0);
    const subtotal = gross - promo;
    const session = data.sessions.find(s => s.id === sessionId);
    const voucher = data.vouchers.find(v => v.id === session?.voucherId && v.reservedBy === sessionId);
    const reward = voucher ? Math.round(subtotal * voucher.percent / 100) : 0;
    const total = subtotal - reward;
    const payments = data.payments.filter(p => p.sessionId === sessionId);
    const paid = payments.filter(p => p.status === 'Paid').reduce((s, p) => s + p.amount, 0);
    const pending = payments.filter(p => p.status === 'Pending').reduce((s, p) => s + p.amount, 0);
    return { orders, gross, promo, reward, total, paid, pending, due: Math.max(0, total - paid), payable: Math.max(0, total - paid - pending), payments };
}
export function nextStatus(status) { const i = statusSteps.indexOf(status); return i >= 0 && i < statusSteps.length - 1 ? statusSteps[i + 1] : null; }
export function newSession(table) { return { id: uid('visit'), table, status: 'Active', createdAt: new Date().toISOString(), voucherId: null }; }
export function expiryDate(days) { const date = new Date(); date.setDate(date.getDate() + days); return date.toISOString(); }
export function createVoucher(sessionId) { const id = uid('gift'); return { id, code: `BACK-${id.split('-').at(-1).toUpperCase()}`, percent: 10, expiresAt: expiryDate(30), issuedFor: sessionId, reservedBy: null, used: false }; }
export function getAnalytics(data) {
    const payments = data.payments.filter(p => p.status === 'Paid');
    const orders = data.orders.filter(o => o.status !== 'Cancelled');
    const revenue = payments.reduce((s, p) => s + p.amount, 0);
    const completed = data.sessions.filter(s => s.status === 'Closed');
    const settled = completed.filter(s => sessionBill(data, s.id).total > 0);
    const visits = completed.length;
    const repeat = completed.filter(s => s.voucherId).length;
    const counts = {};
    orders.forEach(o => o.lines.forEach(l => counts[l.name] = (counts[l.name] || 0) + l.qty));
    const hours = Array(24).fill(0);
    orders.forEach(o => hours[new Date(o.createdAt).getHours()]++);
    const days = Array.from({ length: 7 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() - 6 + i); return { label: d.toLocaleDateString('en', { weekday: 'short' }), value: payments.filter(p => new Date(p.createdAt).toDateString() === d.toDateString()).reduce((s, p) => s + p.amount, 0) }; });
    return { revenue, orders: orders.length, active: data.sessions.filter(s => s.status === 'Active').length, visits, repeat, avg: settled.length ? revenue / settled.length : 0, best: Object.entries(counts).sort((a, b) => b[1] - a[1]), busy: orders.length ? `${String(hours.indexOf(Math.max(...hours))).padStart(2, '0')}:00` : '—', rating: data.feedback.length ? (data.feedback.reduce((s, f) => s + f.rating, 0) / data.feedback.length).toFixed(1) : '—', days, discounts: orders.reduce((s, o) => s + o.discount, 0), refunded: data.payments.filter(p => p.status === 'Refunded').reduce((s, p) => s + p.amount, 0) };
}
