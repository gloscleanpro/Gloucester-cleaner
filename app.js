/* Gloucester Deep Detailing — booking estimate + private submission to Apps Script. No tokens, no storage. */
/**
 * Formats numeric GBP amounts cleanly without unnecessary .00 decimals.
 * @param {number} amount
 * @returns {string}
 */
function formatPounds(amount) {
  const rounded = Math.round(amount * 100) / 100;
  return Number.isInteger(rounded) ? `£${rounded}` : `£${rounded.toFixed(2)}`;
}

/**
 * Multi-area re-silicone bundle discount percentage:
 * 1 area -> 0%, 2 areas -> 15%, 3 areas -> 25%, 4 areas -> 35%.
 * @param {number} count
 * @returns {number}
 */
function getSiliconeDiscountPercent(count) {
  if (count >= 4) return 35;
  if (count === 3) return 25;
  if (count === 2) return 15;
  return 0;
}

/**
 * Appliance bundle discount percentage: 10% off appliance subtotal when 3+ selected.
 * @param {number} count
 * @returns {number}
 */
function getApplianceDiscountPercent(count) {
  return count >= 3 ? 10 : 0;
}

/**
 * Toggles all four re-silicone areas on or off.
 */
function toggleSelectAllSilicone() {
  const boxes = Array.from(document.querySelectorAll('.silicone-check'));
  const allChecked = boxes.length > 0 && boxes.every((box) => box.checked);
  boxes.forEach((box) => {
    box.checked = !allChecked;
  });
  updateEstimatesAndUI();
}

/**
 * Clears all selected appliance checkboxes.
 */
function clearAllAppliances() {
  document.querySelectorAll('.appliance-check').forEach((box) => {
    box.checked = false;
  });
  updateEstimatesAndUI();
}

/**
 * Computes live subtotals, bundle discounts, savings, and grand total.
 */
function getSelectionState() {
  const checkedTier = document.querySelector('input[name="detailTier"]:checked');
  const tier = {
    label: checkedTier ? checkedTier.dataset.label : 'Standard Bathroom Deep Detailing',
    price: checkedTier ? Number(checkedTier.dataset.price) : 150,
  };

  const siliconeItems = Array.from(document.querySelectorAll('.silicone-check:checked')).map((box) => ({
    label: box.dataset.label,
    price: Number(box.dataset.price),
  }));

  const applianceItems = Array.from(document.querySelectorAll('.appliance-check:checked')).map((box) => ({
    label: box.dataset.label,
    price: Number(box.dataset.price),
  }));

  const siliconeSubtotal = siliconeItems.reduce((sum, item) => sum + item.price, 0);
  const siliconeDiscountPercent = getSiliconeDiscountPercent(siliconeItems.length);
  const siliconeDiscountAmount = Math.round(siliconeSubtotal * (siliconeDiscountPercent / 100) * 100) / 100;
  const siliconeNet = Math.round((siliconeSubtotal - siliconeDiscountAmount) * 100) / 100;

  const applianceSubtotal = applianceItems.reduce((sum, item) => sum + item.price, 0);
  const applianceDiscountPercent = getApplianceDiscountPercent(applianceItems.length);
  const applianceDiscountAmount = Math.round(applianceSubtotal * (applianceDiscountPercent / 100) * 100) / 100;
  const applianceNet = Math.round((applianceSubtotal - applianceDiscountAmount) * 100) / 100;

  const totalSaved = Math.round((siliconeDiscountAmount + applianceDiscountAmount) * 100) / 100;
  const total = Math.round((tier.price + siliconeNet + applianceNet) * 100) / 100;

  return {
    tier,
    siliconeItems,
    siliconeSubtotal,
    siliconeDiscountPercent,
    siliconeDiscountAmount,
    siliconeNet,
    applianceItems,
    applianceSubtotal,
    applianceDiscountPercent,
    applianceDiscountAmount,
    applianceNet,
    totalSaved,
    total,
  };
}

/**
 * Synchronizes card highlights, discount badges, live math breakdowns, sticky bar, and Page 2 summary.
 */
