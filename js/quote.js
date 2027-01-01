// Lola's WhatsApp number: country code + number, digits only.
// 52 is Mexico. If a test message does not reach Lola, check the country code first.
const WHATSAPP = '523312369498';

// Web address of the script that saves each quote in Lola's Google Sheet (it ends in /exec).
// While it is empty, nothing is saved and the quote only goes to WhatsApp.
const HOJA = '';

const form = document.getElementById('formulario');
const boton = document.getElementById('enviar');
const listo = document.getElementById('listo');
const mensaje = document.getElementById('mensaje');
const campos = [...form.querySelectorAll('input, select, textarea')];
const idioma = document.documentElement.lang === 'en' ? 'en-US' : 'es-MX';
const GUARDADO = 'lolas-cotizacion';

// The date field starts from today, in the visitor's own time
const hoy = new Date();
const dos = n => String(n).padStart(2, '0');
form.fecha.min = `${hoy.getFullYear()}-${dos(hoy.getMonth() + 1)}-${dos(hoy.getDate())}`;

// Keep what was typed when the visitor changes language (only in this browser tab)
function guardar() {
  try { sessionStorage.setItem(GUARDADO, JSON.stringify(Object.fromEntries(campos.map(c => [c.name, c.value])))); } catch {}
}
try {
  const antes = JSON.parse(sessionStorage.getItem(GUARDADO)) || {};
  for (const c of campos) if (antes[c.name]) c.value = antes[c.name];
} catch {}

// A package link such as cotizacion.html#brunch arrives with that package chosen
function elegirPaquete() {
  const pedido = location.hash.slice(1);
  if (![...form.paquete.options].some(o => o.value && o.value === pedido)) return;
  form.paquete.value = pedido;
  // Take the package out of the address, so reloading keeps a later change
  try { history.replaceState(null, '', location.pathname); } catch {}
}
elegirPaquete();
addEventListener('hashchange', () => { elegirPaquete(); actualizar(); });

// What a field says in the message
function respuesta(c) {
  if (!c.value.trim()) return '';
  if (c.tagName === 'SELECT') return c.selectedOptions[0].text;
  if (c.type === 'date') {
    const [a, m, d] = c.value.split('-').map(Number);
    return new Date(a, m - 1, d).toLocaleDateString(idioma, { day: 'numeric', month: 'long', year: 'numeric' });
  }
  return c.value.trim();
}

// Write the message and put it in the button's link
function actualizar() {
  const lineas = campos.filter(respuesta).map(c => `${c.dataset.mensaje}: ${respuesta(c)}`);
  const texto = `${form.dataset.saludo}\n\n${lineas.join('\n')}`;
  boton.href = `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(texto)}`;
  mensaje.textContent = texto;
  guardar();
}

// Show the note beside a question that still needs an answer
function revisar(c) {
  const bien = c.checkValidity() && (!c.required || c.value.trim() !== '');
  const error = document.getElementById(`error-${c.id}`);
  if (error) error.hidden = bien;
  c.setAttribute('aria-invalid', String(!bien));
  return bien;
}

// Save the answers in the Google Sheet, in Spanish. The same answers are not saved twice.
// If saving fails, the visitor still has the WhatsApp message.
let ultimo = '';
function guardarEnHoja() {
  const datos = Object.fromEntries(campos.map(c => [c.name,
    c.tagName === 'SELECT' ? c.selectedOptions[0].dataset.es || c.selectedOptions[0].text : c.value.trim()]));
  datos.idioma = idioma === 'en-US' ? 'Inglés' : 'Español';
  const cuerpo = JSON.stringify(datos);
  if (!HOJA || cuerpo === ultimo) return;
  ultimo = cuerpo;
  fetch(HOJA, { method: 'POST', mode: 'no-cors', keepalive: true, body: cuerpo }).catch(() => { ultimo = ''; });
}

form.addEventListener('input', e => {
  if (e.target.getAttribute('aria-invalid') === 'true') revisar(e.target);
  listo.hidden = true;
  actualizar();
});

boton.addEventListener('click', e => {
  const faltan = campos.filter(c => !revisar(c));
  if (faltan.length) {
    e.preventDefault();
    faltan[0].focus();
    return;
  }
  actualizar();
  guardarEnHoja();
  listo.hidden = false;
});

// Pressing Enter does the same as the button
form.addEventListener('submit', e => { e.preventDefault(); boton.click(); });

actualizar();

// The note about saving answers shows only when they are really saved
document.getElementById('aviso').hidden = !HOJA;
