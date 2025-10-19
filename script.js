/* VSOL Business Manager Script
 * This script manages application state, persistence via localStorage,
 * and user interface interactions. It supports customers, items,
 * invoices with discount and GST back-calculation, IRP upload, and
 * E‑Way bill generation. Data is stored locally in the browser.
 */

// Application data structure
const AppData = {
    customers: [],        // list of customers (and suppliers)
    items: [],            // inventory items
    invoices: [],         // sales invoices
    purchases: [],        // purchase invoices
    payments: [],         // payments received against invoices
    recurringInvoices: [],// recurring invoice templates
    recurringBills: [],   // recurring bill templates (for purchases)
    bankAccounts: [],     // bank account records
    ewayBills: [],        // e‑way bills
    quotes: [],          // sales quotes (estimates)
    salesOrders: [],      // sales orders
    purchaseOrders: [],   // purchase orders
    creditNotes: [],      // credit notes
    documents: [],        // uploaded documents
    settings: {
        companyName: 'Vaibwork PVT LTD',
        companyPhone: '',
        companyAddress: '',
        companyGstin: '',
        invoicePrefix: 'VSOL',
        logo: '',
        signature: ''
    }
};

// Load stored data from localStorage
function loadData() {
    try {
        const c = localStorage.getItem('vsol_customers');
        const i = localStorage.getItem('vsol_items');
        const inv = localStorage.getItem('vsol_invoices');
        const pur = localStorage.getItem('vsol_purchases');
        const pay = localStorage.getItem('vsol_payments');
        const recInv = localStorage.getItem('vsol_recurring_invoices');
        const recBill = localStorage.getItem('vsol_recurring_bills');
        const bank = localStorage.getItem('vsol_bankaccounts');
        const ewb = localStorage.getItem('vsol_ewaybills');
        const quo = localStorage.getItem('vsol_quotes');
        const so  = localStorage.getItem('vsol_sales_orders');
        const po  = localStorage.getItem('vsol_purchase_orders');
        const cn  = localStorage.getItem('vsol_credit_notes');
        const docs= localStorage.getItem('vsol_documents');
        const s = localStorage.getItem('vsol_settings');
        AppData.customers = c ? JSON.parse(c) : [];
        AppData.items = i ? JSON.parse(i) : [];
        AppData.invoices = inv ? JSON.parse(inv) : [];
        AppData.purchases = pur ? JSON.parse(pur) : [];
        AppData.payments = pay ? JSON.parse(pay) : [];
        AppData.recurringInvoices = recInv ? JSON.parse(recInv) : [];
        AppData.recurringBills = recBill ? JSON.parse(recBill) : [];
        AppData.bankAccounts = bank ? JSON.parse(bank) : [];
        AppData.ewayBills = ewb ? JSON.parse(ewb) : [];
        AppData.quotes = quo ? JSON.parse(quo) : [];
        AppData.salesOrders = so ? JSON.parse(so) : [];
        AppData.purchaseOrders = po ? JSON.parse(po) : [];
        AppData.creditNotes = cn ? JSON.parse(cn) : [];
        AppData.documents = docs ? JSON.parse(docs) : [];
        if (s) {
            AppData.settings = Object.assign(AppData.settings, JSON.parse(s));
        }
    } catch (err) {
        console.error('Error loading data', err);
        localStorage.clear();
    }
}

// Persist data to localStorage
function saveData() {
    localStorage.setItem('vsol_customers', JSON.stringify(AppData.customers));
    localStorage.setItem('vsol_items', JSON.stringify(AppData.items));
    localStorage.setItem('vsol_invoices', JSON.stringify(AppData.invoices));
    localStorage.setItem('vsol_purchases', JSON.stringify(AppData.purchases));
    localStorage.setItem('vsol_payments', JSON.stringify(AppData.payments));
    localStorage.setItem('vsol_recurring_invoices', JSON.stringify(AppData.recurringInvoices));
    localStorage.setItem('vsol_recurring_bills', JSON.stringify(AppData.recurringBills));
    localStorage.setItem('vsol_bankaccounts', JSON.stringify(AppData.bankAccounts));
    localStorage.setItem('vsol_ewaybills', JSON.stringify(AppData.ewayBills));
    localStorage.setItem('vsol_quotes', JSON.stringify(AppData.quotes));
    localStorage.setItem('vsol_sales_orders', JSON.stringify(AppData.salesOrders));
    localStorage.setItem('vsol_purchase_orders', JSON.stringify(AppData.purchaseOrders));
    localStorage.setItem('vsol_credit_notes', JSON.stringify(AppData.creditNotes));
    localStorage.setItem('vsol_documents', JSON.stringify(AppData.documents));
    localStorage.setItem('vsol_settings', JSON.stringify(AppData.settings));
}

// Generate next document number given prefix and existing docs
function generateDocumentNumber(prefix, existing) {
    let max = 0;
    existing.forEach(doc => {
        const num = parseInt(doc.number.replace(prefix, ''));
        if (!isNaN(num) && num > max) max = num;
    });
    return prefix + (max + 1).toString().padStart(3, '0');
}

// Initialize application with login check
document.addEventListener('DOMContentLoaded', () => {
    loadData();
    // On load, check if a user is logged in and render accordingly
    checkLogin();
});

/*
 * User authentication helpers
 * VSOL uses a simple localStorage based user directory stored under
 * `vsol_users` to support login, device tracking, and session management.
 */

// Load the list of registered users from localStorage
function loadUsers() {
    const u = localStorage.getItem('vsol_users');
    return u ? JSON.parse(u) : [];
}

// Save the list of users back to localStorage
function saveUsers(users) {
    localStorage.setItem('vsol_users', JSON.stringify(users));
}

// Record a device login for the given user object. Generates a device ID and stores
// name and timestamp. After updating the user record, the updated users list is saved.
function recordDevice(user, deviceName) {
    if (!user.devices) user.devices = [];
    const devId = 'DEV' + Date.now().toString(36) + Math.random().toString(36).substring(2, 5);
    user.devices.push({ id: devId, name: deviceName, loginTime: new Date().toISOString() });
    // Update the stored users array
    const users = loadUsers();
    const idx = users.findIndex(u => u.id === user.id);
    if (idx >= 0) {
        users[idx] = user;
        saveUsers(users);
    }
}

// Check current login status and show either login form or the application
function checkLogin() {
    const loggedId = localStorage.getItem('vsol_logged_in_user');
    const loginSection = document.getElementById('login-section');
    const appContainer = document.getElementById('app-container');
    const logoutBtn = document.getElementById('logout-btn');
    if (!loggedId) {
        // Not logged in: show login section, hide app
        if (loginSection) loginSection.style.display = 'block';
        if (appContainer) appContainer.style.display = 'none';
        if (logoutBtn) logoutBtn.style.display = 'none';
        // Attach login handler
        const loginForm = document.getElementById('login-form');
        if (loginForm) {
            loginForm.onsubmit = event => {
                event.preventDefault();
                const id = document.getElementById('login-id').value.trim();
                const pwd = document.getElementById('login-password').value.trim();
                if (!id || !pwd) {
                    alert('Please enter your VSOL ID and password');
                    return;
                }
                const users = loadUsers();
                const user = users.find(u => u.id === id && u.password === pwd);
                if (!user) {
                    alert('Invalid credentials');
                    return;
                }
                // Record device name
                let deviceName = prompt('Enter device name (optional):');
                if (!deviceName) {
                    deviceName = 'Device-' + Math.floor(Math.random() * 10000);
                }
                recordDevice(user, deviceName);
                // Set logged in ID and reload application
                localStorage.setItem('vsol_logged_in_user', user.id);
                // Hide login and show app
                if (loginSection) loginSection.style.display = 'none';
                if (appContainer) appContainer.style.display = 'flex';
                if (logoutBtn) logoutBtn.style.display = 'inline-block';
                // Initialize the app features
                initNavigation();
                renderAll();
                attachButtonHandlers();
                applySettingsToForm();
            };
        }
    } else {
        // Already logged in: hide login and show app
        if (loginSection) loginSection.style.display = 'none';
        if (appContainer) appContainer.style.display = 'flex';
        if (logoutBtn) logoutBtn.style.display = 'inline-block';
        // Initialize app if not already initialized
        initNavigation();
        renderAll();
        attachButtonHandlers();
        applySettingsToForm();
        // Attach logout handler
        if (logoutBtn) {
            logoutBtn.onclick = () => {
                if (confirm('Logout from VSOL?')) {
                    localStorage.removeItem('vsol_logged_in_user');
                    // Optionally reload the page to clear state
                    location.reload();
                }
            };
        }
    }
}

// Navigation handling
function initNavigation() {
    const navItems = document.querySelectorAll('#sidebar .nav-item');
    navItems.forEach(item => {
        item.addEventListener('click', () => {
            navItems.forEach(i => i.classList.remove('active'));
            item.classList.add('active');
            document.querySelectorAll('.section').forEach(sec => sec.classList.remove('active-section'));
            const target = item.getAttribute('data-target');
            const sec = document.getElementById(target);
            if (sec) sec.classList.add('active-section');
        });
    });
}

// Render all sections
function renderAll() {
    renderDashboard();
    renderCustomers();
    renderItems();
    renderInvoices();
    renderPurchases();
    renderPayments();
    renderRecurringInvoices();
    renderRecurringBills();
    renderBanking();
    renderEWayBills();
    // Additional modules
    renderQuotes();
    renderSalesOrders();
    renderPurchaseOrders();
    renderCreditNotes();
    renderDocuments();
    // reports and settings handled separately
}

// Dashboard summary
function renderDashboard() {
    let totalSales = 0;
    AppData.invoices.forEach(inv => {
        totalSales += inv.total || 0;
    });
    let totalPurchases = 0;
    AppData.purchases.forEach(pur => {
        totalPurchases += pur.total || 0;
    });
    let stockValue = AppData.items.reduce((sum, it) => sum + (it.price || 0) * (it.quantity || 0), 0);
    document.getElementById('dashboard-sales').textContent = '₹' + totalSales.toFixed(2);
    document.getElementById('dashboard-purchases').textContent = '₹' + totalPurchases.toFixed(2);
    document.getElementById('dashboard-stock').textContent = '₹' + stockValue.toFixed(2);
}

// Customers
function renderCustomers() {
    const tbody = document.querySelector('#customer-table tbody');
    tbody.innerHTML = '';
    AppData.customers.forEach((cust, idx) => {
        const tr = document.createElement('tr');
        tr.innerHTML = `<td>${cust.name}</td><td>${cust.phone || ''}</td><td>${cust.email || ''}</td><td>${cust.gstin || ''}</td><td>${cust.address || ''}</td>` +
            `<td><button class="primary-btn small" data-action="edit" data-index="${idx}">Edit</button>` +
            ` <button class="primary-btn small" data-action="delete" data-index="${idx}">Delete</button></td>`;
        tbody.appendChild(tr);
    });
    tbody.querySelectorAll('button').forEach(btn => {
        const idx = parseInt(btn.getAttribute('data-index'));
        const action = btn.getAttribute('data-action');
        btn.addEventListener('click', () => {
            if (action === 'edit') {
                showAddCustomerForm(AppData.customers[idx], idx);
            } else if (action === 'delete') {
                if (confirm('Delete this customer?')) {
                    AppData.customers.splice(idx, 1);
                    saveData();
                    renderCustomers();
                }
            }
        });
    });
}

function showAddCustomerForm(data = {}, index = null) {
    const formHTML = `
        <h3>${index !== null ? 'Edit Customer' : 'Add Customer'}</h3>
        <form id="customer-form">
            <label>Name</label><input type="text" id="cust-name" value="${data.name || ''}" required>
            <label>Phone</label><input type="text" id="cust-phone" value="${data.phone || ''}">
            <label>Email</label><input type="email" id="cust-email" value="${data.email || ''}">
            <label>GSTIN</label><input type="text" id="cust-gstin" value="${data.gstin || ''}">
            <label>Address</label><textarea id="cust-address">${data.address || ''}</textarea>
            <div style="text-align:right;margin-top:1rem;">
                <button type="submit" class="primary-btn">Save</button>
                <button type="button" class="primary-btn" id="cancel-btn" style="background:#ccc;color:#333;margin-left:0.5rem;">Cancel</button>
            </div>
        </form>
    `;
    openModal(formHTML);
    document.getElementById('cancel-btn').addEventListener('click', closeModal);
    document.getElementById('customer-form').addEventListener('submit', e => {
        e.preventDefault();
        const cust = {
            name: document.getElementById('cust-name').value.trim(),
            phone: document.getElementById('cust-phone').value.trim(),
            email: document.getElementById('cust-email').value.trim(),
            gstin: document.getElementById('cust-gstin').value.trim(),
            address: document.getElementById('cust-address').value.trim()
        };
        if (cust.name === '') {
            alert('Name is required');
            return;
        }
        if (index !== null) {
            AppData.customers[index] = cust;
        } else {
            AppData.customers.push(cust);
        }
        saveData();
        renderCustomers();
        closeModal();
    });
}

// Items
function renderItems() {
    const tbody = document.querySelector('#item-table tbody');
    tbody.innerHTML = '';
    AppData.items.forEach((item, idx) => {
        const tr = document.createElement('tr');
        tr.innerHTML = `<td>${item.name}</td><td>${item.sku || ''}</td><td>${item.price.toFixed(2)}</td><td>${item.quantity}</td>` +
            `<td><button class="primary-btn small" data-action="edit" data-index="${idx}">Edit</button> ` +
            `<button class="primary-btn small" data-action="delete" data-index="${idx}">Delete</button></td>`;
        tbody.appendChild(tr);
    });
    tbody.querySelectorAll('button').forEach(btn => {
        const idx = parseInt(btn.getAttribute('data-index'));
        const action = btn.getAttribute('data-action');
        btn.addEventListener('click', () => {
            if (action === 'edit') {
                showAddItemForm(AppData.items[idx], idx);
            } else if (action === 'delete') {
                if (confirm('Delete this item?')) {
                    AppData.items.splice(idx, 1);
                    saveData();
                    renderItems();
                    renderDashboard();
                }
            }
        });
    });
}

function showAddItemForm(data = {}, index = null) {
    const formHTML = `
        <h3>${index !== null ? 'Edit Item' : 'Add Item'}</h3>
        <form id="item-form">
            <label>Name</label><input type="text" id="item-name" value="${data.name || ''}" required>
            <label>SKU</label><input type="text" id="item-sku" value="${data.sku || ''}">
            <label>Price (₹) <small>(per unit, excluding GST)</small></label><input type="number" id="item-price" min="0" step="0.01" value="${data.price != null ? data.price : ''}" required>
            <label>Quantity</label><input type="number" id="item-qty" min="0" step="1" value="${data.quantity != null ? data.quantity : ''}" required>
            <div style="text-align:right;margin-top:1rem;">
                <button type="submit" class="primary-btn">Save</button>
                <button type="button" class="primary-btn" id="cancel-btn" style="background:#ccc;color:#333;margin-left:0.5rem;">Cancel</button>
            </div>
        </form>
    `;
    openModal(formHTML);
    document.getElementById('cancel-btn').addEventListener('click', closeModal);
    document.getElementById('item-form').addEventListener('submit', e => {
        e.preventDefault();
        const item = {
            name: document.getElementById('item-name').value.trim(),
            sku: document.getElementById('item-sku').value.trim(),
            price: parseFloat(document.getElementById('item-price').value) || 0,
            quantity: parseInt(document.getElementById('item-qty').value) || 0
        };
        if (item.name === '') {
            alert('Item name is required');
            return;
        }
        if (index !== null) {
            AppData.items[index] = item;
        } else {
            AppData.items.push(item);
        }
        saveData();
        renderItems();
        renderDashboard();
        closeModal();
    });
}

// Invoices
function renderInvoices() {
    renderOngoingInvoices();
    renderIRPInvoices();
    renderDashboard();
}

