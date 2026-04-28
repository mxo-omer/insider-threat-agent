// ─── Utilities ────────────────────────────────────────────────────────────────

function fmtNum(n) {
    return n.toLocaleString();
}

function riskClasses(score) {
    if (score >= 75) return { col: 'col-crit', bar: 'bar-crit', badge: 'badge-crit' };
    if (score >= 50) return { col: 'col-high', bar: 'bar-high', badge: 'badge-high' };
    if (score >= 30) return { col: 'col-med',  bar: 'bar-med',  badge: 'badge-med'  };
    return               { col: 'col-low',  bar: 'bar-low',  badge: 'badge-low'  };
}

function sevClasses(sev) {
    const map = {
        CRITICAL: { col: 'col-crit', badge: 'badge-crit', icon: '&#128308;' },
        HIGH:     { col: 'col-high', badge: 'badge-high', icon: '&#128992;' },
        MEDIUM:   { col: 'col-med',  badge: 'badge-med',  icon: '&#128993;' },
        INFO:     { col: 'col-info', badge: 'badge-info', icon: '&#128309;' },
    };
    return map[sev] || { col: '', badge: '', icon: '&#9898;' };
}

async function fetchJSON(url) {
    const res = await fetch(url);
    if (!res.ok) throw new Error('API error ' + res.status + ': ' + url);
    return res.json();
}

// ─── Dashboard ────────────────────────────────────────────────────────────────

async function initDashboard() {
    const [stats, riskyUsers, events] = await Promise.all([
        fetchJSON('/api/stats'),
        fetchJSON('/api/risky-users'),
        fetchJSON('/api/events'),
    ]);

    document.getElementById('stat-users').textContent        = fmtNum(stats.total_users);
    document.getElementById('stat-total-users').textContent  = fmtNum(stats.total_users);
    document.getElementById('stat-investigations').textContent = stats.active_investigations;
    document.getElementById('stat-high-risk').textContent    = stats.high_risk_users;
    document.getElementById('stat-alerts').textContent       = stats.alerts_today;

    document.getElementById('risky-count').textContent = riskyUsers.length + ' users';
    document.getElementById('risky-tbody').innerHTML   = riskyUsers.map(renderRiskyRow).join('');

    document.getElementById('events-count').textContent = events.length + ' events';
    document.getElementById('events-list').innerHTML    = events.map(renderEventRow).join('');
}

function renderRiskyRow(u) {
    const cls    = riskClasses(u.risk_score);
    const badge  = u.status === 'INVESTIGATING' ? 'badge-investig' : 'badge-monitor';
    return `
        <tr>
            <td><div class="user-cell">
                <div class="avatar" style="background:${u.avatar_color}">${u.initials}</div>
                <span class="u-name">${u.name}</span>
            </div></td>
            <td><span class="u-dept">${u.department}</span></td>
            <td><div class="score-wrap">
                <span class="score-num ${cls.col}">${u.risk_score}</span>
                <div class="score-bar-bg">
                    <div class="score-bar-fill ${cls.bar}" style="width:${u.risk_score}%"></div>
                </div>
            </div></td>
            <td><span class="fs-12 text-dim">${u.top_signal}</span></td>
            <td><span class="mono fs-11 text-muted">${u.last_activity}</span></td>
            <td><span class="badge ${badge}">${u.status}</span></td>
        </tr>`;
}

function renderEventRow(ev) {
    const sevCls = { CRITICAL: 'badge-crit', HIGH: 'badge-high', MEDIUM: 'badge-med' }[ev.severity] || 'badge-med';
    return `
        <div class="event-row">
            <span class="ev-time">${ev.timestamp}</span>
            <span class="ev-user">${ev.user}</span>
            <span class="ev-type">${ev.event_type}</span>
            <span class="ev-desc">${ev.description}</span>
            <span class="ev-sev"><span class="badge ${sevCls}">${ev.severity}</span></span>
        </div>`;
}

