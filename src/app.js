const API_KEY = '39ad47852d9697cf11ca9a59f333e66e'; 
const CITY_NAME = 'Malang'; 
const API_URL = `https://api.openweathermap.org/data/2.5/weather?q=${CITY_NAME}&appid=${API_KEY}&units=metric&lang=id`;
const SPOT_DATABASE_URL = './data/spot.json';

const weatherContainer = document.getElementById('weather-info-container');
const weatherLoading = document.getElementById('weather-loading');
const spotWrapper = document.getElementById('spot-slider-wrapper');
const spotLoadingEl = document.getElementById('spot-loading'); 

let spotSwiperInstance = null;
let navHideTimer = null;

document.addEventListener('DOMContentLoaded', () => {
  initApp();
});

async function initApp() {
  console.log('Memulai aplikasi Castertrace (Malang) v2...');
  try {
    const [weatherResponse, spotsResponse] = await Promise.all([
      fetch(API_URL),
      fetch(SPOT_DATABASE_URL)
    ]);

    if (!weatherResponse.ok) throw new Error(`Gagal ambil cuaca: ${weatherResponse.status}`);
    if (!spotsResponse.ok) throw new Error(`Gagal ambil database spot: ${spotsResponse.status}`);

    const weatherData = await weatherResponse.json();
    const allSpots = await spotsResponse.json();

    console.log('Data Cuaca:', weatherData);
    console.log('Data Semua Spot:', allSpots);

    displayWeatherInfo(weatherData);

    const mainCondition = weatherData.weather[0].main; 
    const recommendedSpots = filterSpots(allSpots, mainCondition);

    console.log('Spot Direkomendasikan:', recommendedSpots);

    displayRecommendedSpots(recommendedSpots, mainCondition);

  } catch (error) {
    console.error('Terjadi kesalahan pada initApp:', error);
    if (weatherLoading) weatherLoading.innerText = 'Gagal memuat data cuaca. Cek API Key?';
    if (spotLoadingEl) spotLoadingEl.innerText = 'Gagal memuat rekomendasi spot. Cek file spot.json?';
  }
}

function filterSpots(allSpots, cuacaSekarang) {
  console.log(`Menyaring spot untuk cuaca: ${cuacaSekarang}`);

  const cuacaBuruk = ['Rain', 'Thunderstorm', 'Drizzle', 'Snow', 'Ash', 'Squall', 'Tornado'];

  if (cuacaBuruk.includes(cuacaSekarang)) {
    console.log('Cuaca buruk terdeteksi. Merekomendasikan INDOOR.');
    return allSpots.filter(spot =>
      spot.fasilitas.includes('indoor')
    );
  } else {
    console.log('Cuaca bagus terdeteksi. Merekomendasikan OUTDOOR / SEMI-OUTDOOR.');
    return allSpots.filter(spot =>
      spot.fasilitas.includes('outdoor') ||
      spot.fasilitas.includes('semi_outdoor')
    );
  }
}

function displayWeatherInfo(data) {
  if (weatherLoading) weatherLoading.style.display = 'none';

  const location = data.name;
  const temperature = Math.round(data.main.temp); 
  const description = data.weather[0].description;
  const iconCode = data.weather[0].icon;
  const iconUrl = `https://openweathermap.org/img/wn/${iconCode}.png`;

  const weatherHtml = `
    <div class="flex items-center justify-center mb-2">
      <img src="${iconUrl}" alt="${description}" class="w-12 h-12">
      <p class="text-3xl font-bold ml-4">${temperature}°C</p>
    </div>
    <p class="text-lg text-center text-gray-700">Kondisi di <strong>${location}</strong>: <span class="capitalize">${description}</span>.</p>
  `;
  weatherContainer.insertAdjacentHTML('beforeend', weatherHtml);
}

