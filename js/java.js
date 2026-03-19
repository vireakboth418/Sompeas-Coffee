
let categories = ['Espresso','Latte','Cold','Tea','Hot','Other'];
let editingId = null, nextItemId = 13, nextOrderId = 5, orderQtys = {};
let itemModalBS, orderModalBS;

document.addEventListener('DOMContentLoaded', () => {
  itemModalBS = new bootstrap.Modal(document.getElementById('itemModal'));
  orderModalBS = new bootstrap.Modal(document.getElementById('orderModal'));
  renderMenu(); updateClock(); setInterval(updateClock, 1000);
});

function updateClock() {
  document.getElementById('clock').textContent = new Date().toLocaleTimeString('en-US',{hour:'2-digit',minute:'2-digit'});
}

function navigate(page, el) {
  event.preventDefault();
  document.querySelectorAll('.nav-link').forEach(n => n.classList.remove('active'));
  el.classList.add('active');
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.getElementById('page-'+page).classList.add('active');
  const titles = {menu:'Menu Items',orders:'Orders',inventory:'Inventory',settings:'Settings'};
  document.getElementById('pageTitle').textContent = titles[page];
  const addBtn = document.getElementById('addBtn');
  if (page==='inventory'||page==='settings') { addBtn.style.display='none'; }
  else {
    addBtn.style.display='';
    addBtn.innerHTML = page==='orders' ? '<i class="bi bi-plus-lg me-1"></i>New Order' : '<i class="bi bi-plus-lg me-1"></i>Add Item';
  }
  if(page==='menu') renderMenu();
  if(page==='orders') renderOrders();
  if(page==='inventory') renderInventory();
  if(page==='settings') renderSettings();
}

function renderMenu() {
  const search = document.getElementById('menuSearch').value.toLowerCase();
  const cat = document.getElementById('catFilter').value;
  const stock = document.getElementById('stockFilter').value;
  let f = menuItems.filter(i => {
    if(search && !i.name.toLowerCase().includes(search) && !i.desc.toLowerCase().includes(search)) return false;
    if(cat && i.cat!==cat) return false;
    if(stock && i.stock!==stock) return false;
    return true;
  });
  const inStock = menuItems.filter(i=>i.stock==='In Stock').length;
  const cats = [...new Set(menuItems.map(i=>i.cat))].length;
  const avg = menuItems.length?(menuItems.reduce((s,i)=>s+i.price,0)/menuItems.length).toFixed(2):0;
  document.getElementById('menuStats').innerHTML = `
    <div class="col-3"><div class="stat-card"><div class="stat-value">${menuItems.length}</div><div class="stat-label">Total Items</div></div></div>
    <div class="col-3"><div class="stat-card"><div class="stat-value">$${avg}</div><div class="stat-label">Avg Price</div></div></div>
    <div class="col-3"><div class="stat-card"><div class="stat-value">${inStock}</div><div class="stat-label">In Stock</div></div></div>
    <div class="col-3"><div class="stat-card"><div class="stat-value">${cats}</div><div class="stat-label">Categories</div></div></div>`;
  const cc={Espresso:'espresso',Latte:'latte',Cold:'cold',Tea:'tea',Pastry:'pastry',Other:'other'};
  const sc={'In Stock':'in','Low Stock':'low','Out of Stock':'out'};
  document.getElementById('menuBody').innerHTML = f.length ? f.map((item,idx)=>`
    <tr>
      <td class="text-secondary" style="font-size:12px">${idx+1}</td>
      <td><div class="item-name">${item.name}</div><div class="item-desc">${item.desc}</div></td>
      <td><span class="cat-badge cat-${cc[item.cat]||'other'}">${item.cat}</span></td>
      <td>$${item.price.toFixed(2)}</td>
      <td><span class="stock-badge stock-${sc[item.stock]}">${item.stock}</span></td>
      <td><div class="d-flex gap-1">
        <button class="icon-btn edit" onclick="openEditModal(${item.id})"><i class="bi bi-pencil"></i></button>
        <button class="icon-btn del" onclick="deleteItem(${item.id})"><i class="bi bi-trash"></i></button>
      </div></td>
    </tr>`).join('') : `<tr><td colspan="6"><div class="empty-state"><div class="empty-icon">☕</div><div>No items found</div></div></td></tr>`;
}

