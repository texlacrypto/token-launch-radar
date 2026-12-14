document.addEventListener('DOMContentLoaded', () => {
  const data = window.RADAR_DATA || { rows: [] };
  const tbody = document.getElementById('radar-rows');
  const searchInput = document.getElementById('search-input');
  const filterBtns = document.querySelectorAll('.filter-btn');
  const statsBadge = document.getElementById('stats-badge');
  const drawer = document.getElementById('detail-drawer');
  const drawerTitle = document.getElementById('drawer-title');
  const drawerBody = document.getElementById('drawer-body');
  const closeDrawer = document.getElementById('close-drawer');

  let activeCategory = 'ALL';
  let searchTerm = '';

  statsBadge.textContent = `${data.rows.length} Protocols Ranked • Sealed DefiLlama Snapshot`;

  function formatUSD(num) {
    return '$' + Number(num).toLocaleString('en-US');
  }

  function renderTable() {
    tbody.innerHTML = '';
    const filtered = data.rows.filter(item => {
      const matchCat = activeCategory === 'ALL' || item.category.toLowerCase() === activeCategory.toLowerCase();
      const matchSearch = item.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          item.category.toLowerCase().includes(searchTerm.toLowerCase());
      return matchCat && matchSearch;
    });

    filtered.forEach(item => {
      const tr = document.createElement('tr');
      const trendClass = item.change_7d >= 0 ? 'trend-up' : 'trend-down';
      const trendSign = item.change_7d >= 0 ? '+' : '';

      tr.innerHTML = `
        <td><span class="rank-pill">#${item.rank}</span></td>
        <td><strong>${item.name}</strong></td>
        <td>${item.category}</td>
        <td>${item.chains.slice(0, 2).join(', ')}</td>
        <td>${formatUSD(item.tvl_usd)}</td>
        <td class="${trendClass}">${trendSign}${item.change_7d.toFixed(2)}%</td>
        <td><span class="val-pill">${formatUSD(item.implied_value_usd)}</span></td>
        <td><button class="btn-farm" data-slug="${item.slug}">Farm Plan</button></td>
      `;

      tr.addEventListener('click', () => openDetail(item));
      tbody.appendChild(tr);
    });
  }

  function openDetail(item) {
    drawerTitle.textContent = item.name;
    drawerBody.innerHTML = `
      <div style="margin-bottom: 1.5rem;">
        <p style="color: #8b9bb4; font-size: 0.85rem;">Estimated Launch Valuation</p>
        <h3 style="color: #4ade80; font-size: 1.5rem; margin-bottom: 0.5rem;">${formatUSD(item.implied_value_usd)}</h3>
        <p><strong>Category:</strong> ${item.category}</p>
        <p><strong>Active Chains:</strong> ${item.chains.join(', ')}</p>
        <p><strong>Reported TVL:</strong> ${formatUSD(item.tvl_usd)}</p>
      </div>
      <h4 style="margin-bottom: 0.75rem; color: #00f2fe; text-transform: uppercase; font-size: 0.85rem;">Farming Protocol Steps:</h4>
      ${item.farm_steps.map((step, idx) => `
        <div class="step-card">
          <strong style="color: #9d4edd;">Step ${idx + 1}:</strong>
          <p style="margin-top: 0.25rem;">${step}</p>
        </div>
      `).join('')}
    `;
    drawer.classList.add('open');
  }

  closeDrawer.addEventListener('click', () => drawer.classList.remove('open'));
  searchInput.addEventListener('input', (e) => { searchTerm = e.target.value; renderTable(); });

  filterBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      filterBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      activeCategory = btn.getAttribute('data-category');
      renderTable();
    });
  });

  renderTable();
});
