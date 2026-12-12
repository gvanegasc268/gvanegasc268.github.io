(() => {
  "use strict";

  const reducir = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const punteroFino = matchMedia("(hover: hover) and (pointer: fine)").matches;
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];

  const anio = $("#anio");
  if (anio) anio.textContent = String(new Date().getFullYear());

  /* ---------- Nombre letra por letra ---------- */
  const tonos = [[94, 234, 212], [34, 211, 238], [96, 165, 250]];
  const mezclar = (t) => {
    const tramo = t * (tonos.length - 1);
    const i = Math.min(Math.floor(tramo), tonos.length - 2);
    const f = tramo - i;
    const [a, b] = [tonos[i], tonos[i + 1]];
    return `rgb(${a.map((v, k) => Math.round(v + (b[k] - v) * f)).join(" ")})`;
  };
  let orden = 0;
  $$(".nombre__linea").forEach((linea) => {
    const texto = linea.textContent;
    const degradado = linea.classList.contains("nombre__linea--degradado");
    linea.textContent = "";
    [...texto].forEach((letra, k) => {
      const s = document.createElement("span");
      s.className = "letra";
      s.textContent = letra;
      s.setAttribute("aria-hidden", "true");
      s.style.setProperty("--i", String(orden++));
      if (degradado) s.style.color = mezclar(texto.length > 1 ? k / (texto.length - 1) : 0);
      linea.appendChild(s);
    });
    linea.classList.add("dividido");
  });

  /* ---------- Frases que se escriben ---------- */
  const maquina = $(".maquina__texto");
  if (maquina && !reducir) {
    const frases = JSON.parse(maquina.dataset.frases);
    let f = 0;
    let c = frases[0].length;
    let borrando = true;
    const paso = () => {
      if (borrando) {
        c -= 1;
        maquina.textContent = frases[f].slice(0, c);
        if (c <= 0) {
          borrando = false;
          f = (f + 1) % frases.length;
          setTimeout(paso, 380);
        } else {
          setTimeout(paso, 24);
        }
        return;
      }
      c += 1;
      maquina.textContent = frases[f].slice(0, c);
      if (c >= frases[f].length) {
        borrando = true;
        setTimeout(paso, 2400);
      } else {
        setTimeout(paso, 48 + Math.random() * 42);
      }
    };
    setTimeout(paso, 3400);
  }

  /* ---------- Aparición al hacer scroll ---------- */
  const alVer = new IntersectionObserver((entradas) => {
    entradas.forEach((e) => {
      if (!e.isIntersecting) return;
      e.target.classList.add("visible");
      alVer.unobserve(e.target);
      e.target.dispatchEvent(new CustomEvent("visible"));
    });
  }, { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });
  $$(".revelar").forEach((el) => alVer.observe(el));

  /* ---------- Código que se escribe solo ---------- */
  const codigo = $(".codigo");
  if (codigo) {
    codigo.addEventListener("visible", () => {
      const lineas = $$(".codigo__cuerpo .linea", codigo);
      const pruebas = $$(".prueba", codigo);
      if (reducir) {
        lineas.forEach((l) => l.classList.add("escrita"));
        pruebas.forEach((p) => p.classList.add("visible"));
        return;
      }
      let t = 500;
      lineas.forEach((l) => {
        const n = Math.max(l.textContent.length, 1);
        const dur = Math.min(60 + n * 30, 650);
        l.style.setProperty("--n", String(n));
        l.style.setProperty("--dur", `${dur}ms`);
        setTimeout(() => {
          l.classList.add("escribiendo");
          setTimeout(() => {
            l.classList.remove("escribiendo");
            l.classList.add("escrita");
          }, dur + 30);
        }, t);
        t += dur + 70;
      });
      pruebas.forEach((p, k) => setTimeout(() => p.classList.add("visible"), t + 300 + k * 450));
    }, { once: true });
  }

  /* ---------- Cifras que cuentan ---------- */
  $$("[data-contar]").forEach((el) => {
    const fin = Number(el.dataset.contar);
    const cifra = el.closest(".cifra");
    if (reducir || fin <= 1 || !cifra) return;
    el.textContent = "0";
    cifra.addEventListener("visible", () => {
      setTimeout(() => {
        const inicio = performance.now();
        const cuadro = (ahora) => {
          const p = Math.min((ahora - inicio) / 1300, 1);
          el.textContent = String(Math.round(fin * (1 - Math.pow(1 - p, 3))));
          if (p < 1) requestAnimationFrame(cuadro);
        };
        requestAnimationFrame(cuadro);
      }, 900);
    }, { once: true });
  });

  /* ---------- Barra, progreso y línea de tiempo ---------- */
  const progreso = $(".progreso span");
  const barra = $("#barra");
  const eje = $(".linea-tiempo__eje span");
  const lineaTiempo = $(".linea-tiempo");
  let ultimoY = window.scrollY;
  let pendiente = false;
  const alDesplazar = () => {
    pendiente = false;
    const y = window.scrollY;
    const alto = document.documentElement.scrollHeight - window.innerHeight;
    progreso.style.transform = `scaleX(${alto > 0 ? Math.min(y / alto, 1) : 0})`;
    barra.classList.toggle("desplazada", y > 30);
    if (y > 500 && y > ultimoY + 6) barra.classList.add("oculta");
    else if (y < ultimoY - 6 || y < 500) barra.classList.remove("oculta");
    ultimoY = y;
    if (eje && lineaTiempo) {
      const r = lineaTiempo.getBoundingClientRect();
      const p = Math.min(Math.max((window.innerHeight * 0.8 - r.top) / r.height, 0), 1);
      eje.style.transform = `scaleY(${p})`;
    }
  };
  window.addEventListener("scroll", () => {
    if (!pendiente) {
      pendiente = true;
      requestAnimationFrame(alDesplazar);
    }
  }, { passive: true });
  alDesplazar();

  const enlaces = $$(".barra__enlaces a");
  const porId = new Map(enlaces.map((a) => [a.getAttribute("href").slice(1), a]));
  const seccionActiva = new IntersectionObserver((entradas) => {
    entradas.forEach((e) => {
      if (!e.isIntersecting) return;
      enlaces.forEach((a) => {
        a.classList.remove("activo");
        a.removeAttribute("aria-current");
      });
      const a = porId.get(e.target.id);
      if (a) {
        a.classList.add("activo");
        a.setAttribute("aria-current", "true");
      }
    });
  }, { rootMargin: "-45% 0px -50% 0px" });
  porId.forEach((_, id) => {
    const s = document.getElementById(id);
    if (s) seccionActiva.observe(s);
  });

  /* ---------- Efectos de cursor ---------- */
  if (punteroFino) {
    const foco = $(".foco-cursor");
    let fx = window.innerWidth / 2;
    let fy = window.innerHeight / 2;
    let cx = fx;
    let cy = fy;
    let siguiendo = false;
    const seguir = () => {
      cx += (fx - cx) * 0.14;
      cy += (fy - cy) * 0.14;
      foco.style.transform = `translate3d(${cx - 280}px, ${cy - 280}px, 0)`;
      if (Math.abs(fx - cx) + Math.abs(fy - cy) > 0.4) requestAnimationFrame(seguir);
      else siguiendo = false;
    };
    window.addEventListener("pointermove", (e) => {
      fx = e.clientX;
      fy = e.clientY;
      document.body.classList.add("con-cursor");
      if (reducir) {
        foco.style.transform = `translate3d(${fx - 280}px, ${fy - 280}px, 0)`;
      } else if (!siguiendo) {
        siguiendo = true;
        requestAnimationFrame(seguir);
      }
    }, { passive: true });
    document.documentElement.addEventListener("pointerleave", () => document.body.classList.remove("con-cursor"));

    $$(".brillo").forEach((el) => {
      el.addEventListener("pointermove", (e) => {
        const r = el.getBoundingClientRect();
        el.style.setProperty("--x", `${e.clientX - r.left}px`);
        el.style.setProperty("--y", `${e.clientY - r.top}px`);
      });
    });

    if (!reducir) {
      $$(".inclinar").forEach((el) => {
        el.addEventListener("pointermove", (e) => {
          const r = el.getBoundingClientRect();
          const nx = (e.clientX - r.left) / r.width - 0.5;
          const ny = (e.clientY - r.top) / r.height - 0.5;
          const angulo = Math.hypot(nx, ny) * 11;
          if (angulo < 0.05) return;
          el.classList.add("inclinado");
          el.style.rotate = `${(-ny).toFixed(3)} ${nx.toFixed(3)} 0 ${angulo.toFixed(2)}deg`;
        });
        el.addEventListener("pointerleave", () => {
          el.classList.remove("inclinado");
          el.style.rotate = "";
        });
      });

      $$(".magnetico").forEach((el) => {
        el.addEventListener("pointermove", (e) => {
          const r = el.getBoundingClientRect();
          const dx = e.clientX - (r.left + r.width / 2);
          const dy = e.clientY - (r.top + r.height / 2);
          el.style.translate = `${(dx * 0.18).toFixed(1)}px ${(dy * 0.28).toFixed(1)}px`;
        });
        el.addEventListener("pointerleave", () => {
          el.style.translate = "";
        });
      });
    }
  }

  /* ---------- Red de datos de la portada ---------- */
  const lienzo = $(".portada__red");
  if (lienzo && lienzo.getContext) {
    const ctx = lienzo.getContext("2d");
    const DIST = 140;
    let ancho = 0;
    let alto = 0;
    let puntos = [];
    let raton = { x: -9999, y: -9999 };
    let enVista = true;
    let corriendo = false;

    const medir = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const r = lienzo.getBoundingClientRect();
      ancho = r.width;
      alto = r.height;
      lienzo.width = Math.round(ancho * dpr);
      lienzo.height = Math.round(alto * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = Math.min(Math.round((ancho * alto) / 15000), 110);
      puntos = Array.from({ length: n }, () => ({
        x: Math.random() * ancho,
        y: Math.random() * alto,
        vx: (Math.random() - 0.5) * 0.34,
        vy: (Math.random() - 0.5) * 0.34,
        r: Math.random() * 1.6 + 0.6,
        fase: Math.random() * Math.PI * 2,
      }));
    };

    const dibujar = (t) => {
      ctx.clearRect(0, 0, ancho, alto);
      for (const p of puntos) {
        if (!reducir) {
          p.x += p.vx;
          p.y += p.vy;
          if (p.x < -20) p.x = ancho + 20; else if (p.x > ancho + 20) p.x = -20;
          if (p.y < -20) p.y = alto + 20; else if (p.y > alto + 20) p.y = -20;
          const dx = p.x - raton.x;
          const dy = p.y - raton.y;
          const d = Math.hypot(dx, dy);
          if (d < 110 && d > 0.1) {
            p.x += (dx / d) * 0.45;
            p.y += (dy / d) * 0.45;
          }
        }
      }
      ctx.lineWidth = 0.7;
      for (let i = 0; i < puntos.length; i += 1) {
        const a = puntos[i];
        for (let j = i + 1; j < puntos.length; j += 1) {
          const b = puntos[j];
          const dx = a.x - b.x;
          const dy = a.y - b.y;
          const d2 = dx * dx + dy * dy;
          if (d2 < DIST * DIST) {
            ctx.strokeStyle = `rgba(45, 212, 191, ${((1 - Math.sqrt(d2) / DIST) * 0.32).toFixed(3)})`;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
          }
        }
        const dm = Math.hypot(a.x - raton.x, a.y - raton.y);
        if (dm < 190) {
          ctx.strokeStyle = `rgba(56, 189, 248, ${((1 - dm / 190) * 0.5).toFixed(3)})`;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(raton.x, raton.y);
          ctx.stroke();
        }
      }
      for (const p of puntos) {
        const luz = reducir ? 0.7 : 0.55 + Math.sin(t / 900 + p.fase) * 0.35;
        ctx.fillStyle = `rgba(153, 246, 228, ${luz.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
      if (enVista && !reducir) requestAnimationFrame(dibujar);
      else corriendo = false;
    };

    const arrancar = () => {
      if (corriendo) return;
      corriendo = true;
      requestAnimationFrame(dibujar);
    };

    medir();
    arrancar();

    let espera;
    window.addEventListener("resize", () => {
      clearTimeout(espera);
      espera = setTimeout(() => {
        medir();
        if (reducir) arrancar();
      }, 180);
    });

    const portada = $(".portada");
    portada.addEventListener("pointermove", (e) => {
      const r = lienzo.getBoundingClientRect();
      raton = { x: e.clientX - r.left, y: e.clientY - r.top };
    }, { passive: true });
    portada.addEventListener("pointerleave", () => {
      raton = { x: -9999, y: -9999 };
    });

    new IntersectionObserver((entradas) => {
      enVista = entradas[0].isIntersecting;
      if (enVista) arrancar();
    }).observe(portada);
  }

  /* ---------- Etapas del dato ---------- */
  const etapas = $$(".etapa");
  const paneles = $$(".detalle");
  const avance = $(".tuberia__avance");
  const tuberia = $(".tuberia");
  if (etapas.length && tuberia) {
    const CICLO = 7000;
    let actual = 0;
    let automatico = !reducir;
    let visible = false;
    let temporizador;

    const reiniciar = () => {
      clearTimeout(temporizador);
      avance.classList.remove("corriendo");
      void avance.offsetWidth;
      if (automatico && visible) {
        avance.style.setProperty("--ciclo", `${CICLO}ms`);
        avance.classList.add("corriendo");
        temporizador = setTimeout(() => mostrar(actual + 1), CICLO);
      }
    };

    const mostrar = (i, enfocar) => {
      actual = (i + etapas.length) % etapas.length;
      etapas.forEach((b, k) => {
        const sel = k === actual;
        b.setAttribute("aria-selected", String(sel));
        b.tabIndex = sel ? 0 : -1;
        paneles[k].hidden = !sel;
      });
      if (enfocar) etapas[actual].focus();
      reiniciar();
    };

    etapas.forEach((b, k) => {
      b.addEventListener("click", () => {
        automatico = false;
        mostrar(k);
      });
      b.addEventListener("keydown", (e) => {
        const mov = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
        if (mov) {
          e.preventDefault();
          automatico = false;
          mostrar(actual + mov, true);
        } else if (e.key === "Home" || e.key === "End") {
          e.preventDefault();
          automatico = false;
          mostrar(e.key === "Home" ? 0 : etapas.length - 1, true);
        }
      });
    });

    new IntersectionObserver((entradas) => {
      visible = entradas[0].isIntersecting;
      reiniciar();
    }, { threshold: 0.35 }).observe(tuberia);
  }

  /* ---------- Mapa de arquitectura ---------- */
  const mapa = $(".mapa");
  if (mapa) {
    const flujos = $$(".flujo-m", mapa);
    const etiquetas = $$(".mapa__etiquetas g", mapa);
    const nodos = $$(".nodo", mapa);
    let fijo = null;

    const enfocar = (id) => {
      if (!id) {
        mapa.classList.remove("enfocado");
        [...flujos, ...etiquetas, ...nodos].forEach((el) => el.classList.remove("activo"));
        return;
      }
      const vecinos = new Set([id]);
      flujos.forEach((f) => {
        const toca = f.dataset.de === id || f.dataset.a === id;
        f.classList.toggle("activo", toca);
        if (toca) {
          vecinos.add(f.dataset.de);
          vecinos.add(f.dataset.a);
        }
      });
      etiquetas.forEach((g) => {
        const [de, a] = g.dataset.r.split(" ");
        g.classList.toggle("activo", de === id || a === id);
      });
      nodos.forEach((n) => n.classList.toggle("activo", vecinos.has(n.dataset.id)));
      mapa.classList.add("enfocado");
    };

    nodos.forEach((n) => {
      n.addEventListener("pointerenter", (e) => {
        if (e.pointerType !== "touch") enfocar(n.dataset.id);
      });
      n.addEventListener("pointerleave", (e) => {
        if (e.pointerType !== "touch") enfocar(fijo);
      });
      n.addEventListener("pointerup", (e) => {
        if (e.pointerType !== "touch") return;
        fijo = fijo === n.dataset.id ? null : n.dataset.id;
        enfocar(fijo);
      });
      n.addEventListener("focus", () => enfocar(n.dataset.id));
      n.addEventListener("blur", () => enfocar(fijo));
    });
    mapa.addEventListener("pointerup", (e) => {
      if (e.pointerType === "touch" && !e.target.closest(".nodo")) {
        fijo = null;
        enfocar(null);
      }
    });

    if (typeof mapa.pauseAnimations === "function") {
      if (reducir) {
        mapa.pauseAnimations();
      } else {
        new IntersectionObserver((entradas) => {
          if (entradas[0].isIntersecting) mapa.unpauseAnimations();
          else mapa.pauseAnimations();
        }).observe(mapa);
      }
    }
  }
})();
