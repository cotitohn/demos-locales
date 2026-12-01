"use strict";

function assertNumero() {
  if (typeof WHATSAPP_NUMBER !== "string" || !/^[0-9]{8,15}$/.test(WHATSAPP_NUMBER)) {
    throw new Error("Configurá WHATSAPP_NUMBER en js/config.js (solo dígitos, con código de país).");
  }
}

function enlaceWhatsApp(texto) {
  return "https://wa.me/" + WHATSAPP_NUMBER + "?text=" + encodeURIComponent(texto);
}

function aplicarEnlaces() {
  document.querySelectorAll("[data-wa-text]").forEach(function (el) {
    var texto = el.getAttribute("data-wa-text") || "";
    el.href = enlaceWhatsApp(texto);
    el.target = "_blank";
    el.rel = "noopener noreferrer";
  });
}

function formatFecha(iso) {
  var partes = String(iso || "").split("-");
  if (partes.length !== 3) return iso;
  var fecha = new Date(Number(partes[0]), Number(partes[1]) - 1, Number(partes[2]));
  if (Number.isNaN(fecha.getTime())) return iso;
  return new Intl.DateTimeFormat("es-HN", {
    day: "numeric",
    month: "long",
    year: "numeric"
  }).format(fecha);
}

function formatHora(valor) {
  var partes = String(valor || "").split(":");
  var h = Number(partes[0]);
  var min = partes[1] || "00";
  if (!Number.isFinite(h)) return valor;
  var sufijo = h >= 12 ? "p.m." : "a.m.";
  var h12 = h % 12;
  if (h12 === 0) h12 = 12;
  return h12 + ":" + min + " " + sufijo;
}

function hoyLocal() {
  var ahora = new Date();
  var mes = String(ahora.getMonth() + 1).padStart(2, "0");
  var dia = String(ahora.getDate()).padStart(2, "0");
  return ahora.getFullYear() + "-" + mes + "-" + dia;
}

function cerrarMenu(boton, menu) {
  boton.setAttribute("aria-expanded", "false");
  menu.classList.remove("is-open");
}

function iniciarMenu() {
  var boton = document.querySelector(".nav-toggle");
  var menu = document.getElementById("menu");
  if (!boton || !menu) return;
  boton.addEventListener("click", function () {
    var abierto = boton.getAttribute("aria-expanded") === "true";
    boton.setAttribute("aria-expanded", abierto ? "false" : "true");
    menu.classList.toggle("is-open", !abierto);
  });
  menu.querySelectorAll("a").forEach(function (enlace) {
    enlace.addEventListener("click", function () {
      cerrarMenu(boton, menu);
    });
  });
  document.addEventListener("keydown", function (evento) {
    if (evento.key === "Escape") cerrarMenu(boton, menu);
  });
}

function iniciarReserva() {
  var form = document.getElementById("form-reserva");
  var resultado = document.getElementById("resultado");
  var enlace = document.getElementById("enlace-whatsapp");
  if (!form || !resultado || !enlace) return;
  var fecha = document.getElementById("fecha");
  if (fecha) fecha.min = hoyLocal();

  form.addEventListener("submit", function (evento) {
    evento.preventDefault();
    var datos = new FormData(form);
    var notas = String(datos.get("notas") || "").trim();
    var texto = [
      "Hola, quiero reservar en la Barbería Demo CotitoHN (sitio de demostración).",
      "Nombre: " + String(datos.get("nombre") || "").trim(),
      "Servicio: " + String(datos.get("servicio") || "").trim(),
      "Fecha: " + formatFecha(String(datos.get("fecha") || "")),
      "Hora: " + formatHora(String(datos.get("hora") || "")),
      "Notas: " + (notas || "Sin notas")
    ].join("\n");
    var url = enlaceWhatsApp(texto);
    enlace.href = url;
    enlace.target = "_blank";
    enlace.rel = "noopener noreferrer";
    resultado.hidden = false;
    window.open(url, "_blank", "noopener,noreferrer");
    var reducir = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    resultado.scrollIntoView({ behavior: reducir ? "auto" : "smooth", block: "nearest" });
  });
}

function cargarScript(src) {
  return new Promise(function (resolve, reject) {
    var script = document.createElement("script");
    script.src = src;
    script.onload = function () { resolve(); };
    script.onerror = function () { reject(new Error(src)); };
    document.body.appendChild(script);
  });
}

function iniciarMovimiento() {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  if (navigator.connection && navigator.connection.saveData) return;
  var base = document.body.getAttribute("data-vendor") || "../vendor/gsap/";
  var corto = window.matchMedia("(max-width: 700px)").matches;
  cargarScript(base + "gsap.min.js")
    .then(function () { return cargarScript(base + "ScrollTrigger.min.js"); })
    .then(function () { return cargarScript(base + "SplitText.min.js"); })
    .then(function () {
      if (!window.gsap || !window.ScrollTrigger || !window.SplitText) return;
      gsap.registerPlugin(ScrollTrigger, SplitText);
      var titulo = document.querySelector("[data-split]");
      if (titulo) {
        var partes = new SplitText(titulo, { type: "chars", aria: "auto" });
        gsap.from(partes.chars, {
          y: 12,
          duration: corto ? 0.3 : 0.48,
          stagger: 0.012,
          ease: "power3.out",
          immediateRender: false,
          scrollTrigger: { trigger: titulo, start: "top 88%" }
        });
      }
      var pista = document.querySelector(".tira-pista");
      var ventana = document.querySelector(".tira-ventana");
      if (pista && ventana) {
        gsap.to(pista, {
          x: function () {
            return Math.min(0, ventana.clientWidth - pista.scrollWidth);
          },
          ease: "none",
          scrollTrigger: {
            trigger: ".tira",
            start: "top 72%",
            end: "bottom 40%",
            scrub: true,
            invalidateOnRefresh: true
          }
        });
      }
    })
    .catch(function () {});
}

document.addEventListener("DOMContentLoaded", function () {
  assertNumero();
  aplicarEnlaces();
  iniciarMenu();
  iniciarReserva();
  iniciarMovimiento();
});
