function showWIPAlert() {
    alert('This webpage is in development,Some features May not Work');
}

const apiKey = '6905204c888a44758db56c1dbbfe4d51';
const topHeadlinesUrl = `https://newsapi.org/v2/top-headlines?country=us&apiKey=${apiKey}`;
const newsContainer = document.getElementById('newsContainer');

let fetchedArticles = []; // To store the articles fetched from the API

function searchArticles() {
    const query = prompt("Enter a topic to search for:");
    if (query) {
        const searchUrl = `https://newsapi.org/v2/everything?q=${encodeURIComponent(query)}&apiKey=${apiKey}`;
        fetchNews(searchUrl);
    }
}
function getSavedArticles() {
    return JSON.parse(localStorage.getItem('savedNewsArticles')) || {};
}

function toggleSaveArticle(articleUrl) {
    const savedArticles = getSavedArticles();
    const articleToSave = fetchedArticles.find(article => article.url === articleUrl);

    if (savedArticles[articleUrl]) {
        delete savedArticles[articleUrl];
    } else {
        savedArticles[articleUrl] = articleToSave;
    }

    localStorage.setItem('savedNewsArticles', JSON.stringify(savedArticles));
}

newsContainer.addEventListener('click', (event) => {
    const saveButton = event.target.closest('.save-btn');
    if (saveButton) {
        const articleUrl = saveButton.dataset.url;
        toggleSaveArticle(articleUrl);

        // Visually update the button immediately
        const isSaved = getSavedArticles()[articleUrl];
        updateSaveButtonUI(saveButton, isSaved);
    }
});

function updateSaveButtonUI(button, isSaved) {
    if (isSaved) {
        button.innerHTML = `
            <svg class="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"><path d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z"></path></svg>
            <span class="text-sm font-semibold">Saved</span>
        `;
        button.classList.add('text-indigo-600');
    } else {
        button.innerHTML = `
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z"></path></svg>
            <span class="text-sm font-semibold">Save</span>
        `;
        button.classList.remove('text-indigo-600');
    }
}



function createCard(article) {
    const imageUrl = article.urlToImage ? article.urlToImage : 'https://via.placeholder.com/150';
    const articleDate = new Date(article.publishedAt);
    const formattedDate = articleDate.toLocaleDateString("en-US", { year: 'numeric', month: 'long', day: 'numeric' });

    const savedArticles = getSavedArticles();
    const isSaved = savedArticles[article.url];

    const saveButtonIcon = isSaved ? 
        `<svg class="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"><path d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z"></path></svg>` : 
        `<svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z"></path></svg>`;
    
    const saveButtonText = isSaved ? 'Saved' : 'Save';
    const saveButtonColor = isSaved ? 'text-indigo-600' : 'text-gray-600';

    return `
        <article class="flex items-start gap-4 py-6 border-b border-gray-200">
            <div class="flex-shrink-0"><img src="${imageUrl}" alt="Article Image" class="w-24 h-24 md:w-32 md:h-32 object-cover"></div>
            <div class="flex-grow">
                <p class="text-sm font-bold text-indigo-600 uppercase">${article.source.name || 'Category'}</p>
                <h3 class="text-xl md:text-2xl font-bold text-gray-900 mt-1"><a href="${article.url}" target="_blank" class="hover:text-gray-700">${article.title}</a></h3>
                <p class="text-gray-600 mt-2 hidden md:block">${article.description || ''}</p>
                <div class="flex justify-between items-center mt-3">
                    <p class="text-sm text-gray-500">${formattedDate}</p>
                    <button data-url="${article.url}" class="save-btn flex items-center gap-1 hover:text-black ${saveButtonColor}">
                        ${saveButtonIcon}
                        <span class="text-sm font-semibold">${saveButtonText}</span>
                    </button>
                </div>
            </div>
        </article>
    `;
}

function displayArticles(articles) {
    newsContainer.innerHTML = '';
    articles.forEach(article => {
        newsContainer.innerHTML += createCard(article);
    });
}

async function fetchNews(url) {
    try {
        newsContainer.innerHTML = `<p class="text-center">Loading news...</p>`;
        const response = await fetch(url);
        if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
        
        const data = await response.json();
        fetchedArticles = data.articles; // Store articles for the save function to use
        displayArticles(fetchedArticles);
    } catch (error) {
        console.error('Error fetching news:', error);
        newsContainer.innerHTML = `<p class="text-red-500 text-center">${error.message}. Could not fetch news.</p>`;
    }
}
fetchNews(topHeadlinesUrl);
