import React, { useState, useEffect } from 'react';
import QRCode from 'qrcode';
import { LayoutDashboard, Utensils, ChefHat, Armchair, Bell, Wallet, TicketPercent, Settings, ArrowLeft, Plus, Download, QrCode, CircleCheck, TrendingUp, Users, Star, Clock, Search, X, Pencil, Menu, LogOut, Gift, BedDouble } from 'lucide-react';
import { Logo, Button, SectionTitle, Modal, Empty, Status, DishImage } from '../components/UI.jsx';
import { money, uid, nextStatus, sessionBill, getAnalytics, activePromos } from '../data/store';
import { roles, categories } from '../data/seed';
const nav = [['overview', 'Overview', LayoutDashboard], ['rooms', 'Rooms & availability', BedDouble], ['orders', 'Kitchen orders', ChefHat], ['tables', 'Tables & QR codes', Armchair], ['requests', 'Service requests', Bell], ['payments', 'Payments', Wallet], ['menu', 'Menu management', Utensils], ['promotions', 'Promotions', TicketPercent], ['rewards', 'Rewards & feedback', Gift], ['settings', 'Hotel settings', Settings]];
const access = { Manager: nav.map(n => n[0]), Administrator: nav.map(n => n[0]), Chef: ['orders', 'menu'], Waiter: ['orders', 'tables', 'requests', 'rooms'], Cashier: ['payments', 'requests', 'tables', 'rooms'], Receptionist: ['rooms', 'tables', 'requests'] };
export default function Staff({ data, update, notify }) {
    const [role, setRole] = useState('Manager'), [page, setPage] = useState('overview'), [mobile, setMobile] = useState(false);
    // Dismiss the mobile drawer with Escape; reset it when switching to desktop.
    useEffect(() => {
        if (!mobile) return;
        const media = window.matchMedia('(max-width: 800px)');
        const onResize = event => { if (!event.matches) setMobile(false); };
        const onKeyDown = event => { if (event.key === 'Escape') setMobile(false); };
        media.addEventListener('change', onResize);
        window.addEventListener('keydown', onKeyDown);
        return () => {
            media.removeEventListener('change', onResize);
            window.removeEventListener('keydown', onKeyDown);
        };
    }, [mobile]);
    const activeNav = nav.filter(n => access[role].includes(n[0]));
    const actual = access[role].includes(page) ? page : activeNav[0][0];
    const openRequests = data.requests.filter(r => r.status === 'Open').length;
    // Quick actions respect the current staff role; the full drawer remains available.
    const quickNav = activeNav.slice(0, 4);
    const shortLabels = { overview: 'Home', rooms: 'Rooms', orders: 'Orders', tables: 'Tables', requests: 'Requests', payments: 'Payments', menu: 'Menu' };
    const moreActive = !quickNav.some(([id]) => id === actual);
    function go(p) { setPage(p); setMobile(false); window.scrollTo(0, 0); }
    return <div className="staff-app">
        <style>{`
            .room-summary { display:grid; grid-template-columns:repeat(auto-fit,minmax(108px,1fr)); gap:10px; margin:16px 0; }
            .room-summary-tile { display:flex; flex-direction:column; align-items:flex-start; gap:10px; background:white; border:1px solid var(--border); border-radius:15px; padding:14px; min-width:0; text-align:left; color:var(--text); }
            .room-summary-tile.selected { border-color:var(--green); box-shadow:0 0 0 1px var(--green); }
            .room-summary-tile strong { font-family:Outfit,sans-serif; font-size:1.9rem; line-height:1; color:var(--green); }
            .room-state { display:inline-flex; align-items:center; gap:5px; padding:5px 9px; border-radius:999px; font-size:.72rem; font-weight:700; white-space:nowrap; }
            .room-state::before { content:''; width:7px; height:7px; border-radius:50%; background:currentColor; }
            .room-state.available { background:#dcfce7; color:#166534; }
            .room-state.occupied { background:#fee2e2; color:#991b1b; }
            .room-state.reserved { background:#dbeafe; color:#1e40af; }
            .room-state.cleaning { background:#fef3c7; color:#92400e; }
            .room-state.maintenance { background:#e5e7eb; color:#374151; }
            .room-toolbar { display:grid; grid-template-columns:2fr 1fr 1fr; gap:12px; margin:16px 0; }
            .room-results { font-size:.82rem; color:var(--muted); margin:14px 0; }
            .room-grid { display:grid; grid-template-columns:repeat(auto-fill,minmax(min(100%,250px),1fr)); gap:14px; }
            .room-card { display:flex; flex-direction:column; gap:10px; background:white; border:1px solid var(--border); border-radius:18px; padding:18px; box-shadow:0 4px 15px #00000006; }
            .room-card-top { display:flex; justify-content:space-between; align-items:center; gap:8px; }
            .room-icon { display:grid; place-items:center; width:48px; height:48px; border-radius:14px; background:var(--theme-tint,#ffedd5); color:var(--green); }
            .room-card h3 { margin:0; font-size:1.35rem; }
            .room-card p { margin:0; color:var(--muted); font-size:.85rem; }
            .room-price { color:var(--green); font-size:1.05rem; }
            .room-price small { color:var(--muted); font-weight:400; font-size:.75rem; }
            .room-actions { display:flex; flex-wrap:wrap; gap:7px; margin-top:auto; padding-top:8px; }
            .room-actions .button { min-height:42px; font-size:.76rem; padding:8px 12px; }
            .room-card .text-button { align-self:flex-start; font-size:.78rem; }
            @media(max-width:600px) { .room-toolbar { grid-template-columns:1fr 1fr; } .room-toolbar .field:first-child { grid-column:1/-1; } .room-summary { grid-template-columns:repeat(2,minmax(0,1fr)); } }
            .staff-sidebar-backdrop { display: none; }
            @media (max-width: 800px) {
                .staff-sidebar-backdrop {
                    display: block;
                    position: fixed;
                    inset: 0;
                    z-index: 54;
                    width: 100%;
                    height: 100%;
                    margin: 0;
                    padding: 0;
                    border: 0;
                    border-radius: 0;
                    background: rgba(0, 0, 0, 0.33);
                    cursor: pointer;
                    touch-action: none;
                }
                .staff-app .staff-sidebar.show { box-shadow: none; }
            }
        `}</style>
        {mobile && <button type="button" className="staff-sidebar-backdrop" aria-label="Close staff menu" onClick={() => setMobile(false)} />}
        <aside id="staff-navigation" className={`staff-sidebar ${mobile ? 'show' : ''}`}><Logo /><div className="workspace-label">HOTEL WORKSPACE</div><div className="staff-hotel"><strong>{data.hotel.name}</strong><small>Demo property · Uganda</small></div><nav>{activeNav.map(([id, label, Icon]) => <button key={id} className={actual === id ? 'active' : ''} onClick={() => go(id)}><Icon size={19}/><span>{label}</span>{id === 'requests' && openRequests > 0 && <b>{openRequests}</b>}</button>)}</nav><div className="sidebar-bottom"><label>Preview staff role<select value={role} onChange={e => setRole(e.target.value)}>{[...roles, 'Receptionist'].map(r => <option key={r}>{r}</option>)}</select></label><a href="#"><ArrowLeft size={18}/> Back to guest site</a></div></aside><div className="staff-content"><header className="staff-topbar"><button className="icon-button staff-menu-toggle" onClick={() => setMobile(v => !v)} aria-label="Toggle staff menu" aria-expanded={mobile} aria-controls="staff-navigation"><Menu /></button><div><strong>{activeNav.find(n => n[0] === actual)?.[1]}</strong><small>Guestora / {role} workspace</small></div><span className="demo-label">Local demo · no authentication</span><div className="staff-avatar">{role[0]}</div></header><main className="staff-main">
  {actual === 'overview' && <><RoomSummary data={data} onOpen={() => go('rooms')}/><Overview data={data}/></>}
  {actual === 'rooms' && <Rooms data={data} update={update} notify={notify} role={role}/>}
  {actual === 'orders' && <Kitchen data={data} update={update} notify={notify} role={role}/>}
  {actual === 'tables' && <Tables data={data} update={update} notify={notify} role={role}/>}
  {actual === 'requests' && <Requests data={data} update={update}/>}
  {actual === 'payments' && <Payments data={data} update={update} notify={notify}/>}
  {actual === 'menu' && <MenuManagement data={data} update={update} notify={notify} role={role}/>}
  {actual === 'promotions' && <Promotions data={data} update={update} notify={notify}/>}
  {actual === 'rewards' && <RewardsAdmin data={data}/>}
  {actual === 'settings' && <SettingsPage data={data} update={update} notify={notify}/>}
  </main></div>
        <nav className="staff-floating-nav" aria-label="Staff quick navigation">
            {quickNav.map(([id, label, Icon]) => (
                <button key={id} type="button" className={actual === id ? 'active' : ''}
                    aria-label={label} aria-current={actual === id ? 'page' : undefined}
                    onClick={() => go(id)}>
                    <span className="floating-nav-icon">
                        <Icon size={21} aria-hidden="true" />
                        {id === 'requests' && openRequests > 0 && <b className="floating-nav-count">{openRequests > 99 ? '99+' : openRequests}</b>}
                    </span>
                    <span>{shortLabels[id] || label}</span>
                </button>
            ))}
            <button type="button" className={mobile || moreActive ? 'active' : ''}
                aria-label="More staff navigation options" aria-expanded={mobile}
                aria-controls="staff-navigation" onClick={() => setMobile(v => !v)}>
                <span className="floating-nav-icon"><Menu size={21} aria-hidden="true" /></span>
                <span>More</span>
            </button>
        </nav>
    </div>;
}
function Overview({ data }) {
    const a = getAnalytics(data), max = Math.max(...a.days.map(d => d.value), 1);
    function download() { const rows = [['Metric', 'Value'], ['Revenue', a.revenue], ['Orders', a.orders], ['Completed visits', a.visits], ['Voucher return visits', a.repeat], ['Discounts', a.discounts], ['Refunds', a.refunded], ['Average rating', a.rating]]; const u = URL.createObjectURL(new Blob([rows.map(r => r.join(',')).join('\n')], { type: 'text/csv' })); const link = document.createElement('a'); link.href = u; link.download = 'guestora-report.csv'; link.click(); setTimeout(() => URL.revokeObjectURL(u), 1000); }
    return <><SectionTitle eyebrow="RESTAURANT PERFORMANCE" title="Welcome to your workspace." description="Monitor the activity created in this browser." action="Export report" onAction={download}/><div className="metric-grid">{[["Recorded revenue", money(a.revenue), Wallet], ["Orders", a.orders, ChefHat], ["Active visits", a.active, Armchair], ["Guest rating", a.rating, Star]].map(([t, v, I]) => <article className="metric" key={t}><div><span>{t}</span><I size={19}/></div><strong>{v}</strong><small>Local demo data</small></article>)}</div><div className="dashboard-grid"><section className="panel"><h3>Revenue · last 7 days</h3><div className="chart">{a.days.map(d => <div className="chart-column" key={d.label}><div className="chart-track"><div style={{ height: `${d.value / max * 100}%` }} title={money(d.value)}/></div><small>{d.label}</small></div>)}</div></section><section className="panel"><h3>Service insights</h3>{[['Average spend per closed paid visit', money(a.avg)], ['Peak ordering hour', a.busy], ['Completed visits', a.visits], ['Voucher return visits', a.repeat], ['Promotion savings', money(a.discounts)], ['Refunds', money(a.refunded)]].map(([k, v]) => <div className="kv" key={k}><span>{k}</span><strong>{v}</strong></div>)}</section></div><div className="dashboard-grid"><section className="panel"><h3>Table occupancy</h3><div className="table-map">{data.tables.map(t => <div key={t.id} className={data.sessions.some(s => s.table === t.id && s.status === 'Active') ? 'occupied' : !t.enabled ? 'disabled' : ''}><Armchair size={20}/><span>{t.id}</span></div>)}</div></section><section className="panel"><h3>Best-selling dishes</h3>{a.best.length ? a.best.map(([n, q]) => <div className="kv" key={n}><span>{n}</span><strong>{q} sold</strong></div>) : <Empty title="No orders yet" description="Place a guest order to see performance data."/>}</section></div></>;
}
function Kitchen({ data, update, notify, role }) {
    const [filter, setFilter] = useState('Active');
    const list = [...data.orders].reverse().filter(o => filter === 'All' || (filter === 'Active' ? !['Served', 'Cancelled'].includes(o.status) : o.status === filter));
    function advance(o) { const next = nextStatus(o.status); if (!next)
        return; update(d => ({ ...d, orders: d.orders.map(x => x.id === o.id && x.status === o.status ? { ...x, status: next, history: [...x.history, { status: next, at: new Date().toISOString() }] } : x) })); notify(`Order ${o.id}: ${next}`); }
    function cancel(o) { const b = sessionBill(data, o.sessionId); if (b.paid || b.pending) {
        notify('Resolve existing payments before cancelling.');
        return;
    } if (!window.confirm('Cancel this order?'))
        return; update(d => ({ ...d, orders: d.orders.map(x => x.id === o.id ? { ...x, status: 'Cancelled' } : x) })); }
    return <><SectionTitle eyebrow="KITCHEN DISPLAY" title="Incoming orders" description="Confirm, prepare and serve each guest order."/><div className="category-tabs">{['Active', 'All', 'Received', 'Preparing', 'Ready to serve', 'Served', 'Cancelled'].map(f => <button className={filter === f ? 'active' : ''} onClick={() => setFilter(f)} key={f}>{f}</button>)}</div><div className="kitchen-grid">{list.map(o => <article key={o.id} className="panel kitchen-card"><div className="panel-heading"><div><div className="eyebrow">{o.id}</div><h3>Table {o.table}</h3><small>{new Date(o.createdAt).toLocaleString()}</small></div><Status status={o.status}/></div>{o.lines.map(l => <div className="kitchen-line" key={l.id}><strong>{l.qty} × {l.name}</strong><small>{l.side}{l.note ? ` · ${l.note}` : ''}</small></div>)}<div className="kv"><span>Order value</span><strong>{money(o.total)}</strong></div>{nextStatus(o.status) && <Button className="full" disabled={role === 'Waiter' && o.status !== 'Ready to serve' || role === 'Chef' && o.status === 'Ready to serve'} onClick={() => advance(o)}>{nextStatus(o.status)} <CircleCheck size={16}/></Button>}{['Received', 'Confirmed'].includes(o.status) && role !== 'Waiter' && <Button variant="outline" className="full" onClick={() => cancel(o)}>Cancel order</Button>}</article>)}</div>{!list.length && <Empty title="No matching orders" description="Orders appear here when a guest confirms their cart."/>}</>;
}
function Tables({ data, update, notify, role }) {
    const [qr, setQr] = useState(null), [base, setBase] = useState(`${location.origin}/`), [img, setImg] = useState(''), [err, setErr] = useState('');
    let link = '';
    try {
        const url = new URL(base);
        url.searchParams.set('table', qr || '08');
        url.hash = '';
        link = url.href;
    }
    catch { }
    useEffect(() => { let live = true; setImg(''); setErr(''); if (qr && link)
        QRCode.toDataURL(link, { width: 420, margin: 3, errorCorrectionLevel: 'M' }).then(v => { if (live)
            setImg(v); }).catch(() => { if (live)
            setErr('Unable to generate QR code.'); }); return () => { live = false; }; }, [qr, link]);
    return <><SectionTitle eyebrow="TABLE MANAGEMENT" title="Tables & QR codes" description="Generate a scannable link for each table. Use your LAN address for phone testing."/><label className="field">Guest website base URL<input value={base} onChange={e => setBase(e.target.value)} placeholder="http://192.168.1.10:5173/"/></label><div className="table-admin-grid">{data.tables.map(t => { const active = data.sessions.filter(s => s.table === t.id && s.status === 'Active'); const waiting = data.requests.some(r => r.table === t.id && r.status === 'Open'); return <article className="panel table-admin" key={t.id}><div className="table-icon"><Armchair /></div><h3>Table {t.id}</h3><Status status={!t.enabled ? 'Disabled' : waiting ? 'Awaiting service' : active.length ? 'Dining' : 'Available'}/><small>{active.length} active visit(s)</small><Button variant="outline" onClick={() => setQr(t.id)}><QrCode size={16}/> QR code</Button>{['Manager', 'Administrator'].includes(role) && <Button variant="ghost" onClick={() => { update(d => ({ ...d, tables: d.tables.map(x => x.id === t.id ? { ...x, enabled: !x.enabled } : x) })); notify(`Table ${t.id} ${t.enabled ? 'disabled' : 'enabled'}.`); }}>{t.enabled ? 'Disable' : 'Enable'}</Button>}</article>; })}</div>{qr && <Modal title={`QR code · Table ${qr}`} onClose={() => setQr(null)}><div className="qr-preview">{img ? <img src={img} alt={`Scannable QR for table ${qr}`}/> : <p>{err || (!link ? 'Enter a valid website URL.' : 'Generating QR…')}</p>}<p className="qr-link">{link}</p>{img && <a className="button primary" href={img} download={`guestora-table-${qr}.png`}><Download size={17}/> Download QR image</a>}<p className="fineprint">A phone must be able to reach this URL. Separate devices do not share local demo records.</p></div></Modal>}</>;
}
function Requests({ data, update }) { return <><SectionTitle eyebrow="GUEST SERVICE" title="Service requests" description="Respond to calls from guests and bill requests."/><div className="stack">{[...data.requests].reverse().map(r => <article className="panel request-row" key={r.id}><Bell /><div><h3>{r.type}</h3><small>Table {r.table} · {new Date(r.createdAt).toLocaleTimeString()}</small></div><Status status={r.status}/>{r.status === 'Open' && <Button onClick={() => update(d => ({ ...d, requests: d.requests.map(x => x.id === r.id ? { ...x, status: 'Resolved' } : x) }))}>Resolve</Button>}</article>)}</div>{!data.requests.length && <Empty title="You're all caught up" description="Guest requests will appear here."/>}</>; }
function Payments({ data, update, notify }) { return <><SectionTitle eyebrow="CASHIER WORKSPACE" title="Payments & bills" description="Review simulated transactions and confirm cash or room charges."/><div className="panel table-scroll"><table><thead><tr><th>Reference</th><th>Table</th><th>Method</th><th>Amount</th><th>Status</th><th>Action</th></tr></thead><tbody>{[...data.payments].reverse().map(p => <tr key={p.id}><td>{p.id}</td><td>{p.table}</td><td>{p.method}</td><td>{money(p.amount)}</td><td><Status status={p.status}/></td><td><div className="inline-actions">{p.status === 'Pending' && <><Button onClick={() => { update(d => ({ ...d, payments: d.payments.map(x => x.id === p.id ? { ...x, status: 'Paid' } : x) })); notify('Demo payment confirmed.'); }}>Confirm</Button><Button variant="outline" onClick={() => update(d => ({ ...d, payments: d.payments.map(x => x.id === p.id ? { ...x, status: 'Failed' } : x) }))}>Reject</Button></>}{p.status === 'Paid' && data.sessions.find(s => s.id === p.sessionId)?.status === 'Active' && <Button variant="outline" onClick={() => { if (window.confirm('Record a demo refund?'))
    update(d => ({ ...d, payments: d.payments.map(x => x.id === p.id ? { ...x, status: 'Refunded' } : x) })); }}>Refund</Button>}</div></td></tr>)}</tbody></table>{!data.payments.length && <Empty title="No transactions" description="Guest payments and cash requests will appear here."/>}</div><p className="fineprint">Confirm only simulated payments. Production payment verification, room identity checks and refund approval are not implemented.</p></>; }
