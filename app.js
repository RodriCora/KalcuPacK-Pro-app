// ==========================================
// <!-- 1. CONFIGURACIÓN DE DATOS Y PRECIOS -->
// ==========================================
// --- Forzar Modo Oscuro por Defecto ---
document.documentElement.setAttribute("data-theme", "dark");
localStorage.setItem("theme", "dark");

// ---------------------------------------------------------------------------
// 🔄 SISTEMA DE VERSIÓN DE PRECIOS (Evita que el celular guarde los viejos)
// Cada vez que modifiques los precios aquí abajo y subas a GitHub, 
// cambia este texto (ej: de "v1" a "v2", "v3", etc.) para que se actualicen solos.
// ---------------------------------------------------------------------------
const VERSION_PRECIOS = "v1"; 

if (localStorage.getItem("versionPrecios") !== VERSION_PRECIOS) {
    localStorage.removeItem("misPrecios");
    localStorage.setItem("versionPrecios", VERSION_PRECIOS);
}

let precios = JSON.parse(localStorage.getItem("misPrecios")) || {
    A: { paquete: 2733.89, gestion: 2733.89, retiro: 2512.91, retiroExtra: 502.58, extra: 502.58, movistar: 3045.75 },
    B: { paquete: 2512.91, gestion: 2512.91, retiro: 2026.87, retiroExtra: 405.26, extra: 405.26, movistar: 3045.75 },
    global: { tarjeta: 1727.28 }
};

const barriosPorZona = {
    A: ["Allan", "Bosques", "Ranelagh", "Vatteone"],
    B: ["Berazategui", "Bernal", "Calzada", "Claypole", "Quilmes", "Solano", "Wilde"]
};

let currentScreen = 0;
const fmt = new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS' });

let data = {
    zona: "", barrio: "", paquetes: 0, paqueteExtra: 0,
    movistar: 0, tarjetas: 0, retiros: 0, retiroExtra: 0, gestiones: 0
};

let selectBarrio, nextBarrioBtn, histDiv, histTotalMonto, histTitulo;

// ==========================================
// <!-- 2. NAVEGACIÓN -->
// ==========================================

function showScreen(indexOrId) {
    const todasLasScreens = document.querySelectorAll(".screen");
    todasLasScreens.forEach(s => {
        s.classList.remove("active");
        s.style.display = "none";
    });

    let target;
    if (typeof indexOrId === "string") {
        target = document.getElementById(indexOrId);
    } else {
        target = todasLasScreens[indexOrId];
    }

    if (target) {
        target.classList.add("active");
        target.style.display = "flex"; 
        currentScreen = Array.from(todasLasScreens).indexOf(target);
        window.scrollTo(0, 0);
    } else {
        const home = document.getElementById("homeScreen");
        if (home) {
            home.classList.add("active");
            home.style.display = "flex";
        }
    }
}

function goHome() {
    resetData();
    document.querySelectorAll("input").forEach(i => {
        if (i.type === "number" && i.dataset.key) i.value = 0;
    });
   
    document.querySelectorAll(".subtotal-pantalla").forEach(el => el.textContent = fmt.format(0));

    const editIndex = document.getElementById("editIndex");
    if (editIndex) editIndex.value = "-1";

    const btnEliminar = document.getElementById("btnEliminarEntrada");
    if (btnEliminar) btnEliminar.style.display = "none";
   
    if (selectBarrio) {
        selectBarrio.innerHTML = '<option value="">Seleccionar barrio...</option>';
        if (nextBarrioBtn) nextBarrioBtn.disabled = true;
    }
    showScreen("homeScreen");
}

function resetData() {
    data = { zona: "", barrio: "", paquetes: 0, paqueteExtra: 0, movistar: 0, tarjetas: 0, retiros: 0, retiroExtra: 0, gestiones: 0 };
}

// ==========================================
// <!-- 3. LÓGICA DE CÁLCULO -->
// ==========================================

function calcularTotal() {
    const z = data.zona;
    const p = precios[z];
    if (!z || !p) return 0;

    return (data.paquetes * p.paquete) +
           (data.paqueteExtra * p.extra) +
           (data.movistar * p.movistar) +
           (data.tarjetas * (precios.global?.tarjeta || 0)) +
           (data.retiros * p.retiro) +
           (data.retiroExtra * (p.retiroExtra ?? p.extra)) +
           (data.gestiones * p.gestion);
}