function displayRecommendedSpots(spots, cuacaSaatIni) {
  if (spotLoadingEl) spotLoadingEl.style.display = 'none';
  spotWrapper.innerHTML = ''; 

  if (spots.length === 0) {
    spotWrapper.innerHTML = '<p class="text-center w-full text-gray-600 py-10">Maaf, tidak ada spot yang direkomendasikan untuk cuaca saat ini.</p>';
    return;
  }

  const cuacaBuruk = ['Rain', 'Thunderstorm', 'Drizzle', 'Snow', 'Ash', 'Squall', 'Tornado'];

  spots.forEach(spot => {
    let imageUrl = '';
    const gambarTersedia = spot.gambar || {};

    if (cuacaBuruk.includes(cuacaSaatIni)) {
      imageUrl = gambarTersedia.indoor;
    } else {
      imageUrl = gambarTersedia.outdoor || gambarTersedia.semi_outdoor;
    }

    if (!imageUrl) {
      const fallbackImages = Object.values(gambarTersedia);
      if (fallbackImages.length > 0) {
        imageUrl = fallbackImages[0];
        console.warn(`Spot "${spot.nama}" memakai gambar fallback karena tidak ada gambar spesifik cuaca.`);
      } else {
        imageUrl = 'src/gambar/placeholder.png';
        console.error(`Spot "${spot.nama}" tidak memiliki data gambar!`);
      }
    }
    
    let fasilitasIconsHtml = '<div class="flex flex-wrap gap-2 mt-2">';
    if (spot.fasilitas.includes('indoor')) {
      fasilitasIconsHtml += `<span title="Indoor" class="text-xs bg-blue-100 text-blue-800 px-2 py-0.5 rounded-full">🏠 Indoor</span>`;
    }
    if (spot.fasilitas.includes('outdoor')) {
      fasilitasIconsHtml += `<span title="Outdoor" class="text-xs bg-green-100 text-green-800 px-2 py-0.5 rounded-full">☀️ Outdoor</span>`;
    }
    if (spot.fasilitas.includes('semi_outdoor')) {
      fasilitasIconsHtml += `<span title="Semi-Outdoor" class="text-xs bg-yellow-100 text-yellow-800 px-2 py-0.5 rounded-full">☂️ Semi-Outdoor</span>`;
    }
    fasilitasIconsHtml += '</div>';
    
    const spotSlideHtml = `
      <div class="swiper-slide flex justify-center items-center py-4"> 
        <div class="spot-card w-72 md:w-80 bg-white rounded-lg shadow-lg overflow-hidden transform transition-all duration-300 ease-in-out"> 
          <img src="${imageUrl}" alt="${spot.nama}" class="w-full h-40 object-cover"> 
          <div class="p-4">
            <h4 class="font-bold text-lg truncate">${spot.nama}</h4>
            <p class="text-sm text-gray-600 mb-1">${spot.alamat}</p> 
            ${fasilitasIconsHtml} 
          </div>
        </div>
      </div>
    `;
    spotWrapper.insertAdjacentHTML('beforeend', spotSlideHtml);
  });

  if (spotSwiperInstance) {
    spotSwiperInstance.destroy(true, true);
    spotSwiperInstance = null; 
  }

  spotSwiperInstance = new Swiper('.spot-swiper', {
    loop: true, 
    slidesPerView: 'auto', 
    centeredSlides: true, 
    spaceBetween: 16, 

    autoplay: {
      delay: 3500, 
      disableOnInteraction: false, 
      pauseOnMouseEnter: true, 
    },

    navigation: {
      nextEl: '.swiper-button-next', 
      prevEl: '.swiper-button-prev', 
    },

    breakpoints: {
      640: { 
        spaceBetween: 20,
      },
      1024: { 
        spaceBetween: 70,
      },
    },

    on: {
      init: function () {
        setTimeout(() => updateSlideStyles(this), 50); 
      },
      slideChangeTransitionEnd: function () {
        updateSlideStyles(this);
      },
    }
  });

  if (spotSwiperInstance && !spotSwiperInstance.destroyed) {
    const swiperEl = spotSwiperInstance.el; 
    const swiperContainerWrapper = document.getElementById('spot-swiper-container'); 

    swiperEl.addEventListener('pointerdown', () => {
      showNavForAction(swiperContainerWrapper); 
    });
  
    spotSwiperInstance.on('navigationNext', () => {
      showNavForAction(swiperContainerWrapper); 
    });
    spotSwiperInstance.on('navigationPrev', () => {
      showNavForAction(swiperContainerWrapper); 
    });
  }
}

function updateSlideStyles(swiper) {
  if (!swiper || swiper.destroyed) return;

  swiper.slides.forEach((slide) => {
    const card = slide.querySelector('.spot-card');
    if (!card) return;

    try {
      if (slide.classList.contains('swiper-slide-active')) {
        card.classList.remove('opacity-60', 'scale-90'); 
        card.classList.add('scale-100');
      } else {
        card.classList.add('opacity-60', 'scale-90'); 
        card.classList.remove('scale-100');
      }
    } catch (e) {
      console.error("Error updating slide styles:", e, slide);
    }
  });
}

function showNavForAction(swiperContainer) {
  if (!swiperContainer) return;

  if (navHideTimer) clearTimeout(navHideTimer);

  swiperContainer.classList.add('is-nav-active');

  navHideTimer = setTimeout(() => {
    swiperContainer.classList.remove('is-nav-active');
  }, 3000); 
}