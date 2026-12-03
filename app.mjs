import { farms, fetchForecast, dayAlerts, direction, weather, formatNumber, thresholds } from './forecast.mjs';

const refresh = document.querySelector('#refresh');
const toggle = document.querySelector('#toggle');
const alerts = document.querySelector('#alerts');
const alertList = document.querySelector('#alert-list');
const farmList = document.querySelector('#farms');
const status = document.querySelector('#status');
const dateFormat = new Intl.DateTimeFormat('es-ES', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' });
const timeFormat = new Intl.DateTimeFormat('es-ES', { dateStyle: 'short', timeStyle: 'short', timeZone: 'Europe/Madrid' });
const labelDate = date => dateFormat.format(new Date(date + 'T12:00:00Z'));

const panels = farms.map(farm => {
  const section = document.createElement('section');
  section.className = 'farm';
  section.setAttribute('aria-labelledby', farm.id);
  section.innerHTML = `
    <header class="farm-header">
      <div><h2 id="${farm.id}">${farm.name}</h2><p>${farm.location}</p></div>
      <p>Última actualización · <time>—</time></p>
    </header>
    <p class="farm-status" role="status">Consultando previsión…</p>
    <div class="table-scroll" role="region" aria-label="Previsión de ${farm.name}" tabindex="0" hidden>
      <table aria-label="Previsión a siete días">
        <thead><tr>
          <th scope="col">Día</th><th scope="col">Cielo</th><th scope="col">Máx./mín.<small>°C</small></th>
          <th scope="col" title="Dirección dominante, velocidad máxima y racha máxima">Viento<small>Dir. · km/h</small></th>
          <th scope="col">Humedad<small>% medio</small></th><th scope="col">Nubosidad<small>% medio</small></th>
          <th scope="col">Lluvia<small>mm</small></th><th scope="col" title="Probabilidad máxima horaria de precipitación">Prob.<small>% máx.</small></th>
        </tr></thead><tbody></tbody>
      </table>
    </div>`;
  farmList.append(section);
  return { farm, section, days: null, failed: false };
});

function displayForecast(panel) {
  const { section, days } = panel;
  section.querySelector('tbody').innerHTML = days.map(day => {
    const [icon, description] = weather(day.code);
    return `<tr>
      <th scope="row">${labelDate(day.date)}</th>
      <td><span class="weather-icon" role="img" aria-label="${description}" title="${description}">${icon}</span></td>
      <td><strong>${formatNumber(day.max)}</strong> / <span class="low">${formatNumber(day.min)}</span></td>
      <td title="Dirección · velocidad máxima / racha máxima">${direction(day.direction)} · ${formatNumber(day.wind)} / <strong>${formatNumber(day.gust)}</strong></td>
      <td>${formatNumber(day.humidity)}</td><td>${formatNumber(day.clouds)}</td>
      <td>${formatNumber(day.rain, 1)}</td><td>${formatNumber(day.probability)}</td>
    </tr>`;
  }).join('');
  section.querySelector('.table-scroll').hidden = false;
  const time = section.querySelector('time');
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
  refresh.disabled = true;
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
  refresh.disabled = false;
}

toggle.addEventListener('click', () => {
  alerts.hidden = !alerts.hidden;
  toggle.setAttribute('aria-expanded', String(!alerts.hidden));
  toggle.textContent = alerts.hidden ? 'Mostrar avisos' : 'Ocultar avisos';
});
refresh.addEventListener('click', update);
update();
