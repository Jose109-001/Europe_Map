// Configuration
const EUROPE_CENTER = [50.0, 10.0];
const ZOOM_LEVEL = 3;
const API_URL = "https://restcountries.com/v3.1/region/europe";

// Global variables
let map;
let markerCluster;
let countriesData = [];

// Initialize the application
document.addEventListener('DOMContentLoaded', () => {
    initMap();
    loadCountriesFromAPI();
});

// Initialize the Leaflet map
function initMap() {
    map = L.map('map').setView(EUROPE_CENTER, ZOOM_LEVEL);

    // Add CartoDB Positron tile layer (similar to the Python version)
    L.tileLayer('https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png', {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>',
        subdomains: 'abcd',
        maxZoom: 20
    }).addTo(map);

    // Initialize marker cluster group
    markerCluster = L.markerClusterGroup();
    map.addLayer(markerCluster);
}

// Load countries data from REST Countries API
async function loadCountriesFromAPI() {
    const loadingDiv = document.getElementById('loading');
    const errorDiv = document.getElementById('error');
    const mapDiv = document.getElementById('map');

    try {
        loadingDiv.style.display = 'block';
        errorDiv.style.display = 'none';

        const response = await fetch(API_URL, {
            method: 'GET',
            headers: {
                'Content-Type': 'application/json'
            }
        });

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        const data = await response.json();

        // Extract name + lat/lon into a structured array
        countriesData = data
            .map(country => {
                const name = country.name?.common;
                const latlng = country.latlng;

                if (name && latlng && latlng.length === 2) {
                    return {
                        country: name,
                        lat: latlng[0],
                        lon: latlng[1]
                    };
                }
                return null;
            })
            .filter(item => item !== null)
            .sort((a, b) => a.country.localeCompare(b.country));

        loadingDiv.style.display = 'none';
        mapDiv.style.display = 'block';

        // Populate map and table
        populateMap(countriesData);
        populateTable(countriesData);

    } catch (error) {
        console.error('Error loading data from API:', error);
        loadingDiv.style.display = 'none';
        errorDiv.textContent = `Error loading data from API: ${error.message}`;
        errorDiv.style.display = 'block';
    }
}

// Populate the map with markers
function populateMap(data) {
    // Clear existing markers
    markerCluster.clearLayers();

    // Create custom green flag icon
    const greenIcon = L.icon({
        iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-green.png',
        shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
        iconSize: [25, 41],
        iconAnchor: [12, 41],
        popupAnchor: [1, -34],
        shadowSize: [41, 41]
    });

    // Add markers to cluster group
    data.forEach(item => {
        const marker = L.marker([item.lat, item.lon], {
            icon: greenIcon,
            title: item.country
        });

        // Add tooltip
        marker.bindTooltip(item.country, {
            permanent: false,
            direction: 'top'
        });

        // Add popup with country name
        marker.bindPopup(`<strong>${item.country}</strong><br>Lat: ${item.lat.toFixed(4)}<br>Lon: ${item.lon.toFixed(4)}`);

        markerCluster.addLayer(marker);
    });
}

// Populate the data table
function populateTable(data) {
    const tableBody = document.getElementById('tableBody');
    tableBody.innerHTML = '';

    data.forEach((item, index) => {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${index + 1}</td>
            <td>${item.country}</td>
            <td>${item.lat.toFixed(4)}</td>
            <td>${item.lon.toFixed(4)}</td>
        `;
        tableBody.appendChild(row);
    });
}