function renderOngoingInvoices() {
    const tbody = document.querySelector('#invoice-table-ongoing tbody');
    tbody.innerHTML = '';
    AppData.invoices.forEach((inv, idx) => {
        if (inv.uploadedToIRP) return;
        const tr = document.createElement('tr');
        tr.innerHTML = `<td>${inv.number}</td><td>${inv.date}</td><td>${inv.customerName}</td><td>${inv.total.toFixed(2)}</td>` +
            `<td><button class="primary-btn small" data-action="view" data-index="${idx}">View</button> ` +
            `<button class="primary-btn small" data-action="upload" data-index="${idx}">Upload to IRP</button> ` +
            `<button class="primary-btn small" data-action="delete" data-index="${idx}">Delete</button></td>`;
        tbody.appendChild(tr);
    });
    tbody.querySelectorAll('button').forEach(btn => {
        const idx = parseInt(btn.getAttribute('data-index'));
        const action = btn.getAttribute('data-action');
        btn.addEventListener('click', () => {
            if (action === 'view') {
                showInvoiceDetails(AppData.invoices[idx]);
            } else if (action === 'upload') {
                uploadInvoiceToIRP(idx);
            } else if (action === 'delete') {
                if (confirm('Delete this invoice?')) {
                    AppData.invoices.splice(idx, 1);
                    saveData();
                    renderInvoices();
                }
            }
        });
    });
}

function renderIRPInvoices() {
    const tbody = document.querySelector('#invoice-table-irp tbody');
    tbody.innerHTML = '';
    AppData.invoices.forEach((inv, idx) => {
        if (!inv.uploadedToIRP) return;
        const tr = document.createElement('tr');
        tr.innerHTML = `<td>${inv.number}</td><td>${inv.date}</td><td>${inv.customerName}</td><td>${inv.irn || ''}</td><td>${inv.total.toFixed(2)}</td>` +
            `<td><button class="primary-btn small" data-action="view" data-index="${idx}">View</button> ` +
            `<button class="primary-btn small" data-action="delete" data-index="${idx}">Delete</button></td>`;
        tbody.appendChild(tr);
    });
    tbody.querySelectorAll('button').forEach(btn => {
        const idx = parseInt(btn.getAttribute('data-index'));
        const action = btn.getAttribute('data-action');
        btn.addEventListener('click', () => {
            if (action === 'view') {
                showInvoiceDetails(AppData.invoices[idx]);
            } else if (action === 'delete') {
                if (confirm('Delete this invoice?')) {
                    AppData.invoices.splice(idx, 1);
                    saveData();
                    renderInvoices();
                }
            }
        });
    });
}

// Show add invoice form
function showAddInvoiceForm() {
    if (AppData.customers.length === 0 || AppData.items.length === 0) {
        alert('Please add customers and items before creating invoices.');
        return;
    }
    // Customer options
    let custOptions = '';
    AppData.customers.forEach((c, idx) => {
        custOptions += `<option value="${idx}">${c.name}</option>`;
    });
    // Item options (for each row)
    let itemOptions = '';
    AppData.items.forEach((it, idx) => {
        itemOptions += `<option value="${idx}">${it.name} (₹${it.price})</option>`;
    });
    const today = new Date().toISOString().split('T')[0];
    const formHTML = `
        <h3>Create Invoice</h3>
        <form id="invoice-form">
            <label>Customer</label>
            <select id="inv-customer" required>${custOptions}</select>
            <label>Date</label>
            <input type="date" id="inv-date" value="${today}" required>
            <h4>Items</h4>
            <div id="inv-items-container"></div>
            <button type="button" id="add-inv-item" class="primary-btn">Add Item</button>
            <label>Discount (₹)</label>
            <input type="number" id="inv-discount" min="0" step="0.01" value="0">
            <label>GST Rate (%)</label>
            <select id="inv-gst-rate">
                <option value="0">0%</option>
                <option value="5">5%</option>
                <option value="12">12%</option>
                <option value="18">18%</option>
                <option value="28">28%</option>
            </select>
            <div id="inv-summary" style="margin-top:1rem;">
                <p><strong>Subtotal:</strong> ₹<span id="inv-subtotal">0.00</span></p>
                <p><strong>Discount:</strong> ₹<span id="inv-discount-display">0.00</span></p>
                <p><strong>Taxable Amount:</strong> ₹<span id="inv-taxable">0.00</span></p>
                <p><strong>GST Amount:</strong> ₹<span id="inv-gst-amount">0.00</span></p>
                <p style="font-weight:bold;">Grand Total: ₹<span id="inv-grand-total">0.00</span></p>
            </div>
            <div style="text-align:right;margin-top:1rem;">
                <button type="submit" class="primary-btn">Save Invoice</button>
                <button type="button" class="primary-btn" id="cancel-btn" style="background:#ccc;color:#333;margin-left:0.5rem;">Cancel</button>
            </div>
        </form>
    `;
    openModal(formHTML);
    document.getElementById('cancel-btn').addEventListener('click', closeModal);
    const itemsContainer = document.getElementById('inv-items-container');
    const gstRateEl = document.getElementById('inv-gst-rate');
    const subtotalSpan = document.getElementById('inv-subtotal');
    const discountSpan = document.getElementById('inv-discount-display');
    const taxableSpan = document.getElementById('inv-taxable');
    const gstAmountSpan = document.getElementById('inv-gst-amount');
    const grandTotalSpan = document.getElementById('inv-grand-total');
    // Add first item row
    addInvoiceItemRow(itemsContainer, itemOptions, gstRateEl, subtotalSpan, discountSpan, taxableSpan, gstAmountSpan, grandTotalSpan);
    document.getElementById('add-inv-item').addEventListener('click', () => {
        addInvoiceItemRow(itemsContainer, itemOptions, gstRateEl, subtotalSpan, discountSpan, taxableSpan, gstAmountSpan, grandTotalSpan);
    });
    // Update totals on discount or GST change
    document.getElementById('inv-discount').addEventListener('input', () => {
        updateInvoiceTotal(itemsContainer, subtotalSpan, discountSpan, taxableSpan, gstAmountSpan, grandTotalSpan, gstRateEl);
    });
    gstRateEl.addEventListener('change', () => {
        // Update inclusive price for each row when GST rate changes
        itemsContainer.querySelectorAll('.inv-item-row').forEach(row => {
            const rateInput = row.querySelector('.item-rate');
            const inclInput = row.querySelector('.item-incl');
            const rate = parseFloat(rateInput.value) || 0;
            const newIncl = rate * (1 + parseFloat(gstRateEl.value)/100);
            inclInput.value = newIncl.toFixed(2);
        });
        updateInvoiceTotal(itemsContainer, subtotalSpan, discountSpan, taxableSpan, gstAmountSpan, grandTotalSpan, gstRateEl);
    });
    document.getElementById('invoice-form').addEventListener('submit', e => {
        e.preventDefault();
        const custIndex = parseInt(document.getElementById('inv-customer').value);
        const date = document.getElementById('inv-date').value;
        const discountVal = parseFloat(document.getElementById('inv-discount').value) || 0;
        const gstRate = parseFloat(gstRateEl.value);
        const rows = itemsContainer.querySelectorAll('.inv-item-row');
        let items = [];
        let subtotal = 0;
        rows.forEach(row => {
            const itemIndex = parseInt(row.querySelector('.item-select').value);
            const qty = parseInt(row.querySelector('.item-qty').value);
            const rate = parseFloat(row.querySelector('.item-rate').value) || 0;
            if (isNaN(qty) || qty <= 0) return;
            const total = rate * qty;
            items.push({ itemIndex, quantity: qty, rate, total, name: AppData.items[itemIndex].name });
            subtotal += total;
            // Reduce stock now? Not until IRP upload? Here we subtract on invoice creation
            if (row.getAttribute('data-new') === 'true') {
                AppData.items[itemIndex].quantity -= qty;
            }
        });
        if (items.length === 0) {
            alert('Please add at least one item');
            return;
        }
        const taxable = Math.max(0, subtotal - discountVal);
        const gstAmount = taxable * (gstRate/100);
        const grandTotal = taxable + gstAmount;
        // Generate number
        const prefix = AppData.settings.invoicePrefix || 'VSOL';
        const number = generateDocumentNumber(prefix, AppData.invoices);
        const invoice = {
            number: number,
            date: date,
            customerName: AppData.customers[custIndex].name,
            customerIndex: custIndex,
            items: items,
            subtotal: subtotal,
            discount: discountVal,
            taxable: taxable,
            gstRate: gstRate,
            gstAmount: gstAmount,
            total: grandTotal,
            uploadedToIRP: false,
            irn: '',
            ackNo: '',
            ackDate: ''
        };
        AppData.invoices.push(invoice);
        saveData();
        renderInvoices();
        renderItems();
        closeModal();
        alert('Invoice saved successfully');
    });
}

// Add a row for invoice item selection
function addInvoiceItemRow(container, itemOptions, gstRateEl, subtotalSpan, discountSpan, taxableSpan, gstAmountSpan, grandTotalSpan) {
    const row = document.createElement('div');
    row.classList.add('inv-item-row');
    row.setAttribute('data-new', 'true');
    row.style.display = 'flex';
    row.style.gap = '0.5rem';
    row.style.marginTop = '0.5rem';
    row.innerHTML = `
        <select class="item-select" style="flex:2;">${itemOptions}</select>
        <input type="number" class="item-qty" style="flex:1;" min="1" value="1">
        <input type="number" class="item-rate" style="flex:1;" min="0" step="0.01" value="0">
        <input type="number" class="item-incl" style="flex:1;" min="0" step="0.01" value="0" placeholder="Incl. GST">
        <span class="item-total" style="flex:1;align-self:center;">₹0.00</span>
        <button type="button" class="remove-item-btn" style="flex:0;background:#ccc;border:none;border-radius:4px;padding:0 0.5rem;">x</button>
    `;
    container.appendChild(row);
    const select = row.querySelector('.item-select');
    const qtyInput = row.querySelector('.item-qty');
    const rateInput = row.querySelector('.item-rate');
    const inclInput = row.querySelector('.item-incl');
    const totalSpan = row.querySelector('.item-total');
    const removeBtn = row.querySelector('.remove-item-btn');
    // Set initial rate based on selected item
    const updateRateFromItem = () => {
        const idx = parseInt(select.value);
        const price = AppData.items[idx].price;
        rateInput.value = price.toFixed(2);
        // compute inclusive price
        const gstRate = parseFloat(gstRateEl.value);
        const incl = price * (1 + gstRate/100);
        inclInput.value = incl.toFixed(2);
        updateRowTotal();
    };
    const updateRowTotal = () => {
        const qty = parseInt(qtyInput.value) || 0;
        const rate = parseFloat(rateInput.value) || 0;
        const lineTotal = qty * rate;
        totalSpan.textContent = '₹' + lineTotal.toFixed(2);
        updateInvoiceTotal(container, subtotalSpan, discountSpan, taxableSpan, gstAmountSpan, grandTotalSpan, gstRateEl);
    };
    // Event listeners
    select.addEventListener('change', updateRateFromItem);
    qtyInput.addEventListener('input', updateRowTotal);
    rateInput.addEventListener('input', () => {
        // update inclusive price
        const rate = parseFloat(rateInput.value) || 0;
        const gstRate = parseFloat(gstRateEl.value);
        const incl = rate * (1 + gstRate/100);
        inclInput.value = incl.toFixed(2);
        updateRowTotal();
    });
    inclInput.addEventListener('input', () => {
        const inclVal = parseFloat(inclInput.value) || 0;
        const gstRate = parseFloat(gstRateEl.value);
        const rate = gstRate > 0 ? inclVal / (1 + gstRate/100) : inclVal;
        rateInput.value = rate.toFixed(2);
        updateRowTotal();
    });
    removeBtn.addEventListener('click', () => {
        row.remove();
        updateInvoiceTotal(container, subtotalSpan, discountSpan, taxableSpan, gstAmountSpan, grandTotalSpan, gstRateEl);
    });
    // initialize
    updateRateFromItem();
}

// Update invoice totals
function updateInvoiceTotal(container, subtotalSpan, discountSpan, taxableSpan, gstAmountSpan, grandTotalSpan, gstRateEl) {
    let subtotal = 0;
    container.querySelectorAll('.inv-item-row').forEach(row => {
        const qty = parseInt(row.querySelector('.item-qty').value) || 0;
        const rate = parseFloat(row.querySelector('.item-rate').value) || 0;
        subtotal += qty * rate;
    });
    const discountVal = parseFloat(document.getElementById('inv-discount').value) || 0;
    const taxable = Math.max(0, subtotal - discountVal);
    const gstRate = parseFloat(gstRateEl.value);
    const gstAmount = taxable * (gstRate/100);
    const grandTotal = taxable + gstAmount;
    subtotalSpan.textContent = subtotal.toFixed(2);
    discountSpan.textContent = discountVal.toFixed(2);
    taxableSpan.textContent = taxable.toFixed(2);
    gstAmountSpan.textContent = gstAmount.toFixed(2);
    grandTotalSpan.textContent = grandTotal.toFixed(2);
}

// Upload invoice to IRP
function uploadInvoiceToIRP(index) {
    const inv = AppData.invoices[index];
    if (!inv) return;
    // generate dummy IRN (random hex)
    const randHex = Array.from(crypto.getRandomValues(new Uint8Array(8))).map(b => b.toString(16).padStart(2, '0')).join('');
    inv.irn = randHex;
    inv.ackNo = Math.floor(100000000000 + Math.random() * 900000000000).toString();
    inv.ackDate = new Date().toISOString().split('T')[0];
    inv.uploadedToIRP = true;
    saveData();
    renderInvoices();
    alert('Invoice uploaded to IRP successfully. IRN: ' + inv.irn);
}

// Show invoice or e-invoice details
function showInvoiceDetails(inv) {
    // Determine doc type
    const isUploaded = inv.uploadedToIRP;
    const docTitle = isUploaded ? 'E‑Invoice' : 'Invoice';
    let itemsHTML = '';
    inv.items.forEach(item => {
        itemsHTML += `<tr><td>${item.name}</td><td>${item.quantity}</td><td>${item.rate.toFixed(2)}</td><td>${item.total.toFixed(2)}</td></tr>`;
    });
    const companyLogo = AppData.settings.logo ? `<img src="${AppData.settings.logo}" style="max-height:60px;margin-bottom:0.5rem;">` : '';
    const companyDetails = `<strong>${AppData.settings.companyName}</strong><br>${AppData.settings.companyAddress || ''}<br>${AppData.settings.companyPhone || ''}${AppData.settings.companyGstin ? '<br>GSTIN: ' + AppData.settings.companyGstin : ''}`;
    const cust = AppData.customers[inv.customerIndex] || {};
    const customerDetails = `<strong>${inv.customerName}</strong><br>${cust.address || ''}${cust.gstin ? '<br>GSTIN: ' + cust.gstin : ''}`;
    const html = `
        <div style="padding:1rem;font-size:14px;">
            <div style="display:flex;justify-content:space-between;align-items:flex-start;">
                <div style="flex:1;">${companyLogo}<div>${companyDetails}</div></div>
                <div style="text-align:right;flex:1;">
                    <h3 style="margin:0;">${docTitle}</h3>
                    <p><strong>${isUploaded ? 'IRN' : 'Invoice No'}:</strong> ${isUploaded ? inv.irn : inv.number}</p>
                    ${isUploaded ? `<p><strong>Ack No:</strong> ${inv.ackNo}</p><p><strong>Ack Date:</strong> ${inv.ackDate}</p>` : `<p><strong>Date:</strong> ${inv.date}</p>`}
                </div>
            </div>
            <div style="margin-top:1rem;">
                <h4 style="margin:0;">Bill To:</h4>
                <p>${customerDetails}</p>
            </div>
            <table style="width:100%;margin-top:1rem;border-collapse:collapse;">
                <thead><tr><th style="text-align:left;border-bottom:1px solid #ccc;">Item</th><th style="text-align:right;border-bottom:1px solid #ccc;">Qty</th><th style="text-align:right;border-bottom:1px solid #ccc;">Rate</th><th style="text-align:right;border-bottom:1px solid #ccc;">Amount</th></tr></thead>
                <tbody>${itemsHTML}</tbody>
            </table>
            <div style="text-align:right;margin-top:1rem;">
                <p><strong>Subtotal:</strong> ₹${inv.subtotal.toFixed(2)}</p>
                <p><strong>Discount:</strong> ₹${(inv.discount || 0).toFixed(2)}</p>
                <p><strong>Taxable Amount:</strong> ₹${inv.taxable.toFixed(2)}</p>
                ${inv.gstRate > 0 ? `<p><strong>GST (${inv.gstRate}%):</strong> ₹${inv.gstAmount.toFixed(2)}</p>` : ''}
                <p style="font-weight:bold;">Grand Total: ₹${inv.total.toFixed(2)}</p>
            </div>
            ${isUploaded ? `<p><em>Validated & signed by the IRP. Details have been auto‑populated to GST ANX‑1 & GST ANX‑2.</em></p>` : ''}
            <div style="text-align:right;margin-top:1rem;">
                ${!isUploaded ? `<button class="primary-btn" id="upload-irp-btn" style="margin-right:0.5rem;">Upload to IRP</button>` : ''}
                <button class="primary-btn" id="print-invoice" style="margin-right:0.5rem;">Download / Print</button>
                <button class="primary-btn" id="share-whatsapp" style="margin-right:0.5rem;">Share via WhatsApp</button>
                <button class="primary-btn" id="close-modal">Close</button>
            </div>
        </div>
    `;
    openModal(html);
    document.getElementById('close-modal').addEventListener('click', closeModal);
    if (!isUploaded) {
        document.getElementById('upload-irp-btn').addEventListener('click', () => {
            // find index and upload
            const idx = AppData.invoices.findIndex(x => x.number === inv.number);
            if (idx >= 0) uploadInvoiceToIRP(idx);
            closeModal();
        });
    }
    // Print/download
    const printBtn = document.getElementById('print-invoice');
    printBtn.addEventListener('click', () => {
        const printWindow = window.open('', '', 'height=650,width=900');
        printWindow.document.write('<html><head><title>' + docTitle + '</title>');
        printWindow.document.write('<style>body{font-family:Arial;}table{width:100%;border-collapse:collapse;}th,td{padding:8px;border:1px solid #ccc;}</style>');
        printWindow.document.write('</head><body>');
        printWindow.document.write(document.getElementById('modal-content').innerHTML);
        printWindow.document.write('</body></html>');
        printWindow.document.close();
        printWindow.focus();
        printWindow.print();
        printWindow.close();
    });
    // WhatsApp share
    const shareBtn = document.getElementById('share-whatsapp');
    shareBtn.addEventListener('click', () => {
        const phone = prompt('Enter recipient WhatsApp number with country code (e.g., 91XXXXXXXXXX):');
        if (!phone) return;
        let message = `${docTitle} Details\n`;
        message += `${docTitle} No: ${isUploaded ? inv.irn : inv.number}\nDate: ${inv.date}\nCustomer: ${inv.customerName}\n\n`;
        inv.items.forEach(item => {
            message += `${item.name} - Qty: ${item.quantity}, Rate: ₹${item.rate.toFixed(2)}, Amount: ₹${item.total.toFixed(2)}\n`;
        });
        message += `\nSubtotal: ₹${inv.subtotal.toFixed(2)}\nDiscount: ₹${(inv.discount || 0).toFixed(2)}\nTaxable: ₹${inv.taxable.toFixed(2)}\n`;
        if (inv.gstRate > 0) message += `GST (${inv.gstRate}%): ₹${inv.gstAmount.toFixed(2)}\n`;
        message += `Grand Total: ₹${inv.total.toFixed(2)}\n\nThank you!`;
        const url = 'https://wa.me/' + encodeURIComponent(phone) + '?text=' + encodeURIComponent(message);
        window.open(url, '_blank');
    });
}

