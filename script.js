const apiKey = 'AIzaSyBX5jeJkMseRp8qyXk3krS2AiXV9LMclF0';
const searchEngineId = '54fc209ba12684137';
const homeView = document.getElementById('homeView');
const signInView = document.getElementById('signInView');
const signUpView = document.getElementById('signUpView');
const newsContainer = document.getElementById('newsContainer');
const bookmarksContainer = document.getElementById('bookmarksContainer');
const searchModal = document.getElementById('searchModal');
const searchInput = document.getElementById('searchInput');
const feedTitle = document.getElementById('feedTitle');
const bookmarksSidebar = document.getElementById('bookmarksSidebar');
const sidebarOverlay = document.getElementById('sidebarOverlay');
const welcomeMessage = document.getElementById('welcomeMessage');
const authButtons = document.getElementById('authButtons');
const userStatus = document.getElementById('userStatus');
const darkModeToggle = document.getElementById('darkModeToggle');
const sunIcon = document.getElementById('sunIcon');
const moonIcon = document.getElementById('moonIcon');

let fetchedArticles = [];
let currentUser = null;
let startIndex = 1;
let isLoading = false;
let currentQuery = 'latest world news';

function setDarkMode(isDark) {
    if (isDark) {
        document.documentElement.classList.add('dark');
        sunIcon.classList.add('hidden');
        moonIcon.classList.remove('hidden');
        localStorage.setItem('darkMode', 'enabled');
    } else {
        document.documentElement.classList.remove('dark');
        sunIcon.classList.remove('hidden');
        moonIcon.classList.add('hidden');
        localStorage.setItem('darkMode', 'disabled');
    }
}

function toggleDarkMode() {
    const isDark = document.documentElement.classList.contains('dark');
    setDarkMode(!isDark);
}

function checkDarkMode() {
    if (localStorage.getItem('darkMode') === 'disabled') {
        setDarkMode(false);
    } else {
        setDarkMode(true); 
    }
}

function showView(viewId) {
    homeView.classList.add('hidden');
    signInView.classList.add('hidden');
    signUpView.classList.add('hidden');
    const viewToShow = document.getElementById(viewId);
    if (viewToShow) {
        viewToShow.classList.remove('hidden');
    }
}

function handleSignUp(event) {
    event.preventDefault();
    const username = document.getElementById('signUpUsername').value;
    const email = document.getElementById('signUpEmail').value;
    const password = document.getElementById('signUpPassword').value;
    const users = JSON.parse(localStorage.getItem('newsAppUsers')) || {};

    if (!username || !email || !password) {
        document.getElementById('signUpError').textContent = 'All fields are required.';
        return;
    }
    if (users[email]) {
        document.getElementById('signUpError').textContent = 'User with this email already exists.';
        return;
    }

    users[email] = { username, password };
    localStorage.setItem('newsAppUsers', JSON.stringify(users));
    handleSignIn(event, email, password);
}

function handleSignIn(event, emailOverride, passwordOverride) {
    event.preventDefault();
    const email = emailOverride || document.getElementById('signInEmail').value;
    const password = passwordOverride || document.getElementById('signInPassword').value;
    const users = JSON.parse(localStorage.getItem('newsAppUsers')) || {};

    if (users[email] && users[email].password === password) {
        currentUser = { email, username: users[email].username };
        sessionStorage.setItem('newsAppCurrentUser', JSON.stringify(currentUser));
        updateAuthUI();
        showView('homeView');
    } else {
        document.getElementById('signInError').textContent = 'Invalid email or password.';
    }
}

function handleSignOut() {
    currentUser = null;
    sessionStorage.removeItem('newsAppCurrentUser');
    updateAuthUI();
    showView('homeView');
}

function updateAuthUI() {
    if (currentUser) {
        welcomeMessage.textContent = `Welcome, ${currentUser.username}`;
        authButtons.classList.add('hidden');
        userStatus.classList.remove('hidden');
    } else {
        authButtons.classList.remove('hidden');
        userStatus.classList.add('hidden');
    }
    if (fetchedArticles.length > 0) {
        displayArticles(fetchedArticles, false);
    }
}

function checkSession() {
    const user = sessionStorage.getItem('newsAppCurrentUser');
    currentUser = user ? JSON.parse(user) : null;
    updateAuthUI();
    showView('homeView');
    fetchCategoryNews('Home');
}

function openSearchModal() { searchModal.classList.remove('hidden'); searchInput.focus(); }
function closeSearchModal() { searchModal.classList.add('hidden'); }

