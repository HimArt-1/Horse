(function () {
  'use strict';
  const $ = selector => document.querySelector(selector);
  const loginView = $('#loginView');
  const dashboardView = $('#dashboardView');
  const loginForm = $('#loginForm');
  const loginMessage = $('#loginMessage');
  const dashboardContent = $('#dashboardContent');
  const dashboardError = $('#dashboardError');
  let days = 7;
  let latestData = null;

  const labels = {
    '/': 'صفحة الهبوط', '/landing.html': 'صفحة الهبوط', '/index.html': 'صفحة الهبوط',
    '/showcase.html': 'ملف الرعاية', mobile: 'جوال', tablet: 'جهاز لوحي', desktop: 'كمبيوتر',
    page_view: 'زيارة صفحة', race_start: 'بدء السباق', race_complete: 'إكمال السباق',
    sponsorship_open: 'فتح ملف الرعاية', contact_whatsapp: 'واتساب', contact_phone: 'اتصال',
    contact_email: 'بريد إلكتروني', cta_click: 'دعوة إجراء',
    '—': 'غير متاح'
  };
  const label = value => labels[value] || value;
  const number = value => new Intl.NumberFormat('ar-SA').format(value || 0);
  const time = value => new Intl.DateTimeFormat('ar-SA', { hour: '2-digit', minute: '2-digit', day: 'numeric', month: 'short' }).format(new Date(value));

  async function request(url, options) {
    const response = await fetch(url, { credentials: 'same-origin', ...options });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw Object.assign(new Error(data.message || data.error || 'حدث خطأ غير متوقع.'), { status: response.status, data });
    return data;
  }

  function showLogin(message = '') {
    dashboardView.hidden = true;
    clearBookings();
    loginView.hidden = false;
    loginMessage.textContent = message;
    setTimeout(() => $('#password').focus(), 50);
  }

  function showDashboard() {
    loginView.hidden = true;
    dashboardView.hidden = false;
    loadBookings();
    loadSummary();
  }

  function changeText(selector, value) { $(selector).textContent = value; }
  function changeLabel(selector, value) {
    const el = $(selector);
    const sign = value > 0 ? '+' : '';
    el.textContent = value ? `${sign}${number(value)}٪ مقارنة بالفترة السابقة` : 'مستقر مقارنة بالفترة السابقة';
    el.style.color = value >= 0 ? 'var(--good)' : 'var(--danger)';
  }

  function renderChart(rows) {
    const host = $('#trafficChart');
    host.replaceChildren();
    if (!rows.length) return;
    const width = 900, height = 270, padX = 24, padY = 24;
    const max = Math.max(1, ...rows.flatMap(row => [row.visits, row.visitors]));
    const pointFor = (row, index, field) => ({
      x: padX + index * ((width - padX * 2) / Math.max(1, rows.length - 1)),
      y: height - padY - (row[field] / max) * (height - padY * 2), row
    });
    const visitPoints = rows.map((row, index) => pointFor(row, index, 'visits'));
    const visitorPoints = rows.map((row, index) => pointFor(row, index, 'visitors'));
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', `0 0 ${width} ${height}`);
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', 'حركة مشاهدات الصفحات والزوار يوميًا');
    const defs = document.createElementNS(ns, 'defs');
    const gradient = document.createElementNS(ns, 'linearGradient');
    gradient.id = 'areaFill'; gradient.setAttribute('x1', '0'); gradient.setAttribute('y1', '0'); gradient.setAttribute('x2', '0'); gradient.setAttribute('y2', '1');
    for (const [offset, opacity] of [['0%', '.28'], ['100%', '0']]) { const stop = document.createElementNS(ns, 'stop'); stop.setAttribute('offset', offset); stop.setAttribute('stop-color', '#c5a55f'); stop.setAttribute('stop-opacity', opacity); gradient.append(stop); }
    defs.append(gradient); svg.append(defs);
    for (let i = 0; i < 4; i++) {
      const line = document.createElementNS(ns, 'line'); const y = padY + i * ((height - padY * 2) / 3);
      line.setAttribute('x1', padX); line.setAttribute('x2', width - padX); line.setAttribute('y1', y); line.setAttribute('y2', y); line.setAttribute('class', 'chart-grid'); svg.append(line);
      const tick = document.createElementNS(ns, 'text'); tick.setAttribute('x', 2); tick.setAttribute('y', y + 3); tick.setAttribute('class', 'chart-value'); tick.textContent = Math.round(max - i * (max / 3)); svg.append(tick);
    }
    const visitPath = visitPoints.map((p, i) => `${i ? 'L' : 'M'}${p.x},${p.y}`).join(' ');
    const visitorPath = visitorPoints.map((p, i) => `${i ? 'L' : 'M'}${p.x},${p.y}`).join(' ');
    const area = document.createElementNS(ns, 'path'); area.setAttribute('d', `${visitPath} L${visitPoints.at(-1).x},${height - padY} L${visitPoints[0].x},${height - padY} Z`); area.setAttribute('class', 'chart-area'); svg.append(area);
    const line = document.createElementNS(ns, 'path'); line.setAttribute('d', visitPath); line.setAttribute('class', 'chart-line'); svg.append(line);
    const visitorLine = document.createElementNS(ns, 'path'); visitorLine.setAttribute('d', visitorPath); visitorLine.setAttribute('class', 'visitor-chart-line'); svg.append(visitorLine);
    const step = Math.max(1, Math.ceil(rows.length / 7));
    visitPoints.forEach((point, index) => {
      const dot = document.createElementNS(ns, 'circle'); dot.setAttribute('cx', point.x); dot.setAttribute('cy', point.y); dot.setAttribute('r', rows.length > 31 ? 1.8 : 3); dot.setAttribute('class', 'chart-dot');
      const title = document.createElementNS(ns, 'title'); title.textContent = `${point.row.date}: ${point.row.visits} مشاهدة، ${point.row.visitors} زائر`; dot.append(title); svg.append(dot);
      const visitorDot = document.createElementNS(ns, 'circle'); visitorDot.setAttribute('cx', visitorPoints[index].x); visitorDot.setAttribute('cy', visitorPoints[index].y); visitorDot.setAttribute('r', rows.length > 31 ? 1.5 : 2.5); visitorDot.setAttribute('class', 'visitor-dot'); svg.append(visitorDot);
      if (index % step === 0 || index === rows.length - 1) { const text = document.createElementNS(ns, 'text'); text.setAttribute('x', point.x); text.setAttribute('y', height - 5); text.setAttribute('text-anchor', 'middle'); text.setAttribute('class', 'chart-label'); text.textContent = point.row.date.slice(5); svg.append(text); }
    });
    host.append(svg);
  }

  function renderRanks(selector, rows) {
    const host = $(selector); host.replaceChildren();
    if (!rows.length) { const row = document.createElement('div'); const text = document.createElement('span'); text.textContent = 'لا توجد بيانات بعد'; row.append(text); host.append(row); return; }
    rows.forEach(item => { const row = document.createElement('div'); const name = document.createElement('span'); const count = document.createElement('b'); name.textContent = label(item.name); name.title = label(item.name); count.textContent = number(item.count); row.append(name, count); host.append(row); });
  }

  function renderDevices(rows, visits) {
    const host = $('#deviceList'); host.replaceChildren();
    const mobile = rows.find(row => row.name === 'mobile')?.count || 0;
    const share = visits ? Math.round((mobile / visits) * 100) : 0;
    changeText('#mobileShare', `${number(share)}٪`);
    $('#deviceRing').style.background = `conic-gradient(var(--gold) ${share * 3.6}deg,#2c2a22 0deg)`;
    renderRanks('#deviceList', rows);
  }

  function renderFunnel(rows) {
    const host = $('#funnelList'); host.replaceChildren();
    rows.forEach((item, index) => {
      const article = document.createElement('article'); article.className = 'funnel-step'; article.style.setProperty('--fill', `${Math.min(100, item.rate)}%`);
      const marker = document.createElement('span'); marker.className = 'step-index'; marker.textContent = String(index + 1).padStart(2, '0');
      const title = document.createElement('h3'); title.textContent = item.label;
      const value = document.createElement('strong'); value.textContent = number(item.sessions);
      const note = document.createElement('small'); note.textContent = index ? `${number(item.rate)}٪ من جلسات الزيارة` : 'إجمالي الجلسات المسجلة';
      article.append(marker, title, value, note); host.append(article);
    });
  }

  function renderRecent(rows) {
    const filter = $('#eventFilter').value;
    const query = $('#activitySearch').value.trim().toLowerCase();
    const contacts = new Set(['contact_phone', 'contact_whatsapp', 'contact_email']);
    const filtered = rows.filter(item => {
      const matchesType = filter === 'all' || item.type === filter || (filter === 'contact' && contacts.has(item.type));
      const haystack = [item.visitor, label(item.type), label(item.path), label(item.source), label(item.device), label(item.country)].join(' ').toLowerCase();
      return matchesType && (!query || haystack.includes(query));
    });
    const body = $('#recentTable'); body.replaceChildren();
    const empty = $('#emptyState'); const table = $('.table-scroll');
    empty.hidden = filtered.length > 0; table.hidden = filtered.length === 0;
    filtered.forEach(item => {
      const row = document.createElement('tr');
      [item.visitor, label(item.type), label(item.path), label(item.source), label(item.device), label(item.country), time(item.ts)].forEach(value => { const cell = document.createElement('td'); cell.textContent = value; row.append(cell); });
      body.append(row);
    });
  }

  function render(data) {
    latestData = data;
    changeText('#metricVisits', number(data.metrics.visits));
    changeText('#metricVisitors', number(data.metrics.visitors));
    changeText('#metricSessions', number(data.metrics.sessions));
    changeText('#metricDepth', String(data.metrics.pagesPerSession).replace('.', '٫'));
    changeText('#metricRaceComplete', number(data.race.completingSessions));
    changeText('#metricEngagement', `${number(data.metrics.engagementRate)}٪`);
    changeText('#metricContacts', number(data.contacts.sessions));
    changeText('#activeNow', number(data.metrics.activeNow));
    changeText('#todayVisits', number(data.metrics.todayVisits));
    changeText('#todayVisitors', number(data.metrics.todayVisitors));
    changeText('#returnRate', `${number(data.metrics.returnRate)}٪`);
    changeText('#returningVisitors', `${number(data.metrics.returningVisitors)} زائر عائد`);
    changeText('#raceCompletionNote', `${number(data.race.completionRate)}٪ من جلسات بدء السباق`);
    changeText('#contactRateNote', `${number(data.contacts.conversionRate)}٪ من إجمالي الجلسات`);
    changeLabel('#changeVisits', data.metrics.visitChange);
    changeLabel('#changeVisitors', data.metrics.visitorChange);
    changeText('#updatedAt', `آخر تحديث ${time(data.generatedAt)}`);
    changeText('#eventRaceStart', number(data.events.race_start));
    changeText('#eventRaceComplete', number(data.events.race_complete));
    changeText('#raceStartingSessions', number(data.race.startingSessions));
    changeText('#completionRate', `${number(data.race.completionRate)}٪`);
    $('#completionRing').style.background = `conic-gradient(var(--gold) ${data.race.completionRate * 3.6}deg,#2c2a22 0deg)`;
    changeText('#eventSponsorship', number(data.events.sponsorship_open));
    changeText('#eventWhatsapp', number(data.events.contact_whatsapp));
    changeText('#eventPhone', number(data.events.contact_phone));
    changeText('#eventEmail', number(data.events.contact_email));
    changeText('#eventCta', number(data.events.cta_click));
    renderChart(data.daily); renderDevices(data.devices, data.metrics.visits);
    renderFunnel(data.funnel);
    renderRanks('#pagesList', data.pages); renderRanks('#sourcesList', data.sources); renderRanks('#campaignsList', data.campaigns); renderRanks('#countriesList', data.countries); renderRecent(data.recent);
  }

  const changeDialog = $('#changeBooking');
  const bookingMessage = $('#bookingMessage');
  let lastInventory = '', revision = 0, saving = false;

  function clearBookings() {
    revision++;
    changeDialog.close();
    lastInventory = '';
    for (const id of ['#inventory','#activeBookings','#pastBookings','#bookingCount','#bookingMessage','#changeNote']) $(id).replaceChildren();
    $('#bookingHistory').hidden = true;
    $('#bookingHistory').open = false;
    $('#saveChange').onclick = null;
    $('#changeTitle').textContent = '';
  }

  function confirmChange(booth, row) {
    const action = row ? 'release' : 'reserve';
    changeText('#changeTitle', (row ? 'إعادة إتاحة البوث ' : 'حجز البوث ') + booth + '؟');
    changeText('#changeNote', row
      ? 'سينتقل الحجز إلى السجل وسيتمكن الزوّار من حجز هذا البوث مجددًا.'
      : 'سيظهر البوث للزوّار بصفة محجوز حتى تعيد إتاحته من اللوحة.');
    $('#saveChange').onclick = async () => {
      if (saving) return;
      saving = true;
      revision++;
      changeDialog.close();
      bookingMessage.textContent = 'جارٍ الحفظ…';
      try {
        await request('/api/admin/bookings', {
          method:'POST', headers:{'Content-Type':'application/json'},
          body:JSON.stringify({ action, booth, id:row?.id }), signal:AbortSignal.timeout(12000)
        });
        bookingMessage.textContent = row ? 'أصبح البوث '+booth+' متاحًا.' : 'تم حجز البوث '+booth+'.';
      } catch (error) {
        if (error.status === 401) return showLogin('انتهت الجلسة. سجّل الدخول مجددًا.');
        bookingMessage.textContent = error.status === 409 ? 'تغيّرت حالة البوث. راجع آخر تحديث.' : 'تعذّر تأكيد التغيير. تحقّق من حالة البوث.';
      } finally {
        saving = false;
        loadBookings();
      }
    };
    changeDialog.showModal();
  }
  $('#cancelChange').onclick = () => changeDialog.close();

  function makeNode(tag, text) {
    const element = document.createElement(tag);
    element.textContent = text;
    return element;
  }
  function renderBookings({ booths, bookings }) {
    const active = bookings.filter(row => !row.released).sort((a,b) => b.created-a.created);
    const past = bookings.filter(row => row.released).slice(0,30);
    changeText('#bookingCount', number(active.length)+' محجوز · '+number(booths.length-active.length)+' متاح');
    const inventory = $('#inventory');
    inventory.replaceChildren();
    for (const booth of booths) {
      const row = active.find(item => item.booth === booth);
      const button = makeNode('button','');
      button.type = 'button';
      button.append(makeNode('b',booth),makeNode('span',row?'محجوز':'متاح'));
      button.classList.toggle('taken',Boolean(row));
      button.title = row?'إعادة إتاحة البوث':'حجز يدوي';
      button.setAttribute('aria-label',booth+(row?' محجوز · إعادة الإتاحة':' متاح · حجز يدوي'));
      button.onclick = () => confirmChange(booth,row);
      inventory.append(button);
    }
    $('#activeBookings').replaceChildren();
    $('#pastBookings').replaceChildren();
    $('#bookingHistory').hidden = !past.length;
    if (!active.length) $('#activeBookings').append(makeNode('p','لا توجد حجوزات نشطة. اختر بوثًا متاحًا لحجزه يدويًا.'));
    for (const row of [...active,...past]) {
      const item = document.createElement('article');
      item.className = 'reservation-row';
      const who = document.createElement('div');
      who.append(makeNode('bdi',row.name || 'حجز يدوي'), makeNode('small', (row.released?'أُتيح مجددًا · ':'وقت الحجز · ')+time(Number(row.released || row.created))));
      item.append(makeNode('strong',row.booth),who);
      if (row.phone) {
        const phone = makeNode('a','+'+row.phone);
        phone.href = 'tel:+'+row.phone;
        phone.dir = 'ltr';
        item.append(phone);
        const link = makeNode('a','واتساب ↗');
        link.href = 'https://wa.me/'+row.phone+'?text='+encodeURIComponent('السلام عليكم، نتواصل معكم بخصوص حجز البوث '+row.booth+' في سمر الميدان.');
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        link.className = 'contact-tenant';
        item.append(link);
      }
      if (!row.released) {
        const release = makeNode('button','إعادة الإتاحة');
        release.onclick = () => confirmChange(row.booth,row);
        item.append(release);
      }
      $(row.released?'#pastBookings':'#activeBookings').append(item);
    }
  }

  async function loadBookings() {
    if (dashboardView.hidden || saving) return;
    const version = ++revision;
    try {
      const data = await request('/api/admin/bookings', {cache:'no-store', signal:AbortSignal.timeout(10000)});
      if (version !== revision || dashboardView.hidden) return;
      const signature = JSON.stringify(data);
      if (lastInventory !== signature) renderBookings(data);
      lastInventory = signature;
    } catch (error) {
      if (version !== revision) return;
      if (error.status === 401) return showLogin('انتهت الجلسة. سجّل الدخول مجددًا.');
      lastInventory = '';
      changeText('#bookingCount','تعذّر تحديث الحجوزات. اضغط زر التحديث لإعادة المحاولة.');
    }
  }
  setInterval(() => { if (!document.hidden) loadBookings(); }, 15000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) loadBookings(); });
  $('#refreshButton').addEventListener('click',loadBookings);

  function csvCell(value) { return `"${String(value ?? '').replaceAll('"', '""')}"`; }
  function exportCsv() {
    if (!latestData) return;
    const rows = [
      ['المؤشر', 'القيمة'],
      ['الفترة بالأيام', latestData.range],
      ['الزوار', latestData.metrics.visitors],
      ['مشاهدات الصفحات', latestData.metrics.visits],
      ['الجلسات', latestData.metrics.sessions],
      ['معدل التفاعل', `${latestData.metrics.engagementRate}%`],
      ['جلسات إكمال السباق', latestData.race.completingSessions],
      ['معدل إكمال السباق', `${latestData.race.completionRate}%`],
      ['جلسات التواصل', latestData.contacts.sessions],
      [],
      ['الوقت', 'الزائر', 'النشاط', 'الصفحة', 'المصدر', 'الجهاز', 'الدولة'],
      ...latestData.recent.map(item => [new Date(item.ts).toISOString(), item.visitor, label(item.type), label(item.path), label(item.source), label(item.device), label(item.country)])
    ];
    const blob = new Blob([`\uFEFF${rows.map(row => row.map(csvCell).join(',')).join('\n')}`], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob); const link = document.createElement('a'); link.href = url; link.download = `analytics-${days}-days.csv`; link.click(); URL.revokeObjectURL(url);
  }

  async function loadSummary() {
    dashboardContent.dataset.state = 'loading'; dashboardError.hidden = true;
    try { render(await request(`/api/admin/summary?days=${days}`)); dashboardContent.dataset.state = 'ready'; }
    catch (error) {
      if (error.status === 401) return showLogin('انتهت الجلسة. سجّل الدخول مجددًا.');
      dashboardContent.dataset.state = 'ready'; dashboardError.hidden = false; dashboardError.querySelector('span').textContent = error.message;
    }
  }

  loginForm.addEventListener('submit', async event => {
    event.preventDefault(); loginMessage.textContent = '';
    const submit = loginForm.querySelector('[type=submit]'); submit.disabled = true;
    try {
      await request('/api/admin/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password: $('#password').value }) });
      $('#password').value = ''; showDashboard();
    } catch (error) { loginMessage.textContent = error.message; }
    finally { submit.disabled = false; }
  });

  $('#togglePassword').addEventListener('click', () => {
    const field = $('#password'); const showing = field.type === 'text'; field.type = showing ? 'password' : 'text';
    $('#togglePassword').setAttribute('aria-label', showing ? 'إظهار رمز الدخول' : 'إخفاء رمز الدخول');
  });
  $('#logoutButton').addEventListener('click', async () => { await request('/api/admin/logout', { method: 'POST' }).catch(() => {}); showLogin(); });
  $('#refreshButton').addEventListener('click', loadSummary);
  $('#exportButton').addEventListener('click', exportCsv);
  $('#printButton').addEventListener('click', () => window.print());
  $('#eventFilter').addEventListener('change', () => latestData && renderRecent(latestData.recent));
  $('#activitySearch').addEventListener('input', () => latestData && renderRecent(latestData.recent));
  dashboardError.querySelector('button').addEventListener('click', loadSummary);
  document.querySelectorAll('[data-days]').forEach(button => button.addEventListener('click', () => {
    days = Number(button.dataset.days); document.querySelectorAll('[data-days]').forEach(item => item.setAttribute('aria-pressed', String(item === button))); loadSummary();
  }));
  setInterval(() => { if (!document.hidden && !dashboardView.hidden) loadSummary(); }, 60000);

  request('/api/admin/session').then(data => data.authenticated ? showDashboard() : showLogin(data.configured ? '' : 'يلزم إعداد ADMIN_PASSWORD على الخادم أولًا.')).catch(() => showLogin('تعذّر الاتصال بالخادم.'));
})();