// E‑Way Bills
function renderEWayBills() {
    const tbody = document.querySelector('#ewaybill-table tbody');
    tbody.innerHTML = '';
    AppData.ewayBills.forEach((bill, idx) => {
        const tr = document.createElement('tr');
        tr.innerHTML = `<td>${bill.number}</td><td>${bill.date}</td><td>${bill.invoiceNumber}</td><td>${bill.mode}</td><td>${bill.vehicleNumber}</td><td>${bill.distance}</td>` +
            `<td><button class="primary-btn small" data-action="view" data-index="${idx}">View</button> ` +
            `<button class="primary-btn small" data-action="delete" data-index="${idx}">Delete</button></td>`;
        tbody.appendChild(tr);
    });
    tbody.querySelectorAll('button').forEach(btn => {
        const idx = parseInt(btn.getAttribute('data-index'));
        const action = btn.getAttribute('data-action');
        btn.addEventListener('click', () => {
            if (action === 'view') {
                showEWayBillDetails(AppData.ewayBills[idx]);
            } else if (action === 'delete') {
                if (confirm('Delete this e‑Way bill?')) {
                    AppData.ewayBills.splice(idx, 1);
                    saveData();
                    renderEWayBills();
                }
            }
        });
    });
}

function showAddEWayBillForm() {
    // Only allow IRP invoices
    const irpInvoices = AppData.invoices.filter(inv => inv.uploadedToIRP);
    if (irpInvoices.length === 0) {
        alert('No e‑invoices available. Please upload invoices to IRP first.');
        return;
    }
    let invoiceOptions = '';
    irpInvoices.forEach((inv, idx) => {
        invoiceOptions += `<option value="${idx}">${inv.number} (₹${inv.total.toFixed(2)})</option>`;
    });
    const today = new Date().toISOString().split('T')[0];
    const formHTML = `
        <h3>Generate E‑Way Bill</h3>
        <form id="ewaybill-form">
            <label>Invoice</label>
            <select id="ewb-invoice" required>${invoiceOptions}</select>
            <label>Date</label><input type="date" id="ewb-date" value="${today}" required>
            <label>Mode of Transport</label>
            <select id="ewb-mode">
                <option value="Road">Road</option>
                <option value="Rail">Rail</option>
                <option value="Air">Air</option>
                <option value="Ship">Ship</option>
            </select>
            <label>Vehicle Number</label><input type="text" id="ewb-vehicle" required>
            <label>Transporter ID (optional)</label><input type="text" id="ewb-transporter">
            <label>Distance (km)</label><input type="number" id="ewb-distance" min="1" step="1" required>
            <div style="text-align:right;margin-top:1rem;">
                <button type="submit" class="primary-btn">Generate</button>
                <button type="button" class="primary-btn" id="cancel-btn" style="background:#ccc;color:#333;margin-left:0.5rem;">Cancel</button>
            </div>
        </form>
    `;
    openModal(formHTML);
    document.getElementById('cancel-btn').addEventListener('click', closeModal);
    document.getElementById('ewaybill-form').addEventListener('submit', e => {
        e.preventDefault();
        const invIndex = parseInt(document.getElementById('ewb-invoice').value);
        const invoice = irpInvoices[invIndex];
        const date = document.getElementById('ewb-date').value;
        const mode = document.getElementById('ewb-mode').value;
        const vehicleNumber = document.getElementById('ewb-vehicle').value.trim();
        const transporterId = document.getElementById('ewb-transporter').value.trim();
        const distance = parseInt(document.getElementById('ewb-distance').value) || 0;
        if (!vehicleNumber) {
            alert('Vehicle number is required');
            return;
        }
        const number = 'EWB' + Math.floor(100000 + Math.random() * 900000).toString();
        const bill = {
            number: number,
            date: date,
            invoiceNumber: invoice.number,
            mode: mode,
            vehicleNumber: vehicleNumber,
            transporterId: transporterId,
            distance: distance
        };
        AppData.ewayBills.push(bill);
        saveData();
        renderEWayBills();
        closeModal();
        alert('E‑Way Bill generated successfully');
    });
}

function showEWayBillDetails(bill) {
    const html = `
        <div style="padding:1rem;font-size:14px;">
            <h3>E‑Way Bill Details</h3>
            <p><strong>EWB No:</strong> ${bill.number}</p>
            <p><strong>Date:</strong> ${bill.date}</p>
            <p><strong>Invoice:</strong> ${bill.invoiceNumber}</p>
            <p><strong>Mode:</strong> ${bill.mode}</p>
            <p><strong>Vehicle Number:</strong> ${bill.vehicleNumber}</p>
            ${bill.transporterId ? `<p><strong>Transporter ID:</strong> ${bill.transporterId}</p>` : ''}
            <p><strong>Distance:</strong> ${bill.distance} km</p>
            <div style="text-align:right;margin-top:1rem;">
                <button class="primary-btn" id="close-modal">Close</button>
            </div>
        </div>
    `;
    openModal(html);
    document.getElementById('close-modal').addEventListener('click', closeModal);
}

/* =========================
 * Banking Module
 * ========================= */
function renderBanking() {
    const tbody = document.querySelector('#bank-table tbody');
    if (!tbody) return;
    tbody.innerHTML = '';
    AppData.bankAccounts.forEach((acc, idx) => {
        const tr = document.createElement('tr');
        tr.innerHTML = `<td>${acc.name}</td><td>${acc.balance.toFixed(2)}</td>` +
            `<td>` +
            `<button class="primary-btn small" data-action="deposit" data-index="${idx}">Deposit</button> ` +
            `<button class="primary-btn small" data-action="withdraw" data-index="${idx}">Withdraw</button> ` +
            `<button class="primary-btn small" data-action="delete" data-index="${idx}" style="background:#e53935;">Delete</button>` +
            `</td>`;
        tbody.appendChild(tr);
    });
    tbody.querySelectorAll('button').forEach(btn => {
        const idx = parseInt(btn.getAttribute('data-index'));
        const action = btn.getAttribute('data-action');
        btn.addEventListener('click', () => {
            if (action === 'deposit' || action === 'withdraw') {
                showBankTransactionForm(idx, action);
            } else if (action === 'delete') {
                if (confirm('Delete this bank account?')) {
                    AppData.bankAccounts.splice(idx, 1);
                    saveData();
                    renderBanking();
                    renderDashboard();
                }
            }
        });
    });
}

function showAddBankAccountForm() {
    const formHTML = `
        <h3>Add Bank Account</h3>
        <form id="bankaccount-form">
            <label>Account Name</label>
            <input type="text" id="bank-name" required>
            <label>Initial Balance (₹)</label>
            <input type="number" id="bank-balance" min="0" step="0.01" value="0" required>
            <div style="text-align:right;margin-top:1rem;">
                <button type="submit" class="primary-btn">Save</button>
                <button type="button" class="primary-btn" id="cancel-btn" style="background:#ccc;color:#333;margin-left:0.5rem;">Cancel</button>
            </div>
        </form>
    `;
    openModal(formHTML);
    document.getElementById('cancel-btn').addEventListener('click', closeModal);
    document.getElementById('bankaccount-form').addEventListener('submit', e => {
        e.preventDefault();
        const name = document.getElementById('bank-name').value.trim();
        const bal = parseFloat(document.getElementById('bank-balance').value) || 0;
        if (name === '') {
            alert('Account name is required');
            return;
        }
        AppData.bankAccounts.push({ name: name, balance: bal });
        saveData();
        renderBanking();
        renderDashboard();
        closeModal();
    });
}

function showBankTransactionForm(index, type) {
    const acc = AppData.bankAccounts[index];
    if (!acc) return;
    const formHTML = `
        <h3>${type === 'deposit' ? 'Deposit' : 'Withdraw'} Funds</h3>
        <p>Account: <strong>${acc.name}</strong></p>
        <form id="bank-txn-form">
            <label>Amount (₹)</label>
            <input type="number" id="txn-amount" min="0" step="0.01" required>
            <div style="text-align:right;margin-top:1rem;">
                <button type="submit" class="primary-btn">${type === 'deposit' ? 'Deposit' : 'Withdraw'}</button>
                <button type="button" class="primary-btn" id="cancel-btn" style="background:#ccc;color:#333;margin-left:0.5rem;">Cancel</button>
            </div>
        </form>
    `;
    openModal(formHTML);
    document.getElementById('cancel-btn').addEventListener('click', closeModal);
    document.getElementById('bank-txn-form').addEventListener('submit', e => {
        e.preventDefault();
        const amt = parseFloat(document.getElementById('txn-amount').value) || 0;
        if (amt <= 0) {
            alert('Amount must be greater than zero');
            return;
        }
        if (type === 'withdraw' && amt > acc.balance) {
            alert('Insufficient balance');
            return;
        }
        if (type === 'deposit') acc.balance += amt;
        else acc.balance -= amt;
        AppData.bankAccounts[index] = acc;
        saveData();
        renderBanking();
        renderDashboard();
        closeModal();
        alert('Transaction successful');
    });
}

/* =========================
 * Purchase Module
 * ========================= */
function renderPurchases() {
    const tbody = document.querySelector('#purchase-table tbody');
    if (!tbody) return;
    tbody.innerHTML = '';
    AppData.purchases.forEach((pur, idx) => {
        const tr = document.createElement('tr');
        tr.innerHTML = `<td>${pur.number}</td><td>${pur.date}</td><td>${pur.supplierName}</td><td>${pur.total.toFixed(2)}</td>` +
            `<td><button class="primary-btn small" data-action="view" data-index="${idx}">View</button> ` +
            `<button class="primary-btn small" data-action="delete" data-index="${idx}">Delete</button></td>`;
        tbody.appendChild(tr);
    });
    tbody.querySelectorAll('button').forEach(btn => {
        const idx = parseInt(btn.getAttribute('data-index'));
        const action = btn.getAttribute('data-action');
        btn.addEventListener('click', () => {
            if (action === 'view') {
                showPurchaseDetails(AppData.purchases[idx]);
            } else if (action === 'delete') {
                if (confirm('Delete this purchase?')) {
                    const p = AppData.purchases[idx];
                    // adjust stock by subtracting purchased quantities
                    p.items.forEach(it => {
                        const item = AppData.items.find(i => i.name === it.name);
                        if (item) {
                            item.quantity -= it.qty;
                            if (item.quantity < 0) item.quantity = 0;
                        }
                    });
                    AppData.purchases.splice(idx, 1);
                    saveData();
                    renderPurchases();
                    renderItems();
                    renderDashboard();
                }
            }
        });
    });
}

function showAddPurchaseForm() {
    if (AppData.items.length === 0) {
        alert('Please add items before recording purchases');
        return;
    }
    // suppliers and customers share same list; allow selecting any
    let options = '';
    AppData.customers.forEach((cust, idx) => {
        options += `<option value="${idx}">${cust.name}</option>`;
    });
    const today = new Date().toISOString().split('T')[0];
    const number = generateDocumentNumber(AppData.settings.invoicePrefix + 'P', AppData.purchases);
    const formHTML = `
        <h3>Record Purchase</h3>
        <form id="purchase-form">
            <p><strong>Purchase No:</strong> ${number}</p>
            <label>Date</label><input type="date" id="purchase-date" value="${today}" required>
            <label>Supplier</label><select id="purchase-supplier">${options}</select>
            <div id="purchase-items">
            </div>
            <button type="button" class="primary-btn small" id="add-purchase-item-btn">Add Item</button>
            <label>Discount (₹)</label><input type="number" id="purchase-discount" min="0" step="0.01" value="0">
            <label>GST Rate</label><select id="purchase-gst">
                <option value="0">0%</option>
                <option value="5">5%</option>
                <option value="12">12%</option>
                <option value="18">18%</option>
                <option value="28">28%</option>
            </select>
            <p><strong>Subtotal:</strong> ₹<span id="purchase-subtotal">0.00</span></p>
            <p><strong>Taxable Amount:</strong> ₹<span id="purchase-taxable">0.00</span></p>
            <p><strong>GST Amount:</strong> ₹<span id="purchase-gstamount">0.00</span></p>
            <p><strong>Total:</strong> ₹<span id="purchase-total">0.00</span></p>
            <div style="text-align:right;margin-top:1rem;">
                <button type="submit" class="primary-btn">Save</button>
                <button type="button" class="primary-btn" id="cancel-btn" style="background:#ccc;color:#333;margin-left:0.5rem;">Cancel</button>
            </div>
        </form>
    `;
    openModal(formHTML);
    document.getElementById('cancel-btn').addEventListener('click', closeModal);
    // Add first item row
    addPurchaseItemRow();
    document.getElementById('add-purchase-item-btn').addEventListener('click', addPurchaseItemRow);
    document.getElementById('purchase-form').addEventListener('submit', e => {
        e.preventDefault();
        const supplierIdx = parseInt(document.getElementById('purchase-supplier').value);
        const supplierName = AppData.customers[supplierIdx] ? AppData.customers[supplierIdx].name : '';
        const date = document.getElementById('purchase-date').value;
        const discount = parseFloat(document.getElementById('purchase-discount').value) || 0;
        const gstRate = parseFloat(document.getElementById('purchase-gst').value) || 0;
        // Gather items
        const items = [];
        document.querySelectorAll('#purchase-items .purchase-row').forEach(row => {
            const name = row.querySelector('.pur-item-name').value;
            const qty = parseInt(row.querySelector('.pur-item-qty').value) || 0;
            const price = parseFloat(row.querySelector('.pur-item-price').value) || 0;
            items.push({ name: name, qty: qty, price: price });
        });
        if (items.length === 0) {
            alert('Please add at least one item');
            return;
        }
        let subtotal = 0;
        items.forEach(it => {
            subtotal += it.price * it.qty;
        });
        const taxable = Math.max(0, subtotal - discount);
        const gstAmount = taxable * gstRate / 100;
        const total = taxable + gstAmount;
        // Save purchase
        const pur = {
            number: number,
            date: date,
            supplierName: supplierName,
            items: items,
            discount: discount,
            gstRate: gstRate,
            taxable: taxable,
            gstAmount: gstAmount,
            total: total
        };
        // Update stock quantities (increase)
        items.forEach(it => {
            const itemObj = AppData.items.find(i => i.name === it.name);
            if (itemObj) {
                itemObj.quantity += it.qty;
            }
        });
        AppData.purchases.push(pur);
        saveData();
        renderPurchases();
        renderItems();
        renderDashboard();
        closeModal();
        alert('Purchase recorded successfully');
    });
    // Event to update totals when fields change
    document.getElementById('purchase-discount').addEventListener('input', updatePurchaseTotal);
    document.getElementById('purchase-gst').addEventListener('change', updatePurchaseTotal);
}

