const API_KEY = 'b302e820120c5fc18852a6c6035449e6'; 

const cityInput = document.getElementById('city-input');
const searchBtn = document.getElementById('search-btn');
const weatherResult = document.getElementById('weather-result');
const citiesGrid = document.getElementById('cities-grid');
const favBtn = document.getElementById('fav-btn');
const favoritesSection = document.getElementById('favorites-section');
const favoritesGrid = document.getElementById('favorites-grid');

const majorCities = ['London', 'New York', 'Tokyo', 'Moscow', 'Bishkek', 'Dubai'];
let currentCityData = null; // Храним данные текущего открытого города

// Инициализация при загрузке страницы
window.addEventListener('DOMContentLoaded', () => {
    loadMajorCities();
    renderFavorites();
});

// Поиск по кнопке и Enter
searchBtn.addEventListener('click', () => {
    const city = cityInput.value.trim();
    if (city !== "") getWeather(city, true);
});

cityInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        const city = cityInput.value.trim();
        if (city !== "") getWeather(city, true);
    }
});

// Кнопка "В избранное" на главном экране
favBtn.addEventListener('click', () => {
    if (currentCityData) {
        toggleFavorite(currentCityData);
    }
});

// --- ЛОГИКА API ---
async function getWeather(city, isMainSearch = false) {
    try {
        const response = await fetch(`https://api.openweathermap.org/data/2.5/weather?q=${city}&appid=${API_KEY}&units=metric`);
        if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
        
        const data = await response.json();
        
        if (isMainSearch) {
            updateMainUI(data);
        } else {
            return data;
        }
    } catch (error) {
        console.error("Ошибка:", error);
        if (isMainSearch) {
            let msg = error.message.includes('401') ? "Ошибка 401: Неверный API-ключ." : "Город не найден или ошибка сети.";
            document.getElementById('error-message').innerText = msg;
            weatherResult.classList.remove('hidden');
        }
    }
}

function updateMainUI(data) {
    currentCityData = data;
    
    document.getElementById('city-name').innerText = `${data.name}`;
    
    // Устанавливаем флаг страны
    const flagImg = document.getElementById('country-flag');
    if (data.sys && data.sys.country) {
        flagImg.src = `https://flagcdn.com/w40/${data.sys.country.toLowerCase()}.png`;
        flagImg.style.display = 'block';
    } else {
        flagImg.style.display = 'none';
    }

    document.getElementById('temperature').innerText = `${Math.round(data.main.temp)}°C`;
    document.getElementById('description').innerText = data.weather[0].description;
    document.getElementById('humidity').innerText = `${data.main.humidity}%`;
    document.getElementById('wind').innerText = `${data.wind.speed} m/s`;
    
    const iconCode = data.weather[0].icon;
    document.getElementById('weather-icon').src = `https://openweathermap.org/img/wn/${iconCode}@2x.png`;
    
    generateAdvice(data.main.temp, data.weather[0].main, data.weather[0].description);

    // Проверяем, в избранном ли этот город, и меняем звезду
    if (isFavorite(data.name)) {
        favBtn.innerText = '⭐'; // Закрашенная звезда
    } else {
        favBtn.innerText = '☆'; // Пустая звезда
    }

    document.getElementById('error-message').innerText = "";
    weatherResult.classList.remove('hidden');
}

function generateAdvice(temp, mainCondition, description) {
    let clothing = "", umbrella = "No need for an umbrella today.";
    const cond = mainCondition.toLowerCase(), desc = description.toLowerCase();

    if (cond.includes('rain') || desc.includes('rain') || cond.includes('drizzle')) umbrella = "Yes! Take an umbrella. ☔";
    else if (cond.includes('snow') || desc.includes('snow')) umbrella = "Snow expected. Wear boots. 🌨️";
    else if (cond.includes('thunderstorm')) umbrella = "Thunderstorm! Stay indoors. ⛈️";

    if (temp < 0) clothing = "Freezing! Wear a heavy winter coat. 🧥";
    else if (temp < 15) clothing = "Cold. Wear a warm jacket. 🧥";
    else if (temp < 25) clothing = "Comfortable. A t-shirt will be fine. 👕";
    else clothing = "Hot! Wear light clothes. 🕶️";

    document.getElementById('clothing-advice').innerText = clothing;
    document.getElementById('umbrella-advice').innerText = umbrella;
}