function actualizarDataYSubtotales() {
    document.querySelectorAll("input[data-key]").forEach(input => {
        data[input.dataset.key] = Number(input.value) || 0;
    });

    const z = data.zona;
    const p = precios[z];
    if (!z || !p) return;

    escribirSubtotal("subtotal-paquetes", (data.paquetes * p.paquete) + (data.paqueteExtra * p.extra));
    escribirSubtotal("subtotal-movistar", (data.movistar * p.movistar));
    escribirSubtotal("subtotal-tarjetas", (data.tarjetas * (precios.global?.tarjeta || 0)));
    escribirSubtotal("subtotal-retiros", (data.retiros * p.retiro) + (data.retiroExtra * (p.retiroExtra ?? p.extra)));
    escribirSubtotal("subtotal-gestiones", (data.gestiones * p.gestion));
}

function escribirSubtotal(idElemento, monto) {
    const el = document.getElementById(idElemento);
    if (el) el.textContent = fmt.format(monto);
}

function renderSummary() {
    const total = calcularTotal();
    const summary = document.querySelector(".summary");
    if (summary) {
        summary.innerHTML = `
            <p><strong>📍 Zona ${data.zona} - ${data.barrio}</strong></p>
            <hr>
            <p>📦 Paquetes: ${data.paquetes} (Extra: ${data.paqueteExtra})</p>
            <p>📱 Movistar: ${data.movistar} | 💳 Tarjetas: ${data.tarjetas}</p>
            <p>🚚 Retiros: ${data.retiros} (Extra: ${data.retiroExtra})</p>
            <p>📝 Gestiones: ${data.gestiones}</p>
        `;
    }
    const montoTotal = document.getElementById("montoTotalResumen");
    if (montoTotal) montoTotal.textContent = `TOTAL: ${fmt.format(total)}`;
}

// ==========================================
// <!-- 4. HISTORIAL Y ADMIN -->
// ==========================================

function editarEntrada(index) {
    const historial = JSON.parse(localStorage.getItem("historial")) || [];
    const h = historial[index];
    if (!h) return;
    resetData();

    const editIndex = document.getElementById("editIndex");
    if (editIndex) editIndex.value = index;

    const btnEliminar = document.getElementById("btnEliminarEntrada");
    if (btnEliminar) btnEliminar.style.display = "block";

    Object.keys(data).forEach(key => {
        if (h[key] !== undefined) {
            data[key] = h[key];
            const input = document.querySelector(`input[data-key="${key}"]`);
            if (input) input.value = h[key];
        }
    });

    const partes = h.fecha.split('/');
    const fechaEntrada = document.getElementById("fechaEntrada");
    if (fechaEntrada) fechaEntrada.value = `${partes[2]}-${partes[1]}-${partes[0]}`;

    data.zona = h.zona;
    showScreen(1);
    setTimeout(() => {
        cargarBarrios(h.zona);
        if (selectBarrio) selectBarrio.value = h.barrio;
        if (nextBarrioBtn) nextBarrioBtn.disabled = false;
        actualizarDataYSubtotales();
    }, 100);
}

function eliminarEntradaActual() {
    const editIndex = document.getElementById("editIndex");
    const index = editIndex ? parseInt(editIndex.value) : -1;
    if (index > -1 && confirm("¿Seguro que querés eliminar este registro?")) {
        const historial = JSON.parse(localStorage.getItem("historial")) || [];
        historial.splice(index, 1);
        localStorage.setItem("historial", JSON.stringify(historial));
        alert("Registro eliminado");
        goHome();
    }
}

function limpiarHistorialCompleto() {
    if (confirm("⚠️ ¿Estás seguro? Se borrarán TODOS los registros. Esta acción no se puede deshacer.")) {
        localStorage.removeItem("historial");
        alert("Historial vaciado.");
        goHome(); 
    }
}

function cargarBarrios(zona) {
    if (!selectBarrio) return;
    selectBarrio.innerHTML = '<option value="">Seleccionar barrio...</option>';
    if (barriosPorZona[zona]) {
        barriosPorZona[zona].forEach(b => {
            const opt = document.createElement("option");
            opt.value = b; opt.textContent = b;
            selectBarrio.appendChild(opt);
        });
    }
}