function addPurchaseItemRow() {
    const container = document.getElementById('purchase-items');
    const rowDiv = document.createElement('div');
    rowDiv.classList.add('purchase-row');
    let options = '';
    AppData.items.forEach((it, idx) => {
        options += `<option value="${idx}">${it.name}</option>`;
    });
    rowDiv.innerHTML = `
        <select class="pur-item-name">${options}</select>
        <input type="number" class="pur-item-qty" min="1" step="1" value="1" style="width:70px;">
        <input type="number" class="pur-item-price" min="0" step="0.01" value="0" style="width:100px;">
        <button type="button" class="primary-btn small remove-purchase-item">X</button>
    `;
    container.appendChild(rowDiv);
    // set default price based on selected item
    const selectEl = rowDiv.querySelector('.pur-item-name');
    const qtyEl = rowDiv.querySelector('.pur-item-qty');
    const priceEl = rowDiv.querySelector('.pur-item-price');
    function updatePrice() {
        const selIdx = parseInt(selectEl.value);
        const itemObj = AppData.items[selIdx];
        if (itemObj) {
            priceEl.value = itemObj.price;
        }
        updatePurchaseTotal();
    }
    selectEl.addEventListener('change', updatePrice);
    qtyEl.addEventListener('input', updatePurchaseTotal);
    priceEl.addEventListener('input', updatePurchaseTotal);
    updatePrice();
    // Remove row
    rowDiv.querySelector('.remove-purchase-item').addEventListener('click', () => {
        rowDiv.remove();
        updatePurchaseTotal();
    });
}

function updatePurchaseTotal() {
    let subtotal = 0;
    document.querySelectorAll('#purchase-items .purchase-row').forEach(row => {
        const qty = parseInt(row.querySelector('.pur-item-qty').value) || 0;
        const price = parseFloat(row.querySelector('.pur-item-price').value) || 0;
        subtotal += qty * price;
    });
    const discount = parseFloat(document.getElementById('purchase-discount').value) || 0;
    const gstRate = parseFloat(document.getElementById('purchase-gst').value) || 0;
    const taxable = Math.max(0, subtotal - discount);
    const gstAmount = taxable * gstRate / 100;
    const total = taxable + gstAmount;
    document.getElementById('purchase-subtotal').textContent = subtotal.toFixed(2);
    document.getElementById('purchase-taxable').textContent = taxable.toFixed(2);
    document.getElementById('purchase-gstamount').textContent = gstAmount.toFixed(2);
    document.getElementById('purchase-total').textContent = total.toFixed(2);
}

function showPurchaseDetails(pur) {
    let itemsHTML = '<table style="width:100%;border-collapse:collapse;margin-top:0.5rem;"><thead><tr><th>Item</th><th>Qty</th><th>Price</th><th>Total</th></tr></thead><tbody>';
    pur.items.forEach(it => {
        itemsHTML += `<tr><td>${it.name}</td><td>${it.qty}</td><td>${it.price.toFixed(2)}</td><td>${(it.price * it.qty).toFixed(2)}</td></tr>`;
    });
    itemsHTML += '</tbody></table>';
    const html = `
        <div style="padding:1rem;font-size:14px;">
            <h3>Purchase Invoice</h3>
            <p><strong>Purchase No:</strong> ${pur.number}</p>
            <p><strong>Date:</strong> ${pur.date}</p>
            <p><strong>Supplier:</strong> ${pur.supplierName}</p>
            ${itemsHTML}
            <p><strong>Subtotal:</strong> ₹${pur.items.reduce((sum, it) => sum + it.price * it.qty, 0).toFixed(2)}</p>
            <p><strong>Discount:</strong> ₹${pur.discount.toFixed(2)}</p>
            <p><strong>Taxable Amount:</strong> ₹${pur.taxable.toFixed(2)}</p>
            <p><strong>GST (${pur.gstRate}%):</strong> ₹${pur.gstAmount.toFixed(2)}</p>
            <p><strong>Total:</strong> ₹${pur.total.toFixed(2)}</p>
            <div style="text-align:right;margin-top:1rem;">
                <button class="primary-btn" id="close-modal">Close</button>
            </div>
        </div>
    `;
    openModal(html);
    document.getElementById('close-modal').addEventListener('click', closeModal);
}

/* =========================
 * Payments Module
 * ========================= */
function renderPayments() {
    const tbody = document.querySelector('#payment-table tbody');
    if (!tbody) return;
    tbody.innerHTML = '';
    AppData.payments.forEach((pay, idx) => {
        const tr = document.createElement('tr');
        tr.innerHTML = `<td>${pay.date}</td><td>${pay.invoiceNumber}</td><td>${pay.customerName}</td><td>${pay.amount.toFixed(2)}</td><td>${pay.mode}</td>` +
            `<td><button class="primary-btn small" data-action="delete" data-index="${idx}">Delete</button></td>`;
        tbody.appendChild(tr);
    });
    tbody.querySelectorAll('button').forEach(btn => {
        const idx = parseInt(btn.getAttribute('data-index'));
        btn.addEventListener('click', () => {
            if (confirm('Delete this payment?')) {
                const payment = AppData.payments[idx];
                // adjust invoice paidAmount
                const inv = AppData.invoices.find(inv => inv.number === payment.invoiceNumber);
                if (inv) {
                    inv.paidAmount = (inv.paidAmount || 0) - payment.amount;
                    if (inv.paidAmount < 0) inv.paidAmount = 0;
                }
                AppData.payments.splice(idx, 1);
                saveData();
                renderPayments();
                renderInvoices();
                renderDashboard();
            }
        });
    });
}

function showAddPaymentForm() {
    if (AppData.invoices.length === 0) {
        alert('No invoices available');
        return;
    }
    let options = '';
    AppData.invoices.forEach((inv, idx) => {
        const due = (inv.total || 0) - (inv.paidAmount || 0);
        options += `<option value="${idx}">${inv.number} (Due ₹${due.toFixed(2)})</option>`;
    });
    const today = new Date().toISOString().split('T')[0];
    const formHTML = `
        <h3>Record Payment</h3>
        <form id="payment-form">
            <label>Date</label><input type="date" id="payment-date" value="${today}" required>
            <label>Invoice</label><select id="payment-invoice">${options}</select>
            <label>Amount (₹)</label><input type="number" id="payment-amount" min="0" step="0.01" required>
            <label>Mode</label><select id="payment-mode">
                <option value="Cash">Cash</option>
                <option value="Bank">Bank</option>
                <option value="Card">Card</option>
                <option value="Other">Other</option>
            </select>
            <div style="text-align:right;margin-top:1rem;">
                <button type="submit" class="primary-btn">Save</button>
                <button type="button" class="primary-btn" id="cancel-btn" style="background:#ccc;color:#333;margin-left:0.5rem;">Cancel</button>
            </div>
        </form>
    `;
    openModal(formHTML);
    document.getElementById('cancel-btn').addEventListener('click', closeModal);
    document.getElementById('payment-form').addEventListener('submit', e => {
        e.preventDefault();
        const date = document.getElementById('payment-date').value;
        const invIdx = parseInt(document.getElementById('payment-invoice').value);
        const amount = parseFloat(document.getElementById('payment-amount').value) || 0;
        const mode = document.getElementById('payment-mode').value;
        const invoice = AppData.invoices[invIdx];
        if (!invoice) {
            alert('Invalid invoice');
            return;
        }
        const due = (invoice.total || 0) - (invoice.paidAmount || 0);
        if (amount <= 0 || amount > due) {
            alert('Amount must be greater than zero and less than or equal to due');
            return;
        }
        invoice.paidAmount = (invoice.paidAmount || 0) + amount;
        const payment = {
            date: date,
            invoiceNumber: invoice.number,
            customerName: invoice.customerName,
            amount: amount,
            mode: mode
        };
        AppData.payments.push(payment);
        saveData();
        renderPayments();
        renderInvoices();
        renderDashboard();
        closeModal();
        alert('Payment recorded successfully');
    });
}

/* =========================
 * Recurring Templates Module
 * ========================= */
function renderRecurringInvoices() {
    const tbody = document.querySelector('#recinvoice-table tbody');
    if (!tbody) return;
    tbody.innerHTML = '';
    AppData.recurringInvoices.forEach((tmpl, idx) => {
        const tr = document.createElement('tr');
        tr.innerHTML = `<td>${tmpl.number}</td><td>${tmpl.customerName}</td><td>${tmpl.frequency}</td><td>${tmpl.nextDate}</td><td>${tmpl.total.toFixed(2)}</td>` +
            `<td><button class="primary-btn small" data-action="view" data-index="${idx}">View</button> ` +
            `<button class="primary-btn small" data-action="delete" data-index="${idx}">Delete</button></td>`;
        tbody.appendChild(tr);
    });
    tbody.querySelectorAll('button').forEach(btn => {
        const idx = parseInt(btn.getAttribute('data-index'));
        const action = btn.getAttribute('data-action');
        btn.addEventListener('click', () => {
            if (action === 'view') {
                showRecurringInvoiceDetails(AppData.recurringInvoices[idx]);
            } else if (action === 'delete') {
                if (confirm('Delete this template?')) {
                    AppData.recurringInvoices.splice(idx, 1);
                    saveData();
                    renderRecurringInvoices();
                }
            }
        });
    });
}

function showAddRecInvoiceForm() {
    if (AppData.items.length === 0) {
        alert('Please add items first');
        return;
    }
    let options = '';
    AppData.customers.forEach((cust, idx) => {
        options += `<option value="${idx}">${cust.name}</option>`;
    });
    const number = generateDocumentNumber(AppData.settings.invoicePrefix + 'RCI', AppData.recurringInvoices);
    const today = new Date().toISOString().split('T')[0];
    const formHTML = `
        <h3>Create Recurring Invoice</h3>
        <form id="recinvoice-form">
            <p><strong>Template No:</strong> ${number}</p>
            <label>Start Date</label><input type="date" id="recinvoice-date" value="${today}" required>
            <label>Customer</label><select id="recinvoice-customer">${options}</select>
            <label>Frequency</label><select id="recinvoice-frequency">
                <option value="Monthly">Monthly</option>
                <option value="Quarterly">Quarterly</option>
                <option value="Yearly">Yearly</option>
            </select>
            <div id="recinvoice-items"></div>
            <button type="button" class="primary-btn small" id="add-recinvoice-item-btn">Add Item</button>
            <label>Discount (₹)</label><input type="number" id="recinvoice-discount" min="0" step="0.01" value="0">
            <label>GST Rate</label><select id="recinvoice-gst">
                <option value="0">0%</option>
                <option value="5">5%</option>
                <option value="12">12%</option>
                <option value="18">18%</option>
                <option value="28">28%</option>
            </select>
            <p><strong>Subtotal:</strong> ₹<span id="recinvoice-subtotal">0.00</span></p>
            <p><strong>Taxable:</strong> ₹<span id="recinvoice-taxable">0.00</span></p>
            <p><strong>GST:</strong> ₹<span id="recinvoice-gstamount">0.00</span></p>
            <p><strong>Total:</strong> ₹<span id="recinvoice-total">0.00</span></p>
            <div style="text-align:right;margin-top:1rem;">
                <button type="submit" class="primary-btn">Save</button>
                <button type="button" class="primary-btn" id="cancel-btn" style="background:#ccc;color:#333;margin-left:0.5rem;">Cancel</button>
            </div>
        </form>
    `;
    openModal(formHTML);
    document.getElementById('cancel-btn').addEventListener('click', closeModal);
    addRecInvoiceItemRow();
    document.getElementById('add-recinvoice-item-btn').addEventListener('click', addRecInvoiceItemRow);
    document.getElementById('recinvoice-form').addEventListener('submit', e => {
        e.preventDefault();
        const custIdx = parseInt(document.getElementById('recinvoice-customer').value);
        const customerName = AppData.customers[custIdx] ? AppData.customers[custIdx].name : '';
        const startDate = document.getElementById('recinvoice-date').value;
        const freq = document.getElementById('recinvoice-frequency').value;
        const discount = parseFloat(document.getElementById('recinvoice-discount').value) || 0;
        const gstRate = parseFloat(document.getElementById('recinvoice-gst').value) || 0;
        const items = [];
        document.querySelectorAll('#recinvoice-items .recinv-row').forEach(row => {
            const name = row.querySelector('.recinv-item-name').value;
            const qty = parseInt(row.querySelector('.recinv-item-qty').value) || 0;
            const price = parseFloat(row.querySelector('.recinv-item-price').value) || 0;
            items.push({ name: name, qty: qty, price: price });
        });
        if (items.length === 0) {
            alert('Please add at least one item');
            return;
        }
        let subtotal = 0;
        items.forEach(it => { subtotal += it.qty * it.price; });
        const taxable = Math.max(0, subtotal - discount);
        const gstAmount = taxable * gstRate / 100;
        const total = taxable + gstAmount;
        const nextDate = calculateNextDate(startDate, freq);
        const tmpl = {
            number: number,
            date: startDate,
            nextDate: nextDate,
            customerName: customerName,
            frequency: freq,
            items: items,
            discount: discount,
            gstRate: gstRate,
            taxable: taxable,
            gstAmount: gstAmount,
            total: total
        };
        AppData.recurringInvoices.push(tmpl);
        saveData();
        renderRecurringInvoices();
        closeModal();
        alert('Recurring invoice template created');
    });
    document.getElementById('recinvoice-discount').addEventListener('input', updateRecInvoiceTotal);
    document.getElementById('recinvoice-gst').addEventListener('change', updateRecInvoiceTotal);
}

function addRecInvoiceItemRow() {
    const container = document.getElementById('recinvoice-items');
    const div = document.createElement('div');
    div.classList.add('recinv-row');
    let options = '';
    AppData.items.forEach((it, idx) => {
        options += `<option value="${idx}">${it.name}</option>`;
    });
    div.innerHTML = `
        <select class="recinv-item-name">${options}</select>
        <input type="number" class="recinv-item-qty" min="1" step="1" value="1" style="width:70px;">
        <input type="number" class="recinv-item-price" min="0" step="0.01" value="0" style="width:100px;">
        <button type="button" class="primary-btn small remove-recinvoice-item">X</button>
    `;
    container.appendChild(div);
    const selectEl = div.querySelector('.recinv-item-name');
    const qtyEl = div.querySelector('.recinv-item-qty');
    const priceEl = div.querySelector('.recinv-item-price');
    function updatePrice() {
        const selIdx = parseInt(selectEl.value);
        const item = AppData.items[selIdx];
        if (item) priceEl.value = item.price;
        updateRecInvoiceTotal();
    }
    selectEl.addEventListener('change', updatePrice);
    qtyEl.addEventListener('input', updateRecInvoiceTotal);
    priceEl.addEventListener('input', updateRecInvoiceTotal);
    updatePrice();
    div.querySelector('.remove-recinvoice-item').addEventListener('click', () => {
        div.remove();
        updateRecInvoiceTotal();
    });
}

function updateRecInvoiceTotal() {
    let subtotal = 0;
    document.querySelectorAll('#recinvoice-items .recinv-row').forEach(row => {
        const qty = parseInt(row.querySelector('.recinv-item-qty').value) || 0;
        const price = parseFloat(row.querySelector('.recinv-item-price').value) || 0;
        subtotal += qty * price;
    });
    const discount = parseFloat(document.getElementById('recinvoice-discount').value) || 0;
    const gstRate = parseFloat(document.getElementById('recinvoice-gst').value) || 0;
    const taxable = Math.max(0, subtotal - discount);
    const gstAmount = taxable * gstRate / 100;
    const total = taxable + gstAmount;
    document.getElementById('recinvoice-subtotal').textContent = subtotal.toFixed(2);
    document.getElementById('recinvoice-taxable').textContent = taxable.toFixed(2);
    document.getElementById('recinvoice-gstamount').textContent = gstAmount.toFixed(2);
    document.getElementById('recinvoice-total').textContent = total.toFixed(2);
}