function updateEstimatesAndUI() {
  const state = getSelectionState();

  // Highlight selected radio tier card
  document.querySelectorAll('.tier-card').forEach((card) => {
    const input = card.querySelector('input[type="radio"]');
    const active = Boolean(input && input.checked);
    card.classList.toggle('border-brand-700', active);
    card.classList.toggle('bg-brand-50/40', active);
    card.classList.toggle('ring-1', active);
    card.classList.toggle('ring-brand-700', active);
    card.classList.toggle('border-stone-200', !active);
  });

  // Highlight checked silicone cards
  const allSiliconeBoxes = Array.from(document.querySelectorAll('.silicone-check'));
  document.querySelectorAll('.addon-card').forEach((card) => {
    const box = card.querySelector('input[type="checkbox"]');
    const active = Boolean(box && box.checked);
    card.classList.toggle('border-brand-700', active);
    card.classList.toggle('bg-brand-50/40', active);
    card.classList.toggle('border-stone-200', !active);
  });

  // Highlight checked appliance cards
  document.querySelectorAll('.appliance-card').forEach((card) => {
    const box = card.querySelector('input[type="checkbox"]');
    const active = Boolean(box && box.checked);
    card.classList.toggle('border-brand-700', active);
    card.classList.toggle('bg-brand-50/40', active);
    card.classList.toggle('border-stone-200', !active);
  });

  // Update Select All silicone toggle button
  const selectAllBtn = document.getElementById('selectAllBtn');
  const allSiliconeSelected = allSiliconeBoxes.length > 0 && allSiliconeBoxes.every((b) => b.checked);
  if (selectAllBtn) {
    selectAllBtn.textContent = allSiliconeSelected ? 'Clear All Areas' : 'Select All (Save 35%)';
  }

  // Highlight active silicone discount tier badge
  [1, 2, 3, 4].forEach((count) => {
    const badge = document.getElementById(`tierBadge${count}`);
    if (!badge) return;
    const active = state.siliconeItems.length === count;
    badge.classList.toggle('ring-2', active);
    badge.classList.toggle('ring-emerald-600', active);
    badge.classList.toggle('bg-emerald-50', active);
    badge.classList.toggle('bg-white/90', !active);
  });

  const activeDiscountPill = document.getElementById('activeDiscountPill');
  if (activeDiscountPill) {
    if (state.siliconeDiscountPercent > 0) {
      activeDiscountPill.textContent = `${state.siliconeDiscountPercent}% OFF Active`;
      activeDiscountPill.classList.remove('hidden');
    } else {
      activeDiscountPill.classList.add('hidden');
    }
  }

  // Live Re-Silicone Subtotal & Savings Card on Page 1
  const siliconeMathCard = document.getElementById('siliconeMathCard');
  if (state.siliconeItems.length > 0) {
    siliconeMathCard.classList.remove('hidden');
    document.getElementById('siliconeCountLabel').textContent = `${state.siliconeItems.length} area${state.siliconeItems.length > 1 ? 's' : ''}`;
    document.getElementById('siliconeOrigSubtotal').textContent = formatPounds(state.siliconeSubtotal);
    document.getElementById('siliconeNetTotal').textContent = formatPounds(state.siliconeNet);

    const discRow = document.getElementById('siliconeDiscountRow');
    if (state.siliconeDiscountPercent > 0) {
      discRow.classList.remove('hidden');
      discRow.classList.add('flex');
      document.getElementById('siliconeDiscPctLabel').textContent = `${state.siliconeDiscountPercent}%`;
      document.getElementById('siliconeSavedAmount').textContent = formatPounds(state.siliconeDiscountAmount);
    } else {
      discRow.classList.add('hidden');
      discRow.classList.remove('flex');
    }
  } else {
    siliconeMathCard.classList.add('hidden');
  }

  // Update Appliance clear button, banner, and math card
  const clearAppliancesBtn = document.getElementById('clearAppliancesBtn');
  if (clearAppliancesBtn) {
    clearAppliancesBtn.classList.toggle('hidden', state.applianceItems.length === 0);
  }

  const applianceBanner = document.getElementById('applianceDiscountBanner');
  const appliancePill = document.getElementById('applianceDiscountPill');
  const hasApplianceDiscount = state.applianceDiscountPercent > 0;
  if (applianceBanner) {
    applianceBanner.classList.toggle('ring-2', hasApplianceDiscount);
    applianceBanner.classList.toggle('ring-emerald-600', hasApplianceDiscount);
  }
  if (appliancePill) {
    appliancePill.classList.toggle('hidden', !hasApplianceDiscount);
  }

  const applianceMathCard = document.getElementById('applianceMathCard');
  if (state.applianceItems.length > 0) {
    applianceMathCard.classList.remove('hidden');
    document.getElementById('applianceCountLabel').textContent = `${state.applianceItems.length} appliance${state.applianceItems.length > 1 ? 's' : ''}`;
    document.getElementById('applianceOrigSubtotal').textContent = formatPounds(state.applianceSubtotal);
    document.getElementById('applianceNetTotal').textContent = formatPounds(state.applianceNet);

    const appDiscRow = document.getElementById('applianceDiscountRow');
    if (state.applianceDiscountPercent > 0) {
      appDiscRow.classList.remove('hidden');
      appDiscRow.classList.add('flex');
      document.getElementById('applianceSavedAmount').textContent = formatPounds(state.applianceDiscountAmount);
    } else {
      appDiscRow.classList.add('hidden');
      appDiscRow.classList.remove('flex');
    }
  } else {
    applianceMathCard.classList.add('hidden');
  }

  // Update Sticky Bottom Live Estimate Bar
  document.getElementById('stickyTotalPrice').textContent = formatPounds(state.total);
  const stickySavingsBadge = document.getElementById('stickySavingsBadge');
  if (state.totalSaved > 0) {
    stickySavingsBadge.textContent = `Save ${formatPounds(state.totalSaved)}`;
    stickySavingsBadge.classList.remove('hidden');
  } else {
    stickySavingsBadge.classList.add('hidden');
  }

  const addOnParts = [];
  if (state.siliconeItems.length > 0) addOnParts.push(`${state.siliconeItems.length} silicone`);
  if (state.applianceItems.length > 0) addOnParts.push(`${state.applianceItems.length} appliance${state.applianceItems.length > 1 ? 's' : ''}`);
  document.getElementById('stickyItemCount').textContent =
    addOnParts.length > 0 ? `+ ${addOnParts.join(', ')}` : 'Bathroom deep detail';

  document.getElementById('curingNote').classList.toggle('text-stone-800', state.siliconeItems.length > 0);

    // Update Page 2 Itemized Estimate Breakdown (rows are built with textContent only)
  const summaryList = document.getElementById('summaryList');
  summaryList.replaceChildren();
  const ROW_CLASS = 'flex items-center justify-between gap-4 text-xs text-stone-600';
  const DISC_CLASS = 'flex items-center justify-between gap-4 rounded-lg bg-emerald-50 px-2.5 py-1.5 text-xs font-bold text-emerald-800';
  const addRow = (className, left, right) => {
    const li = document.createElement('li');
    li.className = className;
    const l = document.createElement('span');
    l.textContent = left;
    const r = document.createElement('span');
    r.textContent = right;
    li.append(l, r);
    summaryList.appendChild(li);
  };

  addRow('flex items-center justify-between gap-4 font-bold text-stone-900', state.tier.label, formatPounds(state.tier.price));
  state.siliconeItems.forEach((item) => addRow(ROW_CLASS, `+ ${item.label}`, `+${formatPounds(item.price)}`));
  if (state.siliconeItems.length > 0 && state.siliconeDiscountPercent > 0) {
    addRow(DISC_CLASS, `Re-Silicone Bundle (${state.siliconeDiscountPercent}% OFF \u2022 net ${formatPounds(state.siliconeNet)})`, `-${formatPounds(state.siliconeDiscountAmount)}`);
  }
  state.applianceItems.forEach((item) => addRow(ROW_CLASS, `+ ${item.label}`, `+${formatPounds(item.price)}`));
  if (state.applianceItems.length > 0 && state.applianceDiscountPercent > 0) {
    addRow(DISC_CLASS, `3+ Appliances Bundle (10% OFF \u2022 net ${formatPounds(state.applianceNet)})`, `-${formatPounds(state.applianceDiscountAmount)}`);
  }

  document.getElementById('summaryTotal').textContent = formatPounds(state.total);
  const summarySavingsBadge = document.getElementById('summaryTotalSavingsBadge');
  if (state.totalSaved > 0) {
    summarySavingsBadge.textContent = `Total Saved: ${formatPounds(state.totalSaved)}`;
    summarySavingsBadge.classList.remove('hidden');
    summarySavingsBadge.classList.add('inline-block');
  } else {
    summarySavingsBadge.classList.add('hidden');
    summarySavingsBadge.classList.remove('inline-block');
  }
}