function actualizarSelectorMeses() {
    const historial = JSON.parse(localStorage.getItem("historial")) || [];
    const selector = document.getElementById("filtroMes");
    if (!selector) return;
    const mesesOrden = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"];
    let mesesUnicos = [...new Set(historial.map(h => h.mesAno))];
    mesesUnicos.sort((a, b) => {
        const [mesA, anoA] = a.split(" ");
        const [mesB, anoB] = b.split(" ");
        if (anoA !== anoB) return anoA - anoB;
        return mesesOrden.indexOf(mesA) - mesesOrden.indexOf(mesB);
    });
    selector.innerHTML = mesesUnicos.length ? "" : '<option>Sin datos</option>';
    mesesUnicos.forEach(m => {
        const opt = document.createElement("option");
        opt.value = m; opt.textContent = m;
        selector.appendChild(opt);
    });
    const ahora = new Date();
    const mesAnoHoy = `${mesesOrden[ahora.getMonth()]} ${ahora.getFullYear()}`;
    if (mesesUnicos.includes(mesAnoHoy)) selector.value = mesAnoHoy;
    else if (mesesUnicos.length > 0) selector.selectedIndex = mesesUnicos.length - 1;
}

function renderVistaHistorial(tipo) {
    const historial = JSON.parse(localStorage.getItem("historial")) || [];
    const filtroMes = document.getElementById("filtroMes");
    const mesSel = filtroMes ? filtroMes.value : "";
    if (!histDiv || !histTitulo || !histTotalMonto) return;
    histDiv.innerHTML = "";
    let acumulado = 0;
    const filtrados = historial.map((h, i) => ({...h, idxOrig: i})).filter(h => h.mesAno === mesSel);
    filtrados.forEach(h => acumulado += h.montoTotal);

    if (tipo === "parcial") {
        histTitulo.textContent = `Acumulado ${mesSel}`;
        const pTotal = document.createElement("div");
        pTotal.style = "display: flex; flex-direction: column; align-items: center; justify-content: center; height: 200px; text-align: center;";
        pTotal.innerHTML = `<div style="color: #666; font-size: 16px; margin-bottom: 10px;">TOTAL HASTA EL MOMENTO</div>
                            <div style="font-size: 42px; font-weight: 900; color: var(--primary);text-shadow: 0 0 4px var(--glow);">${fmt.format(acumulado)}</div>`;
        histDiv.appendChild(pTotal);
        histTotalMonto.style.display = "none";
    } else {
        histTotalMonto.style.display = "block";
        histTitulo.textContent = `Detalle: ${mesSel}`;
        filtrados.forEach(h => {
            const item = document.createElement("div");
            item.className = "historial-item"; 
            item.style = "padding: 15px; margin-bottom: 10px; background: #fff; border-left: 5px solid #5b1e8f; border-radius: 10px; position:relative; box-shadow: 0 2px 5px rgba(0,0,0,0.1);";
            item.innerHTML = `<button onclick="editarEntrada(${h.idxOrig})" style="position:absolute; right:10px; top:10px; background:none; border:none; font-size:18px;">✏️</button>
                <div style="font-size:12px; color:#666;">${h.fecha} | ${h.barrio}</div>
                <div style="font-weight:bold; color:#d32f2f;">${fmt.format(h.montoTotal)}</div>
                <div style="font-size:11px;">Paq: ${h.paquetes} | Mov: ${h.movistar} | Ret: ${h.retiros}</div>`;
            histDiv.appendChild(item);
        });
        histTotalMonto.textContent = `TOTAL ${mesSel.toUpperCase()}: ${fmt.format(acumulado)}`;
    }
}

// ==========================================
// <!-- 4B. ADMIN DE PRECIOS -->
// ==========================================

function cargarPreciosEnAdmin() {
    const poner = (id, valor) => {
        const el = document.getElementById(id);
        if (el) el.value = valor;
    };
    poner("p_A_paq", precios.A.paquete);
    poner("p_A_ext", precios.A.extra);
    poner("p_A_ret", precios.A.retiro);
    poner("p_A_rext", precios.A.retiroExtra);
    poner("p_B_paq", precios.B.paquete);
    poner("p_B_ext", precios.B.extra);
    poner("p_B_ret", precios.B.retiro);
    poner("p_B_rext", precios.B.retiroExtra);
    poner("p_tarjeta", precios.global.tarjeta);
    poner("p_movistar", precios.A.movistar);
}