function renderOrders() {
  const search = document.getElementById('orderSearch').value.toLowerCase();
  const sf = document.getElementById('orderStatusFilter').value;
  let f = orders.filter(o => {
    if(search && !o.customer.toLowerCase().includes(search) && !o.id.toLowerCase().includes(search)) return false;
    if(sf && o.status!==sf) return false;
    return true;
  });
  const pending = orders.filter(o=>o.status==='Pending').length;
  const preparing = orders.filter(o=>o.status==='Preparing').length;
  const revenue = orders.filter(o=>o.status==='Completed').reduce((s,o)=>s+o.total,0);
  document.getElementById('orderStats').innerHTML = `
    <div class="col-3"><div class="stat-card"><div class="stat-value">${orders.length}</div><div class="stat-label">Total Orders</div></div></div>
    <div class="col-3"><div class="stat-card"><div class="stat-value">${pending}</div><div class="stat-label">Pending</div></div></div>
    <div class="col-3"><div class="stat-card"><div class="stat-value">${preparing}</div><div class="stat-label">Preparing</div></div></div>
    <div class="col-3"><div class="stat-card"><div class="stat-value">$${revenue.toFixed(2)}</div><div class="stat-label">Revenue Today</div></div></div>`;
  const sc={Pending:'pending',Preparing:'preparing',Ready:'ready',Completed:'completed'};
  document.getElementById('ordersContainer').innerHTML = f.length ? f.map(o=>`
    <div class="order-card">
      <div class="d-flex align-items-center gap-3 flex-wrap">
        <div class="flex-grow-1">
          <div class="order-id">${o.id} · ${o.time}</div>
          <div class="order-customer">${o.customer}</div>
          <div class="order-items-list">${o.items.map(i=>`${i.name} ×${i.qty}`).join(', ')}</div>
        </div>
        <div class="order-total">$${o.total.toFixed(2)}</div>
        <span class="os-badge os-${sc[o.status]}">${o.status}</span>
        <div class="d-flex gap-2 align-items-center">
          <select class="status-select" onchange="updateOrderStatus('${o.id}',this.value)">
            <option ${o.status==='Pending'?'selected':''}>Pending</option>
            <option ${o.status==='Preparing'?'selected':''}>Preparing</option>
            <option ${o.status==='Ready'?'selected':''}>Ready</option>
            <option ${o.status==='Completed'?'selected':''}>Completed</option>
          </select>
          <button class="icon-btn del" onclick="deleteOrder('${o.id}')"><i class="bi bi-trash"></i></button>
        </div>
      </div>
    </div>`).join('') : `<div class="empty-state"><div class="empty-icon">📋</div><div>No orders found</div></div>`;
}

function updateOrderStatus(id,status) {
  const o=orders.find(o=>o.id===id);
  if(o){o.status=status;renderOrders();showToast(`Order ${id} marked as ${status}`);}
}
function deleteOrder(id) { orders=orders.filter(o=>o.id!==id); renderOrders(); showToast('Order removed'); }

function renderInventory() {
  const low=inventory.filter(i=>i.qty/i.max<0.3).length;
  const total=inventory.reduce((s,i)=>s+i.qty,0);
  document.getElementById('invStats').innerHTML = `
    <div class="col-3"><div class="stat-card"><div class="stat-value">${inventory.length}</div><div class="stat-label">Total Items</div></div></div>
    <div class="col-3"><div class="stat-card"><div class="stat-value">${total}</div><div class="stat-label">Total Units</div></div></div>
    <div class="col-3"><div class="stat-card"><div class="stat-value">${low}</div><div class="stat-label">Low Stock</div></div></div>
    <div class="col-3"><div class="stat-card"><div class="stat-value">${inventory.length-low}</div><div class="stat-label">Well Stocked</div></div></div>`;
  document.getElementById('invContainer').innerHTML = inventory.map(item=>{
    const pct=Math.round((item.qty/item.max)*100);
    const color=pct<25?'#C0392B':pct<50?'#B8860B':'#2D7A4F';
    return `<div class="inv-card">
      <div class="d-flex align-items-center gap-3">
        <div class="inv-icon">${item.icon}</div>
        <div class="flex-grow-1">
          <div class="fw-semibold" style="font-size:14px">${item.name}</div>
          <div class="text-secondary" style="font-size:11px">${item.unit}</div>
        </div>
        <div style="width:200px">
          <div class="inv-bar-bg"><div class="inv-bar-fill" style="width:${pct}%;background:${color}"></div></div>
          <div class="text-secondary mt-1" style="font-size:10px">${pct}% of max (${item.max} ${item.unit})</div>
        </div>
        <div class="d-flex align-items-center gap-2">
          <button class="qty-btn" onclick="changeQty(${item.id},-1)">−</button>
          <span class="qty-num">${item.qty}</span>
          <button class="qty-btn" onclick="changeQty(${item.id},1)">+</button>
        </div>
      </div>
    </div>`;
  }).join('');
}

function changeQty(id,delta) {
  const item=inventory.find(i=>i.id===id);
  if(item){item.qty=Math.max(0,Math.min(item.max,item.qty+delta));renderInventory();}
}

function renderSettings() {
  document.getElementById('catGrid').innerHTML = categories.map(c=>`
    <span class="cat-tag">${c} <span onclick="removeCategory('${c}')" style="opacity:0.5">×</span></span>
  `).join('')+`<span class="cat-add" onclick="addCategory()"><i class="bi bi-plus"></i> Add Category</span>`;
}