function handleSearchSubmit() {
    const query = searchInput.value;
    if (query && query.trim() !== '') {
        fetchCategoryNews(query);
        closeSearchModal();
        searchInput.value = '';
    }
}

function toggleBookmarksSidebar() {
    if (!currentUser) {
        alert('Please sign in to view your saved articles.');
        return;
    }
    const isOpen = !bookmarksSidebar.classList.contains('-translate-x-full');
    if (isOpen) {
        bookmarksSidebar.classList.add('-translate-x-full');
        sidebarOverlay.classList.add('hidden');
    } else {
        displaySavedArticles();
        bookmarksSidebar.classList.remove('-translate-x-full');
        sidebarOverlay.classList.remove('hidden');
    }
}

function displaySavedArticles() {
    const savedArticles = getSavedArticles();
    const articles = Object.values(savedArticles);
    bookmarksContainer.innerHTML = '';
    if (articles.length > 0) {
        articles.forEach(article => { bookmarksContainer.innerHTML += createCard(article); });
        bookmarksContainer.querySelectorAll('.save-btn').forEach(button => { updateSaveButtonUI(button, true); });
    } else {
        bookmarksContainer.innerHTML = `<div class="text-center py-16"><svg class="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z"></path></svg><h3 class="mt-2 text-sm font-medium">No Saved Articles</h3><p class="mt-1 text-sm text-gray-500">Save articles from the main feed to see them here.</p></div>`;
    }
}

function getSavedArticles() {
    if (!currentUser) return {};
    const key = `savedNewsArticles_${currentUser.email}`;
    return JSON.parse(localStorage.getItem(key)) || {};
}

function toggleSaveArticle(articleLink) {
    if (!currentUser) {
        alert('Please sign in to save articles.');
        return;
    }
    const key = `savedNewsArticles_${currentUser.email}`;
    const savedArticles = getSavedArticles();
    const articleToSave = fetchedArticles.find(article => article.link === articleLink);

    if (savedArticles[articleLink]) {
        delete savedArticles[articleLink];
    } else if (articleToSave) {
        savedArticles[articleLink] = articleToSave;
    }
    localStorage.setItem(key, JSON.stringify(savedArticles));
}

function updateSaveButtonUI(button, isSaved) {
    button.innerHTML = isSaved
        ? `<svg class="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"><path d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z"></path></svg><span class="text-sm font-semibold">Saved</span>`
        : `<svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z"></path></svg><span class="text-sm font-semibold">Save</span>`;
    button.classList.toggle('text-indigo-600', isSaved);
    button.classList.toggle('dark:text-indigo-400', isSaved);
    button.classList.toggle('text-gray-600', !isSaved);
}

function copyArticleLink(url) {
    navigator.clipboard.writeText(url).then(() => { alert('Article link copied!'); });
}

function createCard(item) {
    let imageUrl = 'https://via.placeholder.com/150';
    if (item.pagemap?.cse_thumbnail?.[0]?.src) { imageUrl = item.pagemap.cse_thumbnail[0].src; }
    
    const imageHtml = `<div class="flex-shrink-0"><img src="${imageUrl}" alt="Article Image" class="w-24 h-24 md:w-32 md:h-32 object-cover rounded"></div>`;
    const isSaved = currentUser ? getSavedArticles()[item.link] : false;
    const encodedUrl = encodeURIComponent(item.link);
    const encodedTitle = encodeURIComponent(item.title);
    const twitterShareUrl = `https://twitter.com/intent/tweet?url=${encodedUrl}&text=${encodedTitle}`;

    return `
        <article class="flex items-start gap-4 py-6 border-b border-gray-200 dark:border-gray-700">
            ${imageHtml}
            <div class="flex-grow">
                <p class="text-sm font-bold text-indigo-600 dark:text-indigo-400 uppercase">${item.displayLink || 'News Source'}</p>
                <h3 class="text-xl md:text-2xl font-bold mt-1"><a href="${item.link}" target="_blank" class="hover:underline">${item.title}</a></h3>
                <p class="text-gray-600 dark:text-gray-400 mt-2 hidden md:block">${item.snippet || ''}</p>
                <div class="flex justify-between items-center mt-4">
                    <div class="flex items-center gap-2">
                        <a href="${twitterShareUrl}" target="_blank" title="Share on Twitter" class="text-gray-500 hover:text-blue-500"><svg class="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M23.953 4.57a10 10 0 01-2.825.775 4.958 4.958 0 002.163-2.723c-.951.555-2.005.959-3.127 1.184a4.92 4.92 0 00-8.384 4.482C7.69 8.095 4.067 6.13 1.64 3.162a4.822 4.822 0 00-.666 2.475c0 1.71.87 3.213 2.188 4.096a4.904 4.904 0 01-2.228-.616v.06a4.923 4.923 0 003.946 4.827 4.996 4.996 0 01-2.223.085a4.936 4.936 0 004.604 3.417 9.867 9.867 0 01-6.102 2.105c-.39 0-.779-.023-1.17-.067a13.995 13.995 0 007.557 2.209c9.053 0 13.998-7.496 13.998-13.985 0-.21 0-.42-.015-.63A9.935 9.935 0 0024 4.59z"></path></svg></a>
                        <button onclick="copyArticleLink('${item.link}')" title="Copy link" class="text-gray-500 hover:text-indigo-500"><svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1"></path></svg></button>
                    </div>
                    <button data-link="${item.link}" class="save-btn flex items-center gap-1"></button>
                </div>
            </div>
        </article>
    `;
}

