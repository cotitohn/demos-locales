/**
 * Prueba las demos en Chrome: móvil 390×844 y escritorio.
 * Uso: node scripts/probar.mjs
 * Requiere el paquete playwright y Google Chrome en el sistema.
 */
import { spawn } from "node:child_process";
import { mkdir } from "node:fs/promises";
import { chromium } from "playwright";

const PORT = 8765;
const BASE = `http://127.0.0.1:${PORT}`;
const CHROME = process.env.CHROME_PATH || "/usr/local/bin/google-chrome";
const ARTIFACTS = process.env.ARTIFACTS_DIR || "/opt/cursor/artifacts";

const lines = [];
function log(message) {
  lines.push(message);
  console.log(message);
}

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

async function waitForServer() {
  const deadline = Date.now() + 8000;
  while (Date.now() < deadline) {
    try {
      const response = await fetch(BASE + "/");
      if (response.ok) return;
    } catch {
      /* el servidor todavía arranca */
    }
    await new Promise((resolve) => setTimeout(resolve, 150));
  }
  throw new Error("python -m http.server no respondió");
}

function startServer() {
  const child = spawn(
    "python3",
    ["-m", "http.server", String(PORT), "--bind", "127.0.0.1"],
    { cwd: new URL("..", import.meta.url), stdio: ["ignore", "pipe", "pipe"] }
  );
  return child;
}

async function collectInternalLinks(page) {
  return page.locator("a[href]").evaluateAll((anchors) =>
    anchors.map((anchor) => anchor.getAttribute("href") || "")
  );
}

