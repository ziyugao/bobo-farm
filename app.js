// Bobo's Farm Trip Coordination App

// Storage keys
const STORAGE_KEYS = {
    REGISTRATIONS: 'boboFarm_registrations',
    CAR_ASSIGNMENTS: 'boboFarm_carAssignments'
};

// Initialize app
document.addEventListener('DOMContentLoaded', () => {
    initTabs();
    initForm();
    initSearch();
    initAdmin();
    refreshDashboard();
});

// Tab Navigation
function initTabs() {
    const tabs = document.querySelectorAll('.tab');
    const contents = document.querySelectorAll('.tab-content');

    tabs.forEach(tab => {
        tab.addEventListener('click', () => {
            const targetId = tab.dataset.tab;

            tabs.forEach(t => t.classList.remove('active'));
            contents.forEach(c => c.classList.remove('active'));

            tab.classList.add('active');
            document.getElementById(targetId).classList.add('active');

            // Refresh dashboard when switching to it
            if (targetId === 'dashboard') {
                refreshDashboard();
            }
            if (targetId === 'admin') {
                refreshAdminRegistrations();
            }
        });
    });
}

// Form Handling
function initForm() {
    const form = document.getElementById('registration-form');
    const canDriveRadios = document.querySelectorAll('input[name="canDrive"]');
    const durationRadios = document.querySelectorAll('input[name="duration"]');
    const seatsGroup = document.getElementById('seats-group');
    const accommodationGroup = document.getElementById('accommodation-group');

    // Toggle seats field based on driver selection
    canDriveRadios.forEach(radio => {
        radio.addEventListener('change', () => {
            seatsGroup.style.display = radio.value === 'yes' && radio.checked ? 'block' : 'none';
        });
    });

    // Toggle accommodation field based on duration
    durationRadios.forEach(radio => {
        radio.addEventListener('change', () => {
            accommodationGroup.style.display = radio.value === '2-day' && radio.checked ? 'block' : 'none';
        });
    });

    // Form submission
    form.addEventListener('submit', (e) => {
        e.preventDefault();

        const formData = new FormData(form);
        const registration = {
            id: Date.now().toString(),
            name: formData.get('name').trim(),
            phone: formData.get('phone').trim(),
            pickup: formData.get('pickup').trim(),
            canDrive: formData.get('canDrive') === 'yes',
            seats: formData.get('canDrive') === 'yes' ? parseInt(formData.get('seats')) : 0,
            duration: formData.get('duration'),
            accommodation: formData.get('duration') === '2-day' ? formData.get('accommodation') : null,
            registeredAt: new Date().toISOString()
        };

        // Check for duplicate name
        const registrations = getRegistrations();
        const duplicate = registrations.find(r =>
            r.name.toLowerCase() === registration.name.toLowerCase()
        );

        if (duplicate) {
            alert('A person with this name is already registered. Please use a different name or contact the organizer.');
            return;
        }

        // Save registration
        registrations.push(registration);
        saveRegistrations(registrations);

        // Show success message
        form.style.display = 'none';
        document.getElementById('registration-success').style.display = 'block';

        // Reset form for next use
        setTimeout(() => {
            form.reset();
            form.style.display = 'block';
            document.getElementById('registration-success').style.display = 'none';
            seatsGroup.style.display = 'none';
            accommodationGroup.style.display = 'none';
        }, 5000);
    });
}