const blankDish = { name: '', category: 'Main meals', price: 0, description: '', ingredients: '', allergens: 'Ask kitchen staff.', tags: [], available: true, image: '', art: 'salad', minutes: 15, sides: [] };
function MenuManagement({ data, update, notify, role }) {
    const [edit, setEdit] = useState(null), [query, setQuery] = useState('');
    const list = data.dishes.filter(d => d.name.toLowerCase().includes(query.toLowerCase()));
    function save(e) { e.preventDefault(); const d = { ...edit, id: edit.id || uid('dish'), price: Number(edit.price), minutes: Number(edit.minutes), tags: typeof edit.tags === 'string' ? edit.tags.split(',').map(s => s.trim()).filter(Boolean) : edit.tags, sides: typeof edit.sides === 'string' ? edit.sides.split(',').map(s => s.trim()).filter(Boolean) : edit.sides }; update(x => ({ ...x, dishes: x.dishes.some(v => v.id === d.id) ? x.dishes.map(v => v.id === d.id ? d : v) : [...x.dishes, d] })); setEdit(null); notify('Menu saved.'); }
    return <><SectionTitle eyebrow="MENU CATALOGUE" title="Manage dishes" description="Update availability, prices, descriptions, ingredients and new dish labels." action={role !== 'Chef' ? 'Add dish' : undefined} onAction={() => setEdit({ ...blankDish })}/><label className="search-field"><Search size={18}/><input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search menu…"/></label><div className="panel table-scroll"><table><thead><tr><th>Dish</th><th>Category</th><th>Price</th><th>Available</th><th>Action</th></tr></thead><tbody>{list.map(d => <tr key={d.id}><td><div className="table-dish"><DishImage dish={d}/><strong>{d.name}</strong></div></td><td>{d.category}</td><td>{money(d.price)}</td><td><input type="checkbox" aria-label={`Availability for ${d.name}`} checked={d.available} onChange={e => update(x => ({ ...x, dishes: x.dishes.map(v => v.id === d.id ? { ...v, available: e.target.checked } : v) }))}/></td><td>{role !== 'Chef' && <Button variant="outline" onClick={() => setEdit({ ...d })}><Pencil size={15}/> Edit</Button>}</td></tr>)}</tbody></table></div>{edit && <Modal title={edit.id ? 'Edit dish' : 'Add dish'} onClose={() => setEdit(null)} wide><form className="edit-form" onSubmit={save}>{[['name', 'Dish name'], ['price', 'Price (UGX)', 'number'], ['minutes', 'Preparation minutes', 'number'], ['description', 'Description'], ['ingredients', 'Ingredients'], ['allergens', 'Allergy information'], ['tags', 'Tags, comma separated'], ['sides', 'Side options, comma separated'], ['image', 'Unsplash photo ID (optional)']].map(([k, t, type]) => <label key={k} className="field">{t}<input required={['name', 'price', 'description'].includes(k)} type={type || 'text'} min={type === 'number' ? 1 : undefined} value={Array.isArray(edit[k]) ? edit[k].join(', ') : edit[k]} onChange={e => setEdit({ ...edit, [k]: e.target.value })}/></label>)}<label className="field">Category<select value={edit.category} onChange={e => setEdit({ ...edit, category: e.target.value })}>{categories.slice(1).map(c => <option key={c}>{c}</option>)}</select></label><Button className="full">Save dish</Button></form></Modal>}</>;
}
function Promotions({ data, update, notify }) {
    const [edit, setEdit] = useState(null);
    const active = activePromos(data.promotions).map(p => p.id);
    function save(e) { e.preventDefault(); if (edit.start && edit.end && edit.start > edit.end) {
        notify('End date must be after start date.');
        return;
    } const p = { ...edit, id: edit.id || uid('promo'), percent: Number(edit.percent), minSpend: Number(edit.minSpend || 0) }; update(d => ({ ...d, promotions: d.promotions.some(x => x.id === p.id) ? d.promotions.map(x => x.id === p.id ? p : x) : [...d.promotions, p] })); setEdit(null); notify('Promotion saved.'); }
    return <><SectionTitle eyebrow="CAMPAIGN MANAGEMENT" title="Offers & promotions" description="Schedule discounts and choose which meals qualify." action="Create promotion" onAction={() => setEdit({ title: '', description: '', percent: 10, dishId: '', active: true, start: '', end: '', minSpend: 0 })}/><div className="kitchen-grid">{data.promotions.map(p => <article key={p.id} className="panel"><div className="panel-heading"><div className="offer-number">{p.percent}%</div><Status status={active.includes(p.id) ? 'Active' : p.active ? 'Scheduled' : 'Paused'}/></div><h3>{p.title}</h3><p>{p.description}</p><small>{p.start || 'Any start'} – {p.end || 'No expiry'}</small><div className="inline-actions"><Button variant="outline" onClick={() => setEdit({ ...p })}>Edit</Button><Button variant="ghost" onClick={() => update(d => ({ ...d, promotions: d.promotions.map(x => x.id === p.id ? { ...x, active: !x.active } : x) }))}>{p.active ? 'Pause' : 'Enable'}</Button></div></article>)}</div>{edit && <Modal title="Promotion details" onClose={() => setEdit(null)}><form className="edit-form" onSubmit={save}>{[['title', 'Offer title', 'text'], ['description', 'Customer-facing description', 'text'], ['percent', 'Discount (%)', 'number'], ['minSpend', 'Minimum spend', 'number'], ['start', 'Start date', 'date'], ['end', 'End date', 'date']].map(([k, t, type]) => <label key={k} className="field">{t}<input type={type} required={['title', 'description', 'percent'].includes(k)} min={k === 'percent' ? 1 : k === 'minSpend' ? 0 : undefined} max={k === 'percent' ? 100 : undefined} value={edit[k]} onChange={e => setEdit({ ...edit, [k]: e.target.value })}/></label>)}<label className="field">Eligible dish<select value={edit.dishId} onChange={e => setEdit({ ...edit, dishId: e.target.value })}><option value="">All dishes</option>{data.dishes.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}</select></label><label className="toggle-label"><input type="checkbox" checked={!!edit.hours} onChange={e => setEdit({ ...edit, hours: e.target.checked ? [16, 18] : undefined })}/> Happy hour, 4–6 PM</label><label className="toggle-label"><input type="checkbox" checked={!!edit.days} onChange={e => setEdit({ ...edit, days: e.target.checked ? [0, 6] : undefined })}/> Weekends only</label><Button className="full">Save promotion</Button></form></Modal>}</>;
}
function RewardsAdmin({ data }) { return <><SectionTitle eyebrow="CUSTOMER RETENTION" title="Rewards & feedback" description="Track issued welcome-back vouchers and guest ratings."/><div className="panel table-scroll"><h3>Vouchers</h3><table><thead><tr><th>Code</th><th>Discount</th><th>Expiry</th><th>State</th></tr></thead><tbody>{data.vouchers.map(v => <tr key={v.id}><td>{v.code}</td><td>{v.percent}%</td><td>{new Date(v.expiresAt).toLocaleDateString()}</td><td><Status status={v.used ? 'Used' : new Date(v.expiresAt) < new Date() ? 'Expired' : v.reservedBy ? 'Reserved' : 'Active'}/></td></tr>)}</tbody></table>{!data.vouchers.length && <p className="fineprint">No vouchers issued yet.</p>}</div><div className="panel"><h3>Customer feedback</h3>{data.feedback.map(f => <article className="feedback-row" key={f.id}><strong>{'★'.repeat(f.rating)}{'☆'.repeat(5 - f.rating)}</strong><p>{f.comment || 'No comment'}</p><small>{new Date(f.createdAt).toLocaleDateString()}</small></article>)}{!data.feedback.length && <p className="fineprint">No ratings submitted.</p>}</div></>; }
function SettingsPage({ data, update, notify }) {
    const [h, setH] = useState(() => ({ ...data.hotel, facilities: data.hotel.facilities.map(f => ({ ...f })) }));
    return <><SectionTitle eyebrow="PROPERTY CONFIGURATION" title="Hotel settings" description="Update the guest-facing hotel information and concierge knowledge."/><form className="panel edit-form" onSubmit={e => { e.preventDefault(); update(d => ({ ...d, hotel: h })); notify('Hotel settings saved.'); }}>{[['name', 'Hotel name'], ['location', 'Location'], ['hours', 'Opening hours'], ['wifi', 'Wi-Fi information']].map(([k, t]) => <label className="field" key={k}>{t}<input required value={h[k]} onChange={e => setH({ ...h, [k]: e.target.value })}/></label>)}<h3>Hotel facilities</h3>{h.facilities.map((f, i) => <label className="field" key={i}>{f.name}<textarea value={f.detail} onChange={e => setH({ ...h, facilities: h.facilities.map((x, j) => i === j ? { ...x, detail: e.target.value } : x) })}/></label>)}<Button>Save hotel information</Button></form><div className="panel"><h3>Production configuration</h3><p>Multi-hotel onboarding, authentication, payment keys, subscription plans and AI integration are deferred. This role switcher is only a frontend preview.</p></div></>;
}


