import { farms, fetchForecast, dayAlerts, direction, weather, formatNumber, thresholds } from './forecast.mjs?v=horas-1';

const refresh = document.querySelector('#refresh');
const toggle = document.createElement('button');
toggle.type = 'button';
toggle.id = 'toggle';
toggle.textContent = 'Ocultar avisos';
toggle.setAttribute('aria-controls', 'alerts');
toggle.setAttribute('aria-expanded', 'true');
const alerts = document.querySelector('#alerts');
const alertList = document.querySelector('#alert-list');
const farmList = document.querySelector('#farms');
const status = document.querySelector('#status');
const hourlyDialog = document.querySelector('#hourly');
const dateFormat = new Intl.DateTimeFormat('es-ES', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' });
const timeFormat = new Intl.DateTimeFormat('es-ES', { dateStyle: 'short', timeStyle: 'medium', timeZone: 'Europe/Madrid' });
const labelDate = date => dateFormat.format(new Date(date + 'T12:00:00Z'));

const panels = farms.map(farm => {
  const section = document.createElement('section');
  section.className = 'farm';
  section.dataset.farm = farm.id;
  section.setAttribute('aria-labelledby', farm.id);
  section.innerHTML = `
    <header class="farm-header">
      <div><h2 id="${farm.id}">${farm.name}</h2><p>${farm.location}</p></div>
      <div class="farm-header-actions"><p>Última actualización · <time>—</time></p></div>
    </header>
    <p class="farm-status" role="status">Consultando previsión…</p>
    <div class="table-scroll" role="region" aria-label="Previsión de ${farm.name}" tabindex="0" hidden>
      <table aria-label="Previsión a siete días">
        <thead></thead><tbody></tbody>
      </table>
    </div>`;
  if (farm.id === 'mateo') section.querySelector('.farm-header-actions').append(toggle);
  const panel = { farm, section, days: null, failed: false };
  section.querySelector('thead').addEventListener('click', event => {
    const dateButton = event.target.closest('button[data-day]');
    if (dateButton) openHourly(panel, panel.days[Number(dateButton.dataset.day)]);
  });
  farmList.append(section);
  return panel;
});

function weatherIcon(code, daylight) {
  const [icon, description] = weather(code, daylight);
  return `<span class="weather-icon" role="img" aria-label="${description}" title="${description}">${icon}</span>`;
}

function windValue(degrees, speed) {
  if (!Number.isFinite(degrees)) return formatNumber(speed);
  const from = `Viento del ${direction(degrees)} (${formatNumber(degrees)}°)`;
  return `<span class="wind-value"><span class="wind-arrow" role="img" aria-label="${from}"
    title="${from}" style="rotate:${degrees + 180}deg">↑</span><strong>${formatNumber(speed)}</strong></span>`;
}

function openHourly({ farm }, day) {
  hourlyDialog.dataset.farm = farm.id;
  hourlyDialog.querySelector('h2').textContent = `${farm.name} · ${labelDate(day.date)}`;
  hourlyDialog.querySelector('tbody').innerHTML = day.hours.map(hour => {
    const sunshine = Number.isFinite(hour.sunshine) ? hour.sunshine / 60 : null;
    return `<tr>
      <th scope="row">${hour.time.slice(11, 16)}</th>
      <td>${weatherIcon(hour.code, hour.daylight)}</td>
      <td class="${sunshine >= 15 ? 'sunny-hour' : ''}">${formatNumber(sunshine)}</td>
      <td>${formatNumber(hour.temperature)}</td>
      <td>${windValue(hour.direction, hour.wind)}</td>
      <td>${formatNumber(hour.gust)}</td>
      <td>${formatNumber(hour.clouds)}</td>
      <td>${formatNumber(hour.precipitation, 1)} / ${formatNumber(hour.probability)}%</td>
    </tr>`;
  }).join('');
  hourlyDialog.showModal();
  const scroll = hourlyDialog.querySelector('.hourly-scroll');
  const firstDaylight = day.hours.findIndex(hour => hour.daylight === 1);
  scroll.scrollTop = firstDaylight > 0
    ? hourlyDialog.querySelector('tbody').rows[firstDaylight].offsetTop - hourlyDialog.querySelector('thead').offsetHeight
    : 0;
}

const forecastRows = [
  ['Cielo', '', day => weatherIcon(day.code)],
  ['Máx. / mín.', '°C', day => `<strong>${formatNumber(day.max)}</strong> / <span class="low">${formatNumber(day.min)}</span>`],
  ['Viento', 'km/h', day => windValue(day.direction, day.wind)],
  ['Rachas', 'km/h', day => formatNumber(day.gust)],
  ['Humedad', '% medio', day => formatNumber(day.humidity)],
  ['Nubosidad', '% medio', day => formatNumber(day.clouds)],
  ['Lluvia', 'mm', day => formatNumber(day.rain, 1)],
  ['Prob. precip.', '% máx.', day => formatNumber(day.probability)],
];

function displayForecast(panel) {
  const { section, days } = panel;
  section.querySelector('thead').innerHTML = `<tr><th scope="col">Día</th>${
    days.map((day, index) => `<th scope="col"${index === 0 ? ' class="today"' : ''}>
      <button type="button" class="day-button" data-day="${index}" aria-haspopup="dialog"
      aria-label="${labelDate(day.date)}, previsión por horas">
      <time datetime="${day.date}">${labelDate(day.date)}</time></button></th>`).join('')
  }</tr>`;
  section.querySelector('tbody').innerHTML = forecastRows.map(([label, unit, render]) =>
    `<tr><th scope="row">${label}${unit ? ` <small>${unit}</small>` : ''}</th>${
      days.map((day, index) => `<td${index === 0 ? ' class="today"' : ''}>${render(day)}</td>`).join('')
    }</tr>`
  ).join('');
  section.querySelector('.table-scroll').hidden = false;
  const time = section.querySelector('.farm-header time');
  const now = new Date();
  time.dateTime = now.toISOString();
  time.textContent = timeFormat.format(now);
}

function displayAlerts() {
  const groups = panels.map(({ farm, days, failed }) => {
    const items = (days ?? []).flatMap(day => dayAlerts(day).map(message =>
      `<li><strong>${labelDate(day.date)}</strong><br>${message}</li>`
    ));
    const summary = failed ? (days ? 'Avisos de la consulta anterior.' : 'Previsión no disponible.') :
      (items.length ? '' : 'Sin avisos previstos.');
    return `<h3>${farm.name}</h3>${summary ? `<p class="alert-note">${summary}</p>` : ''}${
      items.length ? `<ul>${items.join('')}</ul>` : ''
    }`;
  });
  alertList.innerHTML = groups.join('') +
    `<p class="alert-note">Umbrales propios · Rachas ≥ ${thresholds.gust} km/h, lluvia ≥ ${thresholds.rain} mm o probabilidad ≥ ${thresholds.probability} %. Avisos orientativos.</p>`;
}

async function update() {
  if (refresh.disabled) return;
  refresh.disabled = true;
  refresh.textContent = 'Actualizando…';
  farmList.setAttribute('aria-busy', 'true');
  status.textContent = 'Consultando previsión…';
  await Promise.all(panels.map(async panel => {
    const message = panel.section.querySelector('.farm-status');
    try {
      panel.days = await fetchForecast(panel.farm);
      displayForecast(panel);
      panel.failed = false;
      message.textContent = '';
    } catch (error) {
      console.warn(panel.farm.name, error);
      panel.failed = true;
      message.textContent = panel.days
        ? 'No se pudo actualizar. Se muestra la última consulta.'
        : 'No se pudo cargar la previsión. Pulsa Actualizar para reintentar.';
    }
  }));
  displayAlerts();
  status.textContent = panels.some(panel => panel.failed) ? 'Actualización incompleta' : 'Previsión diaria · hora peninsular';
  farmList.setAttribute('aria-busy', 'false');
  refresh.textContent = 'Actualizar';
  refresh.disabled = false;
}

toggle.addEventListener('click', () => {
  alerts.hidden = !alerts.hidden;
  toggle.setAttribute('aria-expanded', String(!alerts.hidden));
  toggle.textContent = alerts.hidden ? 'Mostrar avisos' : 'Ocultar avisos';
});
refresh.addEventListener('click', update);
update();

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.getRegistration().then(registration => registration?.update())
    .catch(error => console.warn('Limpieza de la versión anterior', error));
}