// Search Functionality
function initSearch() {
    const searchBtn = document.getElementById('search-btn');
    const searchInput = document.getElementById('search-name');
    const resultsDiv = document.getElementById('search-results');

    const performSearch = () => {
        const searchName = searchInput.value.trim().toLowerCase();
        if (!searchName) {
            resultsDiv.innerHTML = '<p class="info-message">Please enter your name to search.</p>';
            return;
        }

        const registrations = getRegistrations();
        const carAssignments = getCarAssignments();

        // Find the person
        const person = registrations.find(r =>
            r.name.toLowerCase().includes(searchName) ||
            searchName.includes(r.name.toLowerCase())
        );

        if (!person) {
            resultsDiv.innerHTML = '<p class="warning-message">No registration found with that name. Please check the spelling or register first.</p>';
            return;
        }

        // Find their car assignment
        let assignedCar = null;
        let isGroupLead = false;

        for (const car of carAssignments) {
            if (car.driverId === person.id) {
                assignedCar = car;
                isGroupLead = true;
                break;
            }
            if (car.passengerIds.includes(person.id)) {
                assignedCar = car;
                break;
            }
        }

        // Build result HTML
        let html = `<div class="group-card">`;
        html += `<h3>Hi, ${person.name}! <span class="badge ${person.duration}">${person.duration === '1-day' ? 'Day Trip' : '2-Day Trip'}</span>`;
        if (person.accommodation) {
            html += ` <span class="badge ${person.accommodation}">${person.accommodation === 'camping' ? 'Camping' : 'Airbnb'}</span>`;
        }
        if (isGroupLead) {
            html += ` <span class="badge driver">Group Lead</span>`;
        }
        html += `</h3>`;

        if (!assignedCar) {
            html += `<p class="info-message">Car assignments haven't been made yet. Check back later!</p>`;
        } else {
            const driver = registrations.find(r => r.id === assignedCar.driverId);
            const passengers = assignedCar.passengerIds.map(id => registrations.find(r => r.id === id)).filter(Boolean);

            html += `<h4>Your Car Group</h4>`;
            html += `<ul class="member-list">`;

            // Show driver
            html += `<li><strong>${driver.name}</strong> <span class="badge driver">Driver / Group Lead</span></li>`;

            // Show passengers
            passengers.forEach(p => {
                html += `<li>${p.name}`;
                if (isGroupLead) {
                    html += ` <span class="contact-info">${p.phone}</span>`;
                }
                html += `</li>`;
            });
            html += `</ul>`;

            // Group Lead info (for non-drivers)
            if (!isGroupLead) {
                html += `<div class="group-lead-info">`;
                html += `<h4>Your Group Lead</h4>`;
                html += `<p><strong>${driver.name}</strong></p>`;
                html += `<p class="contact-info">Phone: ${driver.phone}</p>`;
                html += `<p><small>Contact your Group Lead for pickup coordination and group chat info.</small></p>`;
                html += `</div>`;
            }

            // Group Lead tools
            if (isGroupLead) {
                html += `<div class="group-lead-info">`;
                html += `<h4>Group Lead Tools</h4>`;

                // All contacts for copying
                const allMembers = [driver, ...passengers];
                const contactList = allMembers.map(m => `${m.name}: ${m.phone}`).join('\n');

                html += `<button class="btn copy-btn" onclick="copyToClipboard(\`${contactList.replace(/`/g, '\\`')}\`)">Copy All Contacts</button>`;

                // Pickup locations
                html += `<div class="pickup-locations">`;
                html += `<h5>Pickup Locations</h5>`;
                html += `<div class="pickup-list">`;
                passengers.forEach(p => {
                    html += `<p>${p.name}: ${p.pickup}</p>`;
                });
                html += `</div></div>`;
                html += `</div>`;
            }
        }

        html += `</div>`;
        resultsDiv.innerHTML = html;
    };

    searchBtn.addEventListener('click', performSearch);
    searchInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') performSearch();
    });
}

// Copy to clipboard helper
function copyToClipboard(text) {
    navigator.clipboard.writeText(text).then(() => {
        alert('Contacts copied to clipboard!');
    }).catch(() => {
        // Fallback for older browsers
        const textarea = document.createElement('textarea');
        textarea.value = text;
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
        alert('Contacts copied to clipboard!');
    });
}