function guardarPreciosAdmin() {
    const leer = (id, valorActual) => {
        const el = document.getElementById(id);
        const numero = el ? parseFloat(el.value) : NaN;
        return isNaN(numero) ? valorActual : numero;
    };

    precios.A.paquete = leer("p_A_paq", precios.A.paquete);
    precios.A.gestion = precios.A.paquete;
    precios.A.extra = leer("p_A_ext", precios.A.extra);
    precios.A.retiro = leer("p_A_ret", precios.A.retiro);
    precios.A.retiroExtra = leer("p_A_rext", precios.A.retiroExtra);

    precios.B.paquete = leer("p_B_paq", precios.B.paquete);
    precios.B.gestion = precios.B.paquete;
    precios.B.extra = leer("p_B_ext", precios.B.extra);
    precios.B.retiro = leer("p_B_ret", precios.B.retiro);
    precios.B.retiroExtra = leer("p_B_rext", precios.B.retiroExtra);

    precios.global.tarjeta = leer("p_tarjeta", precios.global.tarjeta);

    const movistar = leer("p_movistar", precios.A.movistar);
    precios.A.movistar = movistar;
    precios.B.movistar = movistar;

    localStorage.setItem("misPrecios", JSON.stringify(precios));
    actualizarDataYSubtotales();
    alert("💾 Precios guardados");
}

// ==========================================
// <!-- 5. INICIALIZACIÓN -->
// ==========================================