function displayArticles(items, isLoadMore = false) {
    if (!isLoadMore) newsContainer.innerHTML = '';
    
    if (!items || items.length === 0) {
        if (!isLoadMore) newsContainer.innerHTML = `<div class="text-center py-16"><svg class="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V7a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg><h3 class="mt-2 text-sm font-medium">No Articles Found</h3><p class="mt-1 text-sm text-gray-500">Try searching for a different topic.</p></div>`;
        return;
    }

    items.forEach(item => { newsContainer.innerHTML += createCard(item); });

    newsContainer.querySelectorAll('.save-btn:not(.hydrated)').forEach(button => {
        const isSaved = currentUser ? getSavedArticles()[button.dataset.link] : false;
        updateSaveButtonUI(button, isSaved);
        button.classList.add('hydrated');
    });
}

async function fetchNews(url, isLoadMore = false) {
    isLoading = true;
    if (!isLoadMore) {
        newsContainer.innerHTML = `<p class="text-center py-16">Loading...</p>`;
    }
    try {
        const response = await fetch(url);
        if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
        const data = await response.json();
        
        const items = data.items || [];
        fetchedArticles = isLoadMore ? [...fetchedArticles, ...items] : items;
        displayArticles(items, isLoadMore);
    } catch (error) {
        console.error('Error fetching news:', error);
        newsContainer.innerHTML = `<p class="text-red-500 text-center">${error.message}.</p>`;
    } finally {
        isLoading = false;
    }
}

function fetchCategoryNews(category) {
    currentQuery = category.toLowerCase() === 'home' ? 'latest world news' : category;
    feedTitle.textContent = category.toLowerCase() === 'home' ? 'Latest Feed' : `Feed: ${category}`;
    startIndex = 1;
    showView('homeView');
    const searchUrl = `https://www.googleapis.com/customsearch/v1?key=${apiKey}&cx=${searchEngineId}&q=${encodeURIComponent(currentQuery)}&start=${startIndex}`;
    fetchNews(searchUrl, false);
}

function handleScroll() {
    if ((window.innerHeight + window.scrollY) >= document.body.offsetHeight - 500 && !isLoading) {
        startIndex += 10;
        const nextPageUrl = `https://www.googleapis.com/customsearch/v1?key=${apiKey}&cx=${searchEngineId}&q=${encodeURIComponent(currentQuery)}&start=${startIndex}`;
        fetchNews(nextPageUrl, true);
    }
}

document.addEventListener('DOMContentLoaded', () => {
    checkDarkMode();
    checkSession();
});
window.addEventListener('scroll', handleScroll);
darkModeToggle.addEventListener('click', toggleDarkMode);
document.getElementById('signInForm').addEventListener('submit', handleSignIn);
document.getElementById('signUpForm').addEventListener('submit', handleSignUp);
searchInput.addEventListener('keyup', (event) => { if (event.key === 'Enter') handleSearchSubmit(); });
newsContainer.addEventListener('click', (event) => {
    const saveButton = event.target.closest('.save-btn');
    if (saveButton) {
        const articleLink = saveButton.dataset.link;
        toggleSaveArticle(articleLink);
        updateSaveButtonUI(saveButton, getSavedArticles()[articleLink]);
    }
});
bookmarksContainer.addEventListener('click', (event) => {
    const saveButton = event.target.closest('.save-btn');
    if (saveButton) {
        const articleLink = saveButton.dataset.link;
        toggleSaveArticle(articleLink);
        displaySavedArticles();
    }
});