// Dashboard
function refreshDashboard() {
    const registrations = getRegistrations();
    const carAssignments = getCarAssignments();

    // Calculate stats
    const totalPeople = registrations.length;
    const drivers = registrations.filter(r => r.canDrive).length;
    const totalSeats = registrations.filter(r => r.canDrive).reduce((sum, r) => sum + r.seats, 0);
    const oneDayCount = registrations.filter(r => r.duration === '1-day').length;
    const twoDayCount = registrations.filter(r => r.duration === '2-day').length;
    const campingCount = registrations.filter(r => r.accommodation === 'camping').length;
    const airbnbCount = registrations.filter(r => r.accommodation === 'airbnb').length;

    // Update stats grid
    const statsGrid = document.getElementById('stats-grid');
    statsGrid.innerHTML = `
        <div class="stat-card">
            <div class="number">${totalPeople}</div>
            <div class="label">Total Registered</div>
        </div>
        <div class="stat-card">
            <div class="number">${drivers}</div>
            <div class="label">Drivers</div>
        </div>
        <div class="stat-card">
            <div class="number">${totalSeats}</div>
            <div class="label">Total Seats</div>
        </div>
        <div class="stat-card">
            <div class="number">${oneDayCount}</div>
            <div class="label">1-Day Trip</div>
        </div>
        <div class="stat-card">
            <div class="number">${twoDayCount}</div>
            <div class="label">2-Day Trip</div>
        </div>
        <div class="stat-card">
            <div class="number">${campingCount}</div>
            <div class="label">Camping</div>
        </div>
        <div class="stat-card">
            <div class="number">${airbnbCount}</div>
            <div class="label">Airbnb</div>
        </div>
    `;

    // Groups overview
    const groupsOverview = document.getElementById('groups-overview');
    const groups = groupPeopleByPreference(registrations);

    let groupsHtml = '';
    for (const [groupName, members] of Object.entries(groups)) {
        if (members.length === 0) continue;

        groupsHtml += `<div class="group-card">`;
        groupsHtml += `<h3>${formatGroupName(groupName)} (${members.length} people)</h3>`;
        groupsHtml += `<ul class="member-list">`;
        members.forEach(m => {
            groupsHtml += `<li>${m.name}`;
            if (m.canDrive) groupsHtml += ` <span class="badge driver">Driver (${m.seats} seats)</span>`;
            groupsHtml += `</li>`;
        });
        groupsHtml += `</ul></div>`;
    }
    groupsOverview.innerHTML = groupsHtml || '<p class="info-message">No registrations yet.</p>';

    // Car assignments
    const carAssignmentsDiv = document.getElementById('car-assignments');
    if (carAssignments.length === 0) {
        carAssignmentsDiv.innerHTML = '<p class="info-message">Car assignments haven\'t been made yet. Go to Admin tab to run the grouping algorithm.</p>';
    } else {
        let carsHtml = '';
        carAssignments.forEach((car, index) => {
            const driver = registrations.find(r => r.id === car.driverId);
            const passengers = car.passengerIds.map(id => registrations.find(r => r.id === id)).filter(Boolean);
            const seatsTaken = passengers.length;
            const seatsAvailable = driver ? driver.seats - seatsTaken : 0;

            carsHtml += `<div class="car-card ${seatsAvailable > 0 ? 'has-space' : 'full'}">`;
            carsHtml += `<div class="car-header">`;
            carsHtml += `<h4>Car ${index + 1} - ${formatGroupName(car.group)}</h4>`;
            carsHtml += `<span class="seats-info">${seatsTaken}/${driver ? driver.seats : '?'} seats filled</span>`;
            carsHtml += `</div>`;

            carsHtml += `<ul class="member-list">`;
            if (driver) {
                carsHtml += `<li><strong>${driver.name}</strong> <span class="badge driver">Driver</span></li>`;
            }
            passengers.forEach(p => {
                carsHtml += `<li>${p.name} <small>(${p.pickup})</small></li>`;
            });
            carsHtml += `</ul>`;
            carsHtml += `</div>`;
        });
        carAssignmentsDiv.innerHTML = carsHtml;
    }
}

