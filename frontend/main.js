const API_BASE = "http://localhost:4000/api";
const API_ORIGIN = "http://localhost:4000";
const LS_MEMBER_TOKEN = "emprendelog_member_token";
const LS_ADMIN_TOKEN = "emprendelog_admin_token";
const LS_MEMBER_NAME = "emprendelog_member_name";

async function api(path, options = {}) {
  try {
    const token =
      options?.auth === "none"
        ? null
        : options?.auth === "admin"
          ? localStorage.getItem(LS_ADMIN_TOKEN)
          : localStorage.getItem(LS_MEMBER_TOKEN);
    const isForm = options.body instanceof FormData;
    const headers = {
      ...(isForm ? {} : { "Content-Type": "application/json" }),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {})
    };
    const res = await fetch(`${API_BASE}${path}`, {
      ...options,
      headers
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data?.error || "Error al llamar a la API");
    return data;
  } catch (err) {
    console.error(err);
    throw err;
  }
}

const KIND_LABELS = {
  negocio: "Negocio",
  networking: "Networking",
  evento: "Evento",
  otro: "Otro"
};

async function loadPosts() {
  const list = document.getElementById("feed-grid");
  if (!list) return;
  list.innerHTML = "<p class=\"feed-empty\">Cargando feed…</p>";
  try {
    const data = await api("/posts");
    const items = data.items || [];
    if (!items.length) {
      list.innerHTML =
        '<p class="feed-empty">Aún no hay publicaciones. Sé la primera en compartir algo ✨</p>';
      return;
    }
    list.innerHTML = "";
    for (const post of items) {
      const article = document.createElement("article");
      article.className = "feed-card";

      const when = post.createdAt ? new Date(post.createdAt) : null;
      const dateStr = when
        ? when.toLocaleDateString("es-ES", { day: "2-digit", month: "short" })
        : "";

      const kind = KIND_LABELS[post.kind] || KIND_LABELS.negocio;
      const safePath =
        post.imageUrl && String(post.imageUrl).startsWith("/uploads/")
          ? String(post.imageUrl)
          : "";
      const imgSrc = safePath ? `${API_ORIGIN}${safePath}` : "";

      article.innerHTML = `
        <div class="feed-card-top">
          <div class="feed-avatar">${escapeHtml((post.authorName || "S").slice(0, 1).toUpperCase())}</div>
          <div class="feed-card-meta">
            <span class="feed-author">${escapeHtml(post.authorName || "Socia")}</span>
            <span class="feed-date">${dateStr}</span>
          </div>
          <span class="feed-kind">${escapeHtml(kind)}</span>
        </div>
        ${
          imgSrc
            ? `<div class="feed-img-wrap"><img class="feed-img" src="${imgSrc.replace(/"/g, "&quot;")}" alt="" loading="lazy" /></div>`
            : ''
        }
        <p class="feed-caption">${escapeHtml(post.body || "")}</p>
      `;
      list.appendChild(article);
    }
  } catch {
    list.innerHTML =
      '<p class="feed-empty">Inicia sesión como socia para ver el feed y las novedades.</p>';
  }
}

async function restoreSession() {
  const token = localStorage.getItem(LS_MEMBER_TOKEN);
  if (!token) return false;
  try {
    const data = await api("/me");
    if (data?.user?.name) localStorage.setItem(LS_MEMBER_NAME, data.user.name);
    refreshAuthUi();
    return true;
  } catch {
    localStorage.removeItem(LS_MEMBER_TOKEN);
    localStorage.removeItem(LS_MEMBER_NAME);
    refreshAuthUi();
    return false;
  }
}

function setupMemberForm() {
  const form = document.getElementById("member-form");
  const message = document.getElementById("member-message");
  if (!form || !message) return;

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    message.textContent = "Enviando...";
    message.className = "form-message";

    const formData = new FormData(form);
    const interestsRaw = formData.get("interests") || "";
    const interests =
      typeof interestsRaw === "string"
        ? interestsRaw
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean)
        : [];

    const payload = {
      name: formData.get("name"),
      email: formData.get("email"),
      city: formData.get("city"),
      project: formData.get("project"),
      interests
    };

    try {
      const data = await api("/members", {
        method: "POST",
        body: JSON.stringify(payload)
      });
      if (data.token) localStorage.setItem(LS_MEMBER_TOKEN, data.token);
      if (data?.item?.name) localStorage.setItem(LS_MEMBER_NAME, data.item.name);
      message.textContent = "Registro listo. Ya tienes acceso a la aplicación.";
      message.className = "form-message ok";
      form.reset();
      refreshAuthUi();
      await loadPosts();
    } catch (err) {
      message.textContent = err.message || "No se pudo registrar tu info.";
      message.className = "form-message error";
    }
  });
}

function setupLoginForm() {
  const form = document.getElementById("login-form");
  const message = document.getElementById("login-message");
  const emailInput = document.getElementById("loginEmail");
  if (!form || !message || !emailInput) return;

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    message.textContent = "Iniciando sesión...";
    message.className = "form-message";

    const email = String(emailInput.value || "").trim();
    try {
      const data = await api("/auth/login", {
        method: "POST",
        body: JSON.stringify({ email }),
        auth: "none"
      });
      if (data.token) localStorage.setItem(LS_MEMBER_TOKEN, data.token);
      if (data?.item?.name) localStorage.setItem(LS_MEMBER_NAME, data.item.name);
      message.textContent = "Listo. Ya tienes acceso.";
      message.className = "form-message ok";
      refreshAuthUi();
      await loadPosts();
    } catch (err) {
      message.textContent = err.message || "No se pudo iniciar sesión.";
      message.className = "form-message error";
    }
  });
}

function setupPostForm() {
  const form = document.getElementById("post-form");
  const message = document.getElementById("post-message");
  if (!form || !message) return;

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    message.textContent = "Publicando...";
    message.className = "form-message";

    const fd = new FormData();
    const photo = form.querySelector("#photo")?.files?.[0];
    const caption = String(form.querySelector("#caption")?.value || "").trim();
    const kind = String(form.querySelector("#kind")?.value || "negocio");
    const name = localStorage.getItem(LS_MEMBER_NAME)?.trim() || "";

    if (!localStorage.getItem(LS_MEMBER_TOKEN)) {
      message.textContent = "Primero inicia sesión como socia.";
      message.className = "form-message error";
      return;
    }

    if (photo) {
      fd.append("photo", photo);
      fd.append("caption", caption);
      fd.append("kind", kind);
      if (name) fd.append("authorName", name);
    } else if (caption) {
      fd.append("title", caption.length > 120 ? `${caption.slice(0, 117)}...` : caption);
      fd.append("body", caption);
      fd.append("kind", kind);
      if (name) fd.append("authorName", name);
    } else {
      message.textContent = "Elige una foto o escribe un texto.";
      message.className = "form-message error";
      return;
    }

    try {
      await api("/posts", {
        method: "POST",
        body: fd
      });
      message.textContent = "Publicado en el feed.";
      message.className = "form-message ok";
      form.reset();
      await loadPosts();
    } catch (err) {
      message.textContent = err.message || "No se pudo publicar.";
      message.className = "form-message error";
    }
  });
}

function setupAuthUi() {
  const status = document.getElementById("auth-status");
  const logoutBtn = document.getElementById("logout");
  const adminOpen = document.getElementById("admin-open");
  const adminDialog = document.getElementById("admin-dialog");
  const adminLogin = document.getElementById("admin-login");
  const adminLoad = document.getElementById("admin-load");
  const adminPassword = document.getElementById("adminPassword");
  const adminMessage = document.getElementById("admin-message");
  const adminMembers = document.getElementById("admin-members");

  if (logoutBtn) {
    logoutBtn.addEventListener("click", async () => {
      localStorage.removeItem(LS_MEMBER_TOKEN);
      refreshAuthUi();
      await loadPosts();
    });
  }

  if (adminOpen && adminDialog) {
    adminOpen.addEventListener("click", () => adminDialog.showModal());
  }

  if (adminLogin) {
    adminLogin.addEventListener("click", async () => {
      if (!adminPassword || !adminMessage) return;
      adminMessage.textContent = "Entrando...";
      adminMessage.className = "form-message";
      try {
        const data = await api("/admin/login", {
          method: "POST",
          body: JSON.stringify({ password: adminPassword.value }),
          auth: "none"
        });
        localStorage.setItem(LS_ADMIN_TOKEN, data.token);
        adminMessage.textContent = "Sesión de admin lista.";
        adminMessage.className = "form-message ok";
      } catch (err) {
        adminMessage.textContent = err.message || "No se pudo iniciar sesión.";
        adminMessage.className = "form-message error";
      }
    });
  }

  if (adminLoad) {
    adminLoad.addEventListener("click", async () => {
      if (!adminMessage || !adminMembers) return;
      adminMessage.textContent = "Cargando altas...";
      adminMessage.className = "form-message";
      adminMembers.innerHTML = "";
      try {
        const data = await api("/admin/members", { auth: "admin" });
        const items = data.items || [];
        if (!items.length) {
          adminMessage.textContent = "No hay altas registradas aún.";
          adminMessage.className = "form-message";
          return;
        }
        adminMessage.textContent = `Altas: ${items.length}`;
        adminMessage.className = "form-message ok";
        for (const m of items) {
          const li = document.createElement("li");
          li.className = "member";
          li.innerHTML = `
            <strong>${escapeHtml(m.name || "")}</strong>
            <small>${escapeHtml(m.email || "")}${m.city ? " · " + escapeHtml(m.city) : ""}</small>
            <small>${m.project ? "Proyecto: " + escapeHtml(m.project) : ""}</small>
          `;
          adminMembers.appendChild(li);
        }
      } catch (err) {
        adminMessage.textContent = err.message || "No se pudo cargar la lista.";
        adminMessage.className = "form-message error";
      }
    });
  }

  function refresh() {
    if (!status) return;
    const hasMember = Boolean(localStorage.getItem(LS_MEMBER_TOKEN));
    const name = localStorage.getItem(LS_MEMBER_NAME);
    status.textContent = hasMember
      ? `Estado: con acceso${name ? " · " + name : ""}`
      : "Estado: sin sesión";
  }

  window.refreshAuthUi = refresh;
  refresh();
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

setupMemberForm();
setupLoginForm();
setupPostForm();
setupAuthUi();
(async () => {
  await restoreSession();
  await loadPosts();
})();