// ─── Investigations ────────────────────────────────────────────────────────────

async function initInvestigations() {
    const investigations = await fetchJSON('/api/investigations');

    document.getElementById('inv-count').textContent  = investigations.length;
    document.getElementById('inv-list').innerHTML     = investigations.map(renderInvCard).join('');
}

function renderInvCard(inv) {
    const cls       = riskClasses(inv.risk_score);
    const statusCls = { ACTIVE: 'badge-active', ESCALATED: 'badge-escalated' }[inv.status] || 'badge-pending';
    const timeline  = inv.timeline.map(item => `
        <div class="tl-item">
            <div class="tl-time">${item.icon}&nbsp;${item.time}</div>
            <div class="tl-text">${item.event}</div>
        </div>`).join('');
    return `
        <div class="inv-card">
            <div class="inv-head">
                <div class="avatar-lg" style="background:${inv.avatar_color}">${inv.initials}</div>
                <div class="inv-meta">
                    <div class="inv-id">${inv.id}</div>
                    <div class="inv-name">${inv.subject}</div>
                    <div class="inv-dept">${inv.department}</div>
                </div>
                <div class="inv-score-block">
                    <div class="inv-score ${cls.col}">${inv.risk_score}</div>
                    <div class="inv-status-wrap">
                        <span class="badge ${statusCls}">${inv.status}</span>
                    </div>
                </div>
            </div>
            <div class="inv-body">
                <p class="inv-summary">${inv.summary}</p>
                <div class="inv-tl-label">Behavioral Timeline</div>
                <div class="inv-timeline">${timeline}</div>
            </div>
            <div class="inv-foot">
                <button class="btn btn-primary btn-sm"
                    onclick="alert('Opening full report for ${inv.id}...')">&#128196; View Full Report</button>
                <button class="btn btn-danger btn-sm"
                    onclick="alert('Escalating ${inv.id} to HR team...')">&#9888; Escalate to HR</button>
                <button class="btn btn-ghost btn-sm"
                    onclick="alert('Adding note to ${inv.id}...')">&#128393; Add Note</button>
            </div>
        </div>`;
}

// ─── Users ────────────────────────────────────────────────────────────────────

var allUsers = [];
var activeUserFilter = 'all';

async function initUsers() {
    allUsers = await fetchJSON('/api/users');

    document.getElementById('users-subtitle').textContent = allUsers.length;
    renderUsers();

    document.querySelectorAll('.filter-tab').forEach(function(btn) {
        btn.addEventListener('click', function() {
            document.querySelectorAll('.filter-tab').forEach(function(b) { b.classList.remove('active'); });
            this.classList.add('active');
            activeUserFilter = this.dataset.filter;
            renderUsers();
        });
    });

    document.getElementById('user-search').addEventListener('input', renderUsers);
}

function renderUsers() {
    var q = document.getElementById('user-search').value.toLowerCase().trim();
    var filtered = allUsers.filter(function(u) {
        var riskMatch = activeUserFilter === 'all' || u.risk_level.toLowerCase() === activeUserFilter;
        var nameMatch = q === '' || u.name.toLowerCase().indexOf(q) !== -1;
        return riskMatch && nameMatch;
    });

    document.getElementById('user-tbody').innerHTML = filtered.map(renderUserRow).join('');
    document.getElementById('user-count').textContent = filtered.length + ' users';
    document.getElementById('no-users').style.display = filtered.length === 0 ? 'block' : 'none';
}

