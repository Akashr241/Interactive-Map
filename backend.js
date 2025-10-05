import locations from './database.js';

  let map;
        let markers = [];
        let markerObjects = [];
        let currentFilter = 'all';
        let userMarker = null;

        function initMap() {
            map = L.map('map').setView([40.7128, -74.0060], 3);
            
            L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
                attribution: '© OpenStreetMap',
                maxZoom: 19
            }).addTo(map);

            addAllMarkers();
            renderLocationList();
            updateStats();
            showAlert('🎉 Map loaded! Click markers to explore.', 'success');
        }

        function getMarkerIcon(category) {
            const icons = {
                restaurant: '🍽️',
                park: '🌳',
                museum: '🏛️',
                landmark: '🏰',
                shopping: '🛍️'
            };
            return L.divIcon({
                html: `<div style="font-size: 2em;">${icons[category] || '📍'}</div>`,
                className: 'custom-marker',
                iconSize: [40, 40],
                iconAnchor: [20, 40],
                popupAnchor: [0, -40]
            });
        }

        function addAllMarkers() {
            locations.forEach(loc => {
                const marker = L.marker([loc.lat, loc.lng], {
                    icon: getMarkerIcon(loc.category)
                }).addTo(map);

                const popupContent = `
                    <div class="popup-content">
                        <h3>${loc.name}</h3>
                        <p>${loc.description}</p>
                        <p class="rating">⭐ ${loc.rating}/5.0</p>
                        <span class="category-tag">${loc.category.toUpperCase()}</span>
                        <img src="${loc.image}" alt="${loc.name}" onerror="this.style.display='none'">
                    </div>
                `;

                marker.bindPopup(popupContent, { maxWidth: 280 });

                marker.on('click', function() {
                    console.log(`Clicked: ${loc.name}`);
                });

                markerObjects.push({ marker: marker, data: loc });
            });
        }

        function handleEnter(event) {
            if (event.key === 'Enter') {
                searchLocation();
            }
        }

        function searchLocation() {
            const searchTerm = document.getElementById('searchInput').value.toLowerCase().trim();
            
            if (!searchTerm) {
                showAlert('⚠️ Please enter a search term', 'error');
                return;
            }

            let found = false;
            markerObjects.forEach(obj => {
                const loc = obj.data;
                if (loc.name.toLowerCase().includes(searchTerm) || 
                    loc.category.toLowerCase().includes(searchTerm) ||
                    loc.description.toLowerCase().includes(searchTerm)) {
                    map.setView([loc.lat, loc.lng], 15);
                    obj.marker.openPopup();
                    found = true;
                    showAlert(`✅ Found: ${loc.name}`, 'success');
                    return;
                }
            });

            if (!found) {
                showAlert('❌ No locations found', 'error');
            }
        }

        function filterCategory(category) {
            currentFilter = category;

            document.querySelectorAll('.filter-chip').forEach(chip => {
                chip.classList.remove('active');
            });
            event.target.classList.add('active');

            markerObjects.forEach(obj => {
                if (category === 'all' || obj.data.category === category) {
                    obj.marker.addTo(map);
                } else {
                    map.removeLayer(obj.marker);
                }
            });

            updateStats();
            renderLocationList();
            showAlert(`🔍 Filtered: ${category}`, 'info');
        }

        function showAllMarkers() {
            markerObjects.forEach(obj => obj.marker.addTo(map));
            map.setView([40.7128, -74.0060], 3);
            currentFilter = 'all';
            
            document.querySelectorAll('.filter-chip').forEach(chip => {
                chip.classList.remove('active');
            });
            document.querySelector('.filter-chip').classList.add('active');
            
            updateStats();
            renderLocationList();
            showAlert('📍 Showing all markers', 'info');
        }

        function clearMarkers() {
            if (confirm('Clear all markers?')) {
                markerObjects.forEach(obj => map.removeLayer(obj.marker));
                updateStats();
                showAlert('🗑️ Markers cleared', 'info');
            }
        }

        function clusterView() {
            map.setView([40.7128, -74.0060], 3);
            markerObjects.forEach(obj => obj.marker.addTo(map));
            showAlert('🗺️ Cluster view', 'info');
        }

        function clearSearch() {
            document.getElementById('searchInput').value = '';
            showAllMarkers();
        }

        function findMyLocation() {
            if (!navigator.geolocation) {
                showAlert('❌ Geolocation not supported', 'error');
                return;
            }

            showAlert('📍 Finding your location...', 'info');

            navigator.geolocation.getCurrentPosition(
                (position) => {
                    const lat = position.coords.latitude;
                    const lng = position.coords.longitude;

                    if (userMarker) {
                        map.removeLayer(userMarker);
                    }

                    userMarker = L.marker([lat, lng], {
                        icon: L.divIcon({
                            html: '<div style="font-size: 2.5em;">📍</div>',
                            iconSize: [40, 40]
                        })
                    }).addTo(map);

                    userMarker.bindPopup(`
                        <div class="popup-content">
                            <h3>You are here! 📍</h3>
                            <p>Lat: ${lat.toFixed(4)}</p>
                            <p>Lng: ${lng.toFixed(4)}</p>
                        </div>
                    `).openPopup();

                    map.setView([lat, lng], 13);
                    showAlert('✅ Location found!', 'success');
                },
                (error) => {
                    showAlert('❌ Unable to get location. Enable location services.', 'error');
                    console.error('Geolocation error:', error);
                }
            );
        }

        function updateStats() {
            const visible = markerObjects.filter(obj => 
                currentFilter === 'all' || obj.data.category === currentFilter
            ).length;

            document.getElementById('totalMarkers').textContent = locations.length;
            document.getElementById('visibleMarkers').textContent = visible;
            
            const avgRating = (locations.reduce((sum, loc) => sum + loc.rating, 0) / locations.length).toFixed(1);
            document.getElementById('avgRating').textContent = avgRating;
        }

        function renderLocationList() {
            const filtered = locations.filter(loc => 
                currentFilter === 'all' || loc.category === currentFilter
            );

            const html = filtered.map(loc => `
                <div class="location-card" onclick="zoomToLocation(${loc.lat}, ${loc.lng})">
                    <h4>${loc.name}</h4>
                    <p style="color: #666; font-size: 0.95em;">${loc.description}</p>
                    <p class="rating">⭐ ${loc.rating}/5.0</p>
                    <span class="category-tag">${loc.category.toUpperCase()}</span>
                </div>
            `).join('');

            document.getElementById('locationList').innerHTML = html;
        }

        function zoomToLocation(lat, lng) {
            map.setView([lat, lng], 15);
            markerObjects.forEach(obj => {
                if (obj.data.lat === lat && obj.data.lng === lng) {
                    obj.marker.openPopup();
                }
            });
        }

        function showAlert(message, type) {
            const alertDiv = document.createElement('div');
            alertDiv.className = `alert alert-${type}`;
            alertDiv.textContent = message;
            
            document.getElementById('alertContainer').appendChild(alertDiv);

            setTimeout(() => {
                alertDiv.style.opacity = '0';
                alertDiv.style.transition = 'opacity 0.5s';
                setTimeout(() => alertDiv.remove(), 500);
            }, 3000);
        }

        window.addEventListener('load', initMap);
        console.log('Map initialized with', locations.length, 'locations');
  