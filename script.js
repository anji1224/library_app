document.addEventListener('DOMContentLoaded', () => {
    lucide.createIcons();
    // DB & State
    const FINE_PER_DAY = 10; // Fine amount in ₹
    const BORROW_PERIOD_DAYS = 21;

    let usersData = JSON.parse(localStorage.getItem('libraryUsers')) || [
        { id: 'admin-1', name: 'Admin', email: 'admin@library.com', password: 'admin123', role: 'admin', fine: 0 },
        { id: 'user-1', name: 'John Doe', email: 'john@example.com', password: 'password123', role: 'user', fine: 20 }
    ];
    let booksData = JSON.parse(localStorage.getItem('libraryBooks')) || [
        { id: 1, title: 'The AI Age', author: 'Alex Turing', department: 'Technology', cover: 'https://placehold.co/300x450/4f46e5/ffffff?text=The+AI+Age', summary: 'A groundbreaking exploration into the future of artificial intelligence.', status: 'available', borrowedBy: null, checkoutTime: null, history: [] },
        { id: 7, title: 'Quantum Leap', author: 'Dr. Ava Chen', department: 'Science', cover: 'https://placehold.co/300x450/10b981/ffffff?text=Quantum+Leap', summary: 'An accessible guide to the mind-bending world of quantum physics.', status: 'available', borrowedBy: null, checkoutTime: null, history: [] },
        { id: 11, title: 'Ancient Empires', author: 'H. Society', department: 'History', cover: 'https://placehold.co/300x450/f59e0b/ffffff?text=Ancient+Empires', summary: 'Chronicles the rise and fall of civilizations.', status: 'borrowed', borrowedBy: 'user-1', checkoutTime: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString(), history: [{ userId: 'user-1', type: 'borrow' }] }
    ];
    const DEPARTMENTS = ['All', 'Technology', 'Science', 'History', 'Arts', 'Fiction', 'Biography'];
    let currentUser = null;
    const saveState = () => { localStorage.setItem('libraryUsers', JSON.stringify(usersData)); localStorage.setItem('libraryBooks', JSON.stringify(booksData)); };

    // Element Selectors
    const mainView = document.getElementById('main-view');
    const myDetailsView = document.getElementById('my-details-view');
    const adminDashboardView = document.getElementById('admin-dashboard-view');
    const authLinks = document.getElementById('auth-links');
    const userLinks = document.getElementById('user-links');
    const userGreeting = document.getElementById('user-greeting');
    const loginModal = document.getElementById('login-modal');
    const signupModal = document.getElementById('signup-modal');
    const bookModal = document.getElementById('book-modal');
    const loginForm = document.getElementById('login-form');
    const signupForm = document.getElementById('signup-form');
    const profileUpdateForm = document.getElementById('profile-update-form');
    const addBookForm = document.getElementById('add-book-form');
    const searchBar = document.getElementById('search-bar');
    const mobileMenuButton = document.getElementById('mobile-menu-button');
    const mobileMenu = document.getElementById('mobile-menu');
    const myDetailsNav = document.getElementById('my-details-nav');
    const myDetailsNavMobile = document.getElementById('my-details-nav-mobile');
    const adminDashboardNav = document.getElementById('admin-dashboard-nav');
    const adminDashboardNavMobile = document.getElementById('admin-dashboard-nav-mobile');
    const browseSection = document.getElementById('browse');
    const departmentTabsContainer = document.getElementById('department-tabs');
    const departmentContents = document.getElementById('department-contents');

    // --- Utility Functions ---
    const updateUI = () => {
        if (currentUser) {
            authLinks.classList.add('hidden');
            userLinks.classList.remove('hidden');
            userGreeting.textContent = `Hi, ${currentUser.name}!`;
            userGreeting.classList.remove('hidden');
            myDetailsNav.classList.remove('hidden');
            myDetailsNavMobile.classList.remove('hidden');

            if (currentUser.role === 'admin') {
                adminDashboardNav.classList.remove('hidden');
                adminDashboardNavMobile.classList.remove('hidden');
            } else {
                adminDashboardNav.classList.add('hidden');
                adminDashboardNavMobile.classList.add('hidden');
            }
        } else {
            authLinks.classList.remove('hidden');
            userLinks.classList.add('hidden');
            myDetailsNav.classList.add('hidden');
            myDetailsNavMobile.classList.add('hidden');
            adminDashboardNav.classList.add('hidden');
            adminDashboardNavMobile.classList.add('hidden');
            showView('main-view');
        }
        lucide.createIcons();
    };

    const showView = (viewId) => {
        const views = [mainView, myDetailsView, adminDashboardView];
        views.forEach(view => view.classList.add('hidden'));
        document.getElementById(viewId).classList.remove('hidden');
    };

    const calculateFine = (book) => {
        if (book.status !== 'borrowed' || !book.checkoutTime) return 0;
        const checkoutDate = new Date(book.checkoutTime);
        const today = new Date();
        const diffTime = today - checkoutDate;
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        return diffDays > BORROW_PERIOD_DAYS ? (diffDays - BORROW_PERIOD_DAYS) * FINE_PER_DAY : 0;
    };

    const updateBookUI = (books) => {
        departmentContents.innerHTML = '';
        DEPARTMENTS.slice(1).forEach(department => {
            const booksInDept = books.filter(book => book.department === department);
            if (booksInDept.length > 0) {
                const departmentContainer = document.createElement('div');
                departmentContainer.id = `department-${department.toLowerCase()}`;
                departmentContainer.className = 'department-section hidden';
                departmentContainer.innerHTML = `<h3 class="text-2xl font-semibold mb-6">${department}</h3><div class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-6" id="books-for-${department}"></div>`;
                departmentContents.appendChild(departmentContainer);

                const bookGrid = departmentContainer.querySelector(`#books-for-${department}`);
                booksInDept.forEach(book => {
                    const bookCard = document.createElement('div');
                    bookCard.className = 'book-cover transform transition-transform duration-300';
                    bookCard.innerHTML = `<img src="${book.cover}" alt="${book.title}" class="rounded-lg shadow-md w-full h-auto object-cover aspect-[2/3]"><div class="mt-2 text-center"><h4 class="font-bold text-sm truncate">${book.title}</h4><p class="text-xs text-gray-500 truncate">${book.author}</p></div>`;
                    bookCard.addEventListener('click', () => showBookDetails(book));
                    bookGrid.appendChild(bookCard);
                });
            }
        });
    };

    const renderDepartmentTabs = () => {
        departmentTabsContainer.innerHTML = '';
        const allTab = document.createElement('button');
        allTab.textContent = 'All';
        allTab.className = 'department-tab bg-indigo-600 text-white px-4 py-2 rounded-full text-sm font-medium transition';
        allTab.dataset.department = 'All';
        allTab.addEventListener('click', () => filterBooks('All'));
        departmentTabsContainer.appendChild(allTab);

        DEPARTMENTS.slice(1).forEach(dept => {
            const tab = document.createElement('button');
            tab.textContent = dept;
            tab.className = 'department-tab bg-gray-200 text-gray-800 px-4 py-2 rounded-full text-sm font-medium hover:bg-gray-300 transition';
            tab.dataset.department = dept;
            tab.addEventListener('click', () => filterBooks(dept));
            departmentTabsContainer.appendChild(tab);
        });
    };

    const filterBooks = (department) => {
        document.querySelectorAll('.department-tab').forEach(tab => tab.classList.remove('active', 'bg-indigo-600', 'text-white'));
        document.querySelector(`.department-tab[data-department="${department}"]`).classList.add('active', 'bg-indigo-600', 'text-white');
        document.querySelectorAll('.department-section').forEach(section => section.classList.add('hidden'));
        if (department === 'All') {
            document.querySelectorAll('.department-section').forEach(section => section.classList.remove('hidden'));
        } else {
            document.getElementById(`department-${department.toLowerCase()}`).classList.remove('hidden');
        }
    };

    const showBookDetails = (book) => {
        document.getElementById('book-modal-cover').src = book.cover;
        document.getElementById('book-modal-title').textContent = book.title;
        document.getElementById('book-modal-author').textContent = `by ${book.author}`;
        document.getElementById('book-modal-summary').textContent = book.summary;

        const actionBtn = document.getElementById('book-modal-action-btn');
        const statusText = document.getElementById('book-modal-status');
        const timingText = document.getElementById('book-modal-timing');

        actionBtn.onclick = null;
        actionBtn.classList.remove('bg-indigo-600', 'hover:bg-indigo-700', 'bg-green-600', 'hover:bg-green-700', 'bg-red-500', 'hover:bg-red-600', 'disabled:bg-gray-400', 'cursor-not-allowed');
        timingText.textContent = '';

        if (currentUser) {
            if (book.status === 'available') {
                statusText.textContent = 'Status: Available';
                statusText.className = 'font-semibold text-lg text-green-600';
                actionBtn.textContent = 'Borrow Book';
                actionBtn.classList.add('bg-indigo-600', 'hover:bg-indigo-700');
                actionBtn.disabled = false;
                actionBtn.onclick = () => borrowBook(book.id);
            } else if (book.borrowedBy === currentUser.id) {
                statusText.textContent = 'Status: Borrowed by you';
                statusText.className = 'font-semibold text-lg text-indigo-600';
                const returnDate = new Date(new Date(book.checkoutTime).getTime() + BORROW_PERIOD_DAYS * 24 * 60 * 60 * 1000).toLocaleDateString();
                timingText.textContent = `Due date: ${returnDate}`;
                actionBtn.textContent = 'Return Book';
                actionBtn.classList.add('bg-green-600', 'hover:bg-green-700');
                actionBtn.disabled = false;
                actionBtn.onclick = () => returnBook(book.id);
            } else {
                statusText.textContent = 'Status: Borrowed';
                statusText.className = 'font-semibold text-lg text-red-500';
                actionBtn.textContent = 'Not Available';
                actionBtn.classList.add('bg-gray-400', 'cursor-not-allowed');
                actionBtn.disabled = true;
            }
        } else {
            statusText.textContent = 'Please log in to borrow.';
            statusText.className = 'font-semibold text-lg text-gray-500';
            actionBtn.textContent = 'Log In';
            actionBtn.classList.add('bg-indigo-600', 'hover:bg-indigo-700');
            actionBtn.disabled = false;
            actionBtn.onclick = () => { bookModal.classList.add('hidden'); loginModal.classList.remove('hidden'); };
        }

        bookModal.classList.remove('hidden');
    };

    const borrowBook = (bookId) => {
        if (!currentUser) { alert('Please log in to borrow a book.'); return; }
        const book = booksData.find(b => b.id === bookId);
        if (book.status === 'available') {
            book.status = 'borrowed';
            book.borrowedBy = currentUser.id;
            book.checkoutTime = new Date().toISOString();
            book.history.push({ userId: currentUser.id, type: 'borrow', timestamp: book.checkoutTime });
            saveState();
            updateUserView();
            updateBookUI(booksData);
            showView('my-details-view');
            bookModal.classList.add('hidden');
            alert(`You have successfully borrowed "${book.title}".`);
        } else {
            alert('This book is not available for borrowing.');
        }
    };

    const returnBook = (bookId) => {
        const book = booksData.find(b => b.id === bookId);
        const user = usersData.find(u => u.id === currentUser.id);

        if (book && book.borrowedBy === user.id) {
            const fine = calculateFine(book);
            if (fine > 0) {
                user.fine += fine;
                alert(`Book "${book.title}" is overdue. A fine of ₹${fine.toFixed(2)} has been added to your account.`);
            } else {
                alert(`You have successfully returned "${book.title}".`);
            }
            book.status = 'available';
            book.borrowedBy = null;
            book.checkoutTime = null;
            book.history.push({ userId: user.id, type: 'return', timestamp: new Date().toISOString() });
            saveState();
            updateUserView();
            updateBookUI(booksData);
            bookModal.classList.add('hidden');
        } else {
            alert('Error: This book is not currently borrowed by you.');
        }
    };

    const updateUserView = () => {
        if (!currentUser) return;
        const user = usersData.find(u => u.id === currentUser.id);
        if (!user) return;

        const borrowedBooksList = document.getElementById('borrowed-books-list');
        const readingHistoryList = document.getElementById('reading-history-list');
        const totalFinesDisplay = document.getElementById('total-fines-display');
        const payFinesBtn = document.getElementById('pay-fines-btn');

        // Update Profile Form
        document.getElementById('profile-name').value = user.name;
        document.getElementById('profile-email').value = user.email;

        // Update Borrowed Books
        borrowedBooksList.innerHTML = '';
        const borrowed = booksData.filter(book => book.borrowedBy === user.id);
        if (borrowed.length === 0) {
            borrowedBooksList.innerHTML = '<p class="text-center text-gray-500 col-span-2">You haven\'t borrowed any books yet.</p>';
        } else {
            borrowed.forEach(book => {
                const fine = calculateFine(book);
                const returnDate = new Date(new Date(book.checkoutTime).getTime() + BORROW_PERIOD_DAYS * 24 * 60 * 60 * 1000).toLocaleDateString();
                const card = document.createElement('div');
                card.className = 'bg-gray-100 p-4 rounded-lg shadow-sm';
                card.innerHTML = `<h4 class="font-bold text-lg">${book.title}</h4><p class="text-sm text-gray-600">by ${book.author}</p><p class="text-sm mt-2">Due Date: <span class="font-semibold">${returnDate}</span></p><p class="text-sm">Fine: <span class="font-semibold text-red-600">₹${fine.toFixed(2)}</span></p><button class="return-btn w-full mt-3 bg-green-600 text-white p-2 rounded-lg font-semibold hover:bg-green-700" data-id="${book.id}">Return</button>`;
                borrowedBooksList.appendChild(card);
            });
        }

        // Update Reading History
        readingHistoryList.innerHTML = '';
        const userHistory = booksData.flatMap(book =>
            book.history.filter(h => h.userId === user.id)
                .map(h => ({ ...h, title: book.title, author: book.author }))
        ).sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

        if (userHistory.length === 0) {
            readingHistoryList.innerHTML = '<p class="text-center text-gray-500">Your reading history is empty.</p>';
        } else {
            userHistory.forEach(history => {
                const li = document.createElement('li');
                const time = new Date(history.timestamp).toLocaleString();
                li.className = 'p-3 bg-gray-100 rounded-lg';
                li.innerHTML = `<span class="font-semibold">${history.type === 'borrow' ? 'Borrowed' : 'Returned'}</span> "${history.title}" on <span class="text-gray-500 text-sm">${time}</span>`;
                readingHistoryList.appendChild(li);
            });
        }

        // Update Fines
        const totalFines = booksData.reduce((sum, book) => sum + calculateFine(book), 0);
        totalFinesDisplay.textContent = `₹${totalFines.toFixed(2)}`;
        payFinesBtn.disabled = totalFines === 0;
        payFinesBtn.onclick = () => {
            user.fine = 0;
            saveState();
            updateUserView();
            alert('Fines paid successfully!');
        };
    };

    const updateAdminDashboard = () => {
        if (!currentUser || currentUser.role !== 'admin') return;

        // Stats
        document.getElementById('stats-total-users').textContent = usersData.length;
        document.getElementById('stats-total-books').textContent = booksData.length;
        document.getElementById('stats-borrowed-books').textContent = booksData.filter(b => b.status === 'borrowed').length;

        // Add Book Form
        const addBookDeptSelect = document.getElementById('add-book-department');
        addBookDeptSelect.innerHTML = DEPARTMENTS.slice(1).map(dept => `<option value="${dept}">${dept}</option>`).join('');

        // Manage Books
        const adminBookList = document.getElementById('admin-book-list');
        adminBookList.innerHTML = '';
        booksData.forEach(book => {
            const bookDiv = document.createElement('div');
            bookDiv.className = 'flex items-center p-4 bg-gray-100 rounded-lg shadow-sm';
            bookDiv.innerHTML = `<div class="flex-grow">
                                    <h4 class="font-bold">${book.title}</h4>
                                    <p class="text-sm text-gray-600">by ${book.author} (${book.department})</p>
                                </div>
                                <button class="delete-book-btn bg-red-500 text-white px-4 py-2 rounded-lg hover:bg-red-600" data-id="${book.id}">Delete</button>`;
            adminBookList.appendChild(bookDiv);
        });

        // Manage Users
        const adminUserList = document.getElementById('admin-user-list');
        adminUserList.innerHTML = '';
        usersData.forEach(user => {
            const userDiv = document.createElement('div');
            userDiv.className = 'flex items-center p-4 bg-gray-100 rounded-lg shadow-sm mb-4';
            userDiv.innerHTML = `<div class="flex-grow">
                                    <h4 class="font-bold">${user.name} <span class="text-xs text-gray-500">(${user.role})</span></h4>
                                    <p class="text-sm text-gray-600">${user.email}</p>
                                </div>
                                ${user.role === 'user' ? `<button class="delete-user-btn bg-red-500 text-white px-4 py-2 rounded-lg hover:bg-red-600" data-id="${user.id}">Delete</button>` : ''}`;
            adminUserList.appendChild(userDiv);
        });
    };

    // --- Event Listeners ---
    document.getElementById('login-btn').addEventListener('click', () => loginModal.classList.remove('hidden'));
    document.getElementById('signup-btn').addEventListener('click', () => signupModal.classList.remove('hidden'));
    document.getElementById('logout-btn').addEventListener('click', () => { currentUser = null; saveState(); updateUI(); });
    document.getElementById('close-login-modal').addEventListener('click', () => loginModal.classList.add('hidden'));
    document.getElementById('close-signup-modal').addEventListener('click', () => signupModal.classList.add('hidden'));
    document.getElementById('close-book-modal').addEventListener('click', () => bookModal.classList.add('hidden'));
    mobileMenuButton.addEventListener('click', () => mobileMenu.classList.toggle('hidden'));
    // Navigation Links
    document.querySelectorAll('.main-page-link').forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            showView('main-view');
            document.getElementById('home').scrollIntoView({ behavior: 'smooth' });
            mobileMenu.classList.add('hidden');
        });
    });

    document.getElementById('my-details-nav').addEventListener('click', (e) => {
        e.preventDefault();
        updateUserView();
        showView('my-details-view');
    });
    document.getElementById('my-details-nav-mobile').addEventListener('click', (e) => {
        e.preventDefault();
        updateUserView();
        showView('my-details-view');
        mobileMenu.classList.add('hidden');
    });
    document.getElementById('admin-dashboard-nav').addEventListener('click', (e) => {
        e.preventDefault();
        updateAdminDashboard();
        showView('admin-dashboard-view');
        document.querySelector('.admin-nav-link').click(); // Show default admin section
    });
    document.getElementById('admin-dashboard-nav-mobile').addEventListener('click', (e) => {
        e.preventDefault();
        updateAdminDashboard();
        showView('admin-dashboard-view');
        document.querySelector('.admin-nav-link').click(); // Show default admin section
        mobileMenu.classList.add('hidden');
    });

    document.getElementById('browse').addEventListener('click', (e) => {
        if (e.target.classList.contains('book-cover')) {
            const bookId = parseInt(e.target.dataset.id);
            const book = booksData.find(b => b.id === bookId);
            if (book) showBookDetails(book);
        }
    });

    searchBar.addEventListener('input', (e) => {
        const query = e.target.value.toLowerCase();
        const filteredBooks = booksData.filter(book =>
            book.title.toLowerCase().includes(query) || book.author.toLowerCase().includes(query)
        );
        updateBookUI(filteredBooks);
        const currentTab = document.querySelector('.department-tab.active')?.dataset.department || 'All';
        filterBooks(currentTab);
    });

    document.addEventListener('click', (e) => {
        if (e.target.classList.contains('return-btn')) {
            returnBook(parseInt(e.target.dataset.id));
        }
    });

    // --- Form Submissions ---
    loginForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const email = document.getElementById('login-email').value;
        const password = document.getElementById('login-password').value;
        const user = usersData.find(u => u.email === email && u.password === password);
        if (user) {
            currentUser = user;
            loginModal.classList.add('hidden');
            updateUI();
            if (currentUser.role === 'admin') {
                showView('admin-dashboard-view');
                updateAdminDashboard();
                document.querySelector('.admin-nav-link').click();
            } else {
                showView('main-view');
                document.getElementById('browse').scrollIntoView({ behavior: 'smooth' });
            }
        } else {
            alert('Invalid email or password.');
        }
    });

    signupForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const name = document.getElementById('signup-name').value;
        const email = document.getElementById('signup-email').value;
        const password = document.getElementById('signup-password').value;
        if (usersData.some(u => u.email === email)) {
            alert('An account with this email already exists.');
        } else {
            const newUser = { id: `user-${Date.now()}`, name, email, password, role: 'user', fine: 0 };
            usersData.push(newUser);
            currentUser = newUser;
            saveState();
            signupModal.classList.add('hidden');
            updateUI();
            showView('main-view');
            document.getElementById('browse').scrollIntoView({ behavior: 'smooth' });
            alert('Account created successfully!');
        }
    });

    profileUpdateForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const user = usersData.find(u => u.id === currentUser.id);
        user.name = document.getElementById('profile-name').value;
        const newPassword = document.getElementById('profile-password').value;
        if (newPassword) {
            user.password = newPassword;
        }
        saveState();
        userGreeting.textContent = `Hi, ${user.name}!`;
        document.getElementById('profile-update-success').textContent = 'Profile updated successfully!';
        setTimeout(() => document.getElementById('profile-update-success').textContent = '', 3000);
    });

    addBookForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const newBook = {
            id: Date.now(),
            title: document.getElementById('add-book-title').value,
            author: document.getElementById('add-book-author').value,
            department: document.getElementById('add-book-department').value,
            cover: document.getElementById('add-book-cover').value,
            summary: document.getElementById('add-book-summary').value,
            status: 'available',
            borrowedBy: null,
            checkoutTime: null,
            history: []
        };
        booksData.push(newBook);
        saveState();
        addBookForm.reset();
        updateBookUI(booksData);
        updateAdminDashboard();
        alert('Book added successfully!');
    });

    document.getElementById('admin-book-list').addEventListener('click', (e) => {
        if (e.target.classList.contains('delete-book-btn')) {
            if (confirm('Are you sure you want to delete this book?')) {
                const bookId = parseInt(e.target.dataset.id);
                booksData = booksData.filter(b => b.id !== bookId);
                saveState();
                updateBookUI(booksData);
                updateAdminDashboard();
            }
        }
    });

    document.getElementById('admin-user-list').addEventListener('click', (e) => {
        if (e.target.classList.contains('delete-user-btn')) {
            if (confirm('Are you sure you want to delete this user?')) {
                const userId = e.target.dataset.id;
                usersData = usersData.filter(u => u.id !== userId);
                saveState();
                updateAdminDashboard();
            }
        }
    });

    document.getElementById('admin-nav-menu').addEventListener('click', (e) => {
        e.preventDefault();
        const targetId = e.target.dataset.target;
        if (targetId) {
            document.querySelectorAll('.admin-nav-link').forEach(link => link.classList.remove('active'));
            e.target.classList.add('active');
            document.querySelectorAll('.admin-section').forEach(section => section.classList.add('hidden'));
            document.getElementById(targetId).classList.remove('hidden');
        }
    });

    // Initial load
    const init = () => {
        renderDepartmentTabs();
        updateBookUI(booksData);
        filterBooks('All');
        updateUI();
    };
    init();
});