/**
 * Navigates between Page 1, Page 2, and the Confirmation Screen.
 * @param {number|string} target
 */
function goToStep(target) {
  hideBanner();
  const page1 = document.getElementById('page1');
  const page2 = document.getElementById('page2');
  const confirmScreen = document.getElementById('confirmationScreen');
  const stickyBar = document.getElementById('stickyEstimateBar');
  const tab1 = document.getElementById('stepTab1');
  const tab2 = document.getElementById('stepTab2');
  const badge1 = document.getElementById('stepBadge1');
  const badge2 = document.getElementById('stepBadge2');

  page1.classList.add('hidden');
  page2.classList.add('hidden');
  confirmScreen.classList.add('hidden');

  const onSecondStage = target === 2 || target === 'confirmation';

  tab1.className = !onSecondStage
    ? 'flex items-center justify-center gap-2 rounded-xl border border-brand-700 bg-brand-700 px-3 py-2.5 text-xs font-bold text-white transition sm:text-sm'
    : 'flex items-center justify-center gap-2 rounded-xl border border-stone-200 bg-stone-50 px-3 py-2.5 text-xs font-semibold text-stone-600 transition hover:bg-stone-100 sm:text-sm';

  badge1.className = !onSecondStage
    ? 'flex h-5 w-5 items-center justify-center rounded-full bg-white text-brand-700 text-[11px] font-extrabold'
    : 'flex h-5 w-5 items-center justify-center rounded-full bg-stone-200 text-stone-700 text-[11px] font-bold';

  tab2.className = onSecondStage
    ? 'flex items-center justify-center gap-2 rounded-xl border border-brand-700 bg-brand-700 px-3 py-2.5 text-xs font-bold text-white transition sm:text-sm'
    : 'flex items-center justify-center gap-2 rounded-xl border border-stone-200 bg-stone-50 px-3 py-2.5 text-xs font-semibold text-stone-600 transition hover:bg-stone-100 sm:text-sm';

  badge2.className = onSecondStage
    ? 'flex h-5 w-5 items-center justify-center rounded-full bg-white text-brand-700 text-[11px] font-extrabold'
    : 'flex h-5 w-5 items-center justify-center rounded-full bg-stone-200 text-stone-700 text-[11px] font-bold';

  if (target === 2) {
    updateEstimatesAndUI();
    page2.classList.remove('hidden');
    stickyBar.classList.add('hidden');
  } else if (target === 'confirmation') {
    confirmScreen.classList.remove('hidden');
    stickyBar.classList.add('hidden');
  } else {
    page1.classList.remove('hidden');
    stickyBar.classList.remove('hidden');
  }

  window.scrollTo({ top: 0, behavior: 'smooth' });
}

