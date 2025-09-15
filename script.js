// Select elements
const bookForm = document.getElementById("book-form");
const titleInput = document.getElementById("title");
const authorInput = document.getElementById("author");
const yearInput = document.getElementById("year");
const bookList = document.getElementById("book-list");
const searchInput = document.getElementById("search");
const filterSelect = document.getElementById("filter");

let books = JSON.parse(localStorage.getItem("books")) || [];

// Add book
bookForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const book = {
    id: Date.now(),
    title: titleInput.value,
    author: authorInput.value,
    year: yearInput.value,
    available: true
  };
  books.push(book);
  localStorage.setItem("books", JSON.stringify(books));
  bookForm.reset();
  renderBooks();
});

// Render books
function renderBooks() {
  const searchText = searchInput.value.toLowerCase();
  const filter = filterSelect.value;

  let filtered = books.filter(b =>
    b.title.toLowerCase().includes(searchText) ||
    b.author.toLowerCase().includes(searchText)
  );

  if (filter === "available") {
    filtered = filtered.filter(b => b.available);
  } else if (filter === "borrowed") {
    filtered = filtered.filter(b => !b.available);
  }

  let html = "<table><tr><th>Title</th><th>Author</th><th>Year</th><th>Status</th><th>Actions</th></tr>";
  filtered.forEach(b => {
    html += `<tr>
      <td>${b.title}</td>
      <td>${b.author}</td>
      <td>${b.year}</td>
      <td>${b.available ? "Available" : "Borrowed"}</td>
      <td>
        <button onclick="toggleStatus(${b.id})">${b.available ? "Borrow" : "Return"}</button>
        <button onclick="deleteBook(${b.id})">Delete</button>
      </td>
    </tr>`;
  });
  html += "</table>";

  bookList.innerHTML = html;
}

// Toggle Borrow/Return
function toggleStatus(id) {
  books = books.map(b => b.id === id ? { ...b, available: !b.available } : b);
  localStorage.setItem("books", JSON.stringify(books));
  renderBooks();
}

// Delete book
function deleteBook(id) {
  books = books.filter(b => b.id !== id);
  localStorage.setItem("books", JSON.stringify(books));
  renderBooks();
}

// Search and filter
searchInput.addEventListener("input", renderBooks);
filterSelect.addEventListener("change", renderBooks);

// Initial load
renderBooks();