function renderUserRow(u) {
    var cls  = riskClasses(u.risk_score);
    var dots = u.agents.map(function(ag) {
        var label = ag.replace(/_/g, ' ').replace(/\b\w/g, function(c) { return c.toUpperCase(); });
        return '<div class="adot adot-' + ag + '" title="' + label + '"></div>';
    }).join('');
    return `
        <tr class="user-row">
            <td><div class="user-cell">
                <div class="avatar" style="background:${u.avatar_color}">${u.initials}</div>
                <div>
                    <div class="u-name">${u.name}</div>
                    <div class="u-email">${u.email}</div>
                </div>
            </div></td>
            <td><span class="u-dept">${u.department}</span></td>
            <td><span class="badge ${cls.badge}">${u.risk_level}</span></td>
            <td><div class="score-wrap">
                <span class="score-num ${cls.col}">${u.risk_score}</span>
                <div class="score-bar-bg">
                    <div class="score-bar-fill ${cls.bar}" style="width:${u.risk_score}%"></div>
                </div>
            </div></td>
            <td><span class="mono fs-11 text-muted">${u.last_seen}</span></td>
            <td><div class="agent-dots">${dots}</div></td>
            <td><button class="btn btn-ghost btn-sm"
                onclick="alert('Opening profile for ${u.name}...')">View Profile</button></td>
        </tr>`;
}

// ─── Alerts ───────────────────────────────────────────────────────────────────

var allAlerts = [];
var activeAlertFilter = 'all';

async function initAlerts() {
    allAlerts = await fetchJSON('/api/alerts');

    document.getElementById('alerts-subtitle').textContent = allAlerts.length;
    renderAlerts();

    document.querySelectorAll('.filter-tab').forEach(function(btn) {
        btn.addEventListener('click', function() {
            document.querySelectorAll('.filter-tab').forEach(function(b) { b.classList.remove('active'); });
            this.classList.add('active');
            activeAlertFilter = this.dataset.filter;
            renderAlerts();
        });
    });
}

function renderAlerts() {
    var filtered = allAlerts.filter(function(a) {
        return activeAlertFilter === 'all' || a.severity.toLowerCase() === activeAlertFilter;
    });

    document.getElementById('alert-list').innerHTML = filtered.map(renderAlertItem).join('');
    document.getElementById('alert-count').textContent = filtered.length + ' alerts';
    document.getElementById('no-alerts').style.display = filtered.length === 0 ? 'block' : 'none';

    document.querySelectorAll('.dismiss-btn').forEach(function(btn) {
        btn.addEventListener('click', function() {
            var id = this.closest('.alert-item').dataset.id;
            allAlerts = allAlerts.filter(function(a) { return a.id !== id; });
            renderAlerts();
        });
    });
}

function renderAlertItem(al) {
    var cls = sevClasses(al.severity);
    return `
        <div class="alert-item" data-severity="${al.severity.toLowerCase()}" data-id="${al.id}">
            <div class="alert-icon">${cls.icon}</div>
            <div class="alert-body">
                <div class="alert-title ${cls.col}">${al.title}</div>
                <div class="alert-desc">${al.description}</div>
                <div class="alert-meta">
                    <span class="ameta"><strong>User:</strong> ${al.user}</span>
                    <span class="ameta"><strong>Dept:</strong> ${al.department}</span>
                    <span class="ameta"><strong>Time:</strong> ${al.timestamp}</span>
                    <span class="ameta"><strong>Agent:</strong> ${al.agent}</span>
                    <span class="badge ${cls.badge}">${al.severity}</span>
                    <span class="alert-id">${al.id}</span>
                </div>
            </div>
            <div class="alert-actions">
                <button class="btn btn-primary btn-sm"
                    onclick="alert('Opening investigation for ${al.id}...')">Investigate</button>
                <button class="btn btn-ghost btn-sm dismiss-btn">Dismiss</button>
            </div>
        </div>`;
}

// ─── Router ───────────────────────────────────────────────────────────────────

document.addEventListener('DOMContentLoaded', function() {
    var path = window.location.pathname;
    if (path === '/')                    initDashboard();
    else if (path === '/investigations') initInvestigations();
    else if (path === '/users')          initUsers();
    else if (path === '/alerts')         initAlerts();
});
