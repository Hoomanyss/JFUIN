// ===== SUPABASE CONFIG =====
const SUPABASE_URL = 'https://veqyiwqlfbvifkikukeq.supabase.co';
const SUPABASE_KEY = 'sb_publishable_KlePgM8dNhL99rLKty85-g_eyTZEQYR';
const supabaseClient = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

// ===== DATA =====
let members = [];
let agendas = [];
let berandaData = {};
let announcements = [];
let forumPosts = [];

let currentUser = null;
let agendaFilter = 'semua';

const ACCOUNTS = {
  admin: { email:'admin@jfuin.org', pass:'irengbanget anjir', role:'admin', name:'Administrator' },
};

function saveToStorage() {
  localStorage.setItem('jfuin_members', JSON.stringify(members));
  localStorage.setItem('jfuin_agendas', JSON.stringify(agendas));
  localStorage.setItem('jfuin_beranda', JSON.stringify(berandaData));
  localStorage.setItem('jfuin_announcements', JSON.stringify(announcements));
  localStorage.setItem('jfuin_forum', JSON.stringify(forumPosts));
}

function generateNextMemberId() {
  let nextNum = 1;
  if (members && members.length > 0) {
    const nums = members.map(m => {
      const match = m.id.match(/JFU-(\d+)/i);
      return match ? parseInt(match[1], 10) : 0;
    });
    nextNum = Math.max(...nums, 0) + 1;
  }
  return 'JFU-' + String(nextNum).padStart(3, '0');
}