// Group people by preference
function groupPeopleByPreference(registrations) {
    return {
        '1-day': registrations.filter(r => r.duration === '1-day'),
        '2-day-camping': registrations.filter(r => r.duration === '2-day' && r.accommodation === 'camping'),
        '2-day-airbnb': registrations.filter(r => r.duration === '2-day' && r.accommodation === 'airbnb')
    };
}

// Format group name for display
function formatGroupName(groupKey) {
    const names = {
        '1-day': '1-Day Trip (Farm Only)',
        '2-day-camping': '2-Day Trip (Camping)',
        '2-day-airbnb': '2-Day Trip (Airbnb)'
    };
    return names[groupKey] || groupKey;
}

// Admin Functions
function initAdmin() {
    document.getElementById('run-grouping').addEventListener('click', runGroupingAlgorithm);
    document.getElementById('export-btn').addEventListener('click', exportData);
    document.getElementById('import-btn').addEventListener('click', importData);
    document.getElementById('clear-btn').addEventListener('click', clearAllData);
}

// Grouping Algorithm
function runGroupingAlgorithm() {
    const registrations = getRegistrations();
    if (registrations.length === 0) {
        alert('No registrations to group!');
        return;
    }

    const groups = groupPeopleByPreference(registrations);
    const carAssignments = [];

    for (const [groupName, members] of Object.entries(groups)) {
        if (members.length === 0) continue;

        const drivers = members.filter(m => m.canDrive);
        const nonDrivers = members.filter(m => !m.canDrive);

        if (drivers.length === 0 && nonDrivers.length > 0) {
            alert(`Warning: Group "${formatGroupName(groupName)}" has ${nonDrivers.length} people but no drivers!`);
            continue;
        }

        // Sort drivers by seat capacity (descending)
        drivers.sort((a, b) => b.seats - a.seats);

        // Assign non-drivers to cars
        let nonDriverIndex = 0;
        drivers.forEach(driver => {
            const car = {
                group: groupName,
                driverId: driver.id,
                passengerIds: []
            };

            // Fill car with passengers (try to match pickup locations)
            const remainingNonDrivers = nonDrivers.slice(nonDriverIndex);

            // Sort remaining non-drivers by pickup location similarity to driver
            remainingNonDrivers.sort((a, b) => {
                const aMatch = a.pickup.toLowerCase().includes(driver.pickup.toLowerCase()) ||
                               driver.pickup.toLowerCase().includes(a.pickup.toLowerCase());
                const bMatch = b.pickup.toLowerCase().includes(driver.pickup.toLowerCase()) ||
                               driver.pickup.toLowerCase().includes(b.pickup.toLowerCase());
                return bMatch - aMatch;
            });

            for (let i = 0; i < driver.seats && nonDriverIndex < nonDrivers.length; i++) {
                car.passengerIds.push(nonDrivers[nonDriverIndex].id);
                nonDriverIndex++;
            }

            carAssignments.push(car);
        });

        // Check if all non-drivers were assigned
        if (nonDriverIndex < nonDrivers.length) {
            const unassigned = nonDrivers.length - nonDriverIndex;
            alert(`Warning: ${unassigned} people in "${formatGroupName(groupName)}" couldn't be assigned to a car. More drivers needed!`);
        }
    }

    saveCarAssignments(carAssignments);
    alert(`Car assignments complete! ${carAssignments.length} cars created.`);
    refreshDashboard();
}

