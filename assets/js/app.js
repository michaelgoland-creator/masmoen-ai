const STORAGE_KEY = 'kedai_masmoen_data_v1';
    const MOTION_KEY = 'kedai_masmoen_reduce_motion';

    const EMOJI_OPTIONS = ['☕','🧊','🍊','🍫','🫖','💧','🍵','🥤','🍛','🍜','🍟','🍌','🍞','🥟','🍔','🍗','🍚','🍰','🧁','🥚','🥗','🍢','🧋','🍋'];

    // Menu dan stok awal diselaraskan dengan dashboard MasMoen
    const DEFAULT_MENUS = [
      { id: 'm1', name: 'Es Goody Freze Cake N Cookies', category: 'Umum', emoji: '🧊', cost: 3428, price: 6000, stock: 5 },
      { id: 'm2', name: 'Es Goody Freze Mocafrio', category: 'Umum', emoji: '🧊', cost: 3428, price: 6000, stock: 15 },
      { id: 'm3', name: 'Es Teh', category: 'Teh', emoji: '🍵', cost: 1492, price: 3000, stock: 25 },
      { id: 'm4', name: 'Es Goody Freze Huzlenut', category: 'Umum', emoji: '🧊', cost: 3428, price: 6000, stock: 5 },
    ];

    let appState = {
      menus: [],
      transactions: [],
      expenses: [],
      lastAction: null,
    };

    let currentKasirMode = 'cart'; // 'cart' | 'instant'
    let currentCategory = 'all';
    let cart = []; // [{ menuId, name, emoji, cost, price, qty }]
    let confirmCallback = null;

    // Menyimpan nilai sebelumnya untuk animasi count-up
    let displayedStats = { gross: 0, cost: 0, net: 0, customers: 0 };

    // ==================== UTILITAS ====================
    function getTodayISO() {
      const now = new Date();
      const y = now.getFullYear();
      const m = String(now.getMonth() + 1).padStart(2, '0');
      const d = String(now.getDate()).padStart(2, '0');
      return `${y}-${m}-${d}`;
    }

    function formatDateIndo(isoDate) {
      const [y, m, d] = isoDate.split('-').map(Number);
      const dt = new Date(y, m - 1, d);
      return dt.toLocaleDateString('id-ID', {
        weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'
      });
    }

    function formatShortDate(isoDate) {
      const [y, m, d] = isoDate.split('-').map(Number);
      const dt = new Date(y, m - 1, d);
      return dt.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' });
    }

    function formatTimeNow() {
      return new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
    }

    function formatRp(num) {
      const n = Math.round(Number(num) || 0);
      const abs = Math.abs(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
      return n < 0 ? `-Rp ${abs}` : `Rp ${abs}`;
    }

    function generateId(prefix = 'id') {
      return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    }

    function escapeHtml(str) {
      return String(str || '').replace(/[&<>"']/g, s => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
      }[s]));
    }

    // ==================== PENYIMPANAN LOCALSTORAGE ====================
    function loadState() {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          appState.menus = Array.isArray(parsed.menus) && parsed.menus.length
            ? parsed.menus.map((m, i) => ({ ...m, stock: Number.isFinite(Number(m.stock)) ? Number(m.stock) : 0 }))
            : [...DEFAULT_MENUS];
          DEFAULT_MENUS.forEach(defaultMenu => {
            if (!appState.menus.some(menu => menu.id === defaultMenu.id)) {
              appState.menus.push({ ...defaultMenu });
            }
          });
          appState.transactions = Array.isArray(parsed.transactions) ? parsed.transactions : [];
          appState.expenses = Array.isArray(parsed.expenses) ? parsed.expenses : [];
          appState.lastAction = parsed.lastAction || null;
        } else {
          appState.menus = [...DEFAULT_MENUS];
          appState.transactions = [];
          appState.expenses = [];
          saveState();
        }
      } catch (e) {
        appState.menus = [...DEFAULT_MENUS];
      }
    }

    function saveState() {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(appState));
      } catch (e) {
        showToast('Gagal menyimpan data ke browser.', 'error');
      }
    }

    // ==================== TOAST & KONFIRMASI ====================
    function showToast(msg, type = 'success') {
      const container = document.getElementById('toastContainer');
      const el = document.createElement('div');
      const colors = {
        success: 'bg-emerald-600 text-white border-emerald-700',
        error: 'bg-red-600 text-white border-red-700',
        info: 'bg-coffee text-white border-stone-800',
      };
      el.className = `pointer-events-auto px-4 py-2.5 rounded-xl border shadow-lg text-xs sm:text-sm font-bold tab-panel ${colors[type] || colors.info}`;
      el.textContent = msg;
      container.appendChild(el);
      setTimeout(() => {
        el.style.opacity = '0';
        el.style.transition = 'opacity 0.3s ease';
        setTimeout(() => el.remove(), 320);
      }, 2500);
    }

    function openConfirmModal(title, text, callback) {
      document.getElementById('confirmModalTitle').textContent = title;
      document.getElementById('confirmModalText').textContent = text;
      confirmCallback = callback;
      const modal = document.getElementById('confirmModal');
      modal.classList.remove('hidden');
      modal.classList.add('flex');
    }

    function closeConfirmModal(confirmed) {
      const modal = document.getElementById('confirmModal');
      modal.classList.add('hidden');
      modal.classList.remove('flex');
      const cb = confirmCallback;
      confirmCallback = null;
      if (confirmed && typeof cb === 'function') cb();
    }

    // ==================== ANIMASI VISUAL ====================
    function animateValue(el, start, end, formatter) {
      if (!el) return;
      const duration = 380;
      const startTime = performance.now();
      function step(now) {
        const progress = Math.min((now - startTime) / duration, 1);
        const eased = 1 - Math.pow(1 - progress, 3);
        const val = start + (end - start) * eased;
        el.textContent = formatter(val);
        if (progress < 1) {
          requestAnimationFrame(step);
        } else {
          el.textContent = formatter(end);
        }
      }
      requestAnimationFrame(step);
    }

    function spawnFloatingBadge(x, y, text, colorClass = 'text-profit') {
      const badge = document.createElement('div');
      badge.className = `floating-badge text-base sm:text-lg ${colorClass}`;
      badge.style.left = `${x}px`;
      badge.style.top = `${y}px`;
      badge.textContent = text;
      document.body.appendChild(badge);
      setTimeout(() => badge.remove(), 1100);
    }

    function spawnConfetti() {
      if (document.body.classList.contains('reduce-motion')) return;
      const colors = ['#16A34A', '#F59E0B', '#EA580C', '#0284C7', '#FDE047'];
      for (let i = 0; i < 22; i++) {
        const piece = document.createElement('div');
        piece.className = 'confetti-piece';
        piece.style.left = `${Math.random() * 100}vw`;
        piece.style.width = `${6 + Math.random() * 6}px`;
        piece.style.height = `${8 + Math.random() * 8}px`;
        piece.style.backgroundColor = colors[Math.floor(Math.random() * colors.length)];
        piece.style.animationDuration = `${1.4 + Math.random() * 1.2}s`;
        document.body.appendChild(piece);
        setTimeout(() => piece.remove(), 2700);
      }
    }

    function toggleMotion() {
      const isReduced = document.body.classList.toggle('reduce-motion');
      localStorage.setItem(MOTION_KEY, isReduced ? '1' : '0');
      document.getElementById('motionIcon').textContent = isReduced ? '🌙' : '✨';
      document.getElementById('motionLabel').textContent = isReduced ? 'Animasi OFF' : 'Animasi ON';
    }

    function logoutMasmoen() {
      sessionStorage.removeItem('masmoen_session');
      window.location.href = 'login.html';
    }

    // ==================== NAVIGASI TAB ====================
    function switchTab(tabName) {
      document.querySelectorAll('.tab-panel').forEach(p => {
        if (p.id && p.id.startsWith('tab-')) p.classList.add('hidden');
      });
      const target = document.getElementById(`tab-${tabName}`);
      if (target) target.classList.remove('hidden');

      document.querySelectorAll('.nav-tab-btn').forEach(btn => {
        const active = btn.dataset.tab === tabName;
        btn.className = active
          ? 'nav-tab-btn px-3 py-2.5 sm:py-3 rounded-xl font-bold text-xs sm:text-sm transition-all flex items-center justify-center gap-1.5 shadow-sm bg-caramel text-white'
          : 'nav-tab-btn px-3 py-2.5 sm:py-3 rounded-xl font-bold text-xs sm:text-sm transition-all flex items-center justify-center gap-1.5 bg-white text-coffee border border-amber-200 hover:bg-amber-50';
      });

      if (tabName === 'laporan') renderReportTab();
      if (tabName === 'menu') {
        renderManageMenuList();
        renderProfitAdvisor();
      }
      updateMobileStickyCart();
    }

    // ==================== HITUNGAN RINGKASAN TANGGAL ====================
    function getDateSummary(isoDate) {
      const txs = appState.transactions.filter(t => t.date === isoDate);
      const exps = appState.expenses.filter(e => e.date === isoDate);
      let gross = 0;
      let itemCost = 0;
      txs.forEach(t => {
        gross += Number(t.totalSell) || 0;
        itemCost += Number(t.totalCost) || 0;
      });
      const expenseTotal = exps.reduce((sum, e) => sum + (Number(e.amount) || 0), 0);
      const totalCost = itemCost + expenseTotal;
      const net = gross - totalCost;
      return { txs, exps, gross, itemCost, expenseTotal, totalCost, net, customers: txs.length };
    }

    function updateTodaySummary() {
      const s = getDateSummary(getTodayISO());
      animateValue(document.getElementById('statGross'), displayedStats.gross, s.gross, formatRp);
      animateValue(document.getElementById('statCost'), displayedStats.cost, s.totalCost, formatRp);
      animateValue(document.getElementById('statNet'), displayedStats.net, s.net, formatRp);
      animateValue(document.getElementById('statCustomers'), displayedStats.customers, s.customers, v => `${Math.round(v)} orang`);

      displayedStats = { gross: s.gross, cost: s.totalCost, net: s.net, customers: s.customers };

      // Ubah warna kartu Untung/Rugi secara otomatis
      const netCard = document.getElementById('statNetCard');
      const netBadge = document.getElementById('statNetBadge');
      const netText = document.getElementById('statNet');

      if (s.net < 0) {
        netCard.className = 'bg-red-50 rounded-2xl p-3.5 sm:p-4 border-2 border-red-400 shadow-sm transition';
        netBadge.className = 'px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-loss text-white';
        netBadge.textContent = 'RUGI!';
        netText.className = 'font-display text-xl sm:text-2xl font-bold text-loss mt-2';
      } else {
        netCard.className = 'bg-emerald-50/70 rounded-2xl p-3.5 sm:p-4 border-2 border-emerald-300 shadow-sm transition';
        netBadge.className = 'px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-profit text-white';
        netBadge.textContent = 'UNTUNG!';
        netText.className = 'font-display text-xl sm:text-2xl font-bold text-profit mt-2';
      }

      // Bar progres perbandingan
      const barCost = document.getElementById('barCost');
      const barProfit = document.getElementById('barProfit');
      const barLoss = document.getElementById('barLoss');
      const ratioText = document.getElementById('ratioText');

      if (s.gross === 0 && s.totalCost === 0) {
        barCost.style.width = '0%';
        barProfit.style.width = '0%';
        barLoss.style.width = '0%';
        ratioText.textContent = 'Belum ada transaksi hari ini';
      } else if (s.net >= 0) {
        const total = Math.max(s.gross, 1);
        const costPct = Math.min(100, (s.totalCost / total) * 100);
        const profitPct = Math.max(0, 100 - costPct);
        barCost.style.width = `${costPct}%`;
        barProfit.style.width = `${profitPct}%`;
        barLoss.style.width = '0%';
        ratioText.textContent = `Untung bersih ${Math.round(profitPct)}% dari uang masuk`;
      } else {
        const total = Math.max(s.totalCost, 1);
        const grossPct = (s.gross / total) * 100;
        const lossPct = Math.max(0, 100 - grossPct);
        barCost.style.width = `${grossPct}%`;
        barProfit.style.width = '0%';
        barLoss.style.width = `${lossPct}%`;
        ratioText.textContent = `Rugi ${formatRp(Math.abs(s.net))} hari ini`;
      }

      document.getElementById('undoBtn').disabled = !appState.lastAction;
    }

    // ==================== TAB KASIR ====================
    function setKasirMode(mode) {
      currentKasirMode = mode;
      const cartBtn = document.getElementById('modeCartBtn');
      const instantBtn = document.getElementById('modeInstantBtn');
      const cartPanel = document.getElementById('cartPanel');
      const menuWrapper = document.getElementById('menuAreaWrapper');
      const hint = document.getElementById('modeHintBadge');

      if (mode === 'cart') {
        cartBtn.className = 'px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold transition shadow-sm bg-coffee text-white';
        instantBtn.className = 'px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold transition bg-white text-coffee border border-amber-300 hover:bg-amber-100';
        cartPanel.classList.remove('hidden');
        menuWrapper.className = 'lg:col-span-8 space-y-4';
        hint.textContent = 'Mode aktif: Klik beberapa menu → simpan 1 pembeli';
      } else {
        instantBtn.className = 'px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold transition shadow-sm bg-coffee text-white';
        cartBtn.className = 'px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold transition bg-white text-coffee border border-amber-300 hover:bg-amber-100';
        cartPanel.classList.add('hidden');
        menuWrapper.className = 'lg:col-span-12 space-y-4';
        hint.textContent = 'Mode aktif: 1x klik menu langsung tercatat sebagai pembeli!';
      }
      updateMobileStickyCart();
    }

    function setCategoryFilter(cat) {
      currentCategory = cat;
      document.querySelectorAll('.cat-filter-btn').forEach(btn => {
        const active = btn.dataset.cat === cat;
        btn.className = active
          ? 'cat-filter-btn shrink-0 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold bg-caramel text-white shadow-sm transition'
          : 'cat-filter-btn shrink-0 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold bg-white text-coffee border border-amber-200 hover:bg-amber-50 transition';
      });
      renderMenuGrid();
    }

    function renderMenuGrid() {
      const grid = document.getElementById('menuGrid');
      const query = (document.getElementById('searchMenuInput').value || '').trim().toLowerCase();
      const salesByMenu = {};
      appState.transactions.forEach(tx => {
        (tx.items || []).forEach(item => {
          salesByMenu[item.menuId] = (salesByMenu[item.menuId] || 0) + (Number(item.qty) || 1);
        });
      });
      const topMenuIds = Object.entries(salesByMenu)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 1)
        .map(([id]) => id);

      const filtered = appState.menus.filter(m => {
        const matchCat = currentCategory === 'all'
          || (currentCategory === 'bestseller' && topMenuIds.includes(m.id))
          || m.category === currentCategory;
        const matchText = m.name.toLowerCase().includes(query);
        return matchCat && matchText;
      });

      if (!filtered.length) {
        grid.innerHTML = `<div class="col-span-full text-center py-10 bg-white rounded-2xl border border-dashed border-amber-300 text-stone-500 text-sm">Menu tidak ditemukan. Coba kata kunci lain.</div>`;
        return;
      }

      grid.innerHTML = filtered.map(m => {
        const profit = m.price - m.cost;
        const isProfit = profit >= 0;
        const inCart = cart.find(c => c.menuId === m.id);
        const stock = Number(m.stock) || 0;
        const isBestSeller = topMenuIds.includes(m.id);
        return `
          <button type="button" onclick="handleMenuClick('${m.id}', event, this)" ${stock <= 0 ? 'disabled' : ''} class="group relative text-left bg-white rounded-2xl p-3.5 sm:p-4 border-2 ${stock <= 0 ? 'border-stone-200 opacity-60 cursor-not-allowed' : inCart && currentKasirMode === 'cart' ? 'border-caramel ring-2 ring-caramel/20' : 'border-amber-200/80 hover:border-caramel'} shadow-sm hover:shadow-md transition-all flex flex-col justify-between gap-2 min-h-[146px]">
            ${inCart && currentKasirMode === 'cart' ? `<span class="absolute -top-2 -right-2 w-7 h-7 rounded-full bg-caramel text-white text-xs font-extrabold flex items-center justify-center shadow">${inCart.qty}</span>` : ''}
            <div class="flex items-start justify-between gap-2 w-full">
              <span class="text-3xl sm:text-4xl group-hover:scale-110 transition-transform">${escapeHtml(m.emoji)}</span>
              <div class="flex flex-col items-end gap-1">
                ${isBestSeller ? '<span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800">★ Terlaris</span>' : ''}
                <span class="px-2 py-0.5 rounded-full text-[10px] font-bold ${isProfit ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-700'}">
                  ${isProfit ? `+Untung ${formatRp(profit)}` : `-Rugi ${formatRp(Math.abs(profit))}`}
                </span>
              </div>
            </div>
            <div class="w-full mt-1">
              <h3 class="font-bold text-coffee text-sm sm:text-[15px] leading-snug line-clamp-2">${escapeHtml(m.name)}</h3>
              <p class="font-display text-lg sm:text-xl font-bold text-gross mt-1">${formatRp(m.price)}</p>
              <p class="text-[11px] text-stone-500">Modal: ${formatRp(m.cost)} • Stok: ${stock}</p>
            </div>
          </button>
        `;
      }).join('');
    }

    function handleMenuClick(menuId, evt, btnEl) {
      const menu = appState.menus.find(m => m.id === menuId);
      if (!menu) return;
      const stock = Number(menu.stock) || 0;
      if (stock <= 0) {
        showToast(`Stok ${menu.name} habis.`, 'error');
        return;
      }

      // Animasi kartu membal
      if (btnEl) {
        btnEl.classList.remove('animate-bounce-click');
        void btnEl.offsetWidth;
        btnEl.classList.add('animate-bounce-click');
      }

      const x = evt ? evt.clientX : window.innerWidth / 2;
      const y = evt ? evt.clientY : window.innerHeight / 2;

      if (currentKasirMode === 'instant') {
        // Mode 1-klik langsung simpan sebagai 1 transaksi pembeli
        const tx = {
          id: generateId('tx'),
          date: getTodayISO(),
          time: formatTimeNow(),
          items: [{ menuId: menu.id, name: menu.name, emoji: menu.emoji, cost: menu.cost, price: menu.price, qty: 1 }],
          totalSell: menu.price,
          totalCost: menu.cost,
          totalProfit: menu.price - menu.cost,
          paymentMethod: 'Tunai',
        };
        appState.transactions.push(tx);
        menu.stock = stock - 1;
        appState.lastAction = { type: 'tx', id: tx.id, label: menu.name };
        saveState();
        updateTodaySummary();
        renderMenuGrid();
        spawnFloatingBadge(x, y, `+${formatRp(menu.price)}`, menu.price >= menu.cost ? 'text-profit' : 'text-loss');
        showToast(`Tercatat: ${menu.name} (${formatRp(menu.price)})`, 'success');
      } else {
        // Mode Keranjang
        const existing = cart.find(c => c.menuId === menu.id);
        if (existing) {
          if (existing.qty >= stock) {
            showToast(`Stok ${menu.name} hanya tersisa ${stock}.`, 'error');
            return;
          }
          existing.qty += 1;
        } else {
          cart.push({ menuId: menu.id, name: menu.name, emoji: menu.emoji, cost: menu.cost, price: menu.price, qty: 1 });
        }
        spawnFloatingBadge(x, y, `+1 ${menu.emoji}`, 'text-caramel');
        renderCart();
        renderMenuGrid();
      }
    }

    function renderCart() {
      const list = document.getElementById('cartItemsList');
      if (!cart.length) {
        list.innerHTML = `<div class="text-center py-6 text-stone-400 text-xs bg-stone-50 rounded-xl border border-dashed border-stone-200">Keranjang masih kosong.<br/>Klik menu di samping untuk menambahkan.</div>`;
        document.getElementById('cartTotalSell').textContent = 'Rp 0';
        document.getElementById('cartTotalCost').textContent = 'Rp 0';
        document.getElementById('cartTotalProfit').textContent = 'Rp 0';
        document.getElementById('saveCartBtn').disabled = true;
        updateChangeDisplay();
        updateMobileStickyCart();
        return;
      }

      let totalSell = 0;
      let totalCost = 0;

      list.innerHTML = cart.map(item => {
        totalSell += item.price * item.qty;
        totalCost += item.cost * item.qty;
        return `
          <div class="flex items-center justify-between gap-2 bg-cream rounded-xl px-3 py-2 border border-amber-200/70">
            <div class="flex items-center gap-2 min-w-0">
              <span class="text-xl shrink-0">${escapeHtml(item.emoji)}</span>
              <div class="min-w-0">
                <p class="text-xs font-bold text-coffee truncate">${escapeHtml(item.name)}</p>
                <p class="text-[11px] text-gross font-semibold">${formatRp(item.price * item.qty)}</p>
              </div>
            </div>
            <div class="flex items-center gap-1.5 shrink-0">
              <button type="button" onclick="changeCartQty('${item.menuId}', -1)" class="w-7 h-7 rounded-lg bg-white border border-stone-300 font-bold text-coffee hover:bg-stone-100">-</button>
              <span class="w-5 text-center text-xs font-extrabold">${item.qty}</span>
              <button type="button" onclick="changeCartQty('${item.menuId}', 1)" class="w-7 h-7 rounded-lg bg-caramel text-white font-bold hover:bg-orange-700">+</button>
            </div>
          </div>
        `;
      }).join('');

      const profit = totalSell - totalCost;
      document.getElementById('cartTotalSell').textContent = formatRp(totalSell);
      document.getElementById('cartTotalCost').textContent = formatRp(totalCost);
      const profitEl = document.getElementById('cartTotalProfit');
      profitEl.textContent = formatRp(profit);
      profitEl.className = `font-display text-lg font-bold ${profit >= 0 ? 'text-profit' : 'text-loss'}`;

      document.getElementById('saveCartBtn').disabled = false;
      updateChangeDisplay();
      updateMobileStickyCart();
    }

    function changeCartQty(menuId, delta) {
      const idx = cart.findIndex(c => c.menuId === menuId);
      if (idx === -1) return;
      if (delta > 0) {
        const menu = appState.menus.find(m => m.id === menuId);
        if (!menu || cart[idx].qty >= (Number(menu.stock) || 0)) {
          showToast('Jumlah melebihi stok tersedia.', 'error');
          return;
        }
      }
      cart[idx].qty += delta;
      if (cart[idx].qty <= 0) cart.splice(idx, 1);
      renderCart();
      renderMenuGrid();
    }

    function clearCart() {
      cart = [];
      document.getElementById('cashPaidInput').value = '';
      renderCart();
      renderMenuGrid();
    }

    function updateChangeDisplay() {
      const totalSell = cart.reduce((s, i) => s + i.price * i.qty, 0);
      const paid = Number(document.getElementById('cashPaidInput').value) || 0;
      const el = document.getElementById('changeDisplay');
      if (!paid) {
        el.textContent = 'Rp 0';
        el.className = 'text-sm text-coffee';
        return;
      }
      const diff = paid - totalSell;
      if (diff >= 0) {
        el.textContent = formatRp(diff);
        el.className = 'text-sm text-profit font-extrabold';
      } else {
        el.textContent = `Kurang ${formatRp(Math.abs(diff))}`;
        el.className = 'text-sm text-loss font-extrabold';
      }
    }

    function updateMobileStickyCart() {
      const bar = document.getElementById('mobileStickyCart');
      const kasirTabVisible = !document.getElementById('tab-kasir').classList.contains('hidden');
      if (currentKasirMode === 'cart' && cart.length > 0 && kasirTabVisible) {
        const qty = cart.reduce((s, i) => s + i.qty, 0);
        const total = cart.reduce((s, i) => s + i.price * i.qty, 0);
        document.getElementById('mobileCartQty').textContent = qty;
        document.getElementById('mobileCartTotal').textContent = formatRp(total);
        bar.classList.remove('hidden');
      } else {
        bar.classList.add('hidden');
      }
    }

    function scrollToCartPanel() {
      const el = document.getElementById('cartPanel');
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    function openCustomMenuModal() {
      if (currentKasirMode !== 'cart') setKasirMode('cart');
      document.getElementById('customNameInput').value = '';
      document.getElementById('customCostInput').value = '';
      document.getElementById('customPriceInput').value = '';
      const modal = document.getElementById('customMenuModal');
      modal.classList.remove('hidden');
      modal.classList.add('flex');
      document.getElementById('customNameInput').focus();
    }

    function closeCustomMenuModal() {
      const modal = document.getElementById('customMenuModal');
      modal.classList.add('hidden');
      modal.classList.remove('flex');
    }

    function saveCustomMenu() {
      const name = document.getElementById('customNameInput').value.trim();
      const cost = Number(document.getElementById('customCostInput').value) || 0;
      const price = Number(document.getElementById('customPriceInput').value) || 0;
      if (!name) {
        showToast('Isi nama pesanan dulu, ya.', 'error');
        return;
      }
      if (price <= 0) {
        showToast('Isi harga jual pesanan dulu, ya.', 'error');
        return;
      }
      cart.push({
        menuId: `custom_${generateId('item')}`,
        name,
        emoji: '✨',
        cost,
        price,
        qty: 1,
        custom: true,
      });
      closeCustomMenuModal();
      renderCart();
      showToast(`Pesanan kustom "${name}" masuk keranjang.`, 'success');
    }

    function saveCartTransaction() {
      if (!cart.length) return;
      const insufficient = cart.find(item => {
        if (item.custom) return false;
        const menu = appState.menus.find(m => m.id === item.menuId);
        return !menu || (Number(menu.stock) || 0) < item.qty;
      });
      if (insufficient) {
        showToast(`Stok ${insufficient.name} tidak mencukupi.`, 'error');
        return;
      }
      const paymentMethod = document.querySelector('input[name="paymentMethod"]:checked')?.value || 'Tunai';
      const totalSell = cart.reduce((s, i) => s + i.price * i.qty, 0);
      const totalCost = cart.reduce((s, i) => s + i.cost * i.qty, 0);
      const tx = {
        id: generateId('tx'),
        date: getTodayISO(),
        time: formatTimeNow(),
        items: cart.map(i => ({ ...i })),
        totalSell,
        totalCost,
        totalProfit: totalSell - totalCost,
        paymentMethod,
      };
      cart.forEach(item => {
        const menu = appState.menus.find(m => m.id === item.menuId);
        if (menu) menu.stock = Math.max(0, (Number(menu.stock) || 0) - item.qty);
      });
      appState.transactions.push(tx);
      appState.lastAction = { type: 'tx', id: tx.id, label: `Transaksi ${formatRp(totalSell)}` };
      saveState();
      clearCart();
      updateTodaySummary();
      spawnConfetti();
      showToast(`Pembeli berhasil disimpan! Masuk ${formatRp(totalSell)}`, 'success');
    }

    // ==================== PENGELUARAN & UNDO ====================
    function openExpenseModal() {
      document.getElementById('expenseDescInput').value = '';
      document.getElementById('expenseAmountInput').value = '';
      const m = document.getElementById('expenseModal');
      m.classList.remove('hidden');
      m.classList.add('flex');
    }

    function closeExpenseModal() {
      const m = document.getElementById('expenseModal');
      m.classList.add('hidden');
      m.classList.remove('flex');
    }

    function quickExpense(text) {
      document.getElementById('expenseDescInput').value = text;
    }

    function saveExpense() {
      const desc = document.getElementById('expenseDescInput').value.trim() || 'Pengeluaran Harian';
      const amount = Number(document.getElementById('expenseAmountInput').value) || 0;
      if (amount <= 0) {
        showToast('Masukkan jumlah uang pengeluaran dengan benar.', 'error');
        return;
      }
      const exp = {
        id: generateId('exp'),
        date: getTodayISO(),
        time: formatTimeNow(),
        desc,
        amount,
      };
      appState.expenses.push(exp);
      appState.lastAction = { type: 'exp', id: exp.id, label: desc };
      saveState();
      closeExpenseModal();
      updateTodaySummary();
      if (!document.getElementById('tab-laporan').classList.contains('hidden')) renderReportTab();
      showToast(`Pengeluaran dicatat: ${desc} (-${formatRp(amount)})`, 'info');
    }

    function undoLastAction() {
      if (!appState.lastAction) return;
      const { type, id, label } = appState.lastAction;
      if (type === 'tx') {
        const removed = appState.transactions.find(t => t.id === id);
        if (removed?.items) {
          removed.items.forEach(item => {
            const menu = appState.menus.find(m => m.id === item.menuId);
            if (menu) menu.stock = (Number(menu.stock) || 0) + (Number(item.qty) || 1);
          });
        }
        appState.transactions = appState.transactions.filter(t => t.id !== id);
      } else if (type === 'exp') {
        appState.expenses = appState.expenses.filter(e => e.id !== id);
      }
      appState.lastAction = null;
      saveState();
      updateTodaySummary();
      if (!document.getElementById('tab-laporan').classList.contains('hidden')) renderReportTab();
      showToast(`Berhasil dibatalkan: ${label}`, 'info');
    }

    // ==================== TAB RIWAYAT & LAPORAN ====================
    function setReportToday() {
      document.getElementById('reportDateInput').value = getTodayISO();
      renderReportTab();
    }

    function renderReportTab() {
      const dateInput = document.getElementById('reportDateInput');
      if (!dateInput.value) dateInput.value = getTodayISO();
      const selectedDate = dateInput.value;

      const s = getDateSummary(selectedDate);
      document.getElementById('repGross').textContent = formatRp(s.gross);
      document.getElementById('repCost').textContent = formatRp(s.totalCost);
      document.getElementById('repNet').textContent = formatRp(s.net);
      document.getElementById('repCustomers').textContent = `${s.customers} orang`;

      const repNetCard = document.getElementById('repNetCard');
      const repNetEl = document.getElementById('repNet');
      if (s.net < 0) {
        repNetCard.className = 'bg-red-50 rounded-2xl p-4 border-2 border-red-400 shadow-sm';
        repNetEl.className = 'font-display text-xl sm:text-2xl font-bold text-loss mt-1';
      } else {
        repNetCard.className = 'bg-emerald-50 rounded-2xl p-4 border-2 border-emerald-300 shadow-sm';
        repNetEl.className = 'font-display text-xl sm:text-2xl font-bold text-profit mt-1';
      }

      renderWeeklyChart();
      renderTopMenus(s.txs);
      renderExpenseHistory(s.exps);
      renderTransactionHistory(s.txs);
    }

    function renderWeeklyChart() {
      const container = document.getElementById('weeklyChart');
      const days = [];
      for (let i = 6; i >= 0; i--) {
        const dt = new Date();
        dt.setDate(dt.getDate() - i);
        const y = dt.getFullYear();
        const m = String(dt.getMonth() + 1).padStart(2, '0');
        const d = String(dt.getDate()).padStart(2, '0');
        const iso = `${y}-${m}-${d}`;
        const sum = getDateSummary(iso);
        days.push({ iso, label: formatShortDate(iso), ...sum });
      }

      const maxVal = Math.max(10000, ...days.map(d => Math.max(d.gross, d.totalCost, Math.abs(d.net))));

      container.innerHTML = days.map(d => {
        const hGross = Math.round((d.gross / maxVal) * 100);
        const hCost = Math.round((d.totalCost / maxVal) * 100);
        const hNet = Math.round((Math.abs(d.net) / maxVal) * 100);
        const isToday = d.iso === getTodayISO();
        return `
          <div class="flex-1 min-w-[60px] h-full flex flex-col justify-end items-center gap-1.5">
            <div class="w-full flex-1 flex items-end justify-center gap-1 sm:gap-1.5">
              <div title="Kotor: ${formatRp(d.gross)}" class="chart-bar w-3 sm:w-4 rounded-t-md bg-gross" style="height: ${Math.max(hGross, d.gross > 0 ? 4 : 0)}%"></div>
              <div title="Modal+Biaya: ${formatRp(d.totalCost)}" class="chart-bar w-3 sm:w-4 rounded-t-md bg-amberWarm" style="height: ${Math.max(hCost, d.totalCost > 0 ? 4 : 0)}%"></div>
              <div title="${d.net >= 0 ? 'Untung' : 'Rugi'}: ${formatRp(d.net)}" class="chart-bar w-3 sm:w-4 rounded-t-md ${d.net >= 0 ? 'bg-profit' : 'bg-loss'}" style="height: ${Math.max(hNet, d.net !== 0 ? 4 : 0)}%"></div>
            </div>
            <span class="text-[10px] sm:text-xs font-bold ${isToday ? 'text-caramel' : 'text-stone-500'} whitespace-nowrap">${isToday ? 'Hari Ini' : d.label}</span>
          </div>
        `;
      }).join('');
    }

    function renderTopMenus(txs) {
      const container = document.getElementById('topMenusList');
      const map = {};
      txs.forEach(t => {
        (t.items || []).forEach(item => {
          if (!map[item.name]) map[item.name] = { name: item.name, emoji: item.emoji || '🍽️', qty: 0, profit: 0 };
          map[item.name].qty += item.qty;
          map[item.name].profit += (item.price - item.cost) * item.qty;
        });
      });

      const list = Object.values(map).sort((a, b) => b.qty - a.qty).slice(0, 6);
      if (!list.length) {
        container.innerHTML = `<p class="text-xs text-stone-400 py-6 text-center bg-stone-50 rounded-xl border border-dashed">Belum ada penjualan pada tanggal ini.</p>`;
        return;
      }

      container.innerHTML = list.map((m, idx) => `
        <div class="flex items-center justify-between bg-cream rounded-xl px-3.5 py-2.5 border border-amber-200/70">
          <div class="flex items-center gap-2.5">
            <span class="w-6 h-6 rounded-full bg-amber-200 text-coffee text-xs font-extrabold flex items-center justify-center">${idx + 1}</span>
            <span class="text-xl">${escapeHtml(m.emoji)}</span>
            <div>
              <p class="text-xs sm:text-sm font-bold text-coffee">${escapeHtml(m.name)}</p>
              <p class="text-[11px] text-stone-500">Terjual ${m.qty} porsi</p>
            </div>
          </div>
          <span class="text-xs sm:text-sm font-extrabold ${m.profit >= 0 ? 'text-profit' : 'text-loss'}">${formatRp(m.profit)}</span>
        </div>
      `).join('');
    }

    function renderExpenseHistory(exps) {
      const container = document.getElementById('expenseHistoryList');
      if (!exps.length) {
        container.innerHTML = `<p class="text-xs text-stone-400 py-6 text-center bg-stone-50 rounded-xl border border-dashed">Belum ada pengeluaran/kerugian tambahan.</p>`;
        return;
      }
      container.innerHTML = exps.slice().reverse().map(e => `
        <div class="flex items-center justify-between gap-2 bg-red-50/70 rounded-xl px-3.5 py-2.5 border border-red-200">
          <div>
            <p class="text-xs sm:text-sm font-bold text-red-900">${escapeHtml(e.desc)}</p>
            <p class="text-[11px] text-red-600/80">Jam ${e.time}</p>
          </div>
          <div class="flex items-center gap-2">
            <span class="text-xs sm:text-sm font-extrabold text-loss">-${formatRp(e.amount)}</span>
            <button type="button" onclick="deleteExpense('${e.id}')" class="text-xs px-2 py-1 rounded-lg bg-white border border-red-200 text-red-600 hover:bg-red-100">Hapus</button>
          </div>
        </div>
      `).join('');
    }

    function renderTransactionHistory(txs) {
      const container = document.getElementById('transactionHistoryList');
      if (!txs.length) {
        container.innerHTML = `<div class="text-center py-8 bg-stone-50 rounded-xl border border-dashed border-stone-300 text-stone-500 text-sm">Belum ada transaksi pembeli pada tanggal ini.<br/><span class="text-xs">Silakan klik menu di tab Kasir atau tekan "Muat Contoh Transaksi" untuk melihat demo.</span></div>`;
        return;
      }

      container.innerHTML = txs.slice().reverse().map((t, i) => {
        const num = txs.length - i;
        const itemText = (t.items || []).map(it => `${it.emoji || ''} ${it.qty}x ${it.name}`).join(', ');
        return `
          <div class="bg-cream rounded-xl p-3.5 border border-amber-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div class="flex items-center gap-2">
                <span class="px-2 py-0.5 rounded-full bg-coffee text-white text-[11px] font-bold">Pembeli #${num}</span>
                <span class="text-xs text-stone-500 font-semibold">Jam ${t.time}</span>
              </div>
              <p class="text-xs sm:text-sm font-bold text-coffee mt-1.5">${escapeHtml(itemText)}</p>
              <p class="text-[11px] text-stone-500 mt-1">${escapeHtml(t.paymentMethod || 'Tunai')}</p>
            </div>
            <div class="flex items-center flex-wrap gap-2 sm:gap-3 text-xs font-bold">
              <span class="px-2.5 py-1 rounded-lg bg-sky-100 text-sky-800">Masuk: ${formatRp(t.totalSell)}</span>
              <span class="px-2.5 py-1 rounded-lg bg-amber-100 text-amber-800">Modal: ${formatRp(t.totalCost)}</span>
              <span class="px-2.5 py-1 rounded-lg ${t.totalProfit >= 0 ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-700'}">Untung: ${formatRp(t.totalProfit)}</span>
              <button type="button" onclick="deleteTransaction('${t.id}')" class="px-2.5 py-1 rounded-lg bg-white border border-red-200 text-red-600 hover:bg-red-50">Hapus</button>
            </div>
          </div>
        `;
      }).join('');
    }

    function deleteTransaction(id) {
      openConfirmModal('Hapus Transaksi?', 'Transaksi pembeli ini akan dihapus dari pembukuan.', () => {
        const removed = appState.transactions.find(t => t.id === id);
        if (removed?.items) {
          removed.items.forEach(item => {
            const menu = appState.menus.find(m => m.id === item.menuId);
            if (menu) menu.stock = (Number(menu.stock) || 0) + (Number(item.qty) || 1);
          });
        }
        appState.transactions = appState.transactions.filter(t => t.id !== id);
        saveState();
        updateTodaySummary();
        renderReportTab();
        showToast('Transaksi dihapus.', 'info');
      });
    }

    function deleteExpense(id) {
      openConfirmModal('Hapus Pengeluaran?', 'Catatan pengeluaran ini akan dihapus dari pembukuan.', () => {
        appState.expenses = appState.expenses.filter(e => e.id !== id);
        saveState();
        updateTodaySummary();
        renderReportTab();
        showToast('Pengeluaran dihapus.', 'info');
      });
    }

    function copyReportToWhatsApp() {
      const dateVal = document.getElementById('reportDateInput').value || getTodayISO();
      const s = getDateSummary(dateVal);
      const status = s.net >= 0 ? 'UNTUNG BERSIH ✅' : 'RUGI BERSIH ⚠️';
      const text = [
        `*LAPORAN KEDAI MASMOEN*`,
        `Tanggal: ${formatDateIndo(dateVal)}`,
        `--------------------------`,
        `Jumlah Pembeli: ${s.customers} orang`,
        `Uang Masuk (Kotor): ${formatRp(s.gross)}`,
        `Total Modal & Biaya: ${formatRp(s.totalCost)}`,
        `  - Modal Menu: ${formatRp(s.itemCost)}`,
        `  - Pengeluaran Lain: ${formatRp(s.expenseTotal)}`,
        `--------------------------`,
        `*${status}: ${formatRp(s.net)}*`,
      ].join('\n');

      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand('copy');
        showToast('Laporan disalin! Tinggal tempel ke WhatsApp.', 'success');
      } catch (e) {
        showToast('Gagal menyalin teks laporan.', 'error');
      }
      ta.remove();
    }

    function exportCSV() {
      const dateVal = document.getElementById('reportDateInput').value || getTodayISO();
      const s = getDateSummary(dateVal);
      const rows = [['Tipe', 'Tanggal', 'Jam', 'Keterangan', 'Uang Masuk (Kotor)', 'Modal / Biaya', 'Untung / Rugi']];
      s.txs.forEach((t, idx) => {
        const desc = (t.items || []).map(i => `${i.qty}x ${i.name}`).join('; ');
        rows.push(['Transaksi #' + (idx + 1), t.date, t.time, desc, t.totalSell, t.totalCost, t.totalProfit]);
      });
      s.exps.forEach(e => {
        rows.push(['Pengeluaran', e.date, e.time, e.desc, 0, e.amount, -e.amount]);
      });

      const csv = rows.map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `Laporan-Kedai-Masmoen-${dateVal}.csv`;
      a.click();
      URL.revokeObjectURL(url);
      showToast('File Excel/CSV berhasil diunduh!', 'success');
    }

    function loadDemoTransactions() {
      const today = getTodayISO();
      const m = appState.menus;
      if (m.length < 4) return;
      const samples = [
        [m[0], m[1]],
        [m[6] || m[0], m[0]],
        [m[2], m[8] || m[1]],
      ];
      samples.forEach((group, idx) => {
        const items = group.map(item => ({ menuId: item.id, name: item.name, emoji: item.emoji, cost: item.cost, price: item.price, qty: 1 }));
        const totalSell = items.reduce((s, i) => s + i.price, 0);
        const totalCost = items.reduce((s, i) => s + i.cost, 0);
        appState.transactions.push({
          id: generateId('demo'),
          date: today,
          time: `1${idx}:15`,
          items,
          totalSell,
          totalCost,
          totalProfit: totalSell - totalCost,
        });
      });
      appState.expenses.push({
        id: generateId('demoexp'),
        date: today,
        time: '13:00',
        desc: 'Beli Es Batu (Contoh)',
        amount: 5000,
      });
      saveState();
      updateTodaySummary();
      renderReportTab();
      spawnConfetti();
      showToast('Contoh transaksi berhasil dimuat!', 'success');
    }

    // ==================== TAB ATUR MENU & HARGA ====================
    function renderEmojiPicker() {
      const picker = document.getElementById('emojiPicker');
      const current = document.getElementById('menuEmojiInput').value;
      picker.innerHTML = EMOJI_OPTIONS.map(em => `
        <button type="button" onclick="selectEmoji('${em}')" class="h-9 rounded-lg text-lg flex items-center justify-center border transition ${em === current ? 'bg-caramel/20 border-caramel scale-110' : 'bg-cream border-amber-200 hover:bg-amber-100'}">${em}</button>
      `).join('');
    }

    function selectEmoji(em) {
      document.getElementById('menuEmojiInput').value = em;
      renderEmojiPicker();
    }

    function updateMenuPreview() {
      const cost = Number(document.getElementById('menuCostInput').value) || 0;
      const price = Number(document.getElementById('menuPriceInput').value) || 0;
      const diff = price - cost;
      const box = document.getElementById('menuPreviewBox');
      if (diff >= 0) {
        box.className = 'rounded-xl p-3.5 bg-emerald-50 border border-emerald-300 text-sm font-bold text-emerald-800';
        box.textContent = `✅ Untung per porsi: ${formatRp(diff)}`;
      } else {
        box.className = 'rounded-xl p-3.5 bg-red-50 border border-red-300 text-sm font-bold text-red-700';
        box.textContent = `⚠️ PERINGATAN: Rugi per porsi ${formatRp(Math.abs(diff))}`;
      }
    }

    function saveMenuItem() {
      const id = document.getElementById('editMenuId').value;
      const name = document.getElementById('menuNameInput').value.trim();
      const category = document.getElementById('menuCategoryInput').value;
      const emoji = document.getElementById('menuEmojiInput').value || '☕';
      const cost = Number(document.getElementById('menuCostInput').value) || 0;
      const price = Number(document.getElementById('menuPriceInput').value) || 0;
      const stock = Math.max(0, Number(document.getElementById('menuStockInput').value) || 0);

      if (!name) {
        showToast('Nama menu tidak boleh kosong.', 'error');
        return;
      }

      if (id) {
        const idx = appState.menus.findIndex(m => m.id === id);
        if (idx !== -1) {
          appState.menus[idx] = { id, name, category, emoji, cost, price, stock };
        }
        showToast(`Menu "${name}" berhasil diperbarui!`, 'success');
      } else {
        appState.menus.push({ id: generateId('menu'), name, category, emoji, cost, price, stock });
        showToast(`Menu "${name}" berhasil ditambahkan!`, 'success');
      }

      saveState();
      resetMenuForm();
      renderManageMenuList();
      renderMenuGrid();
    }

    function editMenuItem(id) {
      const m = appState.menus.find(x => x.id === id);
      if (!m) return;
      document.getElementById('editMenuId').value = m.id;
      document.getElementById('menuNameInput').value = m.name;
      document.getElementById('menuCategoryInput').value = m.category;
      document.getElementById('menuEmojiInput').value = m.emoji;
      document.getElementById('menuCostInput').value = m.cost;
      document.getElementById('menuPriceInput').value = m.price;
      document.getElementById('menuStockInput').value = Number(m.stock) || 0;
      document.getElementById('menuFormTitle').textContent = '✏️ Edit Menu';
      document.getElementById('cancelEditMenuBtn').classList.remove('hidden');
      renderEmojiPicker();
      updateMenuPreview();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    function resetMenuForm() {
      document.getElementById('editMenuId').value = '';
      document.getElementById('menuNameInput').value = '';
      document.getElementById('menuCostInput').value = '';
      document.getElementById('menuPriceInput').value = '';
      document.getElementById('menuStockInput').value = '';
      document.getElementById('menuFormTitle').textContent = '➕ Tambah Menu Baru';
      document.getElementById('cancelEditMenuBtn').classList.add('hidden');
      updateMenuPreview();
    }

    function deleteMenuItem(id) {
      openConfirmModal('Hapus Menu?', 'Menu ini akan dihapus dari daftar kasir.', () => {
        appState.menus = appState.menus.filter(m => m.id !== id);
        cart = cart.filter(c => c.menuId !== id);
        saveState();
        renderManageMenuList();
        renderMenuGrid();
        renderCart();
        showToast('Menu berhasil dihapus.', 'info');
      });
    }

    function renderManageMenuList() {
      document.getElementById('menuCountBadge').textContent = appState.menus.length;
      const list = document.getElementById('manageMenuList');
      list.innerHTML = appState.menus.map(m => {
        const profit = m.price - m.cost;
        return `
          <div class="flex items-center justify-between gap-2 bg-cream rounded-xl p-3 border border-amber-200/80">
            <div class="flex items-center gap-3 min-w-0">
              <span class="text-2xl shrink-0">${escapeHtml(m.emoji)}</span>
              <div class="min-w-0">
                <p class="font-bold text-sm text-coffee truncate">${escapeHtml(m.name)}</p>
                <p class="text-[11px] text-stone-600">
                  Jual: <strong class="text-gross">${formatRp(m.price)}</strong> • Modal: ${formatRp(m.cost)} •
                  <strong class="${profit >= 0 ? 'text-profit' : 'text-loss'}">${profit >= 0 ? 'Untung' : 'Rugi'} ${formatRp(Math.abs(profit))}</strong> • Stok: ${Number(m.stock) || 0}
                </p>
              </div>
            </div>
            <div class="flex items-center gap-1.5 shrink-0">
              <button type="button" onclick="editMenuItem('${m.id}')" class="px-2.5 py-1.5 rounded-lg bg-white border border-amber-300 text-xs font-bold text-coffee hover:bg-amber-100">Edit</button>
              <button type="button" onclick="deleteMenuItem('${m.id}')" class="px-2.5 py-1.5 rounded-lg bg-red-50 border border-red-200 text-xs font-bold text-red-600 hover:bg-red-100">Hapus</button>
            </div>
          </div>
        `;
      }).join('');
    }

    function backupDataJSON() {
      const blob = new Blob([JSON.stringify(appState, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `Backup-Kedai-Masmoen-${getTodayISO()}.json`;
      a.click();
      URL.revokeObjectURL(url);
      showToast('File backup berhasil diunduh!', 'success');
    }

    function restoreDataJSON(evt) {
      const file = evt.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = function(e) {
        try {
          const data = JSON.parse(e.target.result);
          if (!Array.isArray(data.menus)) throw new Error('Format tidak valid');
          appState.menus = data.menus;
          appState.transactions = Array.isArray(data.transactions) ? data.transactions : [];
          appState.expenses = Array.isArray(data.expenses) ? data.expenses : [];
          saveState();
          updateTodaySummary();
          renderMenuGrid();
          renderManageMenuList();
          showToast('Data berhasil dipulihkan!', 'success');
        } catch (err) {
          showToast('File backup tidak valid.', 'error');
        }
      };
      reader.readAsText(file);
    }

    function roundUpTo500(value) {
      return Math.max(500, Math.ceil((Number(value) || 0) / 500) * 500);
    }

    function renderProfitAdvisor() {
      const select = document.getElementById('advisorMenu');
      const result = document.getElementById('profitAdvisorResult');
      if (!select || !result) return;

      const selectedId = select.value;
      select.innerHTML = appState.menus.map(menu =>
        `<option value="${menu.id}" ${menu.id === selectedId ? 'selected' : ''}>${escapeHtml(menu.name)}</option>`
      ).join('');

      let menu = appState.menus.find(item => item.id === select.value) || appState.menus[0];
      if (!menu) {
        result.innerHTML = '<p class="col-span-full text-sm text-stone-500">Tambahkan menu dahulu agar AI bisa menghitung targetnya.</p>';
        return;
      }

      const targetProfit = Math.max(0, Number(document.getElementById('advisorProfitTarget').value) || 0);
      const targetMargin = Math.min(95, Math.max(1, Number(document.getElementById('advisorMargin').value) || 40));
      const operatingDays = Math.min(31, Math.max(1, Number(document.getElementById('advisorDays').value) || 30));
      const cost = Number(menu.cost) || 0;
      const currentPrice = Number(menu.price) || 0;

      const now = new Date();
      let totalExpense30 = 0;
      appState.expenses.forEach(expense => {
        const expenseDate = new Date(`${expense.date}T12:00:00`);
        if ((now - expenseDate) <= 30 * 24 * 60 * 60 * 1000) {
          totalExpense30 += Number(expense.amount) || 0;
        }
      });
      const averageDailyExpense = totalExpense30 / 30;

      let sold7 = 0;
      let net7 = 0;
      appState.transactions.forEach(tx => {
        const txDate = new Date(`${tx.date}T12:00:00`);
        if ((now - txDate) <= 7 * 24 * 60 * 60 * 1000) {
          (tx.items || []).forEach(item => {
            if (item.menuId === menu.id) sold7 += Number(item.qty) || 1;
          });
          net7 += Number(tx.totalProfit) || 0;
        }
      });
      const averageSoldPerDay = sold7 / 7;

      const rawIdealPrice = cost / (1 - targetMargin / 100);
      const idealPrice = roundUpTo500(rawIdealPrice);
      const idealProfit = Math.max(0, idealPrice - cost);
      const portionsForTarget = idealProfit > 0
        ? Math.ceil((targetProfit + averageDailyExpense) / idealProfit)
        : 0;
      const monthlyTarget = targetProfit * operatingDays;
      const monthlyRevenue = portionsForTarget * idealPrice * operatingDays;
      const currentContribution = Math.max(0, currentPrice - cost);
      const breakEvenPortions = currentContribution > 0
        ? Math.ceil(averageDailyExpense / currentContribution)
        : 0;
      const currentMargin = currentPrice > 0 ? ((currentPrice - cost) / currentPrice) * 100 : 0;

      let statusText;
      let statusClass;
      if (targetProfit <= 0) {
        statusText = 'Masukkan target untung agar target porsi bisa dihitung.';
        statusClass = 'bg-stone-50 border-stone-200';
      } else if (portionsForTarget <= 0) {
        statusText = 'Harga atau margin belum cukup untuk menutup modal.';
        statusClass = 'bg-red-50 border-red-200';
      } else {
        statusText = `Untuk mencapai untung ${formatRp(targetProfit)} per hari, jual sekitar ${portionsForTarget} porsi ${escapeHtml(menu.name)}.`;
        statusClass = 'bg-emerald-50 border-emerald-200';
      }

      result.innerHTML = `
        <div class="rounded-xl p-4 border ${statusClass}">
          <p class="text-[11px] font-bold text-violet-700">HARGA IDEAL</p>
          <p class="font-display text-2xl font-bold text-coffee mt-1">${formatRp(idealPrice)}</p>
          <p class="text-xs text-stone-600 mt-1">Margin ideal ${targetMargin}% • Untung ${formatRp(idealProfit)} per porsi</p>
          <button type="button" onclick="applyAdvisorPrice('${menu.id}', ${idealPrice})" class="mt-3 px-3 py-2 rounded-lg bg-violet-700 hover:bg-violet-800 text-white text-xs font-bold">Gunakan Harga Ini</button>
        </div>
        <div class="rounded-xl p-4 border border-sky-200 bg-sky-50/70">
          <p class="text-[11px] font-bold text-sky-700">TARGET PENJUALAN</p>
          <p class="font-display text-2xl font-bold text-coffee mt-1">${portionsForTarget} porsi/hari</p>
          <p class="text-xs text-stone-600 mt-1">${operatingDays} hari = ${formatRp(monthlyTarget)} untung target</p>
          <p class="text-xs text-sky-800 mt-2 font-bold">Estimasi pendapatan: ${formatRp(monthlyRevenue)} / bulan</p>
        </div>
        <div class="rounded-xl p-4 border border-amber-200 bg-amber-50/70">
          <p class="text-[11px] font-bold text-amber-800">ANALISIS MENU</p>
          <p class="text-sm font-bold text-coffee mt-1">${statusText}</p>
          <p class="text-xs text-stone-600 mt-2">Harga sekarang: ${formatRp(currentPrice)} • Margin: ${currentMargin.toFixed(1)}%</p>
          <p class="text-xs text-stone-600 mt-1">Biaya harian: ${formatRp(Math.round(averageDailyExpense))} • Impas: ${breakEvenPortions} porsi/hari</p>
          <p class="text-xs text-emerald-700 mt-1 font-bold">Rata-rata 7 hari: ${averageSoldPerDay.toFixed(1)} porsi/hari • Untung aktual ${formatRp(Math.round(net7 / 7))}/hari</p>
        </div>
      `;
    }

    function applyAdvisorPrice(menuId, suggestedPrice) {
      const menu = appState.menus.find(item => item.id === menuId);
      if (!menu) return;
      menu.price = suggestedPrice;
      saveState();
      resetMenuForm();
      renderManageMenuList();
      renderMenuGrid();
      renderProfitAdvisor();
      showToast(`Harga ${menu.name} diubah menjadi ${formatRp(suggestedPrice)}.`, 'success');
    }

    function confirmResetAllData() {
      openConfirmModal('Reset Semua Data?', 'Semua riwayat transaksi dan pengeluaran akan dihapus dan menu kembali ke contoh awal.', () => {
        appState = { menus: [...DEFAULT_MENUS], transactions: [], expenses: [], lastAction: null };
        cart = [];
        saveState();
        updateTodaySummary();
        renderMenuGrid();
        renderCart();
        renderManageMenuList();
        showToast('Data telah di-reset ke awal.', 'info');
      });
    }

    // ==================== INISIALISASI ====================
    window.addEventListener('DOMContentLoaded', () => {
      document.getElementById('headerTodayText').textContent = formatDateIndo(getTodayISO());
      document.getElementById('reportDateInput').value = getTodayISO();

      if (localStorage.getItem(MOTION_KEY) === '1') {
        document.body.classList.add('reduce-motion');
        document.getElementById('motionIcon').textContent = '🌙';
        document.getElementById('motionLabel').textContent = 'Animasi OFF';
      }

      loadState();
      renderEmojiPicker();
      renderMenuGrid();
      renderCart();
      updateTodaySummary();
      renderManageMenuList();
      renderProfitAdvisor();
    });