const PASSWORD_SALT = 'jfuin_salt_secure_2026';
async function hashPassword(password) {
  const encoder = new TextEncoder();
  const data = encoder.encode(password + PASSWORD_SALT);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

function togglePasswordVisibility(inputId) {
  const input = document.getElementById(inputId);
  if (input) {
    input.type = input.type === 'password' ? 'text' : 'password';
  }
}

async function initData() {
  // Helper to load members from local storage
  function loadMembersFromLocal() {
    const localMembers = localStorage.getItem('jfuin_members');
    if (localMembers) {
      members = JSON.parse(localMembers).map(m => {
        if (!m.hasOwnProperty('verification') || m.verification === null) {
          m.verification = (m.status === 'Valid') ? 'Valid' : 'belum Valid';
        }
        if (m.status === 'Valid' || m.status === 'belum Valid' || !m.status) {
          m.status = 'Aktif';
        }
        if (!m.titles || m.titles === null) m.titles = [];
        if (!m.facebook || m.facebook === null) m.facebook = '';
        if (!m.instagram || m.instagram === null) m.instagram = '';
        if (!m.discord || m.discord === null) m.discord = '';
        return m;
      });
    } else {
      members = [];
    }
  }

  // 1. Members
  try {
    const { data: dbMembers, error } = await supabaseClient.from('members').select('*');
    if (!error && dbMembers && dbMembers.length > 0) {
      members = dbMembers.map(m => {
        if (!m.hasOwnProperty('verification') || m.verification === null) {
          m.verification = (m.status === 'Valid') ? 'Valid' : 'belum Valid';
        }
        if (m.status === 'Valid' || m.status === 'belum Valid' || !m.status) {
          m.status = 'Aktif';
        }
        if (!m.titles || m.titles === null) {
          m.titles = [];
        }
        if (!m.facebook || m.facebook === null) m.facebook = '';
        if (!m.instagram || m.instagram === null) m.instagram = '';
        if (!m.discord || m.discord === null) m.discord = '';
        return m;
      });
    } else {
      if (error) console.error('Error loading members from Supabase, loading from localStorage', error);
      loadMembersFromLocal();
    }
  } catch (e) {
    console.error('Exception loading members from Supabase, loading from localStorage', e);
    loadMembersFromLocal();
  }

  // 2. Agendas
  try {
    const { data: dbAgendas, error } = await supabaseClient.from('agenda').select('*');
    if (!error && dbAgendas && dbAgendas.length > 0) {
      agendas = dbAgendas.map(a => ({
        id: Number(a.id),
        title: a.title,
        date: a.date,
        time: a.time,
        kategori: a.kategori,
        lokasi: a.lokasi,
        desc: a.desc_text
      }));
    } else {
      if (error) console.error('Error loading agendas from Supabase, loading from localStorage', error);
      const localAgendas = localStorage.getItem('jfuin_agendas');
      agendas = localAgendas ? JSON.parse(localAgendas) : [];
    }
  } catch (e) {
    console.error('Exception loading agendas from Supabase, loading from localStorage', e);
    const localAgendas = localStorage.getItem('jfuin_agendas');
    agendas = localAgendas ? JSON.parse(localAgendas) : [];
  }

  // 3. Beranda
  try {
    const { data: dbBeranda, error } = await supabaseClient.from('beranda').select('*').eq('id', 'main').single();
    if (!error && dbBeranda) {
      berandaData = dbBeranda;
    } else {
      if (error) console.error('Error loading beranda from Supabase, loading from localStorage', error);
      const localBeranda = localStorage.getItem('jfuin_beranda');
      if (localBeranda) {
        berandaData = JSON.parse(localBeranda);
      } else {
        berandaData = {
          id: 'main',
          title: "JFUIN — Japan Community of UIN Jakarta",
          tagline: "Wadah bagi mahasiswa UIN Syarif Hidayatullah Jakarta untuk berkumpul, belajar, dan berkreasi seputar kebudayaan Jepang.",
          history: "Didirikan pada tanggal 19 September 2012 di UIN Syarif Hidayatullah Jakarta, JFUIN berawal dari sekelompok mahasiswa lintas fakultas yang menyukai budaya Jepang (jejepangan). Hingga saat ini, JFUIN terus eksis dengan menyelenggarakan festival kebudayaan Jepang seperti Bon Odori, cosplay showcase, turnamen gim, hingga pelatihan bahasa dan seni Jepang untuk ratusan anggota aktif.",
          vision: "Menjadi wadah pengembangan minat dan bakat kebudayaan Jepang yang inklusif, kreatif, dan berintegritas di lingkungan kampus.",
          misi: "Mengenalkan seni dan budaya Jepang, memfasilitasi kreativitas anggota melalui event jejepangan, dan menjalin persahabatan antar-komunitas."
        };
        if (!error) {
          await supabaseClient.from('beranda').upsert([berandaData]);
        }
      }
    }
  } catch (e) {
    console.error('Exception loading beranda from Supabase, loading from localStorage', e);
    const localBeranda = localStorage.getItem('jfuin_beranda');
    if (localBeranda) berandaData = JSON.parse(localBeranda);
  }

  // 4. Announcements
  try {
    const { data: dbAnnouncements, error } = await supabaseClient.from('announcements').select('*');
    if (!error && dbAnnouncements && dbAnnouncements.length > 0) {
      announcements = dbAnnouncements.map(a => ({
        id: Number(a.id),
        title: a.title,
        content: a.content,
        date: a.date,
        border: a.border,
        category: a.category
      }));
    } else {
      if (error) console.error('Error loading announcements from Supabase, loading from localStorage', error);
      const localAnnouncements = localStorage.getItem('jfuin_announcements');
      announcements = localAnnouncements ? JSON.parse(localAnnouncements) : [];
    }
  } catch (e) {
    console.error('Exception loading announcements from Supabase, loading from localStorage', e);
    const localAnnouncements = localStorage.getItem('jfuin_announcements');
    announcements = localAnnouncements ? JSON.parse(localAnnouncements) : [];
  }

  // 5. Forum Posts
  let localForumPosts = [];
  try {
    const localForum = localStorage.getItem('jfuin_forum');
    localForumPosts = localForum ? JSON.parse(localForum) : [];
  } catch (e) {
    console.error('Error parsing local forum posts', e);
  }

  try {
    const { data: dbForum, error } = await supabaseClient.from('forum_posts').select('*');
    if (!error && dbForum) {
      // Map database posts
      const dbPosts = dbForum.map(p => ({
        id: Number(p.id),
        title: p.title,
        content: p.content,
        author: p.author,
        authorRole: p.author_role,
        date: p.date,
        category: p.category,
        pinned: p.pinned,
        poll: p.poll,
        comments: p.comments || []
      }));

      // 1. Temukan postingan lokal yang dibuat offline (unsynced)
      const unsyncedPosts = localForumPosts.filter(localPost => localPost.unsynced === true);

      // 2. Sinkronkan postingan offline tersebut ke Supabase
      for (const post of unsyncedPosts) {
        try {
          const { error: insertError } = await supabaseClient.from('forum_posts').insert([{
            id: post.id,
            title: post.title,
            content: post.content,
            author: post.author,
            author_role: post.authorRole,
            date: post.date,
            category: post.category,
            pinned: post.pinned,
            comments: post.comments,
            ...(post.poll ? { poll: post.poll } : {})
          }]);
          if (!insertError) {
            console.log(`Successfully synced offline forum post: ${post.title}`);
            delete post.unsynced; // Hapus flag setelah sukses sinkron
            dbPosts.push(post);
          } else {
            console.error(`Failed to sync offline forum post: ${post.title}`, insertError);
            dbPosts.push(post); // Tetap simpan di lokal jika gagal
          }
        } catch (e) {
          console.error(`Exception syncing offline forum post: ${post.title}`, e);
          dbPosts.push(post); // Tetap simpan di lokal jika terjadi eksepsi
        }
      }

      // 3. Sinkronkan komentar offline untuk postingan yang sudah ada
      for (const dbPost of dbPosts) {
        const localPost = localForumPosts.find(lp => lp.id === dbPost.id);
        if (localPost && localPost.unsyncedComments === true) {
          try {
            const { error: updateError } = await supabaseClient
              .from('forum_posts')
              .update({ comments: localPost.comments })
              .eq('id', dbPost.id);
            if (!updateError) {
              console.log(`Successfully synced comments for post: ${dbPost.title}`);
              delete localPost.unsyncedComments; // Hapus flag setelah sukses
              dbPost.comments = localPost.comments;
            } else {
              console.error(`Failed to sync comments for post: ${dbPost.title}`, updateError);
              dbPost.comments = localPost.comments; // Pertahankan komentar lokal jika gagal
              dbPost.unsyncedComments = true;
            }
          } catch (e) {
            console.error(`Exception syncing comments for post: ${dbPost.title}`, e);
            dbPost.comments = localPost.comments;
            dbPost.unsyncedComments = true;
          }
        }
      }

      forumPosts = dbPosts;
    } else {
      if (error) console.error('Error loading forum posts from Supabase, loading from localStorage', error);
      forumPosts = localForumPosts;
    }
  } catch (e) {
    console.error('Exception loading forum posts from Supabase, loading from localStorage', e);
    forumPosts = localForumPosts;
  }

  saveToStorage();
}

// ===== FETCH LOGIC =====
async function loadComponent(url, elementId, retries = 2) {
    for (let i = 0; i <= retries; i++) {
        try {
            const response = await fetch(url + '?t=' + new Date().getTime());
            if (!response.ok) throw new Error('HTTP ' + response.status);
            const html = await response.text();
            console.log('Loaded ' + url + ', length: ' + html.length);
            const el = document.getElementById(elementId);
            if (el) el.innerHTML = html;
            return; // Success, exit the function
        } catch (error) {
            console.error(`Attempt ${i+1} gagal memuat ${url}:`, error);
            if (i === retries) return; // Give up after max retries
            await new Promise(r => setTimeout(r, 100)); // Wait 100ms before retry
        }
    }
}

// ===== EMAIL VERIFICATION HELPERS =====
async function checkEmailVerification() {
  try {
    const { data: { session }, error } = await supabaseClient.auth.getSession();
    if (session && session.user) {
      const email = session.user.email.toLowerCase();
      
      const m = members.find(x => x.email.toLowerCase() === email);
      if (m && m.verification === 'belum Valid') {
        const { error: updateErr } = await supabaseClient
          .from('members')
          .update({ verification: 'Valid' })
          .eq('email', m.email);
          
        if (!updateErr) {
          m.verification = 'Valid';
          saveToStorage();
          sessionStorage.setItem('jfuin_verified_name', m.nama);
        }
      }
      
      await supabaseClient.auth.signOut();
    }
  } catch (e) {
    console.error('Error during email verification check:', e);
  }
}

function showPendingVerificationAlert() {
  const verifiedName = sessionStorage.getItem('jfuin_verified_name');
  if (verifiedName) {
    const alertEl = document.getElementById('loginAlert');
    if (alertEl) {
      alertEl.innerHTML = `
        <div class="alert alert-success" style="border-left: 4px solid var(--success); background: #f0fdf4; color: #166534; padding: 12px 16px; border-radius: var(--radius); margin-bottom: 1rem; font-size: 13.5px; line-height: 1.5;">
          <strong style="display:block; margin-bottom: 2px;">🎉 Verifikasi Berhasil!</strong>
          Halo ${verifiedName}, email Anda berhasil diverifikasi. Status akun Anda sekarang <strong>Valid</strong>. Silakan masuk.
        </div>
      `;
      sessionStorage.removeItem('jfuin_verified_name');
    }
  }
}

function showHashErrorAlert() {
  const hash = window.location.hash;
  if (hash && hash.includes('error=')) {
    const params = new URLSearchParams(hash.substring(1));
    const errorMsg = params.get('error_description') || 'Tautan tidak valid atau kedaluwarsa.';
    const alertEl = document.getElementById('loginAlert');
    if (alertEl) {
      alertEl.innerHTML = `
        <div class="alert alert-danger" style="border-left: 4px solid var(--danger); background: #fef2f2; color: #991b1b; padding: 12px 16px; border-radius: var(--radius); margin-bottom: 1rem; font-size: 13.5px; line-height: 1.5;">
          <strong style="display:block; margin-bottom: 2px;">⚠️ Verifikasi Gagal</strong>
          Tautan verifikasi email Anda tidak valid, telah kedaluwarsa, atau sudah pernah diklik sebelumnya (Pesan: ${errorMsg}). Silakan daftar kembali atau hubungi administrator untuk mengaktifkan akun Anda secara manual.
        </div>
      `;
    }
    history.replaceState(null, null, ' '); // Clean URL hash without reload
  }
}

document.addEventListener('DOMContentLoaded', async () => {
    // One-time local cache cleanup to purge any old dummy data from localStorage
    if (!localStorage.getItem('jfuin_clean_v3')) {
        localStorage.removeItem('jfuin_members');
        localStorage.removeItem('jfuin_agendas');
        localStorage.removeItem('jfuin_announcements');
        localStorage.removeItem('jfuin_forum');
        localStorage.removeItem('jfuin_user'); // Force re-login with the new password
        localStorage.setItem('jfuin_clean_v3', 'true');
    }

    const isRecovery = window.location.hash.includes('type=recovery');

    await initData();
    
    // Check if user has verified their email via Gmail
    if (!isRecovery) {
        await checkEmailVerification();
    }

    const savedUser = localStorage.getItem('jfuin_user');
    if (savedUser && !isRecovery) {
        currentUser = JSON.parse(savedUser);
        enterApp();
    } else {
        await loadComponent('components/auth.html', 'root');
        if (isRecovery) {
            switchAuthTab('reset');
        } else {
            showPendingVerificationAlert();
            showHashErrorAlert();
        }
    }
});

// ===== AUTH FUNCTIONS =====
function switchAuthTab(tab) {
  const tabsContainer = document.getElementById('authTabs');
  const loginPanel = document.getElementById('loginPanel');
  const registerPanel = document.getElementById('registerPanel');
  const forgotPanel = document.getElementById('forgotPanel');
  const resetPanel = document.getElementById('resetPanel');

  document.querySelectorAll('.auth-tab').forEach((t,i) => {
    t.classList.toggle('active', (tab==='login'&&i===0)||(tab==='register'&&i===1));
  });

  if (loginPanel) loginPanel.style.display = tab === 'login' ? '' : 'none';
  if (registerPanel) registerPanel.style.display = tab === 'register' ? '' : 'none';
  if (forgotPanel) forgotPanel.style.display = tab === 'forgot' ? '' : 'none';
  if (resetPanel) resetPanel.style.display = tab === 'reset' ? '' : 'none';

  if (tabsContainer) {
    tabsContainer.style.display = (tab === 'login' || tab === 'register') ? '' : 'none';
  }
}

async function doSendForgotPasswordEmail() {
  const email = document.getElementById('forgotEmail').value.trim();
  const alertEl = document.getElementById('forgotAlert');
  if (!email) {
    alertEl.innerHTML = '<div class="alert alert-danger">Mohon masukkan email Anda.</div>';
    return;
  }

  try {
    const { error } = await supabaseClient.auth.resetPasswordForEmail(email, {
      redirectTo: window.location.origin
    });
    if (error) throw error;
    alertEl.innerHTML = '<div class="alert alert-success">Link reset password telah dikirim ke email Anda. Silakan periksa inbox Gmail Anda.</div>';
  } catch (e) {
    console.error('Failed to send reset password email:', e);
    alertEl.innerHTML = `<div class="alert alert-danger">Gagal mengirim email reset: ${e.message || e}</div>`;
  }
}

async function doResetPassword() {
  const newPassword = document.getElementById('resetPass').value;
  const alertEl = document.getElementById('resetAlert');
  if (!newPassword || newPassword.length < 6) {
    alertEl.innerHTML = '<div class="alert alert-danger">Kata sandi baru minimal 6 karakter.</div>';
    return;
  }

  try {
    // 1. Dapatkan sesi pemulihan dari Supabase Auth
    const { data: { session }, error: sessionError } = await supabaseClient.auth.getSession();
    if (sessionError) throw sessionError;
    if (!session || !session.user) {
      throw new Error('Sesi pemulihan tidak ditemukan atau telah kedaluwarsa. Silakan ajukan ulang link reset.');
    }

    const email = session.user.email.toLowerCase();

    // 2. Perbarui kata sandi di Supabase Auth
    const { error: authError } = await supabaseClient.auth.updateUser({
      password: newPassword
    });
    if (authError) throw authError;

    // 3. Hash kata sandi baru untuk disimpan di tabel database 'members'
    const hashedPass = await hashPassword(newPassword);
    
    // Perbarui data kata sandi di tabel database 'members'
    const { error: dbError } = await supabaseClient
      .from('members')
      .update({ password: hashedPass })
      .eq('email', email);
    if (dbError) throw dbError;

    // 4. Perbarui data lokal di cache jika ada
    const localMember = members.find(m => m.email.toLowerCase() === email);
    if (localMember) {
      localMember.password = hashedPass;
      saveToStorage();
    }

    // Keluar dari sesi
    await supabaseClient.auth.signOut();

    // Tampilkan notifikasi sukses di halaman masuk
    alertEl.innerHTML = '<div class="alert alert-success">Kata sandi berhasil diubah! Mengarahkan ke halaman login...</div>';
    setTimeout(async () => {
      // Hapus hash pemulihan dari URL agar tidak memicu deteksi pemulihan kembali
      history.replaceState(null, null, ' ');
      // Muat ulang halaman login
      await loadComponent('components/auth.html', 'root');
      const loginAlert = document.getElementById('loginAlert');
      if (loginAlert) {
        loginAlert.innerHTML = '<div class="alert alert-success">Kata sandi Anda berhasil diatur ulang. Silakan masuk dengan kata sandi baru Anda.</div>';
      }
    }, 2500);

  } catch (e) {
    console.error('Failed to reset password:', e);
    alertEl.innerHTML = `<div class="alert alert-danger">Gagal mereset kata sandi: ${e.message || e}</div>`;
  }
}

async function doLogin() {
  let loginInput = document.getElementById('loginEmail').value.trim();
  const pass = document.getElementById('loginPass').value;
  const alertEl = document.getElementById('loginAlert');
  if (loginInput) loginInput = loginInput.toLowerCase();

  if ((loginInput === ACCOUNTS.admin.email || loginInput === 'admin') && pass === ACCOUNTS.admin.pass) {
    currentUser = { name:'Administrator', role:'admin', initials:'AD', divisi:['Root'] };
    localStorage.setItem('jfuin_user', JSON.stringify(currentUser));
    enterApp();
    return;
  }

  try {
    const hashedPass = await hashPassword(pass);
    const { data: matchedUsers, error } = await supabaseClient
      .from('members')
      .select('*')
      .or(`email.eq.${loginInput},username.eq.${loginInput},id.eq.${loginInput}`)
      .eq('password', hashedPass);

    if (!error && matchedUsers && matchedUsers.length > 0) {
      const m = matchedUsers[0];
      const mVerification = m.verification || (m.status === 'Valid' ? 'Valid' : 'belum Valid');
      const mStatus = (m.status === 'Valid' || m.status === 'belum Valid' || !m.status) ? 'Aktif' : m.status;

      if (mVerification === 'belum Valid') {
        alertEl.innerHTML = '<div class="alert alert-danger">Akun Anda belum Valid. Silakan verifikasi email Anda melalui Gmail terlebih dahulu.</div>';
        return;
      }
      if (mStatus === 'Nonaktif') {
        alertEl.innerHTML = '<div class="alert alert-danger">Akun Anda telah dinonaktifkan oleh administrator.</div>';
        return;
      }
      if (m.role === 'admin') {
        currentUser = { name: m.nama, role:'admin', initials: m.nama.charAt(0), id: m.id, divisi: m.divisi };
      } else {
        currentUser = { name: m.nama, role:'member', initials: m.nama.charAt(0), id: m.id };
      }
      localStorage.setItem('jfuin_user', JSON.stringify(currentUser));
      enterApp();
    } else {
      alertEl.innerHTML = '<div class="alert alert-danger">Akun tidak ditemukan atau kata sandi salah.</div>';
    }
  } catch (e) {
    console.error('Login database check failed, fallback to local', e);
    const hashedPass = await hashPassword(pass);
    const m = members.find(m => 
      (m.email.toLowerCase() === loginInput || 
       (m.username && m.username.toLowerCase() === loginInput) || 
       m.id.toLowerCase() === loginInput) && 
      m.password === hashedPass
    );
    if (m) {
      const mVerification = m.verification || (m.status === 'Valid' ? 'Valid' : 'belum Valid');
      const mStatus = (m.status === 'Valid' || m.status === 'belum Valid' || !m.status) ? 'Aktif' : m.status;

      if (mVerification === 'belum Valid') {
        alertEl.innerHTML = '<div class="alert alert-danger">Akun Anda belum Valid. Silakan verifikasi email Anda melalui Gmail terlebih dahulu.</div>';
        return;
      }
      if (mStatus === 'Nonaktif') {
        alertEl.innerHTML = '<div class="alert alert-danger">Akun Anda telah dinonaktifkan oleh administrator.</div>';
        return;
      }
      if (m.role === 'admin') {
        currentUser = { name: m.nama, role:'admin', initials: m.nama.charAt(0), id: m.id, divisi: m.divisi };
      } else {
        currentUser = { name: m.nama, role:'member', initials: m.nama.charAt(0), id: m.id };
      }
      localStorage.setItem('jfuin_user', JSON.stringify(currentUser));
      enterApp();
    } else {
      alertEl.innerHTML = '<div class="alert alert-danger">Akun tidak ditemukan atau kata sandi salah.</div>';
    }
  }
}

async function doRegister() {
  const nama = document.getElementById('regNama').value.trim();
  const username = document.getElementById('regUsername').value.trim().toLowerCase();
  const email = document.getElementById('regEmail').value.trim();
  const password = document.getElementById('regPass').value;
  const jurusan = document.getElementById('regJurusan').value.trim();
  const angkatan = document.getElementById('regAngkatan').value.trim();
  const asal = document.getElementById('regAsal').value;
  const asal_lainnya = document.getElementById('regAsalLainnya').value.trim();
  const waifu = document.getElementById('regWaifu').value.trim();
  const alertEl = document.getElementById('regAlert');

  if (!nama||!username||!email||!password||!jurusan||!angkatan) {
    alertEl.innerHTML = '<div class="alert alert-danger">Mohon lengkapi semua field yang wajib diisi.</div>';
    return;
  }
  const usernameRegex = /^[a-zA-Z0-9_]{3,20}$/;
  if (!usernameRegex.test(username)) {
    alertEl.innerHTML = '<div class="alert alert-danger">Username hanya boleh mengandung huruf, angka, dan underscore, serta berukuran 3-20 karakter.</div>';
    return;
  }
  if (asal === 'Lainnya' && !asal_lainnya) {
    alertEl.innerHTML = '<div class="alert alert-danger">Mohon sebutkan asal lainnya.</div>';
    return;
  }

  try {
    const { data: existing, error } = await supabaseClient
      .from('members')
      .select('email, username')
      .or(`email.eq.${email},username.eq.${username}`);
    if (!error && existing && existing.length > 0) {
      const foundEmail = existing.some(x => x.email.toLowerCase() === email.toLowerCase());
      const foundUsername = existing.some(x => x.username && x.username.toLowerCase() === username);
      if (foundEmail) {
        alertEl.innerHTML = '<div class="alert alert-danger">Email ini sudah terdaftar.</div>';
        return;
      }
      if (foundUsername) {
        alertEl.innerHTML = '<div class="alert alert-danger">Username ini sudah digunakan.</div>';
        return;
      }
    }
  } catch (e) {
    console.error('Registration validation failed, using local fallback check', e);
    if (members.find(m=>m.email.toLowerCase()===email.toLowerCase())) {
      alertEl.innerHTML = '<div class="alert alert-danger">Email ini sudah terdaftar.</div>';
      return;
    }
    if (members.find(m=>m.username && m.username.toLowerCase()===username)) {
      alertEl.innerHTML = '<div class="alert alert-danger">Username ini sudah digunakan.</div>';
      return;
    }
  }

  const hashedPass = await hashPassword(password);
  const newId = generateNextMemberId();
  const newMember = {
    id: newId,
    nama, username, email, password: hashedPass,
    jurusan, angkatan, asal, asal_lainnya, waifu_husbu: waifu,
    role: 'member', divisi: [],
    status: 'Aktif',
    verification: 'belum Valid',
    titles: [],
    facebook: '',
    instagram: '',
    discord: ''
  };

  try {
    const { error } = await supabaseClient.from('members').insert([newMember]);
    if (error) throw error;
    members.push(newMember);
    
    try {
      await supabaseClient.auth.signUp({
        email: email,
        password: password,
        options: {
          redirectTo: window.location.origin
        }
      });
    } catch (authError) {
      console.error('Failed to trigger Gmail verification:', authError);
    }
  } catch (e) {
    console.error('Failed to register member in Supabase, using local fallback', e);
    members.push(newMember);
    saveToStorage();
  }

  alertEl.innerHTML = '<div class="alert alert-success" style="border-left: 4px solid var(--success); line-height: 1.5;">✅ Pendaftaran berhasil! ID Anggota Anda: <strong>' + newId + '</strong>.<br>Status: <strong>belum Valid</strong>. Silakan periksa inbox Gmail Anda untuk memverifikasi akun Anda.</div>';
  setTimeout(()=>switchAuthTab('login'), 5000);
}

async function enterApp() {
  document.getElementById('root').innerHTML = `
<div id="app" style="display:block;">
  <div class="app-shell">
    <div class="sidebar-overlay" onclick="toggleSidebar()"></div>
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
  await loadComponent('components/modals.html', 'modals-container');

  const sName = document.getElementById('sidebarName');
  if (sName) sName.textContent = currentUser.name;
  const sRole = document.getElementById('sidebarRole');
  if (sRole) sRole.textContent = currentUser.role === 'admin' ? 'Administrator' : 'Anggota';
  const sAvatar = document.getElementById('sidebarAvatar');
  if (sAvatar) sAvatar.textContent = currentUser.initials;

  // Hide admin-only nav for members
  if (currentUser.role !== 'admin') {
    const nAdmin = document.getElementById('adminNavSection');
    if (nAdmin) nAdmin.style.display = 'none';
    const nDaftar = document.getElementById('navPendaftaran');
    if (nDaftar) nDaftar.style.display = 'none';
    const nLap = document.getElementById('navLaporan');
    if (nLap) nLap.style.display = 'none';
  }

  const activeNav = document.querySelector('.nav-item.active') || document.querySelector('.sidebar-nav .nav-item');
  await goPage('dashboard', activeNav);
}

function doLogout() {
  currentUser = null;
  localStorage.removeItem('jfuin_user');
  loadComponent('components/auth.html', 'root');
}

// ===== NAVIGATION =====
async function goPage(page, el) {
  document.querySelectorAll('.nav-item').forEach(n=>n.classList.remove('active'));
  if (el) {
    el.classList.add('active');
  } else {
    const navId = 'nav' + page.charAt(0).toUpperCase() + page.slice(1);
    const navEl = document.getElementById(navId);
    if (navEl) navEl.classList.add('active');
  }
  
  const contentEl = document.getElementById('page-content');
  if (contentEl) {
    contentEl.style.display = 'block';
    contentEl.style.opacity = '1';
    contentEl.innerHTML = '<div style="padding:2rem;text-align:center;">Memuat halaman...</div>';
  }
  
  await loadComponent('pages/' + page + '.html', 'page-content');
  
  const titles = {
    beranda: 'Beranda Organisasi',
    dashboard: 'Dasbor',
    forum: 'Forum Diskusi',
    info: 'Informasi Organisasi',
    agenda: 'Agenda & Kegiatan',
    anggota: 'Data Anggota',
    pendaftaran: 'Pendaftaran Anggota Baru',
    laporan: 'Laporan Data Anggota',
    profil: 'Profil Saya'
  };
  const titleEl = document.getElementById('pageTitle');
  if (titleEl) titleEl.textContent = titles[page] || page;

  const actions = document.getElementById('topbarActions');
  if (actions) {
    let actionHtml = '<button class="btn btn-outline btn-sm" onclick="doLogout()">🚪 Keluar</button>';
    if (page==='agenda' && currentUser?.role==='admin') {
      actionHtml = '<button class="btn btn-accent btn-sm" style="margin-right:10px;" onclick="openAgendaModal()">+ Tambah Agenda</button>' + actionHtml;
    }
    if (page==='info' && currentUser?.role==='admin') {
      actionHtml = '<button class="btn btn-accent btn-sm" style="margin-right:10px;" onclick="openAnnouncementModal()">+ Tambah Pengumuman</button>' + actionHtml;
    }
    actions.innerHTML = actionHtml;
  }
  
  if (page==='agenda') setTimeout(renderAgendaList, 50);
  if (page==='anggota') setTimeout(renderMemberTable, 50);
  if (page==='laporan') setTimeout(renderLaporan, 50);
  if (page==='dashboard') setTimeout(renderDashboard, 50);
  if (page==='profil') setTimeout(renderProfil, 50);
  if (page==='beranda') setTimeout(renderBeranda, 50);
  if (page==='forum') setTimeout(renderForum, 50);
  if (page==='info') setTimeout(renderInfoPage, 50);

  // Close sidebar on mobile after navigation
  const sidebar = document.querySelector('.sidebar');
  const overlay = document.querySelector('.sidebar-overlay');
  if (sidebar?.classList.contains('open')) {
    sidebar.classList.remove('open');
    overlay?.classList.remove('active');
  }
}

function toggleSidebar() {
  const sidebar = document.querySelector('.sidebar');
  const overlay = document.querySelector('.sidebar-overlay');
  if (sidebar && overlay) {
    sidebar.classList.toggle('open');
    overlay.classList.toggle('active');
  }
}

// ===== DASHBOARD =====
function renderDashboard() {
  const total = members.length;
  const aktif = members.filter(m=>m.status==='Aktif').length;
  const nonaktif = members.filter(m=>m.status==='Nonaktif').length;
  const upcoming = agendas.length;

  document.getElementById('statTotal').textContent = total;
  document.getElementById('statAktif').textContent = aktif;
  document.getElementById('statNonaktif').textContent = nonaktif;
  document.getElementById('statAgenda').textContent = upcoming;

  // Recent members
  const rec = [...members].reverse().slice(0,5);
  document.getElementById('dashRecentMembers').innerHTML = rec.map(m=>`
    <div style="display:flex; align-items:center; gap:10px; padding:8px 0; border-bottom:1px solid var(--border);">
      <div class="m-avatar">${m.nama ? m.nama.charAt(0) : 'A'}</div>
      <div style="flex:1;">
        <div style="font-weight:500; font-size:14px; display:flex; align-items:center; flex-wrap:wrap; gap:4px;">
          ${m.nama}
          ${m.titles && m.titles.length > 0 ? m.titles.map(t => `<span class="badge badge-accent" style="font-size:9px; padding:1px 4px; line-height:1; font-weight:600; border-radius:4px;">${t}</span>`).join('') : ''}
        </div>
        <div style="font-size:12px; color:var(--text3);">${m.role === 'admin' ? m.divisi.join(', ') : 'Anggota'} · ${m.id} · @${m.username || '-'}</div>
      </div>
      <div style="display:flex; flex-direction:column; gap:4px; align-items:flex-end;">
        <span class="badge ${m.status==='Aktif'?'badge-success':'badge-danger'}" style="font-size:9px; padding:2px 4px; line-height:1; font-weight:600; border-radius:4px;">${m.status}</span>
        <span class="badge ${m.verification==='Valid'?'badge-success':'badge-warning'}" style="font-size:9px; padding:2px 4px; line-height:1; font-weight:600; border-radius:4px;">${m.verification === 'Valid' ? 'Valid' : 'belum Valid'}</span>
      </div>
    </div>
  `).join('');

  // Agenda
  const ag = agendas.slice(0,3);
  document.getElementById('dashAgendaList').innerHTML = ag.map(a=>`
    <div style="display:flex; align-items:center; gap:10px; padding:8px 0; border-bottom:1px solid var(--border);">
      <div style="background:var(--primary); color:var(--accent); border-radius:8px; padding:6px 10px; text-align:center; flex-shrink:0; min-width:46px;">
        <div style="font-size:16px; font-weight:700; line-height:1;">${a.date.split('-')[2]}</div>
        <div style="font-size:10px; text-transform:uppercase; letter-spacing:.1em;">${['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Ags','Sep','Okt','Nov','Des'][parseInt(a.date.split('-')[1])-1]}</div>
      </div>
      <div>
        <div style="font-weight:500; font-size:14px;">${a.title}</div>
        <div style="font-size:12px; color:var(--text3);">⏰ ${a.time} · ${a.lokasi}</div>
      </div>
    </div>
  `).join('');
}

// ===== AGENDA =====
function renderAgendaList() {
  const filtered = agendaFilter==='semua' ? agendas : agendas.filter(a=>a.kategori===agendaFilter);
  const mons = ['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Ags','Sep','Okt','Nov','Des'];
  const katColor = { rapat:'badge-info', pelatihan:'badge-accent', event:'badge-success', sosial:'badge-warning' };
  const katLabel = { rapat:'Rapat', pelatihan:'Pelatihan', event:'Event', sosial:'Kegiatan Sosial' };

  document.getElementById('agendaList').innerHTML = filtered.map(a=>`
    <div class="agenda-item">
      <div class="agenda-date">
        <div class="agenda-day">${a.date.split('-')[2]}</div>
        <div class="agenda-mon">${mons[parseInt(a.date.split('-')[1])-1]}</div>
      </div>
      <div class="agenda-body">
        <div class="agenda-title">${a.title}</div>
        <div class="agenda-meta">
          <span>⏰ ${a.time} WIB</span>
          <span>📍 ${a.lokasi}</span>
        </div>
        <div style="font-size:13px; color:var(--text2); margin-top:6px;">${a.desc}</div>
      </div>
      <div style="flex-shrink:0;">
        <span class="badge ${katColor[a.kategori]||'badge-gray'}">${katLabel[a.kategori]||a.kategori}</span>
        ${currentUser?.role==='admin' ? `<br><button class="btn btn-outline btn-sm" style="margin-top:8px;" onclick="deleteAgenda(${a.id})">Hapus</button>` : ''}
      </div>
    </div>
  `).join('') || '<div class="empty-state"><div class="icon">📅</div><div>Tidak ada agenda ditemukan.</div></div>';
}

function filterAgenda(kat, el) {
  document.querySelectorAll('#agendaFilter .pill').forEach(p=>p.classList.remove('active'));
  el.classList.add('active');
  agendaFilter = kat;
  renderAgendaList();
}

function openAgendaModal() { document.getElementById('agendaModal').classList.add('open'); }
function closeAgendaModal() { document.getElementById('agendaModal').classList.remove('open'); }

async function saveAgenda() {
  const title = document.getElementById('agTitle').value.trim();
  const date = document.getElementById('agDate').value;
  const time = document.getElementById('agTime').value;
  const kat = document.getElementById('agKat').value;
  const loc = document.getElementById('agLoc').value.trim();
  const desc = document.getElementById('agDesc').value.trim();
  if (!title||!date) { alert('Judul dan tanggal wajib diisi.'); return; }
  
  const id = Date.now();
  const newAgenda = { id, title, date, time, kategori:kat, lokasi:loc||'-', desc };
  
  try {
    const { error } = await supabaseClient.from('agenda').insert([{
      id,
      title,
      date,
      time,
      kategori: kat,
      lokasi: loc||'-',
      desc_text: desc
    }]);
    if (error) throw error;
  } catch (e) {
    console.error('Failed to save agenda to Supabase, using local state', e);
  }

  agendas.push(newAgenda);
  saveToStorage();
  closeAgendaModal();
  renderAgendaList();
  renderDashboard();
}

async function deleteAgenda(id) {
  if (!confirm('Hapus agenda ini?')) return;
  agendas = agendas.filter(a=>a.id!==id);
  
  try {
    const { error } = await supabaseClient
      .from('agenda')
      .delete()
      .eq('id', id);
    if (error) throw error;
  } catch (e) {
    console.error('Failed to delete agenda from Supabase, using local state', e);
  }
  
  saveToStorage();
  renderAgendaList();
  renderDashboard();
}

// ===== MEMBER TABLE =====
function renderMemberTable() {
  const q = (document.getElementById('memberSearch')?.value||'').toLowerCase();
  const statusFilter = document.getElementById('memberFilterStatus')?.value||'';
  const verifFilter = document.getElementById('memberFilterVerification')?.value||'';

  const filtered = members.filter(m=>{
    const match = !q || (m.nama+(m.username||'')+m.email+m.id+(m.divisi?m.divisi.join(','):'')).toLowerCase().includes(q);
    const st = !statusFilter || m.status===statusFilter;
    const vf = !verifFilter || m.verification===verifFilter;
    return match && st && vf;
  });

  const tbody = document.getElementById('memberTableBody');
  if (!tbody) return;
  tbody.innerHTML = filtered.map(m=>`
    <tr>
      <td>
        <div class="member-info">
          <div class="m-avatar">${m.nama.charAt(0)}</div>
          <div>
            <div class="m-name" style="display:flex; align-items:center; flex-wrap:wrap; gap:4px;">
              ${m.nama}
              ${m.titles && m.titles.length > 0 ? m.titles.map(t => `<span class="badge badge-accent" style="font-size:10px; padding:2px 6px; line-height:1; font-weight:600; display:inline-block; border-radius:4px;">${t}</span>`).join('') : ''}
            </div>
            <div class="m-id">${m.id} · @${m.username || '-'} · ${m.email}</div>
          </div>
        </div>
      </td>
      <td>${m.role === 'admin' ? m.divisi.join(', ') : '-'}</td>
      <td>${m.jurusan} (${m.angkatan})</td>
      <td>${m.asal === 'Lainnya' ? m.asal_lainnya : m.asal}</td>
      <td>
        <div style="display:flex; flex-direction:column; gap:4px; align-items:flex-start;">
          <span class="badge ${m.status==='Aktif'?'badge-success':'badge-danger'}" style="font-size:10px; width:fit-content; padding:2px 6px; border-radius:4px; line-height:1; font-weight:600;">Keanggotaan: ${m.status}</span>
          <span class="badge ${m.verification==='Valid'?'badge-success':'badge-warning'}" style="font-size:10px; width:fit-content; padding:2px 6px; border-radius:4px; line-height:1; font-weight:600;">Verifikasi: ${m.verification}</span>
        </div>
      </td>
      <td>
        <div style="display:flex; gap:6px;">
          <button class="btn btn-outline btn-sm" onclick="viewMember('${m.id}')">Detail</button>
          ${currentUser?.role==='admin' ? `<button class="btn btn-sm" style="background:${(m.status==='Aktif')?'var(--danger-bg)':'var(--success-bg)'}; color:${(m.status==='Aktif')?'var(--danger)':'var(--success)'};" onclick="toggleStatus('${m.id}')">${(m.status==='Aktif')?'Nonaktifkan':'Aktifkan'}</button>` : ''}
          ${currentUser?.role==='admin' ? `<button class="btn btn-danger btn-sm" onclick="deleteMember('${m.id}')">Hapus</button>` : ''}
        </div>
      </td>
    </tr>
  `).join('') || '<tr><td colspan="6" style="text-align:center; padding:2rem; color:var(--text3);">Tidak ada anggota ditemukan.</td></tr>';
}

async function toggleStatus(id) {
  const m = members.find(m=>m.id===id);
  if (!m) return;
  const oldStatus = m.status;
  const newStatus = (oldStatus==='Aktif') ? 'Nonaktif' : 'Aktif';
  m.status = newStatus;
  
  try {
    const { error } = await supabaseClient
      .from('members')
      .update({ status: newStatus })
      .eq('id', id);
    if (error) throw error;
  } catch (e) {
    console.error('Failed to update status in Supabase, using local state', e);
  }
  
  saveToStorage();
  renderMemberTable();
  renderDashboard();
  renderLaporan();
}

async function deleteMember(id) {
  if (!confirm('Yakin ingin menghapus anggota ini?')) return;
  members = members.filter(m=>m.id!==id);
  
  try {
    const { error } = await supabaseClient
      .from('members')
      .delete()
      .eq('id', id);
    if (error) throw error;
  } catch (e) {
    console.error('Failed to delete member from Supabase, using local state', e);
  }
  
  saveToStorage();
  renderMemberTable();
  renderDashboard();
  renderLaporan();
}

function viewMember(id) {
  const m = members.find(m=>m.id===id);
  if (!m) return;
  document.getElementById('modalContent').innerHTML = `
    <div style="display:flex; align-items:center; gap:16px; margin-bottom:1.5rem;">
      <div style="width:56px;height:56px;border-radius:50%;background:#dbeafe;color:#1a4e8a;font-size:18px;font-weight:700;display:flex;align-items:center;justify-content:center;">${m.nama.charAt(0)}</div>
      <div>
        <h2 style="font-family:'Playfair Display',serif; font-size:1.3rem; margin-bottom:2px; display:flex; align-items:center; flex-wrap:wrap; gap:6px;">
          ${m.nama}
          ${m.titles && m.titles.length > 0 ? m.titles.map(t => `<span class="badge badge-accent" style="font-size:10px; padding:2px 6px; line-height:1; font-weight:600; border-radius:4px;">${t}</span>`).join('') : ''}
        </h2>
        <div style="color:var(--text2); font-size:13px; display:flex; align-items:center; flex-wrap:wrap; gap:6px; margin-top:4px;">
          <span>${m.id}</span>
          <span>·</span>
          <span class="badge ${m.status==='Aktif'?'badge-success':'badge-danger'}" style="font-size:10px; font-weight:600; padding:2px 6px; border-radius:4px;">Keanggotaan: ${m.status}</span>
          <span class="badge ${m.verification==='Valid'?'badge-success':'badge-warning'}" style="font-size:10px; font-weight:600; padding:2px 6px; border-radius:4px;">Verifikasi: ${m.verification}</span>
        </div>
      </div>
    </div>
    <div style="display:grid; grid-template-columns:1fr 1fr; gap:12px; font-size:14px;">
      ${infoRow('👤 Username', m.username ? '@' + m.username : '-')}
      ${infoRow('📧 Email', m.email)}
      ${infoRow('🎓 Jurusan', m.jurusan)}
      ${infoRow('📅 Angkatan', m.angkatan)}
      ${infoRow('🏫 Asal', m.asal === 'Lainnya' ? m.asal_lainnya : m.asal)}
      ${infoRow('💕 Waifu/Husbu', m.waifu_husbu || '-')}
      ${infoRow('🔑 Role', m.role === 'admin' ? 'Administrator' : 'Anggota Biasa')}
      ${infoRow('🏢 Divisi Admin', m.role === 'admin' ? (m.divisi.length > 0 ? m.divisi.join(', ') : 'Belum Ada') : '-')}
      ${infoRow('👑 Title Resmi', m.titles && m.titles.length > 0 ? m.titles.join(', ') : '-')}
    </div>
    
    <div style="margin-top:1.25rem; border-top:1.5px solid var(--border); padding-top:1rem;">
      <div style="font-weight:600; font-size:13px; color:var(--text2); margin-bottom:10px; display:flex; align-items:center; gap:6px;">
        <span>🌐</span> Sosial Media Anggota
      </div>
      <div style="display:flex; flex-direction:column; gap:8px; font-size:13.5px;">
        <div>
          <span style="font-weight:500; color:var(--text3); width:100px; display:inline-block;">🔵 Facebook:</span>
          ${m.facebook ? `<a href="${m.facebook.startsWith('http') ? m.facebook : 'https://facebook.com/' + m.facebook}" target="_blank" style="color:#1877f2; font-weight:600; text-decoration:none;">${m.facebook} ↗</a>` : '<span style="color:var(--text3); font-style:italic;">Belum diisi</span>'}
        </div>
        <div>
          <span style="font-weight:500; color:var(--text3); width:100px; display:inline-block;">📸 Instagram:</span>
          ${m.instagram ? `<a href="https://instagram.com/${m.instagram.replace('@','')}" target="_blank" style="color:#e1306c; font-weight:600; text-decoration:none;">${m.instagram.startsWith('@') ? m.instagram : '@' + m.instagram} ↗</a>` : '<span style="color:var(--text3); font-style:italic;">Belum diisi</span>'}
        </div>
        <div>
          <span style="font-weight:500; color:var(--text3); width:100px; display:inline-block;">👾 Discord:</span>
          ${m.discord ? `<strong style="color:#5865f2;">${m.discord}</strong>` : '<span style="color:var(--text3); font-style:italic;">Belum diisi</span>'}
        </div>
      </div>
    </div>
 
    ${currentUser?.role==='admin' ? `
    <div style="margin-top:1.5rem; border-top:1px dashed var(--border); padding-top:1rem;">
      <div style="display:flex; flex-direction:column; gap:12px; margin-bottom:12px;">
        <div style="display:flex; align-items:center; gap:10px; flex-wrap:wrap;">
          <label style="font-weight:600; font-size:13px; color:var(--text2); display:inline-block; min-width:130px;">Status Keanggotaan:</label>
          <select id="changeStatusSelect" class="form-control" style="width:160px; height:34px; padding:4px 8px; font-size:13px;" onchange="updateMemberStatus('${m.id}', 'status', this.value)">
            <option value="Aktif" ${m.status==='Aktif'?'selected':''}>Aktif</option>
            <option value="Nonaktif" ${m.status==='Nonaktif'?'selected':''}>Nonaktif</option>
          </select>
        </div>
        <div style="display:flex; align-items:center; gap:10px; flex-wrap:wrap;">
          <label style="font-weight:600; font-size:13px; color:var(--text2); display:inline-block; min-width:130px;">Status Verifikasi:</label>
          <select id="changeVerificationSelect" class="form-control" style="width:160px; height:34px; padding:4px 8px; font-size:13px;" onchange="updateMemberStatus('${m.id}', 'verification', this.value)">
            <option value="belum Valid" ${m.verification==='belum Valid'?'selected':''}>belum Valid</option>
            <option value="Valid" ${m.verification==='Valid'?'selected':''}>Valid</option>
          </select>
        </div>
      </div>
      <div style="display:flex; gap:8px; flex-wrap:wrap;">
        ${currentUser?.divisi?.includes('Root') ? 
          (m.role==='member' ? 
            `<button class="btn btn-accent btn-sm" onclick="jadikanAdmin('${m.id}')">Angkat Jadi Admin</button>` : 
            `<button class="btn btn-warning btn-sm" onclick="turunkanKeAnggota('${m.id}')">📉 Turunkan ke Anggota</button>`
          ) : ''
        }
        ${currentUser?.divisi?.includes('Root') ? `<button class="btn btn-outline btn-sm" onclick="kelolaTitle('${m.id}')">👑 Kelola Title</button>` : ''}
        ${currentUser?.divisi?.includes('Root') && m.titles && m.titles.length > 0 ? `<button class="btn btn-danger btn-sm" onclick="hapusTitle('${m.id}')">🗑️ Hapus Title</button>` : ''}
      </div>
    </div>` : ''}
  `;
  document.getElementById('memberModal').classList.add('open');
}
 
function infoRow(label, val) {
  return `<div style="padding:8px 12px; background:var(--surface2); border-radius:8px;"><div style="font-size:11px;color:var(--text3);margin-bottom:2px;">${label}</div><div style="font-weight:500;">${val}</div></div>`;
}
 
function closeModal() { document.getElementById('memberModal').classList.remove('open'); }
 
async function updateMemberStatus(id, column, newValue) {
  const m = members.find(m=>m.id===id);
  if (!m) return;
  m[column] = newValue;
  
  try {
    const updateData = {};
    updateData[column] = newValue;
    const { error } = await supabaseClient
      .from('members')
      .update(updateData)
      .eq('id', id);
    if (error) throw error;
  } catch (e) {
    console.error(`Failed to update ${column} in Supabase, using local state`, e);
  }
  
  saveToStorage();
  
  // Re-render views
  renderMemberTable();
  renderDashboard();
  renderLaporan();
  
  // Refresh modal content in place
  viewMember(id);
  
  alert(`Status ${column === 'status' ? 'Keanggotaan' : 'Verifikasi'} berhasil diubah menjadi: ${newValue}`);
}

// ===== PENDAFTARAN =====
// ===== PENDAFTARAN =====
async function daftarAnggota() {
  const nama = document.getElementById('pNama').value.trim();
  const username = document.getElementById('pUsername').value.trim().toLowerCase();
  let email = document.getElementById('pEmail').value.trim();
  const password = document.getElementById('pPassword').value;
  const jurusan = document.getElementById('pJurusan').value.trim();
  const angkatan = document.getElementById('pAngkatan').value.trim();
  const asal = document.getElementById('pAsal').value;
  const asal_lainnya = document.getElementById('pAsalLainnya').value.trim();
  const waifu = document.getElementById('pWaifu').value.trim();
  const alertEl = document.getElementById('pendaftaranAlert');
  if (email) email = email.toLowerCase();

  if (!nama||!username||!email||!password||!jurusan||!angkatan) {
    alertEl.innerHTML = '<div class="alert alert-danger">Mohon lengkapi semua field yang wajib diisi (*).</div>';
    return;
  }
  const usernameRegex = /^[a-zA-Z0-9_]{3,20}$/;
  if (!usernameRegex.test(username)) {
    alertEl.innerHTML = '<div class="alert alert-danger">Username hanya boleh mengandung huruf, angka, dan underscore, serta berukuran 3-20 karakter.</div>';
    return;
  }
  if (asal === 'Lainnya' && !asal_lainnya) {
    alertEl.innerHTML = '<div class="alert alert-danger">Mohon sebutkan asal lainnya.</div>';
    return;
  }
  
  try {
    const { data: existing, error } = await supabaseClient
      .from('members')
      .select('email, username')
      .or(`email.eq.${email},username.eq.${username}`);
    if (!error && existing && existing.length > 0) {
      const foundEmail = existing.some(x => x.email.toLowerCase() === email.toLowerCase());
      const foundUsername = existing.some(x => x.username && x.username.toLowerCase() === username);
      if (foundEmail) {
        alertEl.innerHTML = '<div class="alert alert-danger">Email ini sudah terdaftar dalam sistem.</div>';
        return;
      }
      if (foundUsername) {
        alertEl.innerHTML = '<div class="alert alert-danger">Username ini sudah digunakan.</div>';
        return;
      }
    }
  } catch (e) {
    console.error('Failed to check existing email/username in Supabase, using local state', e);
    if (members.find(m=>m.email===email)) {
      alertEl.innerHTML = '<div class="alert alert-danger">Email ini sudah terdaftar dalam sistem.</div>';
      return;
    }
    if (members.find(m=>m.username && m.username.toLowerCase()===username)) {
      alertEl.innerHTML = '<div class="alert alert-danger">Username ini sudah digunakan.</div>';
      return;
    }
  }

  const hashedPass = await hashPassword(password);
  const newId = generateNextMemberId();
  const newMember = {
    id: newId,
    nama, username, email, password: hashedPass,
    jurusan, angkatan, asal, asal_lainnya, waifu_husbu: waifu,
    role: 'member', divisi: [],
    status: 'Aktif',
    verification: 'belum Valid',
    titles: [],
    facebook: '',
    instagram: '',
    discord: ''
  };

  try {
    const { error } = await supabaseClient.from('members').insert([newMember]);
    if (error) throw error;

    try {
      await supabaseClient.auth.signUp({
        email: email,
        password: password,
        options: {
          redirectTo: window.location.origin
        }
      });
    } catch (authError) {
      console.error('Failed to trigger Gmail verification:', authError);
    }
  } catch (e) {
    console.error('Failed to register member in Supabase, using local fallback', e);
  }

  members.push(newMember);
  saveToStorage();

  alertEl.innerHTML = `<div class="alert alert-success" style="border-left: 4px solid var(--success); line-height: 1.5;">✅ Anggota berhasil didaftarkan! ID: <strong>${newId}</strong>.<br>Status: <strong>belum Valid</strong>. Email verifikasi Gmail telah dikirimkan ke alamat anggota.</div>`;
  clearPendaftaran(false);
  renderDashboard();
  renderLaporan();
}

function clearPendaftaran(clearAlert=true) {
  ['pNama','pUsername','pEmail','pPassword','pJurusan','pAngkatan','pAsalLainnya','pWaifu'].forEach(id=>{
    const el = document.getElementById(id);
    if (el) el.value='';
  });
  document.getElementById('pAsal').value = 'UIN Jakarta';
  document.getElementById('pAsalLainnyaDiv').style.display = 'none';
  if (clearAlert) document.getElementById('pendaftaranAlert').innerHTML='';
}

async function jadikanAdmin(id) {
  if (!currentUser?.divisi?.includes('Root')) {
    alert("Akses ditolak: Hanya Master Admin yang dapat mengangkat admin baru!");
    return;
  }
  const m = members.find(m=>m.id===id);
  if (!m) return;
  const divStr = prompt("Masukkan divisi untuk admin baru ini (pisahkan dengan koma jika lebih dari satu).\nPilihan: Humas, Design, Acara, Konten", "Humas");
  if (divStr !== null) {
    const role = 'admin';
    const divisi = divStr.split(',').map(s=>s.trim()).filter(s=>s);
    
    try {
      const { error } = await supabaseClient
        .from('members')
        .update({ role, divisi })
        .eq('id', id);
      if (error) throw error;
    } catch (e) {
      console.error('Failed to promote to admin in Supabase, using local state', e);
    }
    
    m.role = role;
    m.divisi = divisi;
    saveToStorage();
    alert(m.nama + " sekarang adalah Admin dengan divisi: " + divisi.join(', '));
    renderMemberTable();
    renderDashboard();
    renderLaporan();
    viewMember(id);
  }
}

async function turunkanKeAnggota(id) {
  if (!currentUser?.divisi?.includes('Root')) {
    alert("Akses ditolak: Hanya Master Admin yang dapat menurunkan jabatan admin!");
    return;
  }
  const m = members.find(m=>m.id===id);
  if (!m) return;
  
  if (!confirm(`Apakah Anda yakin ingin menurunkan jabatan ${m.nama} dari Admin menjadi Anggota Biasa?`)) return;
  
  const role = 'member';
  const divisi = [];
  
  try {
    const { error } = await supabaseClient
      .from('members')
      .update({ role, divisi })
      .eq('id', id);
    if (error) throw error;
  } catch (e) {
    console.error('Failed to demote admin in Supabase, using local state', e);
  }
  
  m.role = role;
  m.divisi = divisi;
  saveToStorage();
  
  alert(`${m.nama} berhasil diturunkan jabatannya menjadi Anggota Biasa.`);
  
  // Re-render views
  renderMemberTable();
  renderDashboard();
  renderLaporan();
  viewMember(id);
}

async function kelolaTitle(id) {
  if (!currentUser?.divisi?.includes('Root')) {
    alert("Akses ditolak: Hanya Master Admin yang dapat mengelola title resmi!");
    return;
  }
  const m = members.find(m=>m.id===id);
  if (!m) return;
  const oldTitles = m.titles ? m.titles.join(', ') : '';
  const titleStr = prompt("Masukkan title untuk anggota ini (pisahkan dengan koma, maks 3):\nContoh: Ketua, Wakil Ketua, Sales Demon Slayer", oldTitles);
  if (titleStr !== null) {
    const titlesList = titleStr.split(',').map(s=>s.trim()).filter(s=>s).slice(0,3);
    
    try {
      const { error } = await supabaseClient
        .from('members')
        .update({ titles: titlesList })
        .eq('id', id);
      if (error) throw error;
    } catch (e) {
      console.error('Failed to update titles in Supabase, using local state', e);
    }
    
    m.titles = titlesList;
    saveToStorage();
    alert("Title " + m.nama + " berhasil diperbarui!");
    renderMemberTable();
    renderDashboard();
    renderLaporan();
    viewMember(id);
  }
}

async function hapusTitle(id) {
  if (!currentUser?.divisi?.includes('Root')) {
    alert("Akses ditolak: Hanya Master Admin yang dapat menghapus title resmi!");
    return;
  }
  const m = members.find(m=>m.id===id);
  if (!m) return;
  
  if (!confirm(`Apakah Anda yakin ingin menghapus semua title resmi untuk ${m.nama}?`)) return;
  
  try {
    const { error } = await supabaseClient
      .from('members')
      .update({ titles: [] })
      .eq('id', id);
    if (error) throw error;
  } catch (e) {
    console.error('Failed to remove titles in Supabase, using local state', e);
  }
  
  m.titles = [];
  saveToStorage();
  
  // Re-render views
  renderMemberTable();
  renderDashboard();
  renderLaporan();
  
  // Refresh modal content in place
  viewMember(id);
  
  alert("Semua title resmi berhasil dihapus!");
}

// ===== PROFIL SAYA =====
function renderProfil() {
  if (currentUser.id) {
    const m = members.find(m => m.id === currentUser.id);
    if (m) {
      document.getElementById('profNama').value = m.nama || '';
      document.getElementById('profEmail').value = m.email || '';
      document.getElementById('profJurusan').value = m.jurusan || '';
      document.getElementById('profAngkatan').value = m.angkatan || '';
      document.getElementById('profAsal').value = m.asal || 'UIN Jakarta';
      if (m.asal === 'Lainnya') {
        document.getElementById('profAsalLainnyaDiv').style.display = 'block';
        document.getElementById('profAsalLainnya').value = m.asal_lainnya || '';
      } else {
        document.getElementById('profAsalLainnyaDiv').style.display = 'none';
        document.getElementById('profAsalLainnya').value = '';
      }
      document.getElementById('profWaifu').value = m.waifu_husbu || '';
      document.getElementById('profFacebook').value = m.facebook || '';
      document.getElementById('profInstagram').value = m.instagram || '';
      document.getElementById('profDiscord').value = m.discord || '';
    }
  } else {
    document.getElementById('profilFormContainer').innerHTML = '<div style="padding:2rem; text-align:center; color:var(--text3); grid-column:1/-1;">Akun master admin tidak dapat diedit melalui halaman ini.</div>';
    document.getElementById('profilBtnContainer').style.display = 'none';
  }
}

async function simpanProfil() {
  const alertEl = document.getElementById('profilAlert');
  if (!currentUser.id) return;
  const m = members.find(m => m.id === currentUser.id);
  if (!m) return;

  const nama = document.getElementById('profNama').value.trim();
  const password = document.getElementById('profPassword').value;
  const jurusan = document.getElementById('profJurusan').value.trim();
  const angkatan = document.getElementById('profAngkatan').value.trim();
  const asal = document.getElementById('profAsal').value;
  const asal_lainnya = document.getElementById('profAsalLainnya').value.trim();
  const waifu = document.getElementById('profWaifu').value.trim();
  const facebook = document.getElementById('profFacebook').value.trim();
  const instagram = document.getElementById('profInstagram').value.trim();
  const discord = document.getElementById('profDiscord').value.trim();

  if (!nama || !jurusan || !angkatan) {
    alertEl.innerHTML = '<div class="alert alert-danger">Mohon lengkapi semua field yang wajib diisi.</div>';
    return;
  }
  if (asal === 'Lainnya' && !asal_lainnya) {
    alertEl.innerHTML = '<div class="alert alert-danger">Mohon sebutkan asal lainnya.</div>';
    return;
  }

  const updates = {
    nama,
    jurusan,
    angkatan,
    asal,
    asal_lainnya,
    waifu_husbu: waifu,
    facebook,
    instagram,
    discord
  };
  if (password) {
    updates.password = await hashPassword(password);
  }

  try {
    const { error } = await supabaseClient
      .from('members')
      .update(updates)
      .eq('id', currentUser.id);
    if (error) throw error;
  } catch (e) {
    console.error('Failed to save profile to Supabase, using local fallback', e);
  }

  m.nama = nama;
  m.jurusan = jurusan;
  m.angkatan = angkatan;
  m.asal = asal;
  m.asal_lainnya = asal_lainnya;
  m.waifu_husbu = waifu;
  m.facebook = facebook;
  m.instagram = instagram;
  m.discord = discord;
  if (password) {
    m.password = await hashPassword(password);
  }

  saveToStorage();

  // Update session
  currentUser.name = m.nama;
  currentUser.initials = m.nama.charAt(0);
  localStorage.setItem('jfuin_user', JSON.stringify(currentUser));
  
  // Update Topbar/Sidebar names
  const topName = document.getElementById('topbarName');
  if (topName) topName.textContent = currentUser.name;
  const sAvatar = document.getElementById('sidebarAvatar');
  if (sAvatar) sAvatar.textContent = currentUser.initials;
  const sName = document.getElementById('sidebarName');
  if (sName) sName.textContent = currentUser.name;

  alertEl.innerHTML = '<div class="alert alert-success">✅ Profil berhasil diperbarui!</div>';
  document.getElementById('profPassword').value = ''; // clear password field
  renderDashboard();
}

// ===== LAPORAN =====
function renderLaporan() {
  const total = members.length;
  const valid = members.filter(m=>m.verification==='Valid').length;
  const nonaktif = members.filter(m=>m.status==='Nonaktif').length;
  const belumValid = members.filter(m=>m.verification==='belum Valid').length;

  const repTotalEl = document.getElementById('repTotal');
  if (repTotalEl) repTotalEl.textContent = total;
  const repValidEl = document.getElementById('repValid');
  if (repValidEl) repValidEl.textContent = valid;
  const repNonaktifEl = document.getElementById('repNonaktif');
  if (repNonaktifEl) repNonaktifEl.textContent = nonaktif;
  const repBelumValidEl = document.getElementById('repBelumValid');
  if (repBelumValidEl) repBelumValidEl.textContent = belumValid;

  // Jurusan Chart
  const jurusans = [...new Set(members.map(m=>m.jurusan || 'Lainnya'))];
  const jurCounts = jurusans.map(j=>({ j, n: members.filter(m=>m.jurusan===j).length })).sort((a,b)=>b.n-a.n);
  const maxJur = Math.max(...jurCounts.map(jc=>jc.n), 1);
  const jurChartEl = document.getElementById('jurusanChart');
  if (jurChartEl) {
    jurChartEl.innerHTML = jurCounts.map(({j,n})=>`
      <div class="chart-bar-row">
        <div class="chart-bar-label" title="${j}">${j.length>12?j.slice(0,12)+'…':j}</div>
        <div class="chart-bar-track"><div class="chart-bar-fill" style="width:${Math.round(n/maxJur*100)}%"></div></div>
        <div class="chart-bar-val">${n}</div>
      </div>
    `).join('');
  }

  // Asal Kampus Chart
  const asals = [...new Set(members.map(m=>(m.asal === 'Lainnya' ? m.asal_lainnya : m.asal) || 'Lainnya'))];
  const asalCounts = asals.map(a=>({ a, n: members.filter(m=>(m.asal==='Lainnya'?m.asal_lainnya:m.asal)===a).length })).sort((a,b)=>b.n-a.n);
  const maxAsal = Math.max(...asalCounts.map(ac=>ac.n), 1);
  const asalChartEl = document.getElementById('asalChart');
  if (asalChartEl) {
    asalChartEl.innerHTML = asalCounts.map(({a,n})=>`
      <div class="chart-bar-row">
        <div class="chart-bar-label" title="${a}">${a.length>12?a.slice(0,12)+'…':a}</div>
        <div class="chart-bar-track"><div class="chart-bar-fill" style="width:${Math.round(n/maxAsal*100)}%; background:#1a4e8a;"></div></div>
        <div class="chart-bar-val">${n}</div>
      </div>
    `).join('');
  }

  // Full table
  const tbody = document.getElementById('reportTableBody');
  if (tbody) {
    tbody.innerHTML = members.map(m=>`
      <tr>
        <td style="font-size:12px; color:var(--text3);">${m.id}</td>
        <td style="font-weight:500; display:flex; align-items:center; flex-wrap:wrap; gap:4px;">
          ${m.nama}
          ${m.titles && m.titles.length > 0 ? m.titles.map(t => `<span class="badge badge-accent" style="font-size:9px; padding:1px 4px; line-height:1; font-weight:600; border-radius:4px;">${t}</span>`).join('') : ''}
        </td>
        <td style="font-size:13px;">${m.email}</td>
        <td>${m.role === 'admin' ? (m.divisi.length > 0 ? m.divisi.join(', ') : 'Admin') : 'Anggota'}</td>
        <td>${m.jurusan} (${m.angkatan})</td>
        <td>${m.asal === 'Lainnya' ? m.asal_lainnya : m.asal}</td>
        <td>
          <div style="display:flex; flex-direction:column; gap:4px; align-items:flex-start;">
            <span class="badge ${m.status==='Aktif'?'badge-success':'badge-danger'}" style="font-size:10px; width:fit-content; padding:2px 6px; border-radius:4px; line-height:1; font-weight:600;">Keanggotaan: ${m.status}</span>
            <span class="badge ${m.verification==='Valid'?'badge-success':'badge-warning'}" style="font-size:10px; width:fit-content; padding:2px 6px; border-radius:4px; line-height:1; font-weight:600;">Verifikasi: ${m.verification === 'Valid' ? 'Valid' : 'belum Valid'}</span>
          </div>
        </td>
      </tr>
    `).join('');
  }
}

function downloadCSV() {
  const rows = [['ID','Username','Nama','Email','Role','Divisi','Jurusan','Angkatan','Asal Kampus','Waifu/Husbu','Status Keanggotaan','Status Verifikasi']];
  members.forEach(m=>rows.push([
    m.id,
    m.username || '',
    m.nama,
    m.email,
    m.role,
    m.divisi ? m.divisi.join('; ') : '-',
    m.jurusan,
    m.angkatan,
    m.asal === 'Lainnya' ? m.asal_lainnya : m.asal,
    m.waifu_husbu || '',
    m.status,
    m.verification || 'belum Valid'
  ]));
  const csv = rows.map(r=>r.map(v=>`"${v}"`).join(',')).join('\n');
  const blob = new Blob([csv], {type:'text/csv'});
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = 'data_anggota_jfuin.csv'; a.click();
  URL.revokeObjectURL(url);
}

// ===== BERANDA (UPDATES FEED) =====
function renderBeranda() {
  const userNameEl = document.getElementById('welcomeUserName');
  if (userNameEl) userNameEl.textContent = currentUser?.name || 'Anggota';

  // 1. Announcements Feed (Latest 2)
  const annFeed = document.getElementById('berandaAnnouncementsFeed');
  if (annFeed) {
    const latestAnn = announcements.slice(-2).reverse();
    annFeed.innerHTML = latestAnn.map(a => `
      <div style="padding:12px; background:var(--surface2); border-radius:var(--radius); border-left:4px solid ${a.border}; border-top: 1px solid var(--border); border-right: 1px solid var(--border); border-bottom: 1px solid var(--border);">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom: 4px;">
          <span class="badge" style="background:${a.border}15; color:${a.border}; padding:1px 6px; font-size:9.5px; font-weight:600;">${a.category}</span>
          <span style="font-size:10.5px; color:var(--text3);">📅 ${formatDate(a.date)}</span>
        </div>
        <div style="font-weight:600; font-size:14px; color:var(--text); margin-bottom: 2px;">${a.title}</div>
        <div class="text-muted" style="font-size:12.5px; line-height:1.4; display:-webkit-box; -webkit-line-clamp:2; -webkit-box-orient:vertical; overflow:hidden; text-overflow:ellipsis;">${a.content}</div>
      </div>
    `).join('') || '<div style="text-align:center; padding:1rem; color:var(--text3); font-size:13px; font-style:italic;">Tidak ada pengumuman baru.</div>';
  }

  // 2. Forum Feed (Latest 2 posts)
  const forumFeed = document.getElementById('berandaForumFeed');
  if (forumFeed) {
    const latestForum = forumPosts.slice(-2).reverse();
    forumFeed.innerHTML = latestForum.map(p => `
      <div class="feed-item" style="padding:12px; background:var(--surface2); border:1px solid var(--border); border-radius:var(--radius); cursor:pointer; transition: transform 0.15s, background 0.15s;" onclick="goPage('forum'); setTimeout(() => openForumDetail(${p.id}), 100);" onmouseover="this.style.background='var(--surface3)'; this.style.transform='translateY(-1px)';" onmouseout="this.style.background='var(--surface2)'; this.style.transform='translateY(0)';">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom: 4px;">
          <span class="badge badge-info" style="font-size:9.5px; padding:1px 6px;">${p.category}</span>
          <span style="font-size:10.5px; color:var(--text3);">📅 ${formatDate(p.date)}</span>
        </div>
        <div style="font-weight:600; font-size:14px; color:var(--text); margin-bottom: 2px;">${p.title}</div>
        <div style="display:flex; justify-content:space-between; align-items:center; margin-top:8px; font-size:11.5px; color:var(--text3);">
          <div style="display:flex; align-items:center; gap:6px;">
            <div class="m-avatar" style="width:18px; height:18px; font-size:8px;">${p.author.charAt(0)}</div>
            <span>${p.author}</span>
          </div>
          <span>💬 ${p.comments.length} Tanggapan</span>
        </div>
      </div>
    `).join('') || '<div style="text-align:center; padding:1rem; color:var(--text3); font-size:13px; font-style:italic;">Belum ada diskusi terbaru.</div>';
  }

  // 3. Agenda Feed (Latest 3)
  const agendaFeed = document.getElementById('berandaAgendaFeed');
  if (agendaFeed) {
    const latestAgendas = agendas.slice(0, 3);
    const mons = ['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Ags','Sep','Okt','Nov','Des'];
    const katColor = { rapat:'badge-info', pelatihan:'badge-accent', event:'badge-success', sosial:'badge-warning' };
    const katLabel = { rapat:'Rapat', pelatihan:'Pelatihan', event:'Event', sosial:'Sosial' };

    agendaFeed.innerHTML = latestAgendas.map(a => `
      <div style="display:flex; align-items:center; gap:10px; padding:10px; background:var(--surface2); border:1px solid var(--border); border-radius:var(--radius);">
        <div style="background:var(--primary); color:var(--accent); border-radius:6px; padding:4px 8px; text-align:center; flex-shrink:0; min-width:40px;">
          <div style="font-size:14px; font-weight:700; line-height:1;">${a.date.split('-')[2]}</div>
          <div style="font-size:9px; text-transform:uppercase; font-weight:600;">${mons[parseInt(a.date.split('-')[1])-1]}</div>
        </div>
        <div style="flex:1; min-width:0;">
          <div style="font-weight:600; font-size:13.5px; color:var(--text); white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${a.title}</div>
          <div style="font-size:11.5px; color:var(--text3); white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">⏰ ${a.time} · 📍 ${a.lokasi}</div>
        </div>
        <span class="badge ${katColor[a.kategori]||'badge-gray'}" style="font-size:9px; padding:2px 5px;">${katLabel[a.kategori]||a.kategori}</span>
      </div>
    `).join('') || '<div style="text-align:center; padding:1rem; color:var(--text3); font-size:13px; font-style:italic;">Tidak ada agenda terdekat.</div>';
  }

  // 4. Members Feed (Latest 3 verified/active members)
  const membersFeed = document.getElementById('berandaMembersFeed');
  if (membersFeed) {
    const latestMembers = [...members].reverse().slice(0, 3);
    membersFeed.innerHTML = latestMembers.map(m => `
      <div style="display:flex; align-items:center; gap:10px; padding:8px 10px; background:var(--surface2); border:1px solid var(--border); border-radius:var(--radius);">
        <div class="m-avatar" style="width:30px; height:30px; font-size:12px;">${m.nama.charAt(0)}</div>
        <div style="flex:1; min-width:0;">
          <div style="font-weight:600; font-size:13.5px; display:flex; align-items:center; gap:4px; color:var(--text);">
            <span style="white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${m.nama}</span>
            ${m.titles && m.titles.length > 0 ? `<span class="badge badge-accent" style="font-size:8px; padding:1px 3px; border-radius:3px;">${m.titles[0]}</span>` : ''}
          </div>
          <div style="font-size:11.5px; color:var(--text3); white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">
            ${m.role === 'admin' ? m.divisi.join(', ') : 'Anggota'} · ${m.id}
          </div>
        </div>
        <span class="badge badge-success" style="font-size:9.5px; padding:1px 5px; font-weight:600; border-radius:3px; background:#e6fdf0; color:#187a47; border:1px solid #c7f7da;">Baru</span>
      </div>
    `).join('') || '<div style="text-align:center; padding:1rem; color:var(--text3); font-size:13px; font-style:italic;">Belum ada anggota baru.</div>';
  }
}

// ===== INFORMASI ORGANISASI (DYNAMIS VIEW & EDIT) =====
function renderInfoPage() {
  const titleEl = document.getElementById('infoTitle');
  const taglineEl = document.getElementById('infoTagline');
  const historyEl = document.getElementById('infoHistory');
  const visionEl = document.getElementById('infoVision');
  const misiEl = document.getElementById('infoMisi');

  if (titleEl) titleEl.textContent = berandaData.title || 'JFUIN — Japan Community of UIN Jakarta';
  if (taglineEl) taglineEl.textContent = berandaData.tagline || '';
  if (historyEl) historyEl.textContent = berandaData.history || '';
  if (visionEl) visionEl.textContent = berandaData.vision || '';
  if (misiEl) misiEl.textContent = berandaData.misi || '';

  const controlEl = document.getElementById('adminInfoControl');
  if (controlEl) {
    controlEl.style.display = currentUser?.role === 'admin' ? 'block' : 'none';
  }

  renderAnnouncements();
}

function toggleInfoEdit(show) {
  const viewSection = document.getElementById('infoViewSection');
  const editSection = document.getElementById('infoEditSection');

  if (viewSection && editSection) {
    viewSection.style.display = show ? 'none' : 'block';
    editSection.style.display = show ? 'block' : 'none';
  }

  if (show) {
    document.getElementById('editInfoTitle').value = berandaData.title || '';
    document.getElementById('editInfoTagline').value = berandaData.tagline || '';
    document.getElementById('editInfoHistory').value = berandaData.history || '';
    document.getElementById('editInfoVision').value = berandaData.vision || '';
    document.getElementById('editInfoMisi').value = berandaData.misi || '';
    document.getElementById('infoEditAlert').innerHTML = '';
  }
}

async function saveInfoData() {
  const title = document.getElementById('editInfoTitle').value.trim();
  const tagline = document.getElementById('editInfoTagline').value.trim();
  const history = document.getElementById('editInfoHistory').value.trim();
  const vision = document.getElementById('editInfoVision').value.trim();
  const misi = document.getElementById('editInfoMisi').value.trim();
  const alertEl = document.getElementById('infoEditAlert');

  if (!title || !tagline || !history || !vision || !misi) {
    if (alertEl) alertEl.innerHTML = '<div class="alert alert-danger">Semua kolom wajib diisi untuk memperbarui informasi organisasi.</div>';
    return;
  }

  const newBeranda = { id: 'main', title, tagline, history, vision, misi };
  
  try {
    const { error } = await supabaseClient
      .from('beranda')
      .upsert([newBeranda]);
    if (error) throw error;
  } catch (e) {
    console.error('Failed to update beranda in Supabase, using local state', e);
  }

  berandaData = newBeranda;
  saveToStorage();
  
  if (alertEl) alertEl.innerHTML = '<div class="alert alert-success">✅ Konten informasi organisasi berhasil diperbarui!</div>';
  setTimeout(() => {
    toggleInfoEdit(false);
    renderInfoPage();
  }, 1200);
}

// ===== FORUM DISKUSI =====
let forumFilterCategory = 'semua';
let activePostId = null;

function togglePollFields(checked) {
  const container = document.getElementById('pollFieldsContainer');
  if (container) {
    container.style.display = checked ? 'block' : 'none';
  }
}

function addPollOptionInputField() {
  const listEl = document.getElementById('pollOptionsInputsList');
  if (!listEl) return;
  const count = listEl.children.length + 1;
  const div = document.createElement('div');
  div.style.display = 'flex';
  div.style.gap = '8px';
  div.style.alignItems = 'center';
  div.innerHTML = `
    <input class="form-control poll-option-input" placeholder="Pilihan ${count}">
    <span style="color: var(--text3); font-size: 13px; font-weight: 600; width: 24px; text-align: center;">${count}</span>
  `;
  listEl.appendChild(div);
}

function renderForum() {
  const q = (document.getElementById('forumSearch')?.value || '').toLowerCase();
  const listEl = document.getElementById('forumPostsList');
  if (!listEl) return;

  let filtered = forumFilterCategory === 'semua' 
    ? forumPosts 
    : forumPosts.filter(p => p.category === forumFilterCategory);

  if (q) {
    filtered = filtered.filter(p => 
      p.title.toLowerCase().includes(q) || 
      p.content.toLowerCase().includes(q) || 
      p.author.toLowerCase().includes(q)
    );
  }

  // Sort: Pinned first, then ID descending (newest first)
  const sorted = [...filtered].sort((a, b) => {
    if (a.pinned && !b.pinned) return -1;
    if (!a.pinned && b.pinned) return 1;
    return b.id - a.id;
  });

  listEl.innerHTML = sorted.map(p => {
    const isPinned = p.pinned;
    return `
      <div class="card" style="border:1.5px solid ${isPinned ? 'var(--accent)' : 'var(--border)'}; background:${isPinned ? '#fdfcf7' : 'var(--surface)'}; relative; transition:transform 0.2s; display:flex; flex-direction:column; gap:10px;">
        <div style="display:flex; justify-content:space-between; align-items:flex-start; flex-wrap:wrap; gap:8px;">
          <div style="display:flex; gap:6px; align-items:center;">
            ${isPinned ? '<span class="badge badge-accent">📌 Pinned</span>' : ''}
            <span class="badge badge-info">${p.category}</span>
          </div>
          <div style="font-size:11px; color:var(--text3);">📅 ${formatDate(p.date)}</div>
        </div>
        
        <div>
          <h3 style="font-family:'Playfair Display',serif; font-size:1.2rem; font-weight:600; margin-bottom:6px; cursor:pointer;" onclick="openForumDetail(${p.id})">
            ${p.title}
          </h3>
          <p class="text-muted" style="font-size:13.5px; line-height:1.5; display:-webkit-box; -webkit-line-clamp:2; -webkit-box-orient:vertical; overflow:hidden; text-overflow:ellipsis;">
            ${p.content}
          </p>
        </div>

        <div style="display:flex; justify-content:space-between; align-items:center; margin-top:8px; border-top:1px solid var(--border); padding-top:10px; flex-wrap:wrap; gap:8px;">
          <div style="display:flex; align-items:center; gap:8px;">
            <div class="m-avatar" style="width:24px; height:24px; font-size:10px;">${p.author.charAt(0)}</div>
            <div style="font-size:12px;">
              <span style="font-weight:500;">${p.author}</span> 
              <span style="color:var(--text3); font-size:11px;">(${p.authorRole === 'admin' ? 'Admin' : 'Anggota'})</span>
            </div>
          </div>
          
          <div style="display:flex; gap:8px; align-items:center; flex-wrap:wrap;">
            ${p.poll ? `<span style="font-size:12px; color:var(--primary); font-weight:600; margin-right:8px; display:inline-flex; align-items:center; gap:4px;">📊 Polling Aktif</span>` : ''}
            <span style="font-size:12px; color:var(--text2); margin-right:8px;">💬 ${p.comments.length} Komentar</span>
            <button class="btn btn-outline btn-sm" onclick="openForumDetail(${p.id})">Baca & Komentar</button>
            ${currentUser?.role === 'admin' ? `
              <button class="btn btn-sm ${isPinned ? 'btn-outline' : 'btn-accent'}" style="padding:5px 10px; font-size:11px;" onclick="togglePinForumPost(${p.id})">
                ${isPinned ? '📌 Lepas Pin' : '📌 Sematkan'}
              </button>
              <button class="btn btn-danger btn-sm" style="padding:5px 10px; font-size:11px;" onclick="deleteForumPost(${p.id})">Hapus</button>
            ` : ''}
          </div>
        </div>
      </div>
    `;
  }).join('') || '<div class="empty-state"><div class="icon">💬</div><div>Belum ada topik diskusi. Jadilah yang pertama memulai!</div></div>';
}

function filterForum(category, el) {
  document.querySelectorAll('#forumCategoryFilter .pill').forEach(p=>p.classList.remove('active'));
  if (el) el.classList.add('active');
  forumFilterCategory = category;
  renderForum();
}

function openCreatePostModal() {
  document.getElementById('postTitle').value = '';
  document.getElementById('postContent').value = '';
  document.getElementById('createPostAlert').innerHTML = '';
  
  // Reset polling options
  const checkbox = document.getElementById('enablePollCheckbox');
  if (checkbox) checkbox.checked = false;
  togglePollFields(false);
  
  const questionInput = document.getElementById('pollQuestion');
  if (questionInput) questionInput.value = '';
  
  const listEl = document.getElementById('pollOptionsInputsList');
  if (listEl) {
    listEl.innerHTML = `
      <div style="display: flex; gap: 8px; align-items: center;">
        <input class="form-control poll-option-input" placeholder="Pilihan 1">
        <span style="color: var(--text3); font-size: 13px; font-weight: 600; width: 24px; text-align: center;">1</span>
      </div>
      <div style="display: flex; gap: 8px; align-items: center;">
        <input class="form-control poll-option-input" placeholder="Pilihan 2">
        <span style="color: var(--text3); font-size: 13px; font-weight: 600; width: 24px; text-align: center;">2</span>
      </div>
    `;
  }
  
  document.getElementById('createPostModal').classList.add('open');
}

function closeCreatePostModal() {
  document.getElementById('createPostModal').classList.remove('open');
}

async function submitForumPost() {
  const title = document.getElementById('postTitle').value.trim();
  const cat = document.getElementById('postCategory').value;
  const content = document.getElementById('postContent').value.trim();
  const alertEl = document.getElementById('createPostAlert');

  if (!title || !content) {
    if (alertEl) alertEl.innerHTML = '<div class="alert alert-danger">Judul dan isi postingan wajib diisi!</div>';
    return;
  }

  let poll = null;
  const checkbox = document.getElementById('enablePollCheckbox');
  if (checkbox && checkbox.checked) {
    const qRaw = document.getElementById('pollQuestion').value.trim();
    const question = qRaw || title;
    const optionInputs = document.querySelectorAll('.poll-option-input');
    const options = [];
    optionInputs.forEach(input => {
      const txt = input.value.trim();
      if (txt) {
        options.push({ text: txt, votes: [] });
      }
    });

    if (options.length < 2) {
      if (alertEl) alertEl.innerHTML = '<div class="alert alert-danger">Polling harus memiliki minimal 2 pilihan jawaban yang valid!</div>';
      return;
    }

    poll = {
      question,
      options
    };
  }

  const id = Date.now();
  const author = currentUser?.name || 'Anonim';
  const authorRole = currentUser?.role || 'member';
  const date = new Date().toISOString().split('T')[0];
  const category = cat;
  const pinned = false;
  const comments = [];

  const newPost = {
    id,
    title,
    content,
    author,
    authorRole,
    date,
    category,
    pinned,
    comments,
    ...(poll ? { poll } : {})
  };

  try {
    const { error } = await supabaseClient.from('forum_posts').insert([{
      id,
      title,
      content,
      author,
      author_role: authorRole,
      date,
      category,
      pinned,
      comments,
      ...(poll ? { poll } : {})
    }]);
    if (error) throw error;
  } catch (e) {
    console.error('Failed to save forum post to Supabase, using local fallback', e);
    newPost.unsynced = true;
  }

  forumPosts.push(newPost);
  saveToStorage();
  
  if (alertEl) alertEl.innerHTML = '<div class="alert alert-success">✅ Berhasil mengirim postingan diskusi!</div>';
  setTimeout(() => {
    closeCreatePostModal();
    renderForum();
  }, 1200);
}

function openForumDetail(id) {
  const p = forumPosts.find(x => x.id === id);
  if (!p) return;
  activePostId = id;

  document.getElementById('forumDetailCommentCount').textContent = p.comments.length;
  document.getElementById('newCommentContent').value = '';

  let pollHtml = '';
  if (p.poll) {
    const totalVotes = p.poll.options.reduce((sum, opt) => sum + opt.votes.length, 0);
    const userVoted = p.poll.options.some(opt => opt.votes.includes(currentUser?.name));
    
    let optionsHtml = '';
    p.poll.options.forEach((opt, idx) => {
      const optVotes = opt.votes.length;
      const pct = totalVotes > 0 ? Math.round((optVotes / totalVotes) * 100) : 0;
      const isUserChoice = opt.votes.includes(currentUser?.name);
      
      if (userVoted) {
        optionsHtml += `
          <div style="margin-bottom:12px;">
            <div style="display:flex; justify-content:space-between; font-size:13.5px; margin-bottom:4px; font-weight:${isUserChoice ? '600' : '400'}; color:var(--text);">
              <span style="display:inline-flex; align-items:center; gap:6px;">
                ${opt.text}
                ${isUserChoice ? '<span style="color:var(--primary); font-size:12px; font-weight:700;">✓ Pilihan Anda</span>' : ''}
              </span>
              <span>${pct}% (${optVotes} suara)</span>
            </div>
            <div style="height:10px; background:var(--surface3); border-radius:5px; overflow:hidden; position:relative;">
              <div style="width:${pct}%; height:100%; background:var(--primary); border-radius:5px; transition:width 0.4s ease-out;"></div>
            </div>
          </div>
        `;
      } else {
        optionsHtml += `
          <button class="poll-vote-btn" 
            style="width:100%; text-align:left; background:var(--surface); border:1.5px solid var(--border); padding:10px 14px; border-radius:var(--radius); cursor:pointer; font-size:13.5px; font-weight:500; color:var(--text); transition:all 0.2s; display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;"
            onmouseover="this.style.borderColor='var(--primary)'; this.style.background='var(--surface3)';"
            onmouseout="this.style.borderColor='var(--border)'; this.style.background='var(--surface)';"
            onclick="votePoll(${p.id}, ${idx})">
            <span>${opt.text}</span>
            <span class="vote-arrow" style="color:var(--text3); font-weight:700;">➔</span>
          </button>
        `;
      }
    });

    pollHtml = `
      <div style="background:var(--surface2); border:1.5px solid var(--border); border-radius:var(--radius); padding:1.25rem; margin-top:1.5rem; margin-bottom:1.5rem; box-shadow:0 2px 8px rgba(0,0,0,0.03);">
        <h4 style="font-size:12px; font-weight:600; color:var(--text2); margin-bottom:4px; text-transform:uppercase; letter-spacing:0.5px; display:flex; align-items:center; gap:6px;">
          <span>📊</span> Polling Forum
        </h4>
        <h3 style="font-family:'Playfair Display',serif; font-size:1.3rem; font-weight:600; margin-bottom:1.2rem; color:var(--text);">${p.poll.question}</h3>
        <div style="display:flex; flex-direction:column;">
          ${optionsHtml}
        </div>
        <div style="font-size:11.5px; color:var(--text3); margin-top:8px; display:flex; justify-content:space-between; align-items:center;">
          <span>Total: <strong>${totalVotes}</strong> suara</span>
          <span>${userVoted ? '🔒 Polling Selesai (Anda sudah memilih)' : '📢 Silakan berikan pilihan Anda'}</span>
        </div>
      </div>
    `;
  }

  document.getElementById('forumDetailContent').innerHTML = `
    <div style="display:flex; justify-content:space-between; align-items:flex-start; margin-bottom:12px; flex-wrap:wrap; gap:8px;">
      <span class="badge badge-info">${p.category}</span>
      <div style="font-size:12px; color:var(--text3);">📅 ${formatDate(p.date)}</div>
    </div>
    <h2 style="font-family:'Playfair Display',serif; font-size:1.6rem; font-weight:600; margin-bottom:12px; line-height:1.3;">${p.title}</h2>
    
    <div style="display:flex; align-items:center; gap:8px; margin-bottom:1.5rem; background:var(--surface2); padding:8px 12px; border-radius:var(--radius); border:1px solid var(--border);">
      <div class="m-avatar" style="width:28px; height:28px; font-size:11px;">${p.author.charAt(0)}</div>
      <div style="font-size:13px;">
        Diposting oleh <strong style="color:var(--text);">${p.author}</strong> 
        <span style="color:var(--text3);">(${p.authorRole === 'admin' ? 'Administrator' : 'Anggota'})</span>
      </div>
    </div>
    
    <p style="font-size:14.5px; line-height:1.7; color:var(--text); white-space:pre-wrap; margin-bottom:1.5rem;">${p.content}</p>
    ${pollHtml}
  `;

  renderForumComments(p);
  document.getElementById('forumDetailModal').classList.add('open');
}

async function votePoll(postId, optionIndex) {
  const p = forumPosts.find(x => x.id === postId);
  if (!p || !p.poll) return;

  const username = currentUser?.name || 'Anonim';
  const alreadyVoted = p.poll.options.some(opt => opt.votes.includes(username));
  if (alreadyVoted) return;

  p.poll.options[optionIndex].votes.push(username);

  try {
    const { error } = await supabaseClient
      .from('forum_posts')
      .update({ poll: p.poll })
      .eq('id', postId);
    if (error) throw error;
  } catch (e) {
    console.error('Failed to vote in poll on Supabase, using local fallback', e);
  }

  saveToStorage();
  openForumDetail(postId);
  renderForum();
}

function renderForumComments(post) {
  const listEl = document.getElementById('forumCommentsList');
  if (!listEl) return;

  listEl.innerHTML = post.comments.map(c => `
    <div style="background:var(--surface2); border:1px solid var(--border); border-radius:var(--radius); padding:10px 14px; position:relative;">
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px; flex-wrap:wrap; gap:6px;">
        <div style="display:flex; align-items:center; gap:6px;">
          <div class="m-avatar" style="width:20px; height:20px; font-size:9px;">${c.author.charAt(0)}</div>
          <span style="font-size:12px; font-weight:600;">${c.author}</span>
          <span style="font-size:10px; padding:1px 6px; border-radius:10px; background:${c.authorRole==='admin'?'var(--accent)':'var(--surface3)'}; color:${c.authorRole==='admin'?'var(--primary)':'var(--text2)'}; font-weight:500;">
            ${c.authorRole === 'admin' ? 'Admin' : 'Anggota'}
          </span>
        </div>
        <div style="display:flex; align-items:center; gap:8px;">
          <span style="font-size:11px; color:var(--text3);">${formatDate(c.date)}</span>
          ${currentUser?.role === 'admin' ? `
            <button class="btn btn-outline btn-sm" style="padding:2px 8px; font-size:10px; border-color:var(--danger); color:var(--danger);" onclick="deleteForumComment(${post.id}, ${c.id})">Hapus</button>
          ` : ''}
        </div>
      </div>
      <div style="font-size:13.5px; color:var(--text); line-height:1.5; white-space:pre-wrap;">${c.content}</div>
    </div>
  `).join('') || '<div class="text-muted" style="text-align:center; padding:1rem; font-style:italic;">Belum ada tanggapan. Jadilah yang pertama memberikan tanggapan!</div>';
}

function closeForumDetailModal() {
  document.getElementById('forumDetailModal').classList.remove('open');
  activePostId = null;
}

async function submitForumComment() {
  const content = document.getElementById('newCommentContent').value.trim();
  if (!content || !activePostId) return;

  const p = forumPosts.find(x => x.id === activePostId);
  if (!p) return;

  const newComment = {
    id: Date.now(),
    author: currentUser?.name || 'Anonim',
    authorRole: currentUser?.role || 'member',
    date: new Date().toISOString().split('T')[0],
    content
  };

  p.comments.push(newComment);

  try {
    const { error } = await supabaseClient
      .from('forum_posts')
      .update({ comments: p.comments })
      .eq('id', activePostId);
    if (error) throw error;
  } catch (e) {
    console.error('Failed to submit comment in Supabase, using local fallback', e);
    p.unsyncedComments = true;
  }

  saveToStorage();
  
  document.getElementById('newCommentContent').value = '';
  document.getElementById('forumDetailCommentCount').textContent = p.comments.length;
  
  renderForumComments(p);
  renderForum(); // Update Comment Count on thread card as well
}

async function deleteForumPost(id) {
  if (!confirm('Hapus postingan diskusi ini beserta semua komentar di dalamnya?')) return;
  forumPosts = forumPosts.filter(p => p.id !== id);

  try {
    const { error } = await supabaseClient
      .from('forum_posts')
      .delete()
      .eq('id', id);
    if (error) throw error;
  } catch (e) {
    console.error('Failed to delete forum post from Supabase, using local fallback', e);
  }

  saveToStorage();
  renderForum();
}

async function togglePinForumPost(id) {
  const p = forumPosts.find(x => x.id === id);
  if (!p) return;
  p.pinned = !p.pinned;

  try {
    const { error } = await supabaseClient
      .from('forum_posts')
      .update({ pinned: p.pinned })
      .eq('id', id);
    if (error) throw error;
  } catch (e) {
    console.error('Failed to toggle pin forum post in Supabase, using local fallback', e);
  }

  saveToStorage();
  renderForum();
}

async function deleteForumComment(postId, commentId) {
  if (!confirm('Hapus komentar ini?')) return;
  const p = forumPosts.find(x => x.id === postId);
  if (!p) return;
  p.comments = p.comments.filter(c => c.id !== commentId);

  try {
    const { error } = await supabaseClient
      .from('forum_posts')
      .update({ comments: p.comments })
      .eq('id', postId);
    if (error) throw error;
  } catch (e) {
    console.error('Failed to delete comment in Supabase, using local fallback', e);
  }

  saveToStorage();
  
  document.getElementById('forumDetailCommentCount').textContent = p.comments.length;
  renderForumComments(p);
  renderForum();
}

function closeForumModals(event) {
  // Close only if click is directly on backdrop
  if (event.target.id === 'createPostModal') closeCreatePostModal();
  if (event.target.id === 'forumDetailModal') closeForumDetailModal();
}

// ===== PENGUMUMAN (MANAJEMEN INFORMASI) =====
function renderAnnouncements() {
  const listEl = document.getElementById('infoAnnouncementsList');
  if (!listEl) return;
  
  listEl.innerHTML = announcements.map(a => `
    <div style="padding:16px; background:var(--surface); border-radius:var(--radius); border:1.5px solid var(--border); border-left:4px solid ${a.border}; position:relative; display:flex; flex-direction:column; gap:6px;">
      <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:10px;">
        <span class="badge" style="background:${a.border}15; color:${a.border}; padding:2px 8px; font-size:10px;">${a.category}</span>
        ${currentUser?.role === 'admin' ? `
          <button class="btn btn-outline btn-sm" style="padding:2px 8px; font-size:11px; border-color:var(--danger); color:var(--danger);" onclick="deleteAnnouncement(${a.id})">Hapus</button>
        ` : ''}
      </div>
      <div style="font-weight:600; font-size:15px; color:var(--text); margin-top:4px;">${a.title}</div>
      <div class="text-muted" style="font-size:13.5px; line-height:1.5;">${a.content}</div>
      <div style="font-size:11px; color:var(--text3); margin-top:4px; display:flex; align-items:center; gap:4px;">
        <span>📅</span> ${formatDate(a.date)}
      </div>
    </div>
  `).join('') || '<div class="empty-state">Tidak ada pengumuman saat ini.</div>';
}

function openAnnouncementModal() {
  document.getElementById('annTitle').value = '';
  document.getElementById('annCategory').value = 'Penting';
  document.getElementById('annDate').value = new Date().toISOString().split('T')[0];
  document.getElementById('annBorder').value = '#9b2226';
  document.getElementById('annContent').value = '';
  document.getElementById('announcementModal').classList.add('open');
}

function closeAnnouncementModal() {
  document.getElementById('announcementModal').classList.remove('open');
}

async function saveAnnouncement() {
  const title = document.getElementById('annTitle').value.trim();
  const cat = document.getElementById('annCategory').value;
  const date = document.getElementById('annDate').value;
  const border = document.getElementById('annBorder').value;
  const content = document.getElementById('annContent').value.trim();

  if (!title || !date || !content) {
    alert('Judul, Tanggal, dan Isi pengumuman wajib diisi.');
    return;
  }

  const id = Date.now();
  const newAnn = { id, title, category: cat, date, border, content };

  try {
    const { error } = await supabaseClient
      .from('announcements')
      .insert([newAnn]);
    if (error) throw error;
  } catch (e) {
    console.error('Failed to save announcement in Supabase, using local fallback', e);
  }

  announcements.push(newAnn);
  saveToStorage();
  
  closeAnnouncementModal();
  renderAnnouncements();
}

async function deleteAnnouncement(id) {
  if (!confirm('Hapus pengumuman ini?')) return;
  announcements = announcements.filter(a => a.id !== id);

  try {
    const { error } = await supabaseClient
      .from('announcements')
      .delete()
      .eq('id', id);
    if (error) throw error;
  } catch (e) {
    console.error('Failed to delete announcement from Supabase, using local state', e);
  }

  saveToStorage();
  renderAnnouncements();
}

// ===== UTILS =====
function formatDate(d) {
  if (!d) return '-';
  const [y,m,day] = d.split('-');
  const mons = ['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Ags','Sep','Okt','Nov','Des'];
  return `${parseInt(day)} ${mons[parseInt(m)-1]} ${y}`;
}

// Global Modal handlers
window.addEventListener('click', function(e) {
  if(e.target.id === 'memberModal') closeModal();
  if(e.target.id === 'agendaModal') closeAgendaModal();
  if(e.target.id === 'announcementModal') closeAnnouncementModal();
  if(e.target.id === 'createPostModal') closeCreatePostModal();
  if(e.target.id === 'forumDetailModal') closeForumDetailModal();
});