// =========================================================================
// CONFIGURATION — public values only. The admin email lives in the Apps Script, not here.
// =========================================================================
const APPS_SCRIPT_ENDPOINT = "https://script.google.com/macros/s/AKfycbxiraFP6hhgDY6RAgpKKUGAWhFQCLHTlHLYCGWXDkBL7L3mbNF3GRR6l3htyZ70ugz_/exec";

const PHONE_RE = /^[0-9+() -]{10,16}$/;
const POSTCODE_RE = /^GL\d{1,2} \d[A-Z]{2}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const LONG_DIGITS_RE = /(?:\d[ -]?){13,19}/;

/** Reads and normalises every form value. */
function collectFormValues() {
  const val = (id) => document.getElementById(id).value.trim();
  const rawPostcode = val('postcode').toUpperCase().replace(/\s+/g, '');
  return {
    fullName: val('fullName'),
    phone: val('phoneNumber'),
    postcode: rawPostcode.length > 3 ? `${rawPostcode.slice(0, -3)} ${rawPostcode.slice(-3)}` : rawPostcode,
    email: val('customerEmail'),
    preferredTime: val('preferredTime'),
    notes: val('notes'),
  };
}

/**
 * JS validation (second layer after the HTML attributes).
 * @returns {{id: string, message: string}[]}
 */