// Room inventory is stored in the existing Guestora demo data, without resetting dining data.
const roomStatuses = ['Available', 'Occupied', 'Reserved', 'Cleaning', 'Maintenance'];
const roomTypes = ['Single', 'Double', 'Twin', 'Deluxe', 'Suite'];
const roomActions = {
    Available: [['Occupied', 'Check in'], ['Reserved', 'Reserve now'], ['Cleaning', 'Needs cleaning'], ['Maintenance', 'Maintenance']],
    Occupied: [['Cleaning', 'Check out']],
    Reserved: [['Occupied', 'Check in'], ['Available', 'Cancel reservation']],
    Cleaning: [['Available', 'Mark ready'], ['Maintenance', 'Maintenance']],
    Maintenance: [['Cleaning', 'Repair complete']],
};
const sampleRooms = Array.from({ length: 12 }, (_, i) => {
    const floor = Math.floor(i / 4) + 1;
    const type = ['Single', 'Double', 'Twin', floor === 3 ? 'Suite' : 'Deluxe'][i % 4];
    return { id: `room-${floor}0${i % 4 + 1}`, number: `${floor}0${i % 4 + 1}`, floor: String(floor), type,
        rate: { Single: 80000, Double: 120000, Twin: 120000, Deluxe: 180000, Suite: 250000 }[type],
        capacity: type === 'Single' ? 1 : type === 'Suite' ? 4 : 2, status: 'Available', updatedAt: null };
});
function getRooms(data) { return Array.isArray(data.rooms) ? data.rooms : sampleRooms; }
function roomCounts(rooms) { return Object.fromEntries(roomStatuses.map(status => [status, rooms.filter(r => r.status === status).length])); }
function RoomSummary({ data, onOpen }) {
    const rooms = getRooms(data), counts = roomCounts(rooms);
    return <section className="panel" style={{ marginBottom: 20 }}>
        <SectionTitle eyebrow="ACCOMMODATION" title="Room availability" description={`${counts.Available} of ${rooms.length} rooms ready for guests.`} action="View rooms" onAction={onOpen}/>
        <div className="room-summary">{roomStatuses.map(status => <button type="button" className="room-summary-tile" key={status} onClick={onOpen}><span className={`room-state ${status.toLowerCase()}`}>{status}</span><strong>{counts[status]}</strong></button>)}</div>
    </section>;
}
function Rooms({ data, update, notify, role }) {
    const rooms = getRooms(data), counts = roomCounts(rooms);
    const canManage = ['Manager', 'Administrator', 'Receptionist'].includes(role);
    const canEdit = ['Manager', 'Administrator'].includes(role);
    const [filter, setFilter] = useState('All');
    const [query, setQuery] = useState('');
    const [floor, setFloor] = useState('All');
    const [edit, setEdit] = useState(null);
    const [error, setError] = useState('');
    const floors = [...new Set(rooms.map(r => r.floor))].sort((a,b) => String(a).localeCompare(String(b), undefined, { numeric: true }));
    const visible = rooms.filter(r => (filter === 'All' || r.status === filter) && (floor === 'All' || r.floor === floor) && `${r.number} ${r.type}`.toLowerCase().includes(query.trim().toLowerCase())).sort((a,b) => a.number.localeCompare(b.number, undefined, { numeric: true }));
    function changeStatus(room, next) {
        if (!canManage) return;
        let changed = false;
        update(d => {
            const current = getRooms(d).find(r => r.id === room.id);
            if (!current || current.status !== room.status || !roomActions[current.status]?.some(([s]) => s === next)) return d;
            const at = new Date().toISOString();
            changed = true;
            return { ...d, rooms: getRooms(d).map(r => r.id === room.id ? { ...r, status: next, updatedAt: at,
                checkedInAt: next === 'Occupied' ? at : null } : r) };
        });
        notify(changed ? `Room ${room.number}: ${next}.` : 'Room status changed elsewhere. Please try again.');
    }
    function openEdit(room) {
        setError('');
        setEdit(room ? { ...room } : { id: '', number: '', floor: '1', type: 'Single', rate: 80000, capacity: 1 });
    }
    function save(e) {
        e.preventDefault();
        if (!canEdit || !edit) return;
        const number = edit.number.trim(), roomFloor = edit.floor.trim(), rate = Number(edit.rate), capacity = Number(edit.capacity);
        if (!number || !roomFloor || !roomTypes.includes(edit.type) || !Number.isFinite(rate) || rate < 0 || !Number.isInteger(capacity) || capacity < 1) { setError('Enter a valid room number, floor, rate and capacity.'); return; }
        let saved = false, issue = '';
        update(d => {
            const latest = getRooms(d);
            if (latest.some(r => r.id !== edit.id && r.number.toLowerCase() === number.toLowerCase())) { issue = 'This room number already exists.'; return d; }
            const current = latest.find(r => r.id === edit.id);
            if (edit.id && !current) { issue = 'Room no longer exists.'; return d; }
            const fields = { number, floor: roomFloor, rate, capacity, type: edit.type };
            saved = true;
            return { ...d, rooms: current ? latest.map(r => r.id === current.id ? { ...r, ...fields } : r) : [...latest, { ...fields, id: uid('room'), status: 'Available', updatedAt: new Date().toISOString() }] };
        });
        if (!saved) { setError(issue || 'Could not save room.'); return; }
        setEdit(null); notify(`Room ${number} saved.`);
    }
    return <div className="rooms-page">
        <SectionTitle eyebrow="HOTEL ACCOMMODATION" title="Rooms & availability" description="See which rooms are ready, occupied, reserved or out of service." action={canEdit ? 'Add room' : undefined} onAction={() => openEdit(null)}/>
        <p className="fineprint">Demo inventory and availability are stored in this browser. {!Array.isArray(data.rooms) ? 'Showing 12 sample rooms; management can edit or add rooms.' : 'Room changes are saved with the existing hotel data.'} Reservations hold a room now; they are not date-based bookings.</p>
        <div className="room-summary">
            <button type="button" className={`room-summary-tile ${filter === 'All' ? 'selected' : ''}`} onClick={() => setFilter('All')} aria-pressed={filter === 'All'}><span>All rooms</span><strong>{rooms.length}</strong></button>
            {roomStatuses.map(status => <button type="button" key={status} className={`room-summary-tile ${filter === status ? 'selected' : ''}`} onClick={() => setFilter(status)} aria-pressed={filter === status}><span className={`room-state ${status.toLowerCase()}`}>{status}</span><strong>{counts[status]}</strong></button>)}
        </div>
        <div className="panel room-toolbar">
            <label className="field">Search rooms<input placeholder="Room number or type" value={query} onChange={e => setQuery(e.target.value)}/></label>
            <label className="field">Floor<select value={floor} onChange={e => setFloor(e.target.value)}><option value="All">All floors</option>{floors.map(f => <option key={f} value={f}>Floor {f}</option>)}</select></label>
            <label className="field">Availability<select value={filter} onChange={e => setFilter(e.target.value)}><option value="All">All statuses</option>{roomStatuses.map(s => <option key={s}>{s}</option>)}</select></label>
        </div>
        <div className="room-results" aria-live="polite">{visible.length} room{visible.length === 1 ? '' : 's'} shown · {counts.Available} ready to check in</div>
        <div className="room-grid">{visible.map(room => <article className="room-card" key={room.id}>
            <div className="room-card-top"><div className="room-icon"><BedDouble size={25}/></div><span className={`room-state ${room.status.toLowerCase()}`}>{room.status}</span></div>
            <h3>Room {room.number}</h3><p>{room.type} · Floor {room.floor} · {room.capacity} guest{room.capacity !== 1 ? 's' : ''}</p>
            <strong className="room-price">{money(room.rate)} <small>/ night</small></strong>
            {room.checkedInAt && room.status === 'Occupied' && <small>Checked in: {new Date(room.checkedInAt).toLocaleString('en-UG', { timeZone: 'Africa/Kampala' })}</small>}
            {canManage && <div className="room-actions">{(roomActions[room.status] || []).map(([next, label], i) => <Button key={next} type="button" variant={i === 0 ? 'primary' : 'outline'} onClick={() => changeStatus(room, next)}>{label}</Button>)}</div>}
            {canEdit && <button type="button" className="text-button" onClick={() => openEdit(room)}><Pencil size={15}/> Edit room details</button>}
        </article>)}</div>
        {!visible.length && <Empty title="No matching rooms" description="Change the filters or search for another room."/>}
        {edit && <Modal title={edit.id ? 'Edit room' : 'Add a room'} onClose={() => setEdit(null)}><form className="edit-form" onSubmit={save}>
            <label className="field">Room number<input required maxLength={20} value={edit.number} onChange={e => setEdit({ ...edit, number: e.target.value })}/></label>
            <label className="field">Floor<input required maxLength={20} value={edit.floor} onChange={e => setEdit({ ...edit, floor: e.target.value })}/></label>
            <label className="field">Room type<select value={edit.type} onChange={e => setEdit({ ...edit, type: e.target.value })}>{roomTypes.map(t => <option key={t}>{t}</option>)}</select></label>
            <label className="field">Rate per night (UGX)<input required type="number" min="0" step="1" value={edit.rate} onChange={e => setEdit({ ...edit, rate: e.target.value })}/></label>
            <label className="field">Guest capacity<input required type="number" min="1" step="1" value={edit.capacity} onChange={e => setEdit({ ...edit, capacity: e.target.value })}/></label>
            {error && <p role="alert" style={{ color: '#b91c1c' }}>{error}</p>}
            <Button className="full" type="submit">Save room</Button>
        </form></Modal>}
    </div>;
}
