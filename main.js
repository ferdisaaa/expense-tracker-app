const STORAGE_KEY = 'EXPENSE_TRACKER_DATA';
let transactions = [];
let isEditing = false;
let editingId = null;

// ========================================================
// MENGAMBIL ELEMEN DOM
// ========================================================
const form = document.getElementById('transactionForm');
const incomeList = document.getElementById('incomeList');
const expenseList = document.getElementById('expenseList');
const searchForm = document.getElementById('searchTransactionForm');
const searchInput = document.getElementById('searchTransactionFormTitleInput');
const submitBtn = form.querySelector('button[type="submit"]');

// Elemen Input Formulir
const titleInput = document.getElementById('transactionFormTitleInput');
const amountInput = document.getElementById('transactionFormAmountInput');
const dateInput = document.getElementById('transactionFormDateInput');
const typeSelect = document.getElementById('transactionFormTypeSelect');

// ========================================================
// MENGELOLA PENYIMPANAN DATA (WEB STORAGE API)
// ========================================================
function saveData() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(transactions));
}

function loadData() {
    const storedData = localStorage.getItem(STORAGE_KEY);
    if (storedData !== null) {
        transactions = JSON.parse(storedData);
    }
}

// ========================================================
// UPDATE DASBOR (KRITERIA 1 - ADVANCED)
// ========================================================
function updateDashboard() {
    const totalIncome = transactions
        .filter(t => t.type === 'income')
        .reduce((acc, curr) => acc + curr.amount, 0);

    const totalExpense = transactions
        .filter(t => t.type === 'expense')
        .reduce((acc, curr) => acc + curr.amount, 0);

    const balance = totalIncome - totalExpense;

    document.querySelector('.tracker-summary__stat-amount--income').textContent = `Rp ${totalIncome}`;
    document.querySelector('.tracker-summary__stat-amount--expense').textContent = `Rp ${totalExpense}`;
    document.querySelector('.tracker-summary__balance-amount').textContent = `Rp ${balance}`;
}

// ========================================================
// MEMANIPULASI DOM UNTUK DAFTAR TRANSAKSI
// ========================================================
function createTransactionElement(transaction) {
    const itemDiv = document.createElement('div');
    itemDiv.setAttribute('data-testid', 'transactionItem');
    itemDiv.classList.add('tracker-transaction-item');

    const title = document.createElement('h3');
    title.setAttribute('data-testid', 'transactionItemTitle');
    title.textContent = transaction.title;

    const amount = document.createElement('p');
    amount.setAttribute('data-testid', 'transactionItemAmount');
    amount.textContent = `Nominal: Rp${transaction.amount}`;

    const date = document.createElement('p');
    date.setAttribute('data-testid', 'transactionItemDate');
    date.textContent = `Tanggal: ${transaction.date}`;

    const type = document.createElement('p');
    type.setAttribute('data-testid', 'transactionItemType');
    type.textContent = `Tipe: ${transaction.type === 'income' ? 'Pemasukan' : 'Pengeluaran'}`;

    const actionDiv = document.createElement('div');

    // Tombol Ubah Tipe
    const changeBtn = document.createElement('button');
    changeBtn.setAttribute('data-testid', 'transactionItemEditTypeButton');
    changeBtn.textContent = 'Ubah Tipe';
    changeBtn.classList.add('tracker-transaction-item__btn');
    changeBtn.addEventListener('click', () => {
        transaction.type = transaction.type === 'income' ? 'expense' : 'income';
        saveData();
        renderTransactions(searchInput.value);
    });

    // Tombol Edit (Kriteria 2 - Skilled)
    const editBtn = document.createElement('button');
    editBtn.textContent = 'Edit';
    editBtn.classList.add('tracker-transaction-item__btn');
    editBtn.addEventListener('click', () => {
        isEditing = true;
        editingId = transaction.id;

        // Otomatis mengisi nilai setiap input formulir sesuai data yang dipilih
        titleInput.value = transaction.title;
        amountInput.value = transaction.amount;
        dateInput.value = transaction.date;
        typeSelect.value = transaction.type;

        // Mengubah teks tombol submisi untuk menandakan mode edit aktif
        submitBtn.textContent = 'Perbarui';
        form.scrollIntoView({ behavior: 'smooth' });
    });

    // Tombol Hapus
    const deleteBtn = document.createElement('button');
    deleteBtn.setAttribute('data-testid', 'transactionItemDeleteButton');
    deleteBtn.textContent = 'Hapus';
    deleteBtn.classList.add('tracker-transaction-item__btn');
    deleteBtn.addEventListener('click', () => {
        const index = transactions.findIndex(t => t.id === transaction.id);
        if (index !== -1) {
            transactions.splice(index, 1);

            // Reset form jika data yang sedang di-edit dihapus oleh pengguna
            if (editingId === transaction.id) {
                isEditing = false;
                editingId = null;
                submitBtn.textContent = 'Simpan';
                form.reset();
            }

            saveData();
            renderTransactions(searchInput.value);
        }
    });

    actionDiv.appendChild(changeBtn);
    actionDiv.appendChild(editBtn);
    actionDiv.appendChild(deleteBtn);

    itemDiv.appendChild(title);
    itemDiv.appendChild(amount);
    itemDiv.appendChild(date);
    itemDiv.appendChild(type);
    itemDiv.appendChild(actionDiv);

    return itemDiv;
}

