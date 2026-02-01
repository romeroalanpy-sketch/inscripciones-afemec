const API_URL = '/api/admin';
let authToken = localStorage.getItem('adminToken');

// Check Initial Auth
if (authToken) {
    showDashboard();
}

async function login() {
    const pass = document.getElementById('adminPass').value;
    try {
        const res = await fetch(`${API_URL}/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ password: pass })
        });
        const data = await res.json();

        if (data.success) {
            authToken = data.token; // In a real app, use JWT
            localStorage.setItem('adminToken', authToken);
            showDashboard();
        } else {
            document.getElementById('loginError').style.display = 'block';
        }
    } catch (e) {
        console.error(e);
        alert('Error conectando con el servidor');
    }
}

function logout() {
    localStorage.removeItem('adminToken');
    location.reload();
}

function showDashboard() {
    document.getElementById('loginOverlay').style.display = 'none';
    document.getElementById('dashboard').style.display = 'block';
    fetchStats();
    fetchPlayers();
}

async function fetchStats() {
    try {
        const res = await fetch(`${API_URL}/stats`, {
            headers: { 'Authorization': `Bearer ${authToken}` }
        });
        const stats = await res.json();

        document.getElementById('totalCount').textContent = stats.total || 0;

        if (stats.byTeam) {
            document.getElementById('teamCount').textContent = stats.byTeam.length;
        }

        if (stats.byCategory && stats.byCategory.length > 0) {
            // Find max
            const top = stats.byCategory.reduce((prev, current) => (prev.count > current.count) ? prev : current);
            document.getElementById('topCategory').textContent = top.category.toUpperCase();
        }

    } catch (e) {
        console.error('Error stats:', e);
    }
}

async function fetchPlayers() {
    try {
        const res = await fetch(`${API_URL}/players`, {
            headers: { 'Authorization': `Bearer ${authToken}` }
        });
        const players = await res.json();
        renderTable(players);
    } catch (e) {
        console.error('Error players:', e);
    }
}

function renderTable(players) {
    const tbody = document.getElementById('playersTableBody');
    tbody.innerHTML = '';

    const filter = document.getElementById('searchInput').value.toLowerCase();

    players.forEach(p => {
        // Simple client-side search
        const text = `${p.fullName} ${p.dni} ${p.teamName}`.toLowerCase();
        if (filter && !text.includes(filter)) return;

        const tr = document.createElement('tr');
        const date = new Date(p.createdAt).toLocaleDateString();
        const teamFormatted = p.teamName.replace(/_/g, ' ').toUpperCase();

        tr.innerHTML = `
            <td style="color: #64748b; font-size: 0.9em;">${date}</td>
            <td style="font-weight: 600;">${p.fullName}</td>
            <td>${p.dni}</td>
            <td><span class="badge badge-team">${teamFormatted}</span></td>
            <td><span class="badge badge-cat">${p.category.toUpperCase()}</span></td>
            <td>${p.playerType.toUpperCase()}</td>
        `;
        tbody.appendChild(tr);
    });
}

// Search Listener
document.getElementById('searchInput').addEventListener('input', () => {
    // Re-fetch or just re-render if we had data stored globally.
    // For simplicity, let's just trigger update (efficiency could be improved)
    fetchPlayers();
});