function showRecurringInvoiceDetails(tmpl) {
    let itemsHTML = '<table style="width:100%;border-collapse:collapse;margin-top:0.5rem;"><thead><tr><th>Item</th><th>Qty</th><th>Price</th><th>Total</th></tr></thead><tbody>';
    tmpl.items.forEach(it => {
        itemsHTML += `<tr><td>${it.name}</td><td>${it.qty}</td><td>${it.price.toFixed(2)}</td><td>${(it.qty * it.price).toFixed(2)}</td></tr>`;
    });
    itemsHTML += '</tbody></table>';
    const html = `
        <div style="padding:1rem;font-size:14px;">
            <h3>Recurring Invoice Template</h3>
            <p><strong>Template No:</strong> ${tmpl.number}</p>
            <p><strong>Start Date:</strong> ${tmpl.date}</p>
            <p><strong>Next Date:</strong> ${tmpl.nextDate}</p>
            <p><strong>Customer:</strong> ${tmpl.customerName}</p>
            <p><strong>Frequency:</strong> ${tmpl.frequency}</p>
            ${itemsHTML}
            <p><strong>Discount:</strong> ₹${tmpl.discount.toFixed(2)}</p>
            <p><strong>Taxable Amount:</strong> ₹${tmpl.taxable.toFixed(2)}</p>
            <p><strong>GST (${tmpl.gstRate}%):</strong> ₹${tmpl.gstAmount.toFixed(2)}</p>
            <p><strong>Total:</strong> ₹${tmpl.total.toFixed(2)}</p>
            <div style="text-align:right;margin-top:1rem;">
                <button class="primary-btn" id="close-modal">Close</button>
            </div>
        </div>
    `;
    openModal(html);
    document.getElementById('close-modal').addEventListener('click', closeModal);
}

// Utility: calculate next date based on frequency
function calculateNextDate(startDate, frequency) {
    const dt = new Date(startDate);
    if (frequency === 'Monthly') {
        dt.setMonth(dt.getMonth() + 1);
    } else if (frequency === 'Quarterly') {
        dt.setMonth(dt.getMonth() + 3);
    } else if (frequency === 'Yearly') {
        dt.setFullYear(dt.getFullYear() + 1);
    }
    return dt.toISOString().split('T')[0];
}

// Recurring Bills (purchase) similar to recurring invoices
function renderRecurringBills() {
    const tbody = document.querySelector('#recbill-table tbody');
    if (!tbody) return;
    tbody.innerHTML = '';
    AppData.recurringBills.forEach((tmpl, idx) => {
        const tr = document.createElement('tr');
        tr.innerHTML = `<td>${tmpl.number}</td><td>${tmpl.supplierName}</td><td>${tmpl.frequency}</td><td>${tmpl.nextDate}</td><td>${tmpl.total.toFixed(2)}</td>` +
            `<td><button class="primary-btn small" data-action="view" data-index="${idx}">View</button> ` +
            `<button class="primary-btn small" data-action="delete" data-index="${idx}">Delete</button></td>`;
        tbody.appendChild(tr);
    });
    tbody.querySelectorAll('button').forEach(btn => {
        const idx = parseInt(btn.getAttribute('data-index'));
        const action = btn.getAttribute('data-action');
        btn.addEventListener('click', () => {
            if (action === 'view') {
                showRecurringBillDetails(AppData.recurringBills[idx]);
            } else if (action === 'delete') {
                if (confirm('Delete this template?')) {
                    AppData.recurringBills.splice(idx, 1);
                    saveData();
                    renderRecurringBills();
                }
            }
        });
    });
}

function showAddRecBillForm() {
    if (AppData.items.length === 0) {
        alert('Please add items first');
        return;
    }
    let options = '';
    AppData.customers.forEach((cust, idx) => {
        options += `<option value="${idx}">${cust.name}</option>`;
    });
    const number = generateDocumentNumber(AppData.settings.invoicePrefix + 'RCB', AppData.recurringBills);
    const today = new Date().toISOString().split('T')[0];
    const formHTML = `
        <h3>Create Recurring Bill</h3>
        <form id="recbill-form">
            <p><strong>Template No:</strong> ${number}</p>
            <label>Start Date</label><input type="date" id="recbill-date" value="${today}" required>
            <label>Supplier</label><select id="recbill-supplier">${options}</select>
            <label>Frequency</label><select id="recbill-frequency">
                <option value="Monthly">Monthly</option>
                <option value="Quarterly">Quarterly</option>
                <option value="Yearly">Yearly</option>
            </select>
            <div id="recbill-items"></div>
            <button type="button" class="primary-btn small" id="add-recbill-item-btn">Add Item</button>
            <label>Discount (₹)</label><input type="number" id="recbill-discount" min="0" step="0.01" value="0">
            <label>GST Rate</label><select id="recbill-gst">
                <option value="0">0%</option>
                <option value="5">5%</option>
                <option value="12">12%</option>
                <option value="18">18%</option>
                <option value="28">28%</option>
            </select>
            <p><strong>Subtotal:</strong> ₹<span id="recbill-subtotal">0.00</span></p>
            <p><strong>Taxable:</strong> ₹<span id="recbill-taxable">0.00</span></p>
            <p><strong>GST:</strong> ₹<span id="recbill-gstamount">0.00</span></p>
            <p><strong>Total:</strong> ₹<span id="recbill-total">0.00</span></p>
            <div style="text-align:right;margin-top:1rem;">
                <button type="submit" class="primary-btn">Save</button>
                <button type="button" class="primary-btn" id="cancel-btn" style="background:#ccc;color:#333;margin-left:0.5rem;">Cancel</button>
            </div>
        </form>
    `;
    openModal(formHTML);
    document.getElementById('cancel-btn').addEventListener('click', closeModal);
    addRecBillItemRow();
    document.getElementById('add-recbill-item-btn').addEventListener('click', addRecBillItemRow);
    document.getElementById('recbill-form').addEventListener('submit', e => {
        e.preventDefault();
        const supIdx = parseInt(document.getElementById('recbill-supplier').value);
        const supplierName = AppData.customers[supIdx] ? AppData.customers[supIdx].name : '';
        const startDate = document.getElementById('recbill-date').value;
        const freq = document.getElementById('recbill-frequency').value;
        const discount = parseFloat(document.getElementById('recbill-discount').value) || 0;
        const gstRate = parseFloat(document.getElementById('recbill-gst').value) || 0;
        const items = [];
        document.querySelectorAll('#recbill-items .recbill-row').forEach(row => {
            const name = row.querySelector('.recbill-item-name').value;
            const qty = parseInt(row.querySelector('.recbill-item-qty').value) || 0;
            const price = parseFloat(row.querySelector('.recbill-item-price').value) || 0;
            items.push({ name: name, qty: qty, price: price });
        });
        if (items.length === 0) {
            alert('Please add at least one item');
            return;
        }
        let subtotal = 0;
        items.forEach(it => { subtotal += it.qty * it.price; });
        const taxable = Math.max(0, subtotal - discount);
        const gstAmount = taxable * gstRate / 100;
        const total = taxable + gstAmount;
        const nextDate = calculateNextDate(startDate, freq);
        const tmpl = {
            number: number,
            date: startDate,
            nextDate: nextDate,
            supplierName: supplierName,
            frequency: freq,
            items: items,
            discount: discount,
            gstRate: gstRate,
            taxable: taxable,
            gstAmount: gstAmount,
            total: total
        };
        AppData.recurringBills.push(tmpl);
        saveData();
        renderRecurringBills();
        closeModal();
        alert('Recurring bill template created');
    });
    document.getElementById('recbill-discount').addEventListener('input', updateRecBillTotal);
    document.getElementById('recbill-gst').addEventListener('change', updateRecBillTotal);
}

function addRecBillItemRow() {
    const container = document.getElementById('recbill-items');
    const div = document.createElement('div');
    div.classList.add('recbill-row');
    let options = '';
    AppData.items.forEach((it, idx) => {
        options += `<option value="${idx}">${it.name}</option>`;
    });
    div.innerHTML = `
        <select class="recbill-item-name">${options}</select>
        <input type="number" class="recbill-item-qty" min="1" step="1" value="1" style="width:70px;">
        <input type="number" class="recbill-item-price" min="0" step="0.01" value="0" style="width:100px;">
        <button type="button" class="primary-btn small remove-recbill-item">X</button>
    `;
    container.appendChild(div);
    const selectEl = div.querySelector('.recbill-item-name');
    const qtyEl = div.querySelector('.recbill-item-qty');
    const priceEl = div.querySelector('.recbill-item-price');
    function updatePrice() {
        const selIdx = parseInt(selectEl.value);
        const item = AppData.items[selIdx];
        if (item) priceEl.value = item.price;
        updateRecBillTotal();
    }
    selectEl.addEventListener('change', updatePrice);
    qtyEl.addEventListener('input', updateRecBillTotal);
    priceEl.addEventListener('input', updateRecBillTotal);
    updatePrice();
    div.querySelector('.remove-recbill-item').addEventListener('click', () => {
        div.remove();
        updateRecBillTotal();
    });
}

function updateRecBillTotal() {
    let subtotal = 0;
    document.querySelectorAll('#recbill-items .recbill-row').forEach(row => {
        const qty = parseInt(row.querySelector('.recbill-item-qty').value) || 0;
        const price = parseFloat(row.querySelector('.recbill-item-price').value) || 0;
        subtotal += qty * price;
    });
    const discount = parseFloat(document.getElementById('recbill-discount').value) || 0;
    const gstRate = parseFloat(document.getElementById('recbill-gst').value) || 0;
    const taxable = Math.max(0, subtotal - discount);
    const gstAmount = taxable * gstRate / 100;
    const total = taxable + gstAmount;
    document.getElementById('recbill-subtotal').textContent = subtotal.toFixed(2);
    document.getElementById('recbill-taxable').textContent = taxable.toFixed(2);
    document.getElementById('recbill-gstamount').textContent = gstAmount.toFixed(2);
    document.getElementById('recbill-total').textContent = total.toFixed(2);
}

function showRecurringBillDetails(tmpl) {
    let itemsHTML = '<table style="width:100%;border-collapse:collapse;margin-top:0.5rem;"><thead><tr><th>Item</th><th>Qty</th><th>Price</th><th>Total</th></tr></thead><tbody>';
    tmpl.items.forEach(it => {
        itemsHTML += `<tr><td>${it.name}</td><td>${it.qty}</td><td>${it.price.toFixed(2)}</td><td>${(it.qty * it.price).toFixed(2)}</td></tr>`;
    });
    itemsHTML += '</tbody></table>';
    const html = `
        <div style="padding:1rem;font-size:14px;">
            <h3>Recurring Bill Template</h3>
            <p><strong>Template No:</strong> ${tmpl.number}</p>
            <p><strong>Start Date:</strong> ${tmpl.date}</p>
            <p><strong>Next Date:</strong> ${tmpl.nextDate}</p>
            <p><strong>Supplier:</strong> ${tmpl.supplierName}</p>
            <p><strong>Frequency:</strong> ${tmpl.frequency}</p>
            ${itemsHTML}
            <p><strong>Discount:</strong> ₹${tmpl.discount.toFixed(2)}</p>
            <p><strong>Taxable Amount:</strong> ₹${tmpl.taxable.toFixed(2)}</p>
            <p><strong>GST (${tmpl.gstRate}%):</strong> ₹${tmpl.gstAmount.toFixed(2)}</p>
            <p><strong>Total:</strong> ₹${tmpl.total.toFixed(2)}</p>
            <div style="text-align:right;margin-top:1rem;">
                <button class="primary-btn" id="close-modal">Close</button>
            </div>
        </div>
    `;
    openModal(html);
    document.getElementById('close-modal').addEventListener('click', closeModal);
}

// Reports
document.getElementById('report-sales-btn').addEventListener('click', () => renderReport('sales'));
document.getElementById('report-purchase-btn').addEventListener('click', () => renderReport('purchase'));
document.getElementById('report-gst-btn').addEventListener('click', () => renderReport('gst'));

function renderReport(type) {
    const container = document.getElementById('report-content');
    container.innerHTML = '';
    if (type === 'sales') {
        const summary = {};
        AppData.invoices.forEach(inv => {
            const date = inv.date;
            if (!summary[date]) summary[date] = 0;
            summary[date] += inv.total;
        });
        let html = '<h4>Sales Report</h4><table><thead><tr><th>Date</th><th>Total Sales (₹)</th></tr></thead><tbody>';
        Object.keys(summary).sort().forEach(date => {
            html += `<tr><td>${date}</td><td>${summary[date].toFixed(2)}</td></tr>`;
        });
        html += '</tbody></table>';
        container.innerHTML = html;
    } else if (type === 'purchase') {
        // Summarize purchases by date
        if (AppData.purchases.length === 0) {
            container.innerHTML = '<p>No purchase data available.</p>';
            return;
        }
        const summary = {};
        AppData.purchases.forEach(pur => {
            const date = pur.date;
            if (!summary[date]) summary[date] = 0;
            summary[date] += pur.total;
        });
        let html = '<h4>Purchase Report</h4><table><thead><tr><th>Date</th><th>Total Purchases (₹)</th></tr></thead><tbody>';
        Object.keys(summary).sort().forEach(date => {
            html += `<tr><td>${date}</td><td>${summary[date].toFixed(2)}</td></tr>`;
        });
        html += '</tbody></table>';
        container.innerHTML = html;
    } else if (type === 'gst') {
        const summary = {};
        AppData.invoices.forEach(inv => {
            const rate = inv.gstRate || 0;
            if (!summary[rate]) summary[rate] = { taxable: 0, gst: 0 };
            summary[rate].taxable += inv.taxable;
            summary[rate].gst += inv.gstAmount;
        });
        let html = '<h4>GST Summary Report</h4><table><thead><tr><th>GST Rate</th><th>Taxable Amount (₹)</th><th>GST Amount (₹)</th></tr></thead><tbody>';
        Object.keys(summary).sort((a,b) => parseFloat(a) - parseFloat(b)).forEach(rate => {
            const s = summary[rate];
            html += `<tr><td>${rate}%</td><td>${s.taxable.toFixed(2)}</td><td>${s.gst.toFixed(2)}</td></tr>`;
        });
        html += '</tbody></table>';
        container.innerHTML = html;
    }
}

// Settings
function applySettingsToForm() {
    document.getElementById('company-name').value = AppData.settings.companyName || '';
    document.getElementById('company-phone').value = AppData.settings.companyPhone || '';
    document.getElementById('company-address').value = AppData.settings.companyAddress || '';
    document.getElementById('company-gstin').value = AppData.settings.companyGstin || '';
    document.getElementById('invoice-prefix').value = AppData.settings.invoicePrefix || 'VSOL';
}

document.getElementById('settings-form').addEventListener('submit', e => {
    e.preventDefault();
    AppData.settings.companyName = document.getElementById('company-name').value.trim();
    AppData.settings.companyPhone = document.getElementById('company-phone').value.trim();
    AppData.settings.companyAddress = document.getElementById('company-address').value.trim();
    AppData.settings.companyGstin = document.getElementById('company-gstin').value.trim();
    AppData.settings.invoicePrefix = document.getElementById('invoice-prefix').value.trim() || 'VSOL';
    // handle logo upload
    const logoInput = document.getElementById('company-logo');
    if (logoInput.files && logoInput.files[0]) {
        const reader = new FileReader();
        reader.onload = (e) => {
            AppData.settings.logo = e.target.result;
            saveData();
        };
        reader.readAsDataURL(logoInput.files[0]);
    }
    const sigInput = document.getElementById('company-signature');
    if (sigInput.files && sigInput.files[0]) {
        const reader = new FileReader();
        reader.onload = (e) => {
            AppData.settings.signature = e.target.result;
            saveData();
        };
        reader.readAsDataURL(sigInput.files[0]);
    }
    saveData();
    alert('Settings saved');
});

