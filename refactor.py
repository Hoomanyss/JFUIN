import os

source_file = r'c:\Users\abdul\Downloads\sistem-keanggotaan.html'
dest_dir = r'c:\Users\abdul\Documents\sistem keanggotaan'

with open(source_file, 'r', encoding='utf-8') as f:
    lines = f.readlines()

def get_lines(start, end):
    return ''.join(lines[start-1:end])

os.makedirs(os.path.join(dest_dir, 'css'), exist_ok=True)
os.makedirs(os.path.join(dest_dir, 'js'), exist_ok=True)
os.makedirs(os.path.join(dest_dir, 'components'), exist_ok=True)
os.makedirs(os.path.join(dest_dir, 'pages'), exist_ok=True)

# CSS
with open(os.path.join(dest_dir, 'css', 'style.css'), 'w', encoding='utf-8') as f:
    f.write(get_lines(9, 778))

# Auth
with open(os.path.join(dest_dir, 'components', 'auth.html'), 'w', encoding='utf-8') as f:
    f.write(get_lines(784, 870))

# Sidebar
with open(os.path.join(dest_dir, 'components', 'sidebar.html'), 'w', encoding='utf-8') as f:
    f.write(get_lines(877, 926))

# Topbar
with open(os.path.join(dest_dir, 'components', 'topbar.html'), 'w', encoding='utf-8') as f:
    f.write(get_lines(930, 933))

# Modals
with open(os.path.join(dest_dir, 'components', 'modals.html'), 'w', encoding='utf-8') as f:
    f.write(get_lines(1202, 1207) + '\n' + get_lines(1210, 1250))

# Pages
with open(os.path.join(dest_dir, 'pages', 'dashboard.html'), 'w', encoding='utf-8') as f:
    f.write(get_lines(938, 978))

with open(os.path.join(dest_dir, 'pages', 'info.html'), 'w', encoding='utf-8') as f:
    f.write(get_lines(981, 1037))

with open(os.path.join(dest_dir, 'pages', 'agenda.html'), 'w', encoding='utf-8') as f:
    f.write(get_lines(1040, 1049))

with open(os.path.join(dest_dir, 'pages', 'anggota.html'), 'w', encoding='utf-8') as f:
    f.write(get_lines(1052, 1077))

with open(os.path.join(dest_dir, 'pages', 'pendaftaran.html'), 'w', encoding='utf-8') as f:
    f.write(get_lines(1080, 1144))

with open(os.path.join(dest_dir, 'pages', 'laporan.html'), 'w', encoding='utf-8') as f:
    f.write(get_lines(1147, 1194))

# Index
index_html = '''<!DOCTYPE html>
<html lang="id">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>SIGMA — Sistem Informasi & Keanggotaan Organisasi</title>
<link href="https://fonts.googleapis.com/css2?family=Playfair+Display:wght@400;600;700&family=DM+Sans:wght@300;400;500;600&display=swap" rel="stylesheet">
<link rel="stylesheet" href="css/style.css">
</head>
<body>
  <div id="root"></div>
  <script src="js/app.js"></script>
</body>
</html>'''

with open(os.path.join(dest_dir, 'index.html'), 'w', encoding='utf-8') as f:
    f.write(index_html)

# JS
js_code = get_lines(1254, 1703)

# Modify JS
js_code = '''
async function loadComponent(url, elementId) {
    try {
        const response = await fetch(url);
        if (!response.ok) throw new Error('Gagal memuat ' + url);
        const html = await response.text();
        const el = document.getElementById(elementId);
        if (el) el.innerHTML = html;
    } catch (error) {
        console.error(error);
    }
}

document.addEventListener('DOMContentLoaded', () => {
    loadComponent('components/auth.html', 'root');
});

''' + js_code

# Replace enterApp
js_code = js_code.replace('''function enterApp() {
  document.getElementById('auth').style.display = 'none';
  document.getElementById('app').style.display = 'block';''', '''async function enterApp() {
  document.getElementById('root').innerHTML = `
<div id="app" style="display:block; min-height:100vh;">
  <div class="app-shell">
    <div id="sidebar-container"></div>
    <div class="main">
      <div id="topbar-container"></div>
      <div class="content" id="page-content"></div>
    </div>
  </div>
</div>
<div id="modals-container"></div>
  `;

  await loadComponent('components/sidebar.html', 'sidebar-container');
  await loadComponent('components/topbar.html', 'topbar-container');
  await loadComponent('components/modals.html', 'modals-container');''')

