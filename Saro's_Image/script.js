// Unsplash API Configuration
const ACCESS_KEY = 'wTAUKckiJ302wVCGJ0RQjqWCSfY8NhHWIACO0mew6m8';
const API_URL = 'https://api.unsplash.com/search/photos';

// Alternative: Use Pexels API
const PEXELS_API_KEY = 'rPkJc73v5lyhEEshCwdv2PYl8npJl0PK7BWUsC0jAQmP3J4Rl5GKQghb';
const PEXELS_API_URL = 'https://api.pexels.com/v1/search';

// DOM Elements
const searchInput = document.getElementById('searchInput');
const searchBtn = document.getElementById('searchBtn');
const imageGrid = document.getElementById('imageGrid');
const errorMessage = document.getElementById('errorMessage');
const loadingSpinner = document.getElementById('loadingSpinner');
const resultsInfo = document.getElementById('resultsInfo');
const imageCountSelect = document.getElementById('imageCount');
const orientationSelect = document.getElementById('imageOrientation');
const sortBySelect = document.getElementById('sortBy');
const loadMoreBtn = document.getElementById('loadMoreBtn');
const modal = document.getElementById('imageModal');
const modalImage = document.getElementById('modalImage');
const modalTitle = document.getElementById('modalTitle');
const modalPhotographer = document.getElementById('modalPhotographer');
const downloadBtn = document.getElementById('downloadBtn');
const viewOnUnsplash = document.getElementById('viewOnUnsplash');
const modalClose = document.querySelector('.modal-close');

// State
let currentPage = 1;
let currentQuery = '';
let totalResults = 0;
let currentImageData = null;

// Event Listeners
searchBtn.addEventListener('click', performSearch);
searchInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        performSearch();
    }
});

loadMoreBtn.addEventListener('click', loadMore);
modalClose.addEventListener('click', closeModal);
modal.addEventListener('click', (e) => {
    if (e.target === modal) {
        closeModal();
    }
});

// Remove href from download button and add click listener
downloadBtn.removeAttribute('href');
downloadBtn.addEventListener('click', async (e) => {
    e.preventDefault();
    if (currentImageData) {
        await downloadImage(currentImageData);
    }
});

// Search function
async function performSearch() {
    const query = searchInput.value.trim();
    
    if (!query) {
        showError('Please enter a search term');
        return;
    }

    currentQuery = query;
    currentPage = 1;
    imageGrid.innerHTML = '';
    loadMoreBtn.classList.remove('show');
    
    await searchImages(query, currentPage);
}

// Load more images
async function loadMore() {
    currentPage++;
    await searchImages(currentQuery, currentPage);
}

// Search images using Unsplash API
async function searchImages(query, page) {
    showLoading(true);
    hideError();
    
    const perPage = imageCountSelect.value;
    const orientation = orientationSelect.value;
    const orderBy = sortBySelect.value;
    
    try {
        const params = new URLSearchParams({
            query: query,
            per_page: perPage,
            page: page,
            order_by: orderBy
        });
        
        if (orientation) {
            params.append('orientation', orientation);
        }
        
        const response = await fetch(`${API_URL}?${params}`, {
            headers: {
                'Authorization': `Client-ID ${ACCESS_KEY}`
            }
        });
        
        if (!response.ok) {
            throw new Error('Failed to fetch images');
        }
        
        const data = await response.json();
        displayImages(data.results);
        updateResultsInfo(query, data.total);
        
        // Show/hide load more button
        totalResults = data.total;
        const totalPages = Math.ceil(totalResults / perPage);
        loadMoreBtn.classList.toggle('show', currentPage < totalPages);
        
    } catch (error) {
        console.error('Error:', error);
        showError('Failed to fetch images. Please try again.');
    } finally {
        showLoading(false);
    }
}

// Display images in grid
function displayImages(images) {
    images.forEach(image => {
        const card = createImageCard(image);
        imageGrid.appendChild(card);
    });
}

// Create image card element
function createImageCard(image) {
    const card = document.createElement('div');
    card.className = 'image-card';
    
    card.innerHTML = `
        <img src="${image.urls.regular}" alt="${image.alt_description || 'Image'}" loading="lazy">
    `;
    
    card.addEventListener('click', () => openModal(image));
    
    return card;
}

// Open modal with image details
function openModal(image) {
    currentImageData = image; // Store current image data
    modalImage.src = image.urls.full;
    modalTitle.textContent = image.alt_description || 'Untitled';
    modalPhotographer.textContent = `Photo by ${image.user.name}`;
    viewOnUnsplash.href = image.links.html;
    modal.classList.add('show');
}