function removeCategory(cat) { categories=categories.filter(c=>c!==cat); renderSettings(); showToast(`Removed "${cat}"`); }
function addCategory() {
  const name=prompt('New category name:');
  if(name&&name.trim()){categories.push(name.trim());renderSettings();showToast(`Added "${name.trim()}"`);}
}
function resetOrders() { if(confirm('Clear all order history?')){orders=[];showToast('All orders cleared');} }
function resetInventory() { if(confirm('Reset all inventory?')){inventory.forEach(i=>i.qty=Math.round(i.max*0.6));showToast('Inventory reset');} }

function openAddModal() {
  const active=document.querySelector('.page.active').id;
  if(active==='page-orders'){openOrderModal();return;}
  editingId=null;
  document.getElementById('itemModalTitle').textContent='Add New Item';
  ['fi-name','fi-desc','fi-price'].forEach(id=>document.getElementById(id).value='');
  document.getElementById('fi-cat').value='Espresso';
  document.getElementById('fi-stock').value='In Stock';
  itemModalBS.show();
}

function openEditModal(id) {
  const item=menuItems.find(i=>i.id===id); if(!item) return;
  editingId=id;
  document.getElementById('itemModalTitle').textContent='Edit Item';
  document.getElementById('fi-name').value=item.name;
  document.getElementById('fi-desc').value=item.desc;
  document.getElementById('fi-price').value=item.price;
  document.getElementById('fi-cat').value=item.cat;
  document.getElementById('fi-stock').value=item.stock;
  itemModalBS.show();
}

function saveItem() {
  const name=document.getElementById('fi-name').value.trim();
  const desc=document.getElementById('fi-desc').value.trim();
  const price=parseFloat(document.getElementById('fi-price').value);
  const cat=document.getElementById('fi-cat').value;
  const stock=document.getElementById('fi-stock').value;
  if(!name||isNaN(price)){showToast('Please fill in all required fields');return;}
  if(editingId){Object.assign(menuItems.find(i=>i.id===editingId),{name,desc,price,cat,stock});showToast(`"${name}" updated!`);}
  else{menuItems.push({id:nextItemId++,name,desc,price,cat,stock});showToast(`"${name}" added!`);}
  itemModalBS.hide(); renderMenu();
}

function deleteItem(id) {
  const item=menuItems.find(i=>i.id===id);
  if(confirm(`Delete "${item.name}"?`)){menuItems=menuItems.filter(i=>i.id!==id);renderMenu();showToast(`"${item.name}" deleted`);}
}

function openOrderModal() {
  orderQtys={};
  const avail=menuItems.filter(i=>i.stock!=='Out of Stock');
  avail.forEach(i=>orderQtys[i.id]=1);
  document.getElementById('orderItemsList').innerHTML=avail.map(item=>`
    <div class="oi-row">
      <input type="checkbox" class="form-check-input" id="oi-${item.id}" style="width:16px;height:16px;cursor:pointer" onchange="updateOrderTotal()">
      <label for="oi-${item.id}" class="oi-name" style="cursor:pointer">${item.name}</label>
      <span class="oi-price">$${item.price.toFixed(2)}</span>
      <div class="oi-qty-wrap">
        <button class="oi-qty-btn" onclick="changeOiQty(${item.id},-1)">−</button>
        <span class="oi-qty-num" id="oiq-${item.id}">1</span>
        <button class="oi-qty-btn" onclick="changeOiQty(${item.id},1)">+</button>
      </div>
    </div>`).join('');
  updateOrderTotal();
  document.getElementById('ord-customer').value='';
  orderModalBS.show();
}

function changeOiQty(id,delta) {
  orderQtys[id]=Math.max(1,(orderQtys[id]||1)+delta);
  document.getElementById('oiq-'+id).textContent=orderQtys[id];
  updateOrderTotal();
}

function updateOrderTotal() {
  let total=0;
  menuItems.forEach(item=>{
    const chk=document.getElementById('oi-'+item.id);
    if(chk&&chk.checked) total+=item.price*(orderQtys[item.id]||1);
  });
  document.getElementById('orderTotalDisplay').textContent='$'+total.toFixed(2);
}

function placeOrder() {
  const customer=document.getElementById('ord-customer').value.trim();
  if(!customer){showToast('Please enter customer name');return;}
  const items=[];let total=0;
  menuItems.forEach(item=>{
    const chk=document.getElementById('oi-'+item.id);
    if(chk&&chk.checked){const qty=orderQtys[item.id]||1;items.push({name:item.name,qty,price:item.price});total+=item.price*qty;}
  });
  if(!items.length){showToast('Please select at least one item');return;}
  const time=new Date().toLocaleTimeString('en-US',{hour:'2-digit',minute:'2-digit'});
  const id='ORD-'+String(nextOrderId++).padStart(3,'0');
  orders.unshift({id,customer,items,total,status:'Pending',time});
  orderModalBS.hide(); renderOrders(); showToast(`Order ${id} placed for ${customer}!`);
}

function showToast(msg) {
  document.getElementById('toastMsg').textContent=msg;
  new bootstrap.Toast(document.getElementById('brewToast'),{delay:2800}).show();
}