// Attach handlers to global buttons
function attachButtonHandlers() {
    document.getElementById('add-customer-btn').addEventListener('click', () => showAddCustomerForm());
    document.getElementById('add-item-btn').addEventListener('click', () => showAddItemForm());
    document.getElementById('add-invoice-btn').addEventListener('click', () => showAddInvoiceForm());
    // New module buttons
    const btnBank = document.getElementById('add-bankaccount-btn');
    if (btnBank) btnBank.addEventListener('click', () => showAddBankAccountForm());
    const btnPur = document.getElementById('add-purchase-btn');
    if (btnPur) btnPur.addEventListener('click', () => showAddPurchaseForm());
    const btnPay = document.getElementById('add-payment-btn');
    if (btnPay) btnPay.addEventListener('click', () => showAddPaymentForm());
    const btnRecInv = document.getElementById('add-recinvoice-btn');
    if (btnRecInv) btnRecInv.addEventListener('click', () => showAddRecInvoiceForm());
    const btnRecBill = document.getElementById('add-recbill-btn');
    if (btnRecBill) btnRecBill.addEventListener('click', () => showAddRecBillForm());
    document.getElementById('add-ewaybill-btn').addEventListener('click', () => showAddEWayBillForm());

    // Quote / Order / Credit Note / Document buttons
    const quoteBtn = document.getElementById('add-quote-btn');
    if (quoteBtn) quoteBtn.addEventListener('click', () => showAddQuoteForm());
    const soBtn = document.getElementById('add-salesorder-btn');
    if (soBtn) soBtn.addEventListener('click', () => showAddSalesOrderForm());
    const poBtn = document.getElementById('add-purchaseorder-btn');
    if (poBtn) poBtn.addEventListener('click', () => showAddPurchaseOrderForm());
    const cnBtn = document.getElementById('add-creditnote-btn');
    if (cnBtn) cnBtn.addEventListener('click', () => showAddCreditNoteForm());
    const docBtn = document.getElementById('add-document-btn');
    if (docBtn) docBtn.addEventListener('click', () => showAddDocumentForm());
}

// Modal operations
function openModal(content) {
    const modal = document.getElementById('modal');
    const modalContent = document.getElementById('modal-content');
    modalContent.innerHTML = content;
    modal.style.display = 'flex';
}

function closeModal() {
    const modal = document.getElementById('modal');
    modal.style.display = 'none';
    document.getElementById('modal-content').innerHTML = '';
}

/* ================================================================
 * Quotes, Sales Orders, Purchase Orders, Credit Notes, and Documents
 * The following functions implement creation, rendering, viewing,
 * conversion, and deletion for these additional modules. They mirror
 * the behaviour of invoices and purchases but do not immediately affect
 * stock or payments until converted.
 */

// Render Quotes table
function renderQuotes() {
    const tbody = document.querySelector('#quote-table tbody');
    if (!tbody) return;
    tbody.innerHTML = '';
    AppData.quotes.forEach((qt, idx) => {
        const tr = document.createElement('tr');
        const status = qt.status || 'Open';
        tr.innerHTML = `<td>${qt.number}</td><td>${qt.date}</td><td>${qt.customerName}</td>` +
            `<td>${qt.total.toFixed(2)}</td><td>${status}</td>` +
            `<td><button class="primary-btn small" data-action="view" data-index="${idx}">View</button> ` +
            `${status === 'Open' ? `<button class="primary-btn small" data-action="convert" data-index="${idx}">Convert</button> ` : ''}` +
            `<button class="primary-btn small" data-action="delete" data-index="${idx}">Delete</button></td>`;
        tbody.appendChild(tr);
    });
    tbody.querySelectorAll('button').forEach(btn => {
        const idx = parseInt(btn.getAttribute('data-index'));
        const action = btn.getAttribute('data-action');
        btn.addEventListener('click', () => {
            if (action === 'view') {
                showQuoteDetails(idx);
            } else if (action === 'convert') {
                convertQuoteToInvoice(idx);
            } else if (action === 'delete') {
                if (confirm('Delete this quote?')) {
                    AppData.quotes.splice(idx, 1);
                    saveData();
                    renderQuotes();
                }
            }
        });
    });
}

// Show form to create a new quote
function showAddQuoteForm(data = null, index = null) {
    if (AppData.customers.length === 0) {
        alert('Please add customers before creating quotes');
        return;
    }
    if (AppData.items.length === 0) {
        alert('Please add items before creating quotes');
        return;
    }
    let custOptions = '';
    AppData.customers.forEach((cust, i) => {
        custOptions += `<option value="${i}">${cust.name}</option>`;
    });
    const today = new Date().toISOString().split('T')[0];
    const number = data && data.number ? data.number :
        generateDocumentNumber(AppData.settings.invoicePrefix + 'QUO', AppData.quotes);
    const gstRate = (data && data.gstRate != null) ? data.gstRate : 0;
    const discount = (data && data.discount != null) ? data.discount : 0;
    const formHTML = `
        <h3>${index !== null ? 'Edit Quote' : 'Create Quote'}</h3>
        <form id="quote-form">
            <p><strong>Quote No:</strong> ${number}</p>
            <label>Date</label><input type="date" id="quote-date" value="${data && data.date ? data.date : today}" required>
            <label>Customer</label><select id="quote-customer">${custOptions}</select>
            <div id="quote-items"></div>
            <button type="button" class="primary-btn small" id="add-quote-item-btn">Add Item</button>
            <label>Discount (₹)</label><input type="number" id="quote-discount" min="0" step="0.01" value="${discount}">
            <label>GST Rate (%)</label>
            <select id="quote-gst">
                <option value="0"${gstRate === 0 ? ' selected' : ''}>0%</option>
                <option value="5"${gstRate === 5 ? ' selected' : ''}>5%</option>
                <option value="12"${gstRate === 12 ? ' selected' : ''}>12%</option>
                <option value="18"${gstRate === 18 ? ' selected' : ''}>18%</option>
                <option value="28"${gstRate === 28 ? ' selected' : ''}>28%</option>
            </select>
            <p><strong>Subtotal:</strong> ₹<span id="quote-subtotal">0.00</span></p>
            <p><strong>Taxable Amount:</strong> ₹<span id="quote-taxable">0.00</span></p>
            <p><strong>GST Amount:</strong> ₹<span id="quote-gstamount">0.00</span></p>
            <p><strong>Total:</strong> ₹<span id="quote-total">0.00</span></p>
            <div style="text-align:right;margin-top:1rem;">
                <button type="submit" class="primary-btn">${index !== null ? 'Update' : 'Save'}</button>
                <button type="button" class="primary-btn" id="cancel-btn" style="background:#ccc;color:#333;margin-left:0.5rem;">Cancel</button>
            </div>
        </form>
    `;
    openModal(formHTML);
    // Pre-fill items if editing
    const itemsContainer = document.getElementById('quote-items');
    if (data && data.items) {
        data.items.forEach(it => {
            addQuoteItemRow(itemsContainer, it);
        });
    } else {
        addQuoteItemRow(itemsContainer);
    }
    updateQuoteTotal();
    document.getElementById('add-quote-item-btn').addEventListener('click', () => {
        addQuoteItemRow(itemsContainer);
    });
    document.getElementById('quote-gst').addEventListener('change', updateQuoteTotal);
    document.getElementById('quote-discount').addEventListener('input', updateQuoteTotal);
    // Cancel button
    document.getElementById('cancel-btn').addEventListener('click', closeModal);
    // Form submit
    document.getElementById('quote-form').addEventListener('submit', e => {
        e.preventDefault();
        const custIndex = parseInt(document.getElementById('quote-customer').value);
        const customer = AppData.customers[custIndex];
        const date = document.getElementById('quote-date').value;
        const gstRateVal = parseFloat(document.getElementById('quote-gst').value) || 0;
        const discountVal = parseFloat(document.getElementById('quote-discount').value) || 0;
        // Gather items
        const rows = itemsContainer.querySelectorAll('.quote-item-row');
        const items = [];
        let subtotal = 0;
        rows.forEach(row => {
            const itemSelect = row.querySelector('.quote-item-select');
            const qtyInput = row.querySelector('.quote-item-qty');
            const priceInput = row.querySelector('.quote-item-price');
            const item = AppData.items[parseInt(itemSelect.value)];
            const qty = parseFloat(qtyInput.value) || 0;
            let price = parseFloat(priceInput.value) || 0;
            subtotal += price * qty;
            items.push({
                itemName: item.name,
                quantity: qty,
                price: price
            });
        });
        const taxable = subtotal - discountVal;
        const gstAmount = taxable * gstRateVal / 100;
        const total = taxable + gstAmount;
        const quoteObj = {
            number: number,
            date: date,
            customerName: customer.name,
            items: items,
            subtotal: subtotal,
            discount: discountVal,
            taxable: taxable,
            gstRate: gstRateVal,
            gstAmount: gstAmount,
            total: total,
            status: 'Open'
        };
        if (index !== null) {
            AppData.quotes[index] = quoteObj;
        } else {
            AppData.quotes.push(quoteObj);
        }
        saveData();
        renderQuotes();
        closeModal();
        alert('Quote saved successfully!');
    });
}

// Add an item row to quote form
function addQuoteItemRow(container, data = null) {
    const idx = Date.now() + Math.random().toString(36).substring(2, 5);
    let options = '';
    AppData.items.forEach((it, i) => {
        options += `<option value="${i}">${it.name}</option>`;
    });
    const row = document.createElement('div');
    row.className = 'quote-item-row';
    row.style.display = 'flex';
    row.style.gap = '0.5rem';
    row.style.marginBottom = '0.5rem';
    row.innerHTML = `
        <select class="quote-item-select">${options}</select>
        <input type="number" class="quote-item-qty" min="1" step="1" value="${data ? data.quantity : 1}">
        <input type="number" class="quote-item-price" min="0" step="0.01" value="${data ? data.price : (AppData.items[0] ? AppData.items[0].price : 0)}">
        <button type="button" class="primary-btn small remove-quote-item-btn">X</button>
    `;
    container.appendChild(row);
    // Preselect item if data
    const select = row.querySelector('.quote-item-select');
    if (data) {
        const itemIndex = AppData.items.findIndex(it => it.name === data.itemName);
        if (itemIndex >= 0) select.value = itemIndex;
    }
    // Event listeners
    select.addEventListener('change', () => {
        const selected = AppData.items[parseInt(select.value)];
        row.querySelector('.quote-item-price').value = selected.price.toFixed(2);
        updateQuoteTotal();
    });
    row.querySelector('.quote-item-qty').addEventListener('input', updateQuoteTotal);
    row.querySelector('.quote-item-price').addEventListener('input', updateQuoteTotal);
    row.querySelector('.remove-quote-item-btn').addEventListener('click', () => {
        container.removeChild(row);
        updateQuoteTotal();
    });
}

// Update quote totals
function updateQuoteTotal() {
    const rows = document.querySelectorAll('.quote-item-row');
    let subtotal = 0;
    rows.forEach(row => {
        const qty = parseFloat(row.querySelector('.quote-item-qty').value) || 0;
        const price = parseFloat(row.querySelector('.quote-item-price').value) || 0;
        subtotal += qty * price;
    });
    const discount = parseFloat(document.getElementById('quote-discount').value) || 0;
    const gstRate = parseFloat(document.getElementById('quote-gst').value) || 0;
    const taxable = subtotal - discount;
    const gstAmount = taxable * gstRate / 100;
    const total = taxable + gstAmount;
    document.getElementById('quote-subtotal').textContent = subtotal.toFixed(2);
    document.getElementById('quote-taxable').textContent = taxable.toFixed(2);
    document.getElementById('quote-gstamount').textContent = gstAmount.toFixed(2);
    document.getElementById('quote-total').textContent = total.toFixed(2);
}

// Show quote details
function showQuoteDetails(index) {
    const qt = AppData.quotes[index];
    if (!qt) return;
    // build invoice-like display
    let itemsRows = '';
    qt.items.forEach(item => {
        itemsRows += `<tr><td>${item.itemName}</td><td>${item.quantity}</td><td>${item.price.toFixed(2)}</td><td>${(item.quantity * item.price).toFixed(2)}</td></tr>`;
    });
    const gstVal = qt.gstRate || 0;
    const html = `
        <h3>Quote Details</h3>
        <p><strong>Quote No:</strong> ${qt.number}</p>
        <p><strong>Date:</strong> ${qt.date}</p>
        <p><strong>Customer:</strong> ${qt.customerName}</p>
        <table style="width:100%; border-collapse:collapse;">
            <thead>
                <tr><th>Item</th><th>Qty</th><th>Price (₹)</th><th>Total (₹)</th></tr>
            </thead>
            <tbody>
                ${itemsRows}
            </tbody>
        </table>
        <p><strong>Subtotal:</strong> ₹${qt.subtotal.toFixed(2)}</p>
        <p><strong>Discount:</strong> ₹${qt.discount.toFixed(2)}</p>
        <p><strong>Taxable Amount:</strong> ₹${qt.taxable.toFixed(2)}</p>
        <p><strong>GST (${gstVal}%):</strong> ₹${qt.gstAmount.toFixed(2)}</p>
        <p><strong>Total:</strong> ₹${qt.total.toFixed(2)}</p>
        <div style="text-align:right;">
            ${qt.status === 'Open' ? `<button class="primary-btn" id="quote-convert-btn">Convert to Invoice</button>` : ''}
            <button class="primary-btn" id="quote-close-btn" style="background:#ccc;color:#333;">Close</button>
        </div>
    `;
    openModal(html);
    const closeBtn = document.getElementById('quote-close-btn');
    if (closeBtn) closeBtn.addEventListener('click', closeModal);
    const convertBtn = document.getElementById('quote-convert-btn');
    if (convertBtn) {
        convertBtn.addEventListener('click', () => {
            convertQuoteToInvoice(index);
        });
    }
}

// Convert a quote to an invoice
function convertQuoteToInvoice(index) {
    const qt = AppData.quotes[index];
    if (!qt) return;
    // Check stock for each item
    for (const item of qt.items) {
        const itemObj = AppData.items.find(it => it.name === item.itemName);
        if (!itemObj || itemObj.quantity < item.quantity) {
            alert(`Insufficient stock for item ${item.itemName}`);
            return;
        }
    }
    // Deduct stock and create invoice
    qt.items.forEach(item => {
        const itemObj = AppData.items.find(it => it.name === item.itemName);
        itemObj.quantity -= item.quantity;
    });
    const invoiceNo = generateDocumentNumber(AppData.settings.invoicePrefix, AppData.invoices);
    const invoice = {
        number: invoiceNo,
        date: qt.date,
        customerName: qt.customerName,
        items: qt.items.map(i => ({ itemName: i.itemName, quantity: i.quantity, price: i.price })),
        subtotal: qt.subtotal,
        discount: qt.discount,
        taxable: qt.taxable,
        gstRate: qt.gstRate,
        gstAmount: qt.gstAmount,
        total: qt.total,
        paidAmount: 0,
        status: 'Ongoing',
        irn: null,
        ackNo: null,
        ackDate: null
    };
    AppData.invoices.push(invoice);
    // Remove quote
    AppData.quotes.splice(index, 1);
    saveData();
    renderItems();
    renderInvoices();
    renderQuotes();
    closeModal();
    alert('Quote converted to invoice successfully!');
}

// Render Sales Orders
function renderSalesOrders() {
    const tbody = document.querySelector('#salesorder-table tbody');
    if (!tbody) return;
    tbody.innerHTML = '';
    AppData.salesOrders.forEach((so, idx) => {
        const status = so.status || 'Open';
        tbody.innerHTML += `<tr><td>${so.number}</td><td>${so.date}</td><td>${so.customerName}</td>` +
            `<td>${so.total.toFixed(2)}</td><td>${status}</td>` +
            `<td><button class="primary-btn small" data-action="view" data-index="${idx}">View</button> ` +
            `${status === 'Open' ? `<button class="primary-btn small" data-action="convert" data-index="${idx}">Convert</button> ` : ''}` +
            `<button class="primary-btn small" data-action="delete" data-index="${idx}">Delete</button></td></tr>`;
    });
    tbody.querySelectorAll('button').forEach(btn => {
        const idx = parseInt(btn.getAttribute('data-index'));
        const action = btn.getAttribute('data-action');
        btn.addEventListener('click', () => {
            if (action === 'view') showSalesOrderDetails(idx);
            else if (action === 'convert') convertSalesOrderToInvoice(idx);
            else if (action === 'delete') {
                if (confirm('Delete this sales order?')) {
                    AppData.salesOrders.splice(idx, 1);
                    saveData();
                    renderSalesOrders();
                }
            }
        });
    });
}