// Download image function
async function downloadImage(image) {
    try {
        // Update button state
        const originalText = downloadBtn.textContent;
        downloadBtn.textContent = 'Downloading...';
        downloadBtn.disabled = true;
        
        // Track download with Unsplash (required by API terms)
        if (image.links.download_location) {
            try {
                await fetch(image.links.download_location, {
                    headers: {
                        'Authorization': `Client-ID ${ACCESS_KEY}`
                    }
                });
            } catch (error) {
                console.log('Download tracking failed:', error);
            }
        }
        
        // Get the highest quality image URL
        const imageUrl = image.urls.full || image.urls.regular || image.urls.raw;
        
        // Fetch the image
        const response = await fetch(imageUrl);
        const blob = await response.blob();
        
        // Create a temporary URL for the blob
        const blobUrl = window.URL.createObjectURL(blob);
        
        // Create a temporary anchor element and trigger download
        const a = document.createElement('a');
        a.style.display = 'none';
        a.href = blobUrl;
        a.download = `unsplash-${image.id || Date.now()}.jpg`;
        
        // Append to body, click, and remove
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        
        // Clean up the blob URL
        setTimeout(() => {
            window.URL.revokeObjectURL(blobUrl);
        }, 100);
        
        // Reset button state
        downloadBtn.textContent = originalText;
        downloadBtn.disabled = false;
        
    } catch (error) {
        console.error('Download failed:', error);
        
        // Fallback: Open image in new tab
        const imageUrl = image.urls.full || image.urls.regular;
        window.open(imageUrl, '_blank');
        
        // Reset button state
        downloadBtn.textContent = 'Download';
        downloadBtn.disabled = false;
        
        showError('Direct download failed. Image opened in new tab - right click to save.');
    }
}

// Close modal
function closeModal() {
    modal.classList.remove('show');
    currentImageData = null;
}

// Update results info
function updateResultsInfo(query, total) {
    resultsInfo.textContent = `Found ${total.toLocaleString()} results for "${query}"`;
    resultsInfo.classList.add('show');
}

// Show/hide loading spinner
function showLoading(show) {
    loadingSpinner.classList.toggle('show', show);
}

// Show error message
function showError(message) {
    errorMessage.textContent = message;
    errorMessage.classList.add('show');
    setTimeout(() => {
        errorMessage.classList.remove('show');
    }, 5000);
}

// Hide error message
function hideError() {
    errorMessage.classList.remove('show');
}

// Keyboard navigation
document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modal.classList.contains('show')) {
        closeModal();
    }
});

// Alternative: Search using Pexels API
async function searchImagesWithPexels(query, page) {
    showLoading(true);
    hideError();
    
    const perPage = imageCountSelect.value;
    
    try {
        const response = await fetch(`${PEXELS_API_URL}?query=${query}&per_page=${perPage}&page=${page}`, {
            headers: {
                'Authorization': PEXELS_API_KEY
            }
        });
        
        if (!response.ok) {
            throw new Error('Failed to fetch images from Pexels');
        }
        
        const data = await response.json();
        
        // Transform Pexels data to match Unsplash format
        const transformedImages = data.photos.map(photo => ({
            id: photo.id,
            urls: {
                small: photo.src.small,
                regular: photo.src.medium,
                full: photo.src.large2x || photo.src.large,
                raw: photo.src.original
            },
            alt_description: photo.alt || photo.photographer,
            user: {
                name: photo.photographer,
                profile_image: {
                    small: `https://ui-avatars.com/api/?name=${encodeURIComponent(photo.photographer)}&background=0ea5e9&color=fff&size=32`
                }
            },
            links: {
                html: photo.url,
                download: photo.src.original,
                download_location: null
            }
        }));
        
        displayImages(transformedImages);
        updateResultsInfo(query, data.total_results || 1000);
        
        // Show/hide load more button
        totalResults = data.total_results || 1000;
        const totalPages = Math.ceil(totalResults / perPage);
        loadMoreBtn.classList.toggle('show', currentPage < totalPages);
        
    } catch (error) {
        console.error('Error:', error);
        showError('Failed to fetch images. Please try again.');
    } finally {
        showLoading(false);
    }
}

// Add some helper styles
const style = document.createElement('style');
style.textContent = `
    #downloadBtn:disabled {
        opacity: 0.6;
        cursor: not-allowed;
    }
    
    #downloadBtn {
        cursor: pointer;
        user-select: none;
    }
`;
document.head.appendChild(style);
