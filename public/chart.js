(function (root) {
  function buildChartData(hourly) {
    if (!Array.isArray(hourly)) return [];
    return hourly
      .filter(point => typeof point?.time === "string" && typeof point?.temperature === "number")
      .map(point => ({ time: point.time, temperature: point.temperature }))
      .sort((a, b) => a.time.localeCompare(b.time));
  }

  function drawChart(container, hourly, unit) {
    const data = buildChartData(hourly);
    if (!data.length) {
      container.textContent = "No hourly temperature data is available.";
      return;
    }

    const width = 620;
    const height = 260;
    const margin = { top: 18, right: 18, bottom: 42, left: 48 };
    const plotWidth = width - margin.left - margin.right;
    const plotHeight = height - margin.top - margin.bottom;
    const temperatures = data.map(point => point.temperature);
    const low = Math.floor(Math.min(...temperatures) - 2);
    const high = Math.ceil(Math.max(...temperatures) + 2);
    const range = high - low || 1;
    const x = index => margin.left + (data.length === 1 ? plotWidth / 2 : index * plotWidth / (data.length - 1));
    const y = temperature => margin.top + (high - temperature) * plotHeight / range;

    const points = data.map((point, index) => `${x(index)},${y(point.temperature)}`).join(" ");
    const labelIndexes = new Set([0, Math.floor((data.length - 1) / 4), Math.floor((data.length - 1) / 2), Math.floor((data.length - 1) * 3 / 4), data.length - 1]);
    const labels = [...labelIndexes].map(index => {
      const label = data[index].time.slice(11, 16) || data[index].time;
      return `<text class="axis-label" x="${x(index)}" y="${height - 18}" text-anchor="middle">${label}</text>`;
    }).join("");
    const temperatureLabels = [low, Math.round((low + high) / 2), high].map(value =>
      `<text class="axis-label" x="${margin.left - 8}" y="${y(value) + 4}" text-anchor="end">${value}${unit}</text>`
    ).join("");

    container.innerHTML = `
      <svg viewBox="0 0 ${width} ${height}" role="img" aria-label="Hourly temperature chart">
        <line x1="${margin.left}" y1="${margin.top}" x2="${margin.left}" y2="${height - margin.bottom}" stroke="#cbd6e3"/>
        <line x1="${margin.left}" y1="${height - margin.bottom}" x2="${width - margin.right}" y2="${height - margin.bottom}" stroke="#cbd6e3"/>
        ${temperatureLabels}
        ${labels}
        <polyline points="${points}" fill="none" stroke="#315d9b" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
        ${data.map((point, index) => `<circle cx="${x(index)}" cy="${y(point.temperature)}" r="3" fill="#315d9b"><title>${point.time}: ${point.temperature}${unit}</title></circle>`).join("")}
      </svg>`;
  }

  const api = { buildChartData, drawChart };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.WeatherChart = api;
})(typeof window !== "undefined" ? window : globalThis);