// --- ЛОГИКА ИЗБРАННОГО (localStorage) ---
function getFavorites() {
    const favs = localStorage.getItem('weatherFavorites');
    return favs ? JSON.parse(favs) : [];
}

function isFavorite(cityName) {
    return getFavorites().some(city => city.name === cityName);
}

function toggleFavorite(cityData) {
    let favs = getFavorites();
    const index = favs.findIndex(city => city.name === cityData.name);

    if (index > -1) {
        favs.splice(index, 1); // Удаляем
        favBtn.innerText = '☆';
    } else {
        // Сохраняем только нужные данные, чтобы не забивать память
        favs.push({
            name: cityData.name,
            country: cityData.sys.country,
            temp: Math.round(cityData.main.temp),
            icon: cityData.weather[0].icon
        });
        favBtn.innerText = '⭐';
    }
    
    localStorage.setItem('weatherFavorites', JSON.stringify(favs));
    renderFavorites();
}

function renderFavorites() {
    const favs = getFavorites();
    favoritesGrid.innerHTML = "";
    
    if (favs.length === 0) {
        favoritesSection.classList.add('hidden');
        return;
    }
    
    favoritesSection.classList.remove('hidden');

    favs.forEach(fav => {
        const card = document.createElement('div');
        card.className = 'city-card';
        card.innerHTML = `
            <button class="remove-fav-btn" title="Remove">✖</button>
            <h4>
                <img src="https://flagcdn.com/w20/${fav.country.toLowerCase()}.png" alt="flag" style="width:16px; border-radius:2px;">
                ${fav.name}
            </h4>
            <img class="weather-icon-small" src="https://openweathermap.org/img/wn/${fav.icon}.png" alt="icon">
            <div class="city-temp">${fav.temp}°C</div>
        `;
        
        // Клик по карточке — загрузить погоду
        card.addEventListener('click', (e) => {
            // Если нажали на крестик, не загружаем погоду, а удаляем
            if (e.target.classList.contains('remove-fav-btn')) {
                toggleFavorite({name: fav.name}); // Передаем объект с именем для удаления
                if (currentCityData && currentCityData.name === fav.name) {
                    favBtn.innerText = '☆'; // Обновляем звезду на главном экране
                }
                return;
            }
            getWeather(fav.name, true);
            window.scrollTo({ top: 0, behavior: 'smooth' });
        });

        favoritesGrid.appendChild(card);
    });
}


// --- ГЛАВНЫЕ ГОРОДА МИРА ---
async function loadMajorCities() {
    citiesGrid.innerHTML = ""; 
    
    for (const city of majorCities) {
        const data = await getWeather(city, false);
        if (data) {
            const card = document.createElement('div');
            card.className = 'city-card';
            card.innerHTML = `
                <h4>
                    <img src="https://flagcdn.com/w20/${data.sys.country.toLowerCase()}.png" alt="flag" style="width:16px; border-radius:2px;">
                    ${data.name}
                </h4>
                <img class="weather-icon-small" src="https://openweathermap.org/img/wn/${data.weather[0].icon}.png" alt="icon">
                <div class="city-temp">${Math.round(data.main.temp)}°C</div>
            `;
            
            card.addEventListener('click', () => {
                updateMainUI(data);
                window.scrollTo({ top: 0, behavior: 'smooth' }); 
            });

            citiesGrid.appendChild(card);
        }
    }
}