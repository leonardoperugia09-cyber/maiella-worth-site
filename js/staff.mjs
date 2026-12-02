const $ = (s, r = document) => r.querySelector(s);
const form = $('[data-staff-form]'), out = $('[data-staff-result]');
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const date = (d) => d ? new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '';

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const action = e.submitter?.value || 'check';
  if (action === 'redeem' && !confirm('Redeem this voucher now? It cannot be used again.')) return;
  out.className = 'staff-result show'; out.textContent = 'Checking…';
  try {
    const res = await fetch('/api/voucher', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ action, code: form.code.value, pin: form.pin.value, staff: form.staff.value }) });
    const d = await res.json().catch(() => ({ error: 'Voucher checking is not switched on yet.' }));
    const ok = res.ok && (d.status === 'active' || (action === 'redeem' && d.status === 'redeemed'));
    out.className = 'staff-result show ' + (ok ? 'ok' : 'err');
    const label = { active: 'Valid, not used', redeemed: 'Already used', expired: 'Expired' }[d.status] || '';
    out.innerHTML = d.value
      ? `<strong>${esc(d.code)}</strong><span class="big">£${esc(d.value)}</span><p>${action === 'redeem' && res.ok ? 'Redeemed now. Take it off the bill.' : esc(label)}</p>
         ${d.recipient ? `<p>For ${esc(d.recipient)}</p>` : ''}<p class="small">Issued ${date(d.issuedAt)} · valid until ${date(d.expiresAt)}${d.redeemedAt ? ' · used ' + date(d.redeemedAt) : ''}</p>${d.error ? `<p><strong>${esc(d.error)}</strong></p>` : ''}`
      : `<p><strong>${esc(d.error || 'Something went wrong.')}</strong></p>`;
  } catch {
    out.className = 'staff-result show err'; out.textContent = 'No connection. Try again.';
  }
});