// Show form to create a new sales order
function showAddSalesOrderForm(data = null, index = null) {
    if (AppData.customers.length === 0) {
        alert('Please add customers before creating sales orders');
        return;
    }
    if (AppData.items.length === 0) {
        alert('Please add items before creating sales orders');
        return;
    }
    let custOptions = '';
    AppData.customers.forEach((cust, i) => {
        custOptions += `<option value="${i}">${cust.name}</option>`;
    });
    const today = new Date().toISOString().split('T')[0];
    const number = data && data.number ? data.number :
        generateDocumentNumber(AppData.settings.invoicePrefix + 'SO', AppData.salesOrders);
    const gstRate = (data && data.gstRate != null) ? data.gstRate : 0;
    const discount = (data && data.discount != null) ? data.discount : 0;
    const formHTML = `
        <h3>${index !== null ? 'Edit Sales Order' : 'Create Sales Order'}</h3>
        <form id="salesorder-form">
            <p><strong>Order No:</strong> ${number}</p>
            <label>Date</label><input type="date" id="so-date" value="${data && data.date ? data.date : today}" required>
            <label>Customer</label><select id="so-customer">${custOptions}</select>
            <div id="so-items"></div>
            <button type="button" class="primary-btn small" id="add-so-item-btn">Add Item</button>
            <label>Discount (₹)</label><input type="number" id="so-discount" min="0" step="0.01" value="${discount}">
            <label>GST Rate (%)</label>
            <select id="so-gst">
                <option value="0"${gstRate === 0 ? ' selected' : ''}>0%</option>
                <option value="5"${gstRate === 5 ? ' selected' : ''}>5%</option>
                <option value="12"${gstRate === 12 ? ' selected' : ''}>12%</option>
                <option value="18"${gstRate === 18 ? ' selected' : ''}>18%</option>
                <option value="28"${gstRate === 28 ? ' selected' : ''}>28%</option>
            </select>
            <p><strong>Subtotal:</strong> ₹<span id="so-subtotal">0.00</span></p>
            <p><strong>Taxable Amount:</strong> ₹<span id="so-taxable">0.00</span></p>
            <p><strong>GST Amount:</strong> ₹<span id="so-gstamount">0.00</span></p>
            <p><strong>Total:</strong> ₹<span id="so-total">0.00</span></p>
            <div style="text-align:right;margin-top:1rem;">
                <button type="submit" class="primary-btn">${index !== null ? 'Update' : 'Save'}</button>
                <button type="button" class="primary-btn" id="cancel-btn" style="background:#ccc;color:#333;margin-left:0.5rem;">Cancel</button>
            </div>
        </form>
    `;
    openModal(formHTML);
    const itemsContainer = document.getElementById('so-items');
    if (data && data.items) {
        data.items.forEach(it => addSalesOrderItemRow(itemsContainer, it));
    } else {
        addSalesOrderItemRow(itemsContainer);
    }
    updateSalesOrderTotal();
    document.getElementById('add-so-item-btn').addEventListener('click', () => {
        addSalesOrderItemRow(itemsContainer);
    });
    document.getElementById('so-gst').addEventListener('change', updateSalesOrderTotal);
    document.getElementById('so-discount').addEventListener('input', updateSalesOrderTotal);
    document.getElementById('cancel-btn').addEventListener('click', closeModal);
    document.getElementById('salesorder-form').addEventListener('submit', e => {
        e.preventDefault();
        const custIndex = parseInt(document.getElementById('so-customer').value);
        const customer = AppData.customers[custIndex];
        const date = document.getElementById('so-date').value;
        const gstRateVal = parseFloat(document.getElementById('so-gst').value) || 0;
        const discountVal = parseFloat(document.getElementById('so-discount').value) || 0;
        const rows = itemsContainer.querySelectorAll('.so-item-row');
        const items = [];
        let subtotal = 0;
        rows.forEach(row => {
            const itemSelect = row.querySelector('.so-item-select');
            const qtyInput = row.querySelector('.so-item-qty');
            const priceInput = row.querySelector('.so-item-price');
            const item = AppData.items[parseInt(itemSelect.value)];
            const qty = parseFloat(qtyInput.value) || 0;
            const price = parseFloat(priceInput.value) || 0;
            subtotal += price * qty;
            items.push({
                itemName: item.name,
                quantity: qty,
                price: price
            });
        });
        const taxable = subtotal - discountVal;
        const gstAmount = taxable * gstRateVal / 100;
        const total = taxable + gstAmount;
        const soObj = {
            number: number,
            date: date,
            customerName: customer.name,
            items: items,
            subtotal: subtotal,
            discount: discountVal,
            taxable: taxable,
            gstRate: gstRateVal,
            gstAmount: gstAmount,
            total: total,
            status: 'Open'
        };
        if (index !== null) {
            AppData.salesOrders[index] = soObj;
        } else {
            AppData.salesOrders.push(soObj);
        }
        saveData();
        renderSalesOrders();
        closeModal();
        alert('Sales order saved successfully!');
    });
}

// Add item row for sales order
function addSalesOrderItemRow(container, data = null) {
    let options = '';
    AppData.items.forEach((it, i) => {
        options += `<option value="${i}">${it.name}</option>`;
    });
    const row = document.createElement('div');
    row.className = 'so-item-row';
    row.style.display = 'flex';
    row.style.gap = '0.5rem';
    row.style.marginBottom = '0.5rem';
    row.innerHTML = `
        <select class="so-item-select">${options}</select>
        <input type="number" class="so-item-qty" min="1" step="1" value="${data ? data.quantity : 1}">
        <input type="number" class="so-item-price" min="0" step="0.01" value="${data ? data.price : (AppData.items[0] ? AppData.items[0].price : 0)}">
        <button type="button" class="primary-btn small remove-so-item-btn">X</button>
    `;
    container.appendChild(row);
    // Pre-select item if editing
    const select = row.querySelector('.so-item-select');
    if (data) {
        const index = AppData.items.findIndex(it => it.name === data.itemName);
        if (index >= 0) select.value = index;
    }
    // Listeners
    select.addEventListener('change', () => {
        const itemObj = AppData.items[parseInt(select.value)];
        row.querySelector('.so-item-price').value = itemObj.price.toFixed(2);
        updateSalesOrderTotal();
    });
    row.querySelector('.so-item-qty').addEventListener('input', updateSalesOrderTotal);
    row.querySelector('.so-item-price').addEventListener('input', updateSalesOrderTotal);
    row.querySelector('.remove-so-item-btn').addEventListener('click', () => {
        container.removeChild(row);
        updateSalesOrderTotal();
    });
}

// Update sales order totals
function updateSalesOrderTotal() {
    const rows = document.querySelectorAll('.so-item-row');
    let subtotal = 0;
    rows.forEach(row => {
        const qty = parseFloat(row.querySelector('.so-item-qty').value) || 0;
        const price = parseFloat(row.querySelector('.so-item-price').value) || 0;
        subtotal += qty * price;
    });
    const discount = parseFloat(document.getElementById('so-discount').value) || 0;
    const gstRate = parseFloat(document.getElementById('so-gst').value) || 0;
    const taxable = subtotal - discount;
    const gstAmount = taxable * gstRate / 100;
    const total = taxable + gstAmount;
    document.getElementById('so-subtotal').textContent = subtotal.toFixed(2);
    document.getElementById('so-taxable').textContent = taxable.toFixed(2);
    document.getElementById('so-gstamount').textContent = gstAmount.toFixed(2);
    document.getElementById('so-total').textContent = total.toFixed(2);
}

// Show sales order details
function showSalesOrderDetails(index) {
    const so = AppData.salesOrders[index];
    if (!so) return;
    let itemsRows = '';
    so.items.forEach(item => {
        itemsRows += `<tr><td>${item.itemName}</td><td>${item.quantity}</td><td>${item.price.toFixed(2)}</td><td>${(item.quantity * item.price).toFixed(2)}</td></tr>`;
    });
    const html = `
        <h3>Sales Order Details</h3>
        <p><strong>Order No:</strong> ${so.number}</p>
        <p><strong>Date:</strong> ${so.date}</p>
        <p><strong>Customer:</strong> ${so.customerName}</p>
        <table style="width:100%; border-collapse:collapse;">
            <thead><tr><th>Item</th><th>Qty</th><th>Price (₹)</th><th>Total (₹)</th></tr></thead>
            <tbody>${itemsRows}</tbody>
        </table>
        <p><strong>Subtotal:</strong> ₹${so.subtotal.toFixed(2)}</p>
        <p><strong>Discount:</strong> ₹${so.discount.toFixed(2)}</p>
        <p><strong>Taxable Amount:</strong> ₹${so.taxable.toFixed(2)}</p>
        <p><strong>GST (${so.gstRate}%):</strong> ₹${so.gstAmount.toFixed(2)}</p>
        <p><strong>Total:</strong> ₹${so.total.toFixed(2)}</p>
        <div style="text-align:right;">
            ${so.status === 'Open' ? `<button class="primary-btn" id="so-convert-btn">Convert to Invoice</button>` : ''}
            <button class="primary-btn" id="so-close-btn" style="background:#ccc;color:#333;">Close</button>
        </div>
    `;
    openModal(html);
    document.getElementById('so-close-btn').addEventListener('click', closeModal);
    const convertBtn = document.getElementById('so-convert-btn');
    if (convertBtn) {
        convertBtn.addEventListener('click', () => {
            convertSalesOrderToInvoice(index);
        });
    }
}

// Convert sales order to invoice
function convertSalesOrderToInvoice(index) {
    const so = AppData.salesOrders[index];
    if (!so) return;
    // Check stock
    for (const item of so.items) {
        const itemObj = AppData.items.find(it => it.name === item.itemName);
        if (!itemObj || itemObj.quantity < item.quantity) {
            alert(`Insufficient stock for item ${item.itemName}`);
            return;
        }
    }
    // Deduct stock
    so.items.forEach(it => {
        const obj = AppData.items.find(item => item.name === it.itemName);
        obj.quantity -= it.quantity;
    });
    const invNum = generateDocumentNumber(AppData.settings.invoicePrefix, AppData.invoices);
    const invoice = {
        number: invNum,
        date: so.date,
        customerName: so.customerName,
        items: so.items.map(i => ({ itemName: i.itemName, quantity: i.quantity, price: i.price })),
        subtotal: so.subtotal,
        discount: so.discount,
        taxable: so.taxable,
        gstRate: so.gstRate,
        gstAmount: so.gstAmount,
        total: so.total,
        paidAmount: 0,
        status: 'Ongoing',
        irn: null,
        ackNo: null,
        ackDate: null
    };
    AppData.invoices.push(invoice);
    // Remove sales order
    AppData.salesOrders.splice(index, 1);
    saveData();
    renderItems();
    renderInvoices();
    renderSalesOrders();
    closeModal();
    alert('Sales order converted to invoice successfully!');
}

// Render Purchase Orders
function renderPurchaseOrders() {
    const tbody = document.querySelector('#purchaseorder-table tbody');
    if (!tbody) return;
    tbody.innerHTML = '';
    AppData.purchaseOrders.forEach((po, idx) => {
        const status = po.status || 'Open';
        tbody.innerHTML += `<tr><td>${po.number}</td><td>${po.date}</td><td>${po.supplierName}</td>` +
            `<td>${po.total.toFixed(2)}</td><td>${status}</td>` +
            `<td><button class="primary-btn small" data-action="view" data-index="${idx}">View</button> ` +
            `${status === 'Open' ? `<button class="primary-btn small" data-action="convert" data-index="${idx}">Convert</button> ` : ''}` +
            `<button class="primary-btn small" data-action="delete" data-index="${idx}">Delete</button></td></tr>`;
    });
    tbody.querySelectorAll('button').forEach(btn => {
        const idx = parseInt(btn.getAttribute('data-index'));
        const action = btn.getAttribute('data-action');
        btn.addEventListener('click', () => {
            if (action === 'view') showPurchaseOrderDetails(idx);
            else if (action === 'convert') convertPurchaseOrderToPurchase(idx);
            else if (action === 'delete') {
                if (confirm('Delete this purchase order?')) {
                    AppData.purchaseOrders.splice(idx, 1);
                    saveData();
                    renderPurchaseOrders();
                }
            }
        });
    });
}

// Show form to create a purchase order
function showAddPurchaseOrderForm(data = null, index = null) {
    if (AppData.customers.length === 0) {
        alert('Please add suppliers/customers before creating purchase orders');
        return;
    }
    if (AppData.items.length === 0) {
        alert('Please add items before creating purchase orders');
        return;
    }
    let supplierOptions = '';
    AppData.customers.forEach((cust, i) => {
        supplierOptions += `<option value="${i}">${cust.name}</option>`;
    });
    const today = new Date().toISOString().split('T')[0];
    const number = data && data.number ? data.number :
        generateDocumentNumber(AppData.settings.invoicePrefix + 'PO', AppData.purchaseOrders);
    const gstRate = data && data.gstRate != null ? data.gstRate : 0;
    const discount = data && data.discount != null ? data.discount : 0;
    const formHTML = `
        <h3>${index !== null ? 'Edit Purchase Order' : 'Create Purchase Order'}</h3>
        <form id="purchaseorder-form">
            <p><strong>Order No:</strong> ${number}</p>
            <label>Date</label><input type="date" id="po-date" value="${data && data.date ? data.date : today}" required>
            <label>Supplier</label><select id="po-supplier">${supplierOptions}</select>
            <div id="po-items"></div>
            <button type="button" class="primary-btn small" id="add-po-item-btn">Add Item</button>
            <label>Discount (₹)</label><input type="number" id="po-discount" min="0" step="0.01" value="${discount}">
            <label>GST Rate (%)</label>
            <select id="po-gst">
                <option value="0"${gstRate === 0 ? ' selected' : ''}>0%</option>
                <option value="5"${gstRate === 5 ? ' selected' : ''}>5%</option>
                <option value="12"${gstRate === 12 ? ' selected' : ''}>12%</option>
                <option value="18"${gstRate === 18 ? ' selected' : ''}>18%</option>
                <option value="28"${gstRate === 28 ? ' selected' : ''}>28%</option>
            </select>
            <p><strong>Subtotal:</strong> ₹<span id="po-subtotal">0.00</span></p>
            <p><strong>Taxable Amount:</strong> ₹<span id="po-taxable">0.00</span></p>
            <p><strong>GST Amount:</strong> ₹<span id="po-gstamount">0.00</span></p>
            <p><strong>Total:</strong> ₹<span id="po-total">0.00</span></p>
            <div style="text-align:right;margin-top:1rem;">
                <button type="submit" class="primary-btn">${index !== null ? 'Update' : 'Save'}</button>
                <button type="button" class="primary-btn" id="cancel-btn" style="background:#ccc;color:#333;margin-left:0.5rem;">Cancel</button>
            </div>
        </form>
    `;
    openModal(formHTML);
    const itemsContainer = document.getElementById('po-items');
    if (data && data.items) {
        data.items.forEach(it => addPurchaseOrderItemRow(itemsContainer, it));
    } else {
        addPurchaseOrderItemRow(itemsContainer);
    }
    updatePurchaseOrderTotal();
    document.getElementById('add-po-item-btn').addEventListener('click', () => {
        addPurchaseOrderItemRow(itemsContainer);
    });
    document.getElementById('po-gst').addEventListener('change', updatePurchaseOrderTotal);
    document.getElementById('po-discount').addEventListener('input', updatePurchaseOrderTotal);
    document.getElementById('cancel-btn').addEventListener('click', closeModal);
    document.getElementById('purchaseorder-form').addEventListener('submit', e => {
        e.preventDefault();
        const supIndex = parseInt(document.getElementById('po-supplier').value);
        const supplier = AppData.customers[supIndex];
        const date = document.getElementById('po-date').value;
        const gstRateVal = parseFloat(document.getElementById('po-gst').value) || 0;
        const discountVal = parseFloat(document.getElementById('po-discount').value) || 0;
        const rows = itemsContainer.querySelectorAll('.po-item-row');
        const items = [];
        let subtotal = 0;
        rows.forEach(row => {
            const itemSelect = row.querySelector('.po-item-select');
            const qtyInput = row.querySelector('.po-item-qty');
            const priceInput = row.querySelector('.po-item-price');
            const item = AppData.items[parseInt(itemSelect.value)];
            const qty = parseFloat(qtyInput.value) || 0;
            const price = parseFloat(priceInput.value) || 0;
            subtotal += price * qty;
            items.push({
                itemName: item.name,
                quantity: qty,
                price: price
            });
        });
        const taxable = subtotal - discountVal;
        const gstAmount = taxable * gstRateVal / 100;
        const total = taxable + gstAmount;
        const poObj = {
            number: number,
            date: date,
            supplierName: supplier.name,
            items: items,
            subtotal: subtotal,
            discount: discountVal,
            taxable: taxable,
            gstRate: gstRateVal,
            gstAmount: gstAmount,
            total: total,
            status: 'Open'
        };
        if (index !== null) {
            AppData.purchaseOrders[index] = poObj;
        } else {
            AppData.purchaseOrders.push(poObj);
        }
        saveData();
        renderPurchaseOrders();
        closeModal();
        alert('Purchase order saved successfully!');
    });
}

