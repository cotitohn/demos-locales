"use strict";

var MAX_FOTOS = 5;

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

function iniciarComparadores() {
  document.querySelectorAll(".ba").forEach(function (bloque) {
    var rango = bloque.querySelector('input[type="range"]');
    var marco = bloque.querySelector(".ba-frame");
    if (!rango || !marco) return;
    var aplicar = function () {
      marco.style.setProperty("--pos", rango.value + "%");
    };
    aplicar();
    rango.addEventListener("input", aplicar);
  });
}

function textoFotos() {
  var input = document.getElementById("fotos");
  var archivos = input ? Array.prototype.slice.call(input.files || []) : [];
  if (archivos.length === 0) {
    return "Fotos: ninguna seleccionada en la página. Si tenés fotos del daño, adjuntalas en este chat de WhatsApp.";
  }
  var nombres = archivos.map(function (archivo) { return archivo.name; }).join(", ");
  if (archivos.length === 1) {
    return "Fotos: 1 seleccionada (" + nombres + "). No se adjunta sola: hay que agregarla en este chat de WhatsApp.";
  }
  return "Fotos: " + archivos.length + " seleccionadas (" + nombres + "). No se adjuntan solas: hay que agregarlas en este chat de WhatsApp.";
}

function iniciarFotos() {
  var input = document.getElementById("fotos");
  var lista = document.getElementById("miniaturas");
  var resumen = document.getElementById("resumen-fotos");
  if (!input || !lista || !resumen) return;
  var urls = [];
  var aviso = "";

  function limpiarUrls() {
    urls.forEach(function (url) { URL.revokeObjectURL(url); });
    urls = [];
  }

  function render() {
    limpiarUrls();
    lista.replaceChildren();
    var archivos = Array.prototype.slice.call(input.files || []);
    archivos.forEach(function (archivo, indice) {
      var url = URL.createObjectURL(archivo);
      urls.push(url);
      var item = document.createElement("li");
      var img = document.createElement("img");
      img.src = url;
      img.alt = "Miniatura local, todavía no enviada: " + archivo.name;
      img.width = 120;
      img.height = 120;
      var nombre = document.createElement("span");
      nombre.textContent = archivo.name;
      var quitar = document.createElement("button");
      quitar.type = "button";
      quitar.textContent = "Quitar";
      quitar.setAttribute("aria-label", "Quitar " + archivo.name);
      quitar.addEventListener("click", function () {
        var dt = new DataTransfer();
        Array.prototype.slice.call(input.files || []).forEach(function (archivoActual, i) {
          if (i !== indice) dt.items.add(archivoActual);
        });
        input.files = dt.files;
        aviso = "";
        render();
      });
      item.append(img, nombre, quitar);
      lista.append(item);
    });
    var base;
    if (archivos.length === 0) {
      base = "Ninguna foto seleccionada. Si elegís fotos, se ven aquí. No se suben a ningún servidor: después las adjuntás en el chat de WhatsApp.";
    } else if (archivos.length === 1) {
      base = "1 foto lista en esta página. No se sube a ningún servidor: adjuntala en el chat de WhatsApp.";
    } else {
      base = archivos.length + " fotos listas en esta página. No se suben a ningún servidor: adjuntalas en el chat de WhatsApp.";
    }
    resumen.textContent = aviso + base;
  }

  input.addEventListener("change", function () {
    aviso = "";
    var archivos = Array.prototype.slice.call(input.files || []);
    if (archivos.length > MAX_FOTOS) {
      var dt = new DataTransfer();
      archivos.slice(0, MAX_FOTOS).forEach(function (archivo) { dt.items.add(archivo); });
      input.files = dt.files;
      aviso = "Esta demo muestra hasta " + MAX_FOTOS + " miniaturas. El resto lo podés adjuntar directo en WhatsApp. ";
    }
    render();
  });

  render();
}

function iniciarCotizacion() {
  var form = document.getElementById("form-cotizacion");
  var resultado = document.getElementById("resultado");
  var enlace = document.getElementById("enlace-whatsapp");
  if (!form || !resultado || !enlace) return;

  form.addEventListener("submit", function (evento) {
    evento.preventDefault();
    var datos = new FormData(form);
    var texto = [
      "Hola, quiero una cotización en el Taller Demo CotitoHN (sitio de demostración).",
      "Nombre: " + String(datos.get("nombre") || "").trim(),
      "Vehículo: " + String(datos.get("vehiculo") || "").trim(),
      "Año: " + String(datos.get("anio") || "").trim(),
      "Daño: " + String(datos.get("dano") || "").trim(),
      textoFotos()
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
      var cinta = document.querySelector(".cinta");
      if (cinta) {
        gsap.from(cinta, {
          scaleY: 0.2,
          transformOrigin: "top center",
          duration: corto ? 0.3 : 0.5,
          ease: "power3.out",
          immediateRender: false,
          scrollTrigger: { trigger: "#portafolio", start: "top 70%" }
        });
      }
    })
    .catch(function () {});
}

document.addEventListener("DOMContentLoaded", function () {
  assertNumero();
  aplicarEnlaces();
  iniciarMenu();
  iniciarComparadores();
  iniciarFotos();
  iniciarCotizacion();
  iniciarMovimiento();
});