// Export data
function exportData() {
    const data = {
        registrations: getRegistrations(),
        carAssignments: getCarAssignments(),
        exportedAt: new Date().toISOString()
    };

    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `bobo-farm-data-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
}

// Import data
function importData() {
    const fileInput = document.getElementById('import-file');
    const file = fileInput.files[0];

    if (!file) {
        alert('Please select a file to import.');
        return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
        try {
            const data = JSON.parse(e.target.result);

            if (data.registrations) {
                // Merge with existing data (avoid duplicates by name)
                const existing = getRegistrations();
                const existingNames = new Set(existing.map(r => r.name.toLowerCase()));

                const newRegistrations = data.registrations.filter(r =>
                    !existingNames.has(r.name.toLowerCase())
                );

                saveRegistrations([...existing, ...newRegistrations]);
                alert(`Imported ${newRegistrations.length} new registrations (${data.registrations.length - newRegistrations.length} duplicates skipped).`);
            }

            if (data.carAssignments) {
                saveCarAssignments(data.carAssignments);
            }

            refreshDashboard();
            refreshAdminRegistrations();
        } catch (error) {
            alert('Error importing file: ' + error.message);
        }
    };
    reader.readAsText(file);
}

// Clear all data
function clearAllData() {
    if (confirm('Are you sure you want to delete ALL data? This cannot be undone!')) {
        if (confirm('Really? This will delete all registrations and car assignments.')) {
            localStorage.removeItem(STORAGE_KEYS.REGISTRATIONS);
            localStorage.removeItem(STORAGE_KEYS.CAR_ASSIGNMENTS);
            alert('All data cleared.');
            refreshDashboard();
            refreshAdminRegistrations();
        }
    }
}

// Refresh admin registrations list
function refreshAdminRegistrations() {
    const registrations = getRegistrations();
    const container = document.getElementById('all-registrations');

    if (registrations.length === 0) {
        container.innerHTML = '<p class="info-message">No registrations yet.</p>';
        return;
    }

    let html = `<table class="registrations-table">
        <thead>
            <tr>
                <th>Name</th>
                <th>Phone</th>
                <th>Pickup</th>
                <th>Driver</th>
                <th>Duration</th>
                <th>Accommodation</th>
                <th>Actions</th>
            </tr>
        </thead>
        <tbody>`;

    registrations.forEach(r => {
        html += `<tr>
            <td>${r.name}</td>
            <td>${r.phone}</td>
            <td>${r.pickup}</td>
            <td>${r.canDrive ? `Yes (${r.seats} seats)` : 'No'}</td>
            <td>${r.duration}</td>
            <td>${r.accommodation || '-'}</td>
            <td><button class="delete-btn" onclick="deleteRegistration('${r.id}')">Delete</button></td>
        </tr>`;
    });

    html += `</tbody></table>`;
    container.innerHTML = html;
}

// Delete a registration
function deleteRegistration(id) {
    if (!confirm('Delete this registration?')) return;

    const registrations = getRegistrations().filter(r => r.id !== id);
    saveRegistrations(registrations);

    // Also remove from car assignments
    const carAssignments = getCarAssignments().map(car => {
        if (car.driverId === id) {
            // If driver is deleted, remove the whole car
            return null;
        }
        car.passengerIds = car.passengerIds.filter(pid => pid !== id);
        return car;
    }).filter(Boolean);

    saveCarAssignments(carAssignments);

    refreshAdminRegistrations();
    refreshDashboard();
}

// Storage helpers
function getRegistrations() {
    const data = localStorage.getItem(STORAGE_KEYS.REGISTRATIONS);
    return data ? JSON.parse(data) : [];
}

function saveRegistrations(registrations) {
    localStorage.setItem(STORAGE_KEYS.REGISTRATIONS, JSON.stringify(registrations));
}

function getCarAssignments() {
    const data = localStorage.getItem(STORAGE_KEYS.CAR_ASSIGNMENTS);
    return data ? JSON.parse(data) : [];
}

function saveCarAssignments(assignments) {
    localStorage.setItem(STORAGE_KEYS.CAR_ASSIGNMENTS, JSON.stringify(assignments));
}
