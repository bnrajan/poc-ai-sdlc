const { spawn } = require("node:child_process");
const path = require("node:path");

class WeatherAdapter {
  constructor(pythonExecutable = process.env.PYTHON || "python3") {
    this.pythonExecutable = pythonExecutable;
    this.servicePath = path.join(__dirname, "..", "weather_service.py");
  }

  async geocode(city, country) {
    return this.run("geocode", { city, country });
  }

  async forecast(latitude, longitude) {
    return this.run("forecast", { latitude, longitude });
  }

  run(action, payload) {
    return new Promise((resolve, reject) => {
      const child = spawn(this.pythonExecutable, [this.servicePath, action], {
        stdio: ["pipe", "pipe", "pipe"],
      });
      let stdout = "";
      let stderr = "";
      child.stdout.on("data", chunk => { stdout += chunk; });
      child.stderr.on("data", chunk => { stderr += chunk; });
      child.on("error", reject);
      child.on("close", code => {
        if (code !== 0) {
          reject(new Error(stderr.trim() || `Weather service exited with code ${code}.`));
          return;
        }
        try {
          resolve(JSON.parse(stdout));
        } catch {
          reject(new Error("Weather service returned invalid JSON."));
        }
      });
      child.stdin.end(JSON.stringify(payload));
    });
  }
}

module.exports = { WeatherAdapter };