async function checkLinks(page, request) {
  const hrefs = await collectInternalLinks(page);
  const seen = new Set();
  let count = 0;
  for (const href of hrefs) {
    if (!href || href.startsWith("mailto:") || href.startsWith("tel:")) {
      throw new Error("enlace no esperado: " + href);
    }
    const url = new URL(href, page.url());
    if (url.origin !== new URL(BASE).origin) continue;
    const id = decodeURIComponent(url.hash.replace(/^#/, ""));
    if (id && url.pathname === new URL(page.url()).pathname) {
      const found = await page.locator(`[id="${id.replace(/"/g, "")}"]`).count();
      assert(found === 1, "ancla sin destino: " + href);
    }
    const clean = url.origin + url.pathname;
    if (seen.has(clean)) continue;
    seen.add(clean);
    const response = await request.get(clean);
    assert(response.ok(), "enlace interno roto " + clean + " → " + response.status());
    count += 1;
  }
  const assets = await page.locator("[src]").evaluateAll((nodes) =>
    nodes
      .map((node) => node.getAttribute("src") || "")
      .filter((src) => src && !src.startsWith("data:") && !src.startsWith("blob:"))
  );
  for (const src of assets) {
    const url = new URL(src, page.url());
    if (url.origin !== new URL(BASE).origin) continue;
    const response = await request.get(url.origin + url.pathname);
    assert(response.ok(), "recurso roto " + url.pathname + " → " + response.status());
    count += 1;
  }
  return count;
}

async function checkStaticWhatsApp(page) {
  const links = page.locator("[data-wa-text]");
  const total = await links.count();
  assert(total > 0, "no hay enlaces data-wa-text");
  for (let index = 0; index < total; index += 1) {
    const link = links.nth(index);
    const text = await link.getAttribute("data-wa-text");
    const href = await link.getAttribute("href");
    const expected = "https://wa.me/50433957261?text=" + encodeURIComponent(text);
    assert(href === expected, "WhatsApp inesperado:\n" + href + "\nesperado:\n" + expected);
  }
  return total;
}

async function roundTrip(href) {
  const decoded = new URL(href).searchParams.get("text");
  const again = "https://wa.me/50433957261?text=" + encodeURIComponent(decoded);
  assert(href === again, "el texto no quedó codificado con encodeURIComponent:\n" + href);
  assert(decoded.includes("sitio de demostración"), "el mensaje no marca la demo");
  return decoded;
}

async function prepararCaptura(page) {
  await page.addStyleTag({ content: ".topbar{position:static !important}" });
  await page.evaluate(async () => {
    const esperar = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
    const alto = document.body.scrollHeight;
    for (let y = 0; y < alto; y += 500) {
      window.scrollTo(0, y);
      await esperar(30);
    }
    window.scrollTo(0, 0);
  });
  await page.waitForTimeout(1000);
}

async function exercise(browser, viewport, label, shotPrefix, reduced) {
  const context = await browser.newContext({
    viewport,
    deviceScaleFactor: 1,
    isMobile: viewport.width < 500,
    hasTouch: viewport.width < 500,
    reducedMotion: reduced ? "reduce" : "no-preference",
  });
  const page = await context.newPage();
  const consoleErrors = [];
  const pageErrors = [];
  page.on("console", (message) => {
    if (message.type() !== "error") return;
    const location = message.location();
    consoleErrors.push((location.url || "") + " :: " + message.text());
  });
  page.on("pageerror", (error) => pageErrors.push(String(error)));

  async function open(path) {
    consoleErrors.length = 0;
    pageErrors.length = 0;
    const response = await page.goto(BASE + path, { waitUntil: "load" });
    assert(response && response.ok(), "no cargó " + path);
    await page.waitForTimeout(300);
  }

  function reportConsole(name) {
    const own = consoleErrors.filter((line) => !/google|gstatic|ggpht|googleapis/i.test(line));
    const third = consoleErrors.filter((line) => /google|gstatic|ggpht|googleapis/i.test(line));
    assert(pageErrors.length === 0, name + " pageerror: " + pageErrors.join(" | "));
    assert(own.length === 0, name + " consola: " + own.join(" | "));
    if (third.length) {
      log("  aviso de terceros (" + name + "): " + third.length + " mensaje(s) de Google");
    } else {
      log("  consola " + name + ": 0 errores");
    }
  }

  await open("/");
  const portadaLinks = await checkLinks(page, context.request);
  const footer = await page.locator("footer").innerText();
  assert(footer.includes("Sitio de demostración — CotitoHN"), "falta el pie en la portada");
  assert((await page.locator("h1").count()) === 1, "la portada no tiene un solo h1");
  assert((await page.locator(".demo-ribbon").innerText()).trim() === "DEMO", "falta DEMO en la portada");
  const overflowHome = await page.evaluate(
    () => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1
  );
  assert(!overflowHome, "la portada se desborda en horizontal");
  reportConsole("portada");
  log("  portada: pie ok, " + portadaLinks + " recursos internos ok");
  if (shotPrefix) {
    await prepararCaptura(page);
    await page.screenshot({ path: `${ARTIFACTS}/portada-${shotPrefix}.png`, fullPage: true });
    log("  captura: " + ARTIFACTS + "/portada-" + shotPrefix + ".png");
  }

  await open("/barberia/");
  const barberLinks = await checkLinks(page, context.request);
  const barberWa = await checkStaticWhatsApp(page);
  const map = await page.locator("iframe").getAttribute("src");
  assert(decodeURIComponent(map).includes("Tegucigalpa, Honduras"), "el mapa no apunta a Tegucigalpa");
  assert(
    (await page.locator("footer").innerText()).includes("Sitio de demostración — CotitoHN"),
    "falta el pie en la barbería"
  );
  assert((await page.locator("h1").count()) === 1, "la barbería no tiene un solo h1");
  assert((await page.locator(".demo-ribbon").innerText()).trim() === "DEMO", "falta DEMO en la barbería");
  if (shotPrefix) {
    await prepararCaptura(page);
    await page.screenshot({ path: `${ARTIFACTS}/barberia-${shotPrefix}.png`, fullPage: true });
    log("  captura: " + ARTIFACTS + "/barberia-" + shotPrefix + ".png");
  }
  const menuButton = page.getByRole("button", { name: "Menú" });
  if (await menuButton.isVisible()) {
    await menuButton.click();
    await page.locator("#menu.is-open").waitFor();
    await page.locator('#menu a[href="#servicios"]').click();
    assert((await page.locator(".nav-toggle").getAttribute("aria-expanded")) === "false", "el menú no se cerró");
  } else {
    await page.locator('#menu a[href="#servicios"]').click();
  }
  await page.locator("#nombre").fill("Cliente Demo");
  await page.locator("#servicio").selectOption({ label: "Corte clásico — L 150" });
  await page.locator("#fecha").fill("2026-12-15");
  await page.locator("#hora").fill("10:30");
  await page.locator("#notas").fill("Sin prisa");
  await page.evaluate(() => {
    const original = window.open;
    window.open = (url, ...rest) => {
      window.__ultimoWhatsApp = String(url);
      return original.call(window, url, ...rest);
    };
  });
  const popupPromise = page.waitForEvent("popup");
  await page.getByRole("button", { name: "Enviar reserva por WhatsApp" }).click();
  const popup = await popupPromise;
  const abierto = await page.evaluate(() => window.__ultimoWhatsApp);
  assert(
    abierto.startsWith("https://wa.me/50433957261?text="),
    "window.open no usó wa.me: " + abierto
  );
  await roundTrip(abierto);
  const href = await page.locator("#enlace-whatsapp").getAttribute("href");
  assert(href === abierto, "el enlace de respaldo no coincide con window.open");
  const text = await roundTrip(href);
  assert(text.includes("Nombre: Cliente Demo"), text);
  assert(text.includes("Servicio: Corte clásico — L 150"), text);
  assert(text.includes("diciembre"), text);
  assert(text.includes("2026"), text);
  assert(text.includes("Hora: 10:30 a.m."), text);
  assert(text.includes("Notas: Sin prisa"), text);
  assert(popup.url().includes("50433957261"), "popup: " + popup.url());
  await popup.close();
  const overflowBarber = await page.evaluate(
    () => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1
  );
  assert(!overflowBarber, "la barbería se desborda en horizontal");
  reportConsole("barbería");
  log(
    "  barbería: " + barberLinks + " recursos, " + barberWa + " enlaces wa.me codificados, reserva ok"
  );

  await open("/taller/");
  const tallerLinks = await checkLinks(page, context.request);
  const tallerWa = await checkStaticWhatsApp(page);
  assert(
    (await page.locator("footer").innerText()).includes("Sitio de demostración — CotitoHN"),
    "falta el pie en el taller"
  );
  assert((await page.locator("h1").count()) === 1, "el taller no tiene un solo h1");
  assert((await page.locator(".demo-ribbon").innerText()).trim() === "DEMO", "falta DEMO en el taller");
  if (shotPrefix) {
    await prepararCaptura(page);
    await page.screenshot({ path: `${ARTIFACTS}/taller-${shotPrefix}.png`, fullPage: true });
    log("  captura: " + ARTIFACTS + "/taller-" + shotPrefix + ".png");
  }
  const before = await page.locator("#ba-puerta").inputValue();
  await page.locator("#ba-puerta").focus();
  await page.keyboard.press("ArrowRight");
  const after = await page.locator("#ba-puerta").inputValue();
  assert(Number(after) !== Number(before), "el deslizador no responde al teclado");
  const pos = await page.locator("#portafolio .ba-frame").first().evaluate((el) => el.style.getPropertyValue("--pos"));
  assert(pos === after + "%", "el comparador no siguió al deslizador: " + pos);
  const png = Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
    "base64"
  );
  await page.locator("#fotos").setInputFiles({ name: "dano-demo.png", mimeType: "image/png", buffer: png });
  await page.locator("#miniaturas img").waitFor();
  const resumen = await page.locator("#resumen-fotos").innerText();
  assert(/WhatsApp/.test(resumen), resumen);
  assert(/no se sube/i.test(resumen), resumen);
  await page.locator("#nombre").fill("Cliente Demo");
  await page.locator("#vehiculo").fill("Sedán demo");
  await page.locator("#anio").fill("2015");
  await page.locator("#dano").fill("Abolladura en la puerta, ilustración de prueba.");
  const uploads = [];
  const onRequest = (req) => uploads.push(req.url());
  page.on("request", onRequest);
  await page.evaluate(() => {
    const original = window.open;
    window.open = (url, ...rest) => {
      window.__ultimoWhatsApp = String(url);
      return original.call(window, url, ...rest);
    };
  });
  const popupQuote = page.waitForEvent("popup");
  await page.getByRole("button", { name: "Enviar cotización por WhatsApp" }).click();
  const quotePopup = await popupQuote;
  const abiertoQuote = await page.evaluate(() => window.__ultimoWhatsApp);
  assert(
    abiertoQuote.startsWith("https://wa.me/50433957261?text="),
    "window.open no usó wa.me: " + abiertoQuote
  );
  await roundTrip(abiertoQuote);
  const quoteHref = await page.locator("#enlace-whatsapp").getAttribute("href");
  assert(quoteHref === abiertoQuote, "el enlace de respaldo no coincide con window.open");
  const quoteText = await roundTrip(quoteHref);
  assert(quoteText.includes("Vehículo: Sedán demo"), quoteText);
  assert(quoteText.includes("Año: 2015"), quoteText);
  assert(quoteText.includes("dano-demo.png"), quoteText);
  assert(/agregarla en este chat de WhatsApp/i.test(quoteText), quoteText);
  assert(quotePopup.url().includes("50433957261"), "popup cotización: " + quotePopup.url());
  await quotePopup.close();
  page.off("request", onRequest);
  assert(
    !uploads.some((url) => url.includes("dano-demo")),
    "se intentó subir la foto: " + uploads.join(", ")
  );
  const overflowTaller = await page.evaluate(
    () => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1
  );
  assert(!overflowTaller, "el taller se desborda en horizontal");
  reportConsole("taller");
  log(
    "  taller: " + tallerLinks + " recursos, " + tallerWa + " enlaces wa.me codificados, cotización y comparador ok"
  );

  await context.close();
  log(label + ": correcto");
}

async function main() {
  await mkdir(ARTIFACTS, { recursive: true });
  const server = startServer();
  let browser;
  try {
    await waitForServer();
    log("Servidor: python3 -m http.server " + PORT);
    browser = await chromium.launch({
      executablePath: CHROME,
      args: ["--no-sandbox", "--disable-dev-shm-usage"],
    });
    log("Viewport móvil 390×844");
    await exercise(browser, { width: 390, height: 844 }, "Móvil", "390", false);
    log("Viewport escritorio 1440×900");
    await exercise(browser, { width: 1440, height: 900 }, "Escritorio", "1440", false);
    log("Viewport móvil 390×844 con prefers-reduced-motion");
    await exercise(browser, { width: 390, height: 844 }, "Móvil reducido", "390-reduced", true);
    log("Viewport escritorio 1440×900 con prefers-reduced-motion");
    await exercise(browser, { width: 1440, height: 900 }, "Escritorio reducido", "1440-reduced", true);
    log("Resultado: sin errores de consola propios, sin enlaces internos rotos, wa.me codificado.");
  } finally {
    if (browser) await browser.close();
    server.kill("SIGTERM");
  }
}

main().catch((error) => {
  console.error("FALLO: " + error.stack);
  process.exit(1);
});