function iniciarApp() {
    selectBarrio = document.getElementById("selectBarrio");
    nextBarrioBtn = document.getElementById("nextBarrio");
    histDiv = document.querySelector(".historial");
    histTotalMonto = document.getElementById("histTotalMonto");
    histTitulo = document.getElementById("histTitulo");

    const splash = document.getElementById("splashScreen");
    if (splash) {
        setTimeout(() => {
            splash.style.opacity = "0";
            setTimeout(() => {
                splash.style.display = "none";
                showScreen("homeScreen");
            }, 600);
        }, 3000);
    } else {
        showScreen("homeScreen");
    }

    selectBarrio?.addEventListener("change", () => {
        if (nextBarrioBtn) nextBarrioBtn.disabled = (selectBarrio.value === "");
    });

    document.getElementById("btnEliminarEntrada")?.addEventListener("click", eliminarEntradaActual);
    document.getElementById("btnHBorrar")?.addEventListener("click", limpiarHistorialCompleto);

    document.getElementById("btnNuevo")?.addEventListener("click", () => {
        goHome();
        const hoy = new Date();
        const fechaLocal = `${hoy.getFullYear()}-${String(hoy.getMonth() + 1).padStart(2, '0')}-${String(hoy.getDate()).padStart(2, '0')}`;
        const fechaEntrada = document.getElementById("fechaEntrada");
        if (fechaEntrada) fechaEntrada.value = fechaLocal;
        showScreen(1);
    });

    document.getElementById("btnHistorial")?.addEventListener("click", () => {
        actualizarSelectorMeses();
        showScreen(9);
    });

    document.getElementById("btnConfig")?.addEventListener("click", () => {
        const loginAdmin = document.getElementById("loginAdmin");
        const formPrecios = document.getElementById("formPrecios");
        if (loginAdmin) loginAdmin.style.display = "block";
        if (formPrecios) formPrecios.style.display = "none";
        showScreen(11);
    });

    document.querySelectorAll(".zona-btn").forEach(btn => {
        btn.addEventListener("click", () => {
            data.zona = btn.getAttribute("data-zona");
            cargarBarrios(data.zona);
            showScreen(2);
        });
    });

    document.querySelectorAll(".next-btn").forEach(btn => {
        btn.addEventListener("click", () => {
            if (currentScreen === 2 && selectBarrio) data.barrio = selectBarrio.value;
            let next = currentScreen + 1;
            if (next === 8) renderSummary();
            showScreen(next);
        });
    });

    document.querySelectorAll(".back-btn").forEach(btn => {
        btn.addEventListener("click", () => {
            if (currentScreen === 1 || currentScreen === 9) goHome();
            else showScreen(currentScreen - 1);
        });
    });

    document.querySelector(".finish-btn")?.addEventListener("click", () => {
        const totalDia = calcularTotal();
        const historial = JSON.parse(localStorage.getItem("historial")) || [];
        const editIndexEl = document.getElementById("editIndex");
        const editIndex = editIndexEl ? parseInt(editIndexEl.value) : -1;
        const fechaEntrada = document.getElementById("fechaEntrada");
        const f = new Date((fechaEntrada ? fechaEntrada.value : "") + "T12:00:00");
        const meses = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"];
        const nuevo = { mesAno: `${meses[f.getMonth()]} ${f.getFullYear()}`, fecha: f.toLocaleDateString('es-AR'), montoTotal: totalDia, ...data };
        if (editIndex > -1) historial[editIndex] = nuevo; else historial.push(nuevo);
        localStorage.setItem("historial", JSON.stringify(historial));
        alert("✅ Guardado");
        goHome();
    });

    document.getElementById("btnHParcial")?.addEventListener("click", () => { renderVistaHistorial("parcial"); showScreen(10); });
    document.getElementById("btnHCompleto")?.addEventListener("click", () => { renderVistaHistorial("completo"); showScreen(10); });

    document.querySelectorAll(".counter").forEach(counter => {
        const input = counter.querySelector("input");
        const plusBtn = counter.querySelector(".plus-btn");
        const minusBtn = counter.querySelector(".minus-btn");
        if (!input || !plusBtn || !minusBtn) return;
        plusBtn.onclick = () => { input.value = (Number(input.value) || 0) + 1; actualizarDataYSubtotales(); };
        minusBtn.onclick = () => { input.value = Math.max(0, (Number(input.value) || 0) - 1); actualizarDataYSubtotales(); };
    });

    document.getElementById("btnEntrarAdmin")?.addEventListener("click", () => {
        const pinAdmin = document.getElementById("pinAdmin");
        if (pinAdmin && pinAdmin.value === "1234") {
            const loginAdmin = document.getElementById("loginAdmin");
            const formPrecios = document.getElementById("formPrecios");
            if (loginAdmin) loginAdmin.style.display = "none";
            if (formPrecios) formPrecios.style.display = "block";
            cargarPreciosEnAdmin();
        } else {
            alert("PIN incorrecto");
        }
    });

    document.getElementById("btnGuardarPrecios")?.addEventListener("click", guardarPreciosAdmin);

    const btnDark = document.getElementById("btnDarkMode");
    if (localStorage.getItem("theme") === "dark") document.documentElement.setAttribute("data-theme", "dark");
    btnDark?.addEventListener("click", () => {
        let isDark = document.documentElement.getAttribute("data-theme") === "dark";
        document.documentElement.setAttribute("data-theme", isDark ? "light" : "dark");
        localStorage.setItem("theme", isDark ? "light" : "dark");
    });
}

window.onload = iniciarApp;

// ==========================================
// <!-- 6. SERVICE WORKER E INSTALACIÓN -->
// ==========================================

if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => {
        navigator.serviceWorker.register("./sw.js")
            .then(reg => console.log("SW registrado", reg))
            .catch(err => console.log("Error:", err));
    });
}

let deferredPrompt;
const installBtn = document.getElementById('btnInstalar');

const esApp = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone;

window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e;
    if (!esApp && installBtn) {
        installBtn.style.display = 'block';
    }
});

setTimeout(() => {
    if (!esApp && installBtn && installBtn.style.display === 'none') {
        installBtn.style.display = 'block';
        installBtn.innerHTML = "📲 ¿Cómo instalar en este celu?";
        installBtn.onclick = () => {
            alert("Para instalar:\n1. Tocá los 3 puntitos del navegador.\n2. Buscá 'Instalar' o 'Agregar a pantalla de inicio'.");
        };
    }
}, 3000);

installBtn?.addEventListener('click', async () => {
    if (deferredPrompt) {
        deferredPrompt.prompt();
        const { outcome } = await deferredPrompt.userChoice;
        if (outcome === 'accepted' && installBtn) installBtn.style.display = 'none';
        deferredPrompt = null;
    }
});

window.addEventListener('appinstalled', () => {
    if (installBtn) installBtn.style.display = 'none';
});

if (esApp && installBtn) {
    installBtn.style.display = 'none';
}