function validateBooking(v) {
  const errors = [];
  const add = (id, message) => errors.push({ id, message });

  if (v.fullName.length < 2) add('fullName', 'Please enter your full name.');
  const phoneDigits = v.phone.replace(/\D/g, '');
  if (!PHONE_RE.test(v.phone) || phoneDigits.length < 10 || phoneDigits.length > 13) {
    add('phoneNumber', 'Please enter a valid phone number (10–13 digits).');
  }
  if (!POSTCODE_RE.test(v.postcode)) add('postcode', 'Please enter a full GL postcode, e.g. GL1 2AB.');
  if (v.email && !EMAIL_RE.test(v.email)) add('customerEmail', 'Please enter a valid email address or leave it blank.');
  if (v.preferredTime.length < 3) add('preferredTime', 'Please enter your preferred date and time window.');
  if ([v.fullName, v.preferredTime, v.notes].some((text) => LONG_DIGITS_RE.test(text))) {
    add('notes', 'Please remove card, bank or other long number sequences. Do not enter sensitive data.');
  }
  return errors;
}

/**
 * Builds the booking summary (plain text).
 * Prices are estimates only.
 */
function buildSummaryText(state, v) {
  const list = (items) => items.map((i) => `${i.label} (+${formatPounds(i.price)})`).join(', ');
  const lines = [
    'GLOUCESTER DEEP DETAILING — BOOKING REQUEST (PROPOSAL ONLY)',
    'Prices are estimates. The final price and appointment are confirmed after the business reviews this request.',
    '',
    'SERVICES',
    `- Bathroom Deep Detailing: ${state.tier.label} (${formatPounds(state.tier.price)})`,
  ];

  if (state.siliconeItems.length > 0) {
    lines.push(`- Re-Silicone (${state.siliconeItems.length} area${state.siliconeItems.length > 1 ? 's' : ''}): ${list(state.siliconeItems)}`);
    if (state.siliconeDiscountPercent > 0) {
      lines.push(`  Subtotal ${formatPounds(state.siliconeSubtotal)}, bundle discount ${state.siliconeDiscountPercent}% (-${formatPounds(state.siliconeDiscountAmount)}), net ${formatPounds(state.siliconeNet)}`);
    }
  } else {
    lines.push('- Re-Silicone: None');
  }

  if (state.applianceItems.length > 0) {
    lines.push(`- Appliances (${state.applianceItems.length}): ${list(state.applianceItems)}`);
    if (state.applianceDiscountPercent > 0) {
      lines.push(`  Subtotal ${formatPounds(state.applianceSubtotal)}, bundle discount 10% (-${formatPounds(state.applianceDiscountAmount)}), net ${formatPounds(state.applianceNet)}`);
    }
  } else {
    lines.push('- Appliances: None');
  }

  if (state.totalSaved > 0) lines.push(`- Total bundle savings: ${formatPounds(state.totalSaved)}`);
  lines.push(`- Estimated total: ${formatPounds(state.total)} (estimate only, standard condition)`);
  lines.push('', 'CUSTOMER DETAILS');
  lines.push(`- Name: ${v.fullName}`);
  lines.push(`- Phone: ${v.phone}`);
  lines.push(`- Gloucester postcode: ${v.postcode}`);
  if (v.email) lines.push(`- Email: ${v.email}`);
  lines.push(`- Preferred date / time: ${v.preferredTime}`);
  if (v.notes) lines.push(`- Condition notes: ${v.notes}`);
  return lines.join('\n');
}

/** Builds the private JSON payload for the Apps Script (price fields are estimates only). */
function buildPayload(state, v) {
  const list = (items) => items.map((i) => `${i.label} (+${formatPounds(i.price)})`).join(', ') || 'None';
  return {
    full_name: v.fullName,
    phone: v.phone,
    gloucester_postcode: v.postcode,
    customer_email: v.email,
    preferred_date_time: v.preferredTime,
    notes: v.notes,
    bathroom_tier: state.tier.label,
    bathroom_price: formatPounds(state.tier.price),
    resilicone_areas: list(state.siliconeItems),
    appliances: list(state.applianceItems),
    estimated_total: formatPounds(state.total),
    total_savings: formatPounds(state.totalSaved),
    website: document.getElementById('website').value.trim(),
  };
}

