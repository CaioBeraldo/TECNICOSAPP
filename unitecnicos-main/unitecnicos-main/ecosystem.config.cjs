// PM2 config — serves the Vite static build (dist/) with SPA fallback
module.exports = {
  apps: [
    {
      name: "unitech-frontend",
      script: "npx",
      args: "serve -s dist -l 3000 --no-clipboard",
      cwd: __dirname,
      instances: 1,
      exec_mode: "fork",
      autorestart: true,
      watch: false,
      max_memory_restart: "300M",
      env: {
        NODE_ENV: "production",
        PORT: "3000",
      },
    },
  ],
};