// Add item row for purchase order
function addPurchaseOrderItemRow(container, data = null) {
    let options = '';
    AppData.items.forEach((it, i) => {
        options += `<option value="${i}">${it.name}</option>`;
    });
    const row = document.createElement('div');
    row.className = 'po-item-row';
    row.style.display = 'flex';
    row.style.gap = '0.5rem';
    row.style.marginBottom = '0.5rem';
    row.innerHTML = `
        <select class="po-item-select">${options}</select>
        <input type="number" class="po-item-qty" min="1" step="1" value="${data ? data.quantity : 1}">
        <input type="number" class="po-item-price" min="0" step="0.01" value="${data ? data.price : (AppData.items[0] ? AppData.items[0].price : 0)}">
        <button type="button" class="primary-btn small remove-po-item-btn">X</button>
    `;
    container.appendChild(row);
    const select = row.querySelector('.po-item-select');
    if (data) {
        const index = AppData.items.findIndex(it => it.name === data.itemName);
        if (index >= 0) select.value = index;
    }
    select.addEventListener('change', () => {
        const obj = AppData.items[parseInt(select.value)];
        row.querySelector('.po-item-price').value = obj.price.toFixed(2);
        updatePurchaseOrderTotal();
    });
    row.querySelector('.po-item-qty').addEventListener('input', updatePurchaseOrderTotal);
    row.querySelector('.po-item-price').addEventListener('input', updatePurchaseOrderTotal);
    row.querySelector('.remove-po-item-btn').addEventListener('click', () => {
        container.removeChild(row);
        updatePurchaseOrderTotal();
    });
}

// Update purchase order totals
function updatePurchaseOrderTotal() {
    const rows = document.querySelectorAll('.po-item-row');
    let subtotal = 0;
    rows.forEach(row => {
        const qty = parseFloat(row.querySelector('.po-item-qty').value) || 0;
        const price = parseFloat(row.querySelector('.po-item-price').value) || 0;
        subtotal += qty * price;
    });
    const discount = parseFloat(document.getElementById('po-discount').value) || 0;
    const gstRate = parseFloat(document.getElementById('po-gst').value) || 0;
    const taxable = subtotal - discount;
    const gstAmount = taxable * gstRate / 100;
    const total = taxable + gstAmount;
    document.getElementById('po-subtotal').textContent = subtotal.toFixed(2);
    document.getElementById('po-taxable').textContent = taxable.toFixed(2);
    document.getElementById('po-gstamount').textContent = gstAmount.toFixed(2);
    document.getElementById('po-total').textContent = total.toFixed(2);
}

// Show purchase order details
function showPurchaseOrderDetails(index) {
    const po = AppData.purchaseOrders[index];
    if (!po) return;
    let itemsRows = '';
    po.items.forEach(item => {
        itemsRows += `<tr><td>${item.itemName}</td><td>${item.quantity}</td><td>${item.price.toFixed(2)}</td><td>${(item.quantity * item.price).toFixed(2)}</td></tr>`;
    });
    const html = `
        <h3>Purchase Order Details</h3>
        <p><strong>Order No:</strong> ${po.number}</p>
        <p><strong>Date:</strong> ${po.date}</p>
        <p><strong>Supplier:</strong> ${po.supplierName}</p>
        <table style="width:100%; border-collapse:collapse;">
            <thead><tr><th>Item</th><th>Qty</th><th>Price (₹)</th><th>Total (₹)</th></tr></thead>
            <tbody>${itemsRows}</tbody>
        </table>
        <p><strong>Subtotal:</strong> ₹${po.subtotal.toFixed(2)}</p>
        <p><strong>Discount:</strong> ₹${po.discount.toFixed(2)}</p>
        <p><strong>Taxable Amount:</strong> ₹${po.taxable.toFixed(2)}</p>
        <p><strong>GST (${po.gstRate}%):</strong> ₹${po.gstAmount.toFixed(2)}</p>
        <p><strong>Total:</strong> ₹${po.total.toFixed(2)}</p>
        <div style="text-align:right;">
            ${po.status === 'Open' ? `<button class="primary-btn" id="po-convert-btn">Convert to Purchase</button>` : ''}
            <button class="primary-btn" id="po-close-btn" style="background:#ccc;color:#333;">Close</button>
        </div>
    `;
    openModal(html);
    document.getElementById('po-close-btn').addEventListener('click', closeModal);
    const convBtn = document.getElementById('po-convert-btn');
    if (convBtn) {
        convBtn.addEventListener('click', () => {
            convertPurchaseOrderToPurchase(index);
        });
    }
}

// Convert purchase order to purchase invoice
function convertPurchaseOrderToPurchase(index) {
    const po = AppData.purchaseOrders[index];
    if (!po) return;
    // Increase stock for each item
    po.items.forEach(it => {
        const obj = AppData.items.find(item => item.name === it.itemName);
        if (obj) {
            obj.quantity += it.quantity;
        }
    });
    // Create purchase invoice
    const purchaseNo = generateDocumentNumber(AppData.settings.invoicePrefix + 'P', AppData.purchases);
    const purchase = {
        number: purchaseNo,
        date: po.date,
        supplierName: po.supplierName,
        items: po.items.map(i => ({ itemName: i.itemName, quantity: i.quantity, price: i.price })),
        subtotal: po.subtotal,
        discount: po.discount,
        taxable: po.taxable,
        gstRate: po.gstRate,
        gstAmount: po.gstAmount,
        total: po.total
    };
    AppData.purchases.push(purchase);
    // Remove purchase order
    AppData.purchaseOrders.splice(index, 1);
    saveData();
    renderItems();
    renderPurchases();
    renderPurchaseOrders();
    closeModal();
    alert('Purchase order converted to purchase successfully!');
}

// Render credit notes
function renderCreditNotes() {
    const tbody = document.querySelector('#creditnote-table tbody');
    if (!tbody) return;
    tbody.innerHTML = '';
    AppData.creditNotes.forEach((cn, idx) => {
        tbody.innerHTML += `<tr><td>${cn.number}</td><td>${cn.date}</td><td>${cn.type}</td><td>${cn.reference}</td>` +
            `<td>${cn.total.toFixed(2)}</td><td><button class="primary-btn small" data-action="view" data-index="${idx}">View</button> ` +
            `<button class="primary-btn small" data-action="delete" data-index="${idx}">Delete</button></td></tr>`;
    });
    tbody.querySelectorAll('button').forEach(btn => {
        const idx = parseInt(btn.getAttribute('data-index'));
        const action = btn.getAttribute('data-action');
        btn.addEventListener('click', () => {
            if (action === 'view') showCreditNoteDetails(idx);
            else if (action === 'delete') {
                if (confirm('Delete this credit note?')) {
                    AppData.creditNotes.splice(idx, 1);
                    saveData();
                    renderCreditNotes();
                }
            }
        });
    });
}

// Show form to add credit note
function showAddCreditNoteForm(data = null, index = null) {
    // Build list of eligible reference numbers for invoices and purchases
    let invOptions = '';
    AppData.invoices.forEach((inv, idx) => {
        invOptions += `<option value="inv-${idx}">${inv.number} - ${inv.customerName}</option>`;
    });
    let purOptions = '';
    AppData.purchases.forEach((pur, idx) => {
        purOptions += `<option value="pur-${idx}">${pur.number} - ${pur.supplierName}</option>`;
    });
    const today = new Date().toISOString().split('T')[0];
    const number = data && data.number ? data.number :
        generateDocumentNumber(AppData.settings.invoicePrefix + 'CN', AppData.creditNotes);
    const formHTML = `
        <h3>${index !== null ? 'Edit Credit Note' : 'Create Credit Note'}</h3>
        <form id="creditnote-form">
            <p><strong>Credit Note No:</strong> ${number}</p>
            <label>Date</label><input type="date" id="cn-date" value="${data && data.date ? data.date : today}" required>
            <label>Type</label>
            <select id="cn-type">
                <option value="sales"${data && data.type === 'sales' ? ' selected' : ''}>Sales Return</option>
                <option value="purchase"${data && data.type === 'purchase' ? ' selected' : ''}>Purchase Return</option>
            </select>
            <label>Reference</label>
            <select id="cn-reference">
                <optgroup label="Invoices">${invOptions}</optgroup>
                <optgroup label="Purchases">${purOptions}</optgroup>
            </select>
            <label>Amount (₹)</label><input type="number" id="cn-amount" min="0" step="0.01" value="${data && data.amount != null ? data.amount : 0}">
            <label>Reason</label><input type="text" id="cn-reason" value="${data && data.reason ? data.reason : ''}">
            <div style="text-align:right;margin-top:1rem;">
                <button type="submit" class="primary-btn">${index !== null ? 'Update' : 'Save'}</button>
                <button type="button" class="primary-btn" id="cancel-btn" style="background:#ccc;color:#333;margin-left:0.5rem;">Cancel</button>
            </div>
        </form>
    `;
    openModal(formHTML);
    document.getElementById('cancel-btn').addEventListener('click', closeModal);
    document.getElementById('creditnote-form').addEventListener('submit', e => {
        e.preventDefault();
        const date = document.getElementById('cn-date').value;
        let typeVal = document.getElementById('cn-type').value;
        const refVal = document.getElementById('cn-reference').value;
        const amount = parseFloat(document.getElementById('cn-amount').value) || 0;
        const reason = document.getElementById('cn-reason').value.trim();
        // Determine reference number and update stock accordingly
        let referenceText = '';
        if (refVal.startsWith('inv-')) {
            const idxRef = parseInt(refVal.split('-')[1]);
            const invoice = AppData.invoices[idxRef];
            referenceText = invoice.number;
            // Sales return: increase stock
            typeVal = 'sales';
            invoice.items.forEach(it => {
                const itemObj = AppData.items.find(item => item.name === it.itemName);
                if (itemObj) itemObj.quantity += it.quantity;
            });
        } else if (refVal.startsWith('pur-')) {
            const idxRef = parseInt(refVal.split('-')[1]);
            const purchase = AppData.purchases[idxRef];
            referenceText = purchase.number;
            // Purchase return: decrease stock
            typeVal = 'purchase';
            purchase.items.forEach(it => {
                const itemObj = AppData.items.find(item => item.name === it.itemName);
                if (itemObj) itemObj.quantity -= it.quantity;
            });
        }
        const noteObj = {
            number: number,
            date: date,
            type: typeVal === 'sales' ? 'Sales Return' : 'Purchase Return',
            reference: referenceText,
            total: amount,
            reason: reason
        };
        if (index !== null) {
            AppData.creditNotes[index] = noteObj;
        } else {
            AppData.creditNotes.push(noteObj);
        }
        saveData();
        renderItems();
        renderCreditNotes();
        closeModal();
        alert('Credit note saved successfully!');
    });
}

// Show credit note details
function showCreditNoteDetails(index) {
    const cn = AppData.creditNotes[index];
    if (!cn) return;
    const html = `
        <h3>Credit Note Details</h3>
        <p><strong>Credit Note No:</strong> ${cn.number}</p>
        <p><strong>Date:</strong> ${cn.date}</p>
        <p><strong>Type:</strong> ${cn.type}</p>
        <p><strong>Reference:</strong> ${cn.reference}</p>
        <p><strong>Total:</strong> ₹${cn.total.toFixed(2)}</p>
        <p><strong>Reason:</strong> ${cn.reason || ''}</p>
        <div style="text-align:right;">
            <button class="primary-btn" id="cn-close-btn" style="background:#ccc;color:#333;">Close</button>
        </div>
    `;
    openModal(html);
    document.getElementById('cn-close-btn').addEventListener('click', closeModal);
}

// Render documents
function renderDocuments() {
    const tbody = document.querySelector('#document-table tbody');
    if (!tbody) return;
    tbody.innerHTML = '';
    AppData.documents.forEach((doc, idx) => {
        const associated = doc.associated || '';
        tbody.innerHTML += `<tr><td>${doc.name}</td><td>${doc.type}</td><td>${associated}</td>` +
            `<td><button class="primary-btn small" data-action="view" data-index="${idx}">View</button> ` +
            `<button class="primary-btn small" data-action="delete" data-index="${idx}">Delete</button></td></tr>`;
    });
    tbody.querySelectorAll('button').forEach(btn => {
        const idx = parseInt(btn.getAttribute('data-index'));
        const action = btn.getAttribute('data-action');
        btn.addEventListener('click', () => {
            if (action === 'view') {
                showDocumentDetails(idx);
            } else if (action === 'delete') {
                if (confirm('Delete this document?')) {
                    AppData.documents.splice(idx, 1);
                    saveData();
                    renderDocuments();
                }
            }
        });
    });
}

// Show form to add document
function showAddDocumentForm() {
    // Build list of documents to associate: invoices, purchases, quotes, sales orders, purchase orders
    let options = '<option value="">None</option>';
    AppData.invoices.forEach(inv => {
        options += `<option value="${inv.number}">Invoice: ${inv.number}</option>`;
    });
    AppData.purchases.forEach(pur => {
        options += `<option value="${pur.number}">Purchase: ${pur.number}</option>`;
    });
    AppData.quotes.forEach(q => {
        options += `<option value="${q.number}">Quote: ${q.number}</option>`;
    });
    AppData.salesOrders.forEach(so => {
        options += `<option value="${so.number}">Sales Order: ${so.number}</option>`;
    });
    AppData.purchaseOrders.forEach(po => {
        options += `<option value="${po.number}">Purchase Order: ${po.number}</option>`;
    });
    const formHTML = `
        <h3>Upload Document</h3>
        <form id="document-form">
            <label>Document Name</label><input type="text" id="doc-name" required>
            <label>File</label><input type="file" id="doc-file" required>
            <label>Associate With</label>
            <select id="doc-associated">${options}</select>
            <div style="text-align:right;margin-top:1rem;">
                <button type="submit" class="primary-btn">Upload</button>
                <button type="button" class="primary-btn" id="cancel-btn" style="background:#ccc;color:#333;margin-left:0.5rem;">Cancel</button>
            </div>
        </form>
    `;
    openModal(formHTML);
    document.getElementById('cancel-btn').addEventListener('click', closeModal);
    document.getElementById('document-form').addEventListener('submit', e => {
        e.preventDefault();
        const name = document.getElementById('doc-name').value.trim();
        const fileInput = document.getElementById('doc-file');
        const assoc = document.getElementById('doc-associated').value;
        if (!fileInput.files || !fileInput.files[0]) {
            alert('Please choose a file');
            return;
        }
        const file = fileInput.files[0];
        const reader = new FileReader();
        reader.onload = function(event) {
            const dataUrl = event.target.result;
            const docObj = {
                name: name,
                type: file.type,
                data: dataUrl,
                associated: assoc
            };
            AppData.documents.push(docObj);
            saveData();
            renderDocuments();
            closeModal();
            alert('Document uploaded successfully!');
        };
        reader.readAsDataURL(file);
    });
}

// Show document details (preview)
function showDocumentDetails(index) {
    const doc = AppData.documents[index];
    if (!doc) return;
    let content = '';
    if (doc.type.startsWith('image/')) {
        content = `<img src="${doc.data}" alt="${doc.name}" style="max-width:100%;">`;
    } else if (doc.type === 'application/pdf') {
        content = `<embed src="${doc.data}" type="application/pdf" style="width:100%;height:500px;">`;
    } else {
        content = `<p>Cannot preview this file type. Please download from your local storage.</p>`;
    }
    const html = `
        <h3>Document: ${doc.name}</h3>
        ${content}
        <div style="text-align:right;margin-top:1rem;">
            <button class="primary-btn" id="doc-close-btn" style="background:#ccc;color:#333;">Close</button>
        </div>
    `;
    openModal(html);
    document.getElementById('doc-close-btn').addEventListener('click', closeModal);
}