# Fix enterApp trailing calls
js_code = js_code.replace('''  renderDashboard();
  renderAgendaList();
  renderMemberTable();
  renderLaporan();
}''', '''  // Setup initial active nav
  const activeNav = document.querySelector('.nav-item.active') || document.querySelector('.sidebar-nav .nav-item');
  await goPage('dashboard', activeNav);
}''')

# Replace doLogout
js_code = js_code.replace('''function doLogout() {
  currentUser = null;
  document.getElementById('auth').style.display = 'block';
  document.getElementById('app').style.display = 'none';
  document.getElementById('loginAlert').innerHTML = '';
  document.querySelectorAll('.nav-item').forEach(n=>n.classList.remove('active'));
  document.querySelector('.nav-item').classList.add('active');
  document.querySelectorAll('.page').forEach(p=>p.classList.remove('active'));
  document.getElementById('page-dashboard').classList.add('active');
  document.getElementById('pageTitle').textContent = 'Dasbor';
}''', '''function doLogout() {
  currentUser = null;
  loadComponent('components/auth.html', 'root');
}''')

# Replace goPage
js_code = js_code.replace('''function goPage(page, el) {
  document.querySelectorAll('.nav-item').forEach(n=>n.classList.remove('active'));
  el.classList.add('active');
  document.querySelectorAll('.page').forEach(p=>p.classList.remove('active'));
  document.getElementById('page-'+page).classList.add('active');

  const titles = {dashboard:'Dasbor', info:'Informasi Organisasi', agenda:'Agenda & Kegiatan', anggota:'Data Anggota', pendaftaran:'Pendaftaran Anggota Baru', laporan:'Laporan Data Anggota'};
  document.getElementById('pageTitle').textContent = titles[page] || page;

  const actions = document.getElementById('topbarActions');
  actions.innerHTML = '';
  if (page==='agenda' && currentUser?.role==='admin') {
    actions.innerHTML = '<button class="btn btn-accent btn-sm" onclick="openAgendaModal()">+ Tambah Agenda</button>';
  }
  if (page==='anggota') renderMemberTable();
  if (page==='laporan') renderLaporan();
  if (page==='dashboard') renderDashboard();
}''', '''async function goPage(page, el) {
  document.querySelectorAll('.nav-item').forEach(n=>n.classList.remove('active'));
  if (el) el.classList.add('active');
  
  await loadComponent('pages/' + page + '.html', 'page-content');
  
  const titles = {dashboard:'Dasbor', info:'Informasi Organisasi', agenda:'Agenda & Kegiatan', anggota:'Data Anggota', pendaftaran:'Pendaftaran Anggota Baru', laporan:'Laporan Data Anggota'};
  const titleEl = document.getElementById('pageTitle');
  if (titleEl) titleEl.textContent = titles[page] || page;

  const actions = document.getElementById('topbarActions');
  if (actions) {
    actions.innerHTML = '';
    if (page==='agenda' && currentUser?.role==='admin') {
      actions.innerHTML = '<button class="btn btn-accent btn-sm" onclick="openAgendaModal()">+ Tambah Agenda</button>';
    }
  }
  
  if (page==='agenda') renderAgendaList();
  if (page==='anggota') renderMemberTable();
  if (page==='laporan') renderLaporan();
  if (page==='dashboard') renderDashboard();
}''')

js_code = js_code.replace('''document.getElementById('memberModal').addEventListener('click', function(e){ if(e.target===this) closeModal(); });
document.getElementById('agendaModal').addEventListener('click', function(e){ if(e.target===this) closeAgendaModal(); });''', '''window.addEventListener('click', function(e) {
  if (e.target.id === 'memberModal') closeModal();
  if (e.target.id === 'agendaModal') closeAgendaModal();
});''')

with open(os.path.join(dest_dir, 'js', 'app.js'), 'w', encoding='utf-8') as f:
    f.write(js_code)

print('Success')