function renderTransactions(searchQuery = '') {
    incomeList.innerHTML = '';
    expenseList.innerHTML = '';

    const filteredTransactions = transactions.filter(t =>
        t.title.toLowerCase().includes(searchQuery.toLowerCase())
    );

    filteredTransactions.forEach(transaction => {
        const el = createTransactionElement(transaction);
        if (transaction.type === 'income') {
            incomeList.appendChild(el);
        } else {
            expenseList.appendChild(el);
        }
    });

    updateDashboard();
}

// ========================================================
// EVENT SUBMIT FORM & VALIDASI (KRITERIA 1 - SKILLED)
// ========================================================
form.addEventListener('submit', async (e) => { // Tambahkan 'async' di sini
    e.preventDefault();

    const titleVal = titleInput.value.trim();
    const amountVal = Number(amountInput.value);
    const dateVal = dateInput.value;
    const typeVal = typeSelect.value;

    // Validasi Kelayakan Data Input
    if (!titleVal) {
        alert('Judul transaksi tidak boleh kosong!');
        return;
    }

    if (amountVal < 1) {
        alert('Nominal uang tidak boleh kurang dari 1 Rupiah!');
        return;
    }

    // Ubah teks tombol menjadi "Menyimpan..." sebagai indikator loading
    const originalBtnText = submitBtn.textContent;
    submitBtn.textContent = 'Menyimpan...';
    submitBtn.disabled = true;

    try {
        if (isEditing) {
            // Alur memperbarui data yang sudah ada (di Local Storage)
            const index = transactions.findIndex(t => t.id === editingId);
            if (index !== -1) {
                transactions[index].title = titleVal;
                transactions[index].amount = amountVal;
                transactions[index].date = dateVal;
                transactions[index].type = typeVal;
            }
            isEditing = false;
            editingId = null;

            // Catatan: Untuk update data spesifik di Google Sheets butuh script tambahan,
            // jadi saat ini kita fokus menyimpan data baru ke Sheets.

        } else {
            // Alur penambahan data baru
            const newTransaction = {
                id: +new Date(),
                title: titleVal,
                amount: amountVal,
                date: dateVal,
                type: typeVal
            };

            // 1. Simpan ke Local Storage agar UI langsung terupdate
            transactions.push(newTransaction);

            // 2. Kirim data ke Google Sheets menggunakan Fetch API
            const scriptURL = 'https://script.google.com/macros/s/AKfycbz_wfgo5fv0xg8zgM8GLtFL8hPWUC5OO2gq-nL5TqQsEqU_KOEXUttL6tMwsfECeKCFfQ/exec';

            // Kita gunakan method POST
            await fetch(scriptURL, {
                method: 'POST',
                // no-cors digunakan agar tidak terblokir kebijakan keamanan browser saat mengirim ke Google
                mode: 'no-cors',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(newTransaction)
            });

            console.log("Data berhasil dikirim ke spreadsheet!");
        }

        saveData();
        renderTransactions(searchInput.value);
        form.reset();

    } catch (error) {
        console.error('Error saat menyimpan:', error);
        alert('Gagal menyimpan data ke server. Coba lagi!');
    } finally {
        // Kembalikan tombol ke keadaan semula
        submitBtn.textContent = 'Simpan';
        submitBtn.disabled = false;
    }
});

// ========================================================
// FITUR INTERAKTIF: PENCARIAN
// ========================================================
searchForm.addEventListener('submit', (e) => {
    e.preventDefault();
    renderTransactions(searchInput.value);
});

searchInput.addEventListener('input', (e) => {
    renderTransactions(e.target.value);
});

// ========================================================
// INISIALISASI APLIKASI
// ========================================================
window.addEventListener('DOMContentLoaded', () => {
    loadData();
    renderTransactions();
});