/** Validates, then sends the request privately to the Apps Script, which emails the business. */
async function handleBookingSubmit(event) {
  event.preventDefault();
  hideBanner();
  const form = document.getElementById('bookingForm');
  if (!form.checkValidity()) {
    form.reportValidity();
    return;
  }

  const values = collectFormValues();
  const errors = validateBooking(values);
  if (errors.length > 0) {
    showBanner(errors[0].message, 'warning');
    const field = document.getElementById(errors[0].id);
    if (field) field.focus();
    window.scrollTo({ top: 0, behavior: 'smooth' });
    return;
  }

  updateEstimatesAndUI();
  const state = getSelectionState();
  const submitBtn = document.getElementById('submitBtn');
  const label = submitBtn.querySelector('span');
  const originalText = label ? label.textContent : '';
  submitBtn.disabled = true;
  if (label) label.textContent = 'Sending...';

  try {
    const response = await fetch(APPS_SCRIPT_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(buildPayload(state, values)),
      redirect: 'manual',
    });
    // Apps Script normally answers a successful POST with a cross-origin 302 (opaque redirect).
    if (response.type !== 'opaqueredirect') {
      const result = await response.json();
      if (!response.ok || !result.ok) throw new Error('Booking submission failed');
    }
    showConfirmation(buildSummaryText(state, values), Boolean(values.email));
  } catch (error) {
    showBanner('We could not submit your booking request. Please check your connection and try again.', 'warning');
  } finally {
    submitBtn.disabled = false;
    if (label) label.textContent = originalText;
  }
}

/** Shows the success screen. */
function showConfirmation(summaryText, hasEmail) {
  document.getElementById('finalSummaryBox').textContent = summaryText;
  document.getElementById('emailNote').classList.toggle('hidden', !hasEmail);
  goToStep('confirmation');
}

/**
 * Copies summary text to clipboard using document.execCommand('copy').
 */
function copySummaryToClipboard() {
  const text = document.getElementById('finalSummaryBox').textContent || '';
  if (!text) return;

  try {
    const tempArea = document.createElement('textarea');
    tempArea.value = text;
    tempArea.setAttribute('readonly', '');
    tempArea.style.position = 'fixed';
    tempArea.style.left = '-9999px';
    document.body.appendChild(tempArea);
    tempArea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(tempArea);

    showBanner(
      ok ? 'Booking summary copied to clipboard.' : 'Select and copy the summary text above.',
      ok ? 'success' : 'info'
    );
  } catch (err) {
    showBanner('Select and copy the summary text above.', 'info');
  }
}

/**
 * Resets all selections and returns to Page 1.
 */
function startNewRequest() {
  document.getElementById('bookingForm').reset();
  document.getElementById('finalSummaryBox').textContent = '';
  const defaultTier = document.querySelector('input[name="detailTier"]');
  if (defaultTier) defaultTier.checked = true;
  document.querySelectorAll('.silicone-check, .appliance-check').forEach((box) => {
    box.checked = false;
  });
  updateEstimatesAndUI();
  goToStep(1);
}

/**
 * Shows an inline status notification banner.
 * @param {string} message
 * @param {'success'|'info'|'warning'} type
 */
function showBanner(message, type) {
  const banner = document.getElementById('statusBanner');
  const palette = {
    success: 'border-emerald-300 bg-emerald-50 text-emerald-900',
    info: 'border-amber-300 bg-amber-50 text-amber-950',
    warning: 'border-rose-300 bg-rose-50 text-rose-900',
  };
  banner.className = `mb-4 rounded-2xl border p-4 text-xs sm:text-sm leading-relaxed ${palette[type] || palette.info}`;
  banner.textContent = message;
  banner.classList.remove('hidden');
}

function hideBanner() {
  const banner = document.getElementById('statusBanner');
  banner.classList.add('hidden');
  banner.textContent = '';
}

// Bind listeners on load (no inline handlers, so a strict CSP can be used)
document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('input[name="detailTier"], .silicone-check, .appliance-check').forEach((input) => {
    input.addEventListener('change', updateEstimatesAndUI);
  });
  document.querySelectorAll('[data-goto]').forEach((el) => {
    el.addEventListener('click', () => goToStep(Number(el.dataset.goto)));
  });
  const actions = {
    'toggle-silicone': toggleSelectAllSilicone,
    'clear-appliances': clearAllAppliances,
    'copy-summary': copySummaryToClipboard,
    'new-request': startNewRequest,
  };
  document.querySelectorAll('[data-action]').forEach((el) => {
    const handler = actions[el.dataset.action];
    if (handler) el.addEventListener('click', handler);
  });
  document.getElementById('bookingForm').addEventListener('submit', handleBookingSubmit);
  updateEstimatesAndUI();
  goToStep